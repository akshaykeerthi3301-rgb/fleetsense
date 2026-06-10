import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Clerk webhook — fires when an organization is created
// so we auto-create the org record and seed demo data
export async function POST(req: Request) {
  const payload = await req.json();
  const { type, data } = payload;

  if (type === "organization.created") {
    const orgId: string = data.id;
    const name: string = data.name;

    try {
      // Create the org record
      await prisma.organization.upsert({
        where: { id: orgId },
        update: { name },
        create: {
          id: orgId,
          name,
          subscriptionStatus: "trialing",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      // Copy demo data from org_demo into the new org
      const [vehicles, drivers] = await Promise.all([
        prisma.vehicle.findMany({ where: { orgId: "org_demo" } }),
        prisma.driver.findMany({ where: { orgId: "org_demo" } }),
      ]);

      // Create drivers first (without vehicle assignments to avoid FK issues)
      const driverMap = new Map<string, string>();
      for (const d of drivers) {
        const { id, orgId: _o, createdAt: _c, updatedAt: _u, ...rest } = d;
        const nd = await prisma.driver.create({ data: { ...rest, orgId } });
        driverMap.set(id, nd.id);
      }

      // Create vehicles with remapped driver IDs
      const vehicleMap = new Map<string, string>();
      for (const v of vehicles) {
        const { id, orgId: _o, createdAt: _c, updatedAt: _u, assignedDriverId, ...rest } = v;
        const nv = await prisma.vehicle.create({
          data: {
            ...rest,
            orgId,
            assignedDriverId: assignedDriverId ? driverMap.get(assignedDriverId) : null,
          },
        });
        vehicleMap.set(id, nv.id);
      }

      // Copy maintenance predictions
      const preds = await prisma.maintenancePrediction.findMany({ where: { orgId: "org_demo" } });
      for (const p of preds) {
        const { id: _id, orgId: _o, createdAt: _c, vehicleId, ...rest } = p;
        const nVehicleId = vehicleMap.get(vehicleId);
        if (nVehicleId) {
          await prisma.maintenancePrediction.create({ data: { ...rest, orgId, vehicleId: nVehicleId } });
        }
      }

      // Copy alerts
      const alerts = await prisma.fleetAlert.findMany({ where: { orgId: "org_demo" } });
      for (const a of alerts) {
        const { id: _id, orgId: _o, createdAt: _c, vehicleId, driverId, ...rest } = a;
        await prisma.fleetAlert.create({
          data: {
            ...rest,
            orgId,
            vehicleId: vehicleId ? vehicleMap.get(vehicleId) : null,
            driverId: driverId ? driverMap.get(driverId) : null,
          },
        });
      }

      // Copy fuel stats and cost-per-mile
      const [fuelStats, cpm] = await Promise.all([
        prisma.dailyFuelStat.findMany({ where: { orgId: "org_demo" } }),
        prisma.costPerMile.findMany({ where: { orgId: "org_demo" } }),
      ]);
      for (const fs of fuelStats) {
        const { id: _id, orgId: _o, ...rest } = fs;
        await prisma.dailyFuelStat.create({ data: { ...rest, orgId } });
      }
      for (const c of cpm) {
        const { id: _id, orgId: _o, ...rest } = c;
        await prisma.costPerMile.create({ data: { ...rest, orgId } });
      }

    } catch (e) {
      console.error("Clerk webhook error:", e);
    }
  }

  return NextResponse.json({ received: true });
}
