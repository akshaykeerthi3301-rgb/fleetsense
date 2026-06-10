/**
 * POST /api/webhooks/samsara
 *
 * Receives real-time telemetry from Samsara Fleet API webhooks.
 * Docs: https://developers.samsara.com/docs/webhooks
 *
 * Event types handled:
 *  - VehicleLocation         → update vehicle GPS + status
 *  - VehicleStatsFuelPercent → update fuel efficiency
 *  - DriverHOS               → upsert HOS record
 *  - GeofenceEntry/Exit      → create fleet alert
 *  - DVIRSubmitted           → create DVIR record
 *  - DiagnosticCode          → update DTC codes + create alert
 *
 * Setup: In Samsara Dashboard → Developer → Webhooks, set endpoint to:
 *   https://fleet-sense-iota.vercel.app/api/webhooks/samsara
 * Add header: x-samsara-secret: <your secret>
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Samsara sends events as JSON arrays or single objects
interface SamsaraEvent {
  eventType: string;
  eventTime: string;
  orgId?: string;
  data: Record<string, unknown>;
}

export async function POST(req: Request) {
  try {
    // Optionally verify Samsara secret header
    // const secret = req.headers.get("x-samsara-secret");
    // if (secret !== process.env.SAMSARA_WEBHOOK_SECRET) {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }

    const body = await req.json();
    const events: SamsaraEvent[] = Array.isArray(body) ? body : [body];

    for (const event of events) {
      await handleSamsaraEvent(event);
    }

    return NextResponse.json({ received: events.length });
  } catch (e) {
    console.error("Samsara webhook error:", e);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

async function handleSamsaraEvent(event: SamsaraEvent) {
  const d = event.data;

  switch (event.eventType) {
    case "VehicleLocation": {
      // Update vehicle GPS position and status
      const externalId = d.vehicleExternalId as string ?? d.vehicleId as string;
      if (!externalId) break;
      await prisma.vehicle.updateMany({
        where: { vin: externalId },
        data: {
          locationCity: (d.nearestCity as string) ?? undefined,
          status: "active",
          updatedAt: new Date(),
        },
      });
      break;
    }

    case "VehicleStatsFuelPercent": {
      // Update fuel efficiency from ELD telemetry
      const vin = d.vehicleVin as string;
      const mpg = d.fuelEfficiencyMpg as number;
      if (vin && mpg) {
        await prisma.vehicle.updateMany({
          where: { vin },
          data: { fuelEfficiency: mpg },
        });
      }
      break;
    }

    case "VehicleStatsOdometer": {
      // Update mileage from odometer reading
      const vin = d.vehicleVin as string;
      const meters = d.odometerMeters as number;
      if (vin && meters) {
        const miles = Math.round(meters * 0.000621371);
        await prisma.vehicle.updateMany({
          where: { vin },
          data: { mileage: miles },
        });
      }
      break;
    }

    case "VehicleStatsEngineSeconds": {
      // Update engine hours from ELD
      const vin = d.vehicleVin as string;
      const seconds = d.engineSeconds as number;
      if (vin && seconds) {
        await prisma.vehicle.updateMany({
          where: { vin },
          data: { engineHours: Math.round(seconds / 3600) },
        });
      }
      break;
    }

    case "DriverHOS": {
      // Upsert HOS record for driver
      const driverId = d.driverExternalId as string;
      const date = (d.date as string) ?? new Date().toISOString().split("T")[0];
      const driving = (d.drivingHours as number) ?? 0;
      const onDuty = (d.onDutyHours as number) ?? 0;
      const sleeper = (d.sleeperHours as number) ?? 0;
      const offDuty = (d.offDutyHours as number) ?? 0;
      const violations: string[] = (d.violations as string[]) ?? [];

      if (!driverId) break;

      // Find driver by external ID (name or phone matching)
      const driver = await prisma.driver.findFirst({ where: { id: driverId } });
      if (!driver) break;

      await prisma.hosRecord.upsert({
        where: { driverId_date: { driverId: driver.id, date } },
        create: { orgId: driver.orgId, driverId: driver.id, date, driving, onDuty, sleeper, offDuty, violations },
        update: { driving, onDuty, sleeper, offDuty, violations },
      });

      // Alert on HOS violations
      if (violations.length > 0) {
        await prisma.fleetAlert.create({
          data: {
            orgId:    driver.orgId,
            type:     "compliance",
            severity: "critical",
            title:    `HOS Violation — ${driver.name}`,
            message:  violations.join("; "),
            driverId: driver.id,
            category: "HOS",
            acknowledged: false,
          },
        });
      }
      break;
    }

    case "GeofenceEntry":
    case "GeofenceExit": {
      const vin = d.vehicleVin as string;
      const fenceName = d.geofenceName as string ?? "Unknown Zone";
      if (!vin) break;

      const vehicle = await prisma.vehicle.findFirst({ where: { vin } });
      if (!vehicle) break;

      await prisma.fleetAlert.create({
        data: {
          orgId:    vehicle.orgId,
          type:     "geofence",
          severity: "medium",
          title:    `${event.eventType === "GeofenceEntry" ? "📍 Entered" : "🚀 Exited"} ${fenceName}`,
          message:  `${vehicle.unit} ${event.eventType === "GeofenceEntry" ? "entered" : "exited"} geofence "${fenceName}" at ${event.eventTime}`,
          vehicleId: vehicle.id,
          category: "Geofence",
          acknowledged: false,
        },
      });
      break;
    }

    case "DVIRSubmitted": {
      const vin = d.vehicleVin as string;
      const type = (d.inspectionType as string) === "post" ? "post_trip" : "pre_trip";
      const defects = (d.defects as string[]) ?? [];
      if (!vin) break;

      const vehicle = await prisma.vehicle.findFirst({ where: { vin } });
      if (!vehicle) break;

      await prisma.dvir.create({
        data: {
          orgId:     vehicle.orgId,
          vehicleId: vehicle.id,
          type,
          date:      event.eventTime.split("T")[0],
          defects,
          status:    defects.length > 0 ? "unsatisfactory" : "satisfactory",
          odometer:  d.odometer as number ?? null,
        },
      });
      break;
    }

    case "DiagnosticCode": {
      // New DTC code detected — update vehicle and create alert
      const vin = d.vehicleVin as string;
      const code = d.diagnosticCode as string;
      if (!vin || !code) break;

      const vehicle = await prisma.vehicle.findFirst({ where: { vin } });
      if (!vehicle) break;

      const existingCodes = vehicle.dtcCodes as string[];
      if (!existingCodes.includes(code)) {
        await prisma.vehicle.update({
          where: { id: vehicle.id },
          data: { dtcCodes: [...existingCodes, code] },
        });
        await prisma.fleetAlert.create({
          data: {
            orgId:     vehicle.orgId,
            type:      "maintenance",
            severity:  "critical",
            title:     `DTC Alert — ${vehicle.unit}: ${code}`,
            message:   `New diagnostic code ${code} detected via Samsara ELD on ${vehicle.unit} (${vehicle.make} ${vehicle.model})`,
            vehicleId: vehicle.id,
            category:  "DTC",
            acknowledged: false,
          },
        });
      }
      break;
    }

    default:
      // Unknown event type — log and ignore
      console.log("Unhandled Samsara event:", event.eventType);
  }
}
