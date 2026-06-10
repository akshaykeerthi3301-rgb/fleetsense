import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";
import { runBacktest } from "@/lib/engine/backtest";
import type { VehicleInput } from "@/lib/engine/types";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";

  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { orgId: scope },
      include: { driver: true },
    });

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
      driver: v.driver ? {
        idleHoursMonth: v.driver.idleHoursMonth,
        hardBrakingMonth: v.driver.hardBrakingMonth,
        speedViolationsMonth: v.driver.speedViolationsMonth,
        fuelWastedIdleGallons: v.driver.fuelWastedIdleGallons,
      } : null,
    }));

    const result = runBacktest(inputs);
    return NextResponse.json(result);
  } catch (e) {
    console.error("Backtest error:", e);
    return NextResponse.json({ error: "Backtest failed" }, { status: 500 });
  }
}
