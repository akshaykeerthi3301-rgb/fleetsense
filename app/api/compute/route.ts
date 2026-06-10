/**
 * POST /api/compute
 *
 * Runs the full prediction engine against live DB data.
 * - Recomputes all vehicle health scores
 * - Regenerates maintenance predictions (replaces old ones)
 * - Detects fuel anomalies
 * - Returns a backtest report
 *
 * Can be triggered manually (admin button) or on a cron.
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";
import { runFleetPredictions } from "@/lib/engine/predictions";
import { computeHealthScore } from "@/lib/engine/health";
import { detectFuelAnomalies } from "@/lib/engine/fuel";
import { runBacktest } from "@/lib/engine/backtest";
import type { VehicleInput } from "@/lib/engine/types";

export async function POST() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";

  try {
    // 1. Load all vehicles + drivers from DB
    const vehicles = await prisma.vehicle.findMany({
      where: { orgId: scope },
      include: { driver: true },
    });

    if (vehicles.length === 0) {
      return NextResponse.json({ error: "No vehicles found for org" }, { status: 404 });
    }

    // 2. Shape into engine input
    const inputs: VehicleInput[] = vehicles.map(v => ({
      id: v.id,
      orgId: v.orgId,
      unit: v.unit,
      make: v.make,
      model: v.model,
      year: v.year,
      type: v.type,
      mileage: v.mileage,
      engineHours: v.engineHours,
      fuelEfficiency: v.fuelEfficiency,
      lastServiceDate: v.lastServiceDate,
      nextServiceMiles: v.nextServiceMiles,
      dtcCodes: v.dtcCodes,
      monthlyFuelCost: v.monthlyFuelCost,
      yearlyMaintCost: v.yearlyMaintCost,
      driver: v.driver
        ? {
            idleHoursMonth: v.driver.idleHoursMonth,
            hardBrakingMonth: v.driver.hardBrakingMonth,
            speedViolationsMonth: v.driver.speedViolationsMonth,
            fuelWastedIdleGallons: v.driver.fuelWastedIdleGallons,
          }
        : null,
    }));

    // 3. Run prediction engine
    const predictions = runFleetPredictions(inputs);

    // 4. Run health score engine + update vehicles
    const healthUpdates = inputs.map(v => computeHealthScore(v));
    await Promise.all(
      healthUpdates.map(h =>
        prisma.vehicle.update({
          where: { id: h.vehicleId },
          data: { healthScore: h.score },
        })
      )
    );

    // 5. Replace all predictions for this org
    await prisma.maintenancePrediction.deleteMany({ where: { orgId: scope } });
    await prisma.maintenancePrediction.createMany({
      data: predictions.map(p => ({
        orgId: p.orgId,
        vehicleId: p.vehicleId,
        component: p.component,
        category: p.category,
        probability: p.probability,
        severity: p.severity,
        dtcCode: p.dtcCode ?? null,
        estimatedFailureDate: p.estimatedFailureDate,
        costIfActNow: p.costIfActNow,
        costIfBreakdown: p.costIfBreakdown,
        recommendedDate: p.recommendedDate,
        daysUntilRecommended: p.daysUntilRecommended,
        description: p.description,
        mileageAtPrediction: p.mileageAtPrediction,
      })),
    });

    // 6. Detect fuel anomalies + replace
    const anomalies = detectFuelAnomalies(inputs, scope);
    await prisma.fuelAnomaly.deleteMany({ where: { orgId: scope } });
    if (anomalies.length > 0) {
      await prisma.fuelAnomaly.createMany({
        data: anomalies.map(a => ({
          orgId: a.orgId,
          vehicleId: a.vehicleId,
          type: a.type,
          date: a.date,
          liters: a.liters,
          expected: a.expected,
          variance: a.variance,
          location: a.location,
          flaggedBy: a.flaggedBy,
          estimatedLoss: a.estimatedLoss,
          status: a.status,
        })),
      });
    }

    // 7. Run backtest
    const backtest = runBacktest(inputs);

    return NextResponse.json({
      success: true,
      summary: {
        vehiclesProcessed: vehicles.length,
        predictionsGenerated: predictions.length,
        anomaliesDetected: anomalies.length,
        healthScoresUpdated: healthUpdates.length,
        criticalPredictions: predictions.filter(p => p.severity === "critical").length,
        totalCostAtRisk: predictions.reduce((s, p) => s + p.costIfBreakdown, 0),
        totalCostIfActNow: predictions.reduce((s, p) => s + p.costIfActNow, 0),
      },
      backtest,
    });
  } catch (e) {
    console.error("Compute engine error:", e);
    return NextResponse.json({ error: "Engine error" }, { status: 500 });
  }
}

// Also expose GET for quick status check
export async function GET() {
  return NextResponse.json({
    status: "ready",
    engine: "FleetSense Prediction Engine v1.0",
    rules: 9,
    sources: ["FMCSA", "ATA", "OEM", "TMC", "CARB", "DOE"],
  });
}
