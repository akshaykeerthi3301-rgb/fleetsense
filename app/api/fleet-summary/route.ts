import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";

  try {
    const [vehicles, drivers, activeAlerts, workOrders] = await Promise.all([
      prisma.vehicle.findMany({
        where: { orgId: scope },
        select: { status: true, healthScore: true, monthlyFuelCost: true, insuranceRiskFactor: true },
      }),
      prisma.driver.findMany({
        where: { orgId: scope },
        select: { coachingFlag: true },
      }),
      prisma.fleetAlert.count({ where: { orgId: scope, acknowledged: false } }),
      prisma.workOrder.findMany({
        where: { orgId: scope },
        include: { vehicle: { include: { predictions: { select: { costIfActNow: true, costIfBreakdown: true } } } } },
      }),
    ]);

    const n = vehicles.length;

    const activeVehicles     = vehicles.filter(v => v.status === "active").length;
    const avgHealthScore     = n > 0 ? Math.round(vehicles.reduce((s, v) => s + v.healthScore, 0) / n) : 0;
    const totalMonthlyFuelCost = vehicles.reduce((s, v) => s + v.monthlyFuelCost, 0);
    const coachingNeeded     = drivers.filter(d => d.coachingFlag).length;

    // Savings = sum of (costIfBreakdown - costIfActNow) for work orders created (proactive actions taken)
    const totalMonthlySavings = workOrders.reduce((sum, wo) => {
      const pred = wo.vehicle?.predictions?.[0];
      if (!pred) return sum;
      return sum + Math.max(0, pred.costIfBreakdown - pred.costIfActNow);
    }, 0);

    // Insurance score: inverse of avg risk factor (riskFactor 0-2 scale → score 0-100)
    const avgRisk = n > 0
      ? vehicles.reduce((s, v) => s + v.insuranceRiskFactor, 0) / n
      : 1;
    const insuranceScore = n > 0 ? Math.round(Math.max(0, Math.min(100, 100 - (avgRisk - 1) * 50))) : 0;

    return NextResponse.json({
      totalVehicles:        n,
      activeVehicles,
      avgHealthScore,
      totalMonthlyFuelCost,
      totalMonthlySavings,
      activeAlerts,
      insuranceScore,
      totalDrivers:         drivers.length,
      coachingNeeded,
    });
  } catch {
    // DB unavailable — return honest zeros, not fake data
    return NextResponse.json({
      totalVehicles: 0, activeVehicles: 0, avgHealthScore: 0,
      totalMonthlyFuelCost: 0, totalMonthlySavings: 0,
      activeAlerts: 0, insuranceScore: 0, totalDrivers: 0, coachingNeeded: 0,
    });
  }
}
