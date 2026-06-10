/**
 * Vehicle Health Score Calculator
 *
 * Produces a 0–100 score from raw vehicle telemetry.
 * Each deduction is linked to an industry source.
 *
 * Methodology:
 * Start at 100. Apply deductions for each risk factor.
 * Score is additive — multiple issues compound correctly.
 * Clamp final score to [0, 100].
 */

import type { VehicleInput, HealthScoreOutput } from "./types";

const today = new Date();

function daysSince(dateStr: string): number {
  const d = new Date(dateStr);
  return Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
}

// DTC severity weights — Source: SAE J1939 / CARB OBD study
const DTC_WEIGHTS: Record<string, number> = {
  "P0016": 22, "P0087": 20, "P0300": 18, "P0420": 14, "P0401": 10,
  "P0700": 18, "P0741": 16, "C0031": 22, "C0034": 22, "U0100": 12,
  "P0191": 17,
};
const DTC_DEFAULT_WEIGHT = 8;

export function computeHealthScore(v: VehicleInput): HealthScoreOutput {
  let score = 100;
  const deductions: { reason: string; points: number }[] = [];

  const deduct = (reason: string, points: number) => {
    const p = Math.max(0, Math.round(points));
    if (p === 0) return;
    score -= p;
    deductions.push({ reason, points: p });
  };

  // ── Active DTC Codes [SAE J1939 / CARB]
  for (const code of v.dtcCodes) {
    const weight = DTC_WEIGHTS[code] ?? DTC_DEFAULT_WEIGHT;
    deduct(`Active DTC ${code}`, weight);
  }

  // ── Service Overdue [OEM maintenance schedules]
  const daysSinceService = daysSince(v.lastServiceDate);
  if (daysSinceService > 365) {
    deduct("Service overdue >1 year", 20);
  } else if (daysSinceService > 180) {
    deduct("Service overdue >6 months", 12);
  } else if (daysSinceService > 90) {
    deduct("Service approaching (>90 days)", 5);
  }

  // ── Next Service Miles [OEM]
  if (v.nextServiceMiles <= 0) {
    deduct("Mileage service interval exceeded", 15);
  } else if (v.nextServiceMiles < 1000) {
    deduct("Mileage service due within 1,000 miles", 8);
  } else if (v.nextServiceMiles < 3000) {
    deduct("Mileage service due within 3,000 miles", 3);
  }

  // ── Vehicle Age [ATA lifecycle data]
  const age = today.getFullYear() - v.year;
  if (age > 12) deduct("Vehicle age >12 years", 12);
  else if (age > 8) deduct("Vehicle age >8 years", 6);
  else if (age > 6) deduct("Vehicle age >6 years", 2);

  // ── High Mileage [ATA / FMCSA]
  if (v.mileage > 400000) deduct("Mileage >400k (heavy wear threshold)", 14);
  else if (v.mileage > 250000) deduct("Mileage >250k", 8);
  else if (v.mileage > 150000) deduct("Mileage >150k", 4);

  // ── Fuel Efficiency [TMC RP-1108A]
  const baselines: Record<string, number> = {
    semi: 6.5, box: 9.0, van: 14.0, pickup: 16.0, flatbed: 7.5,
  };
  const baseline = baselines[v.type] ?? 9.0;
  const dropPct = (baseline - v.fuelEfficiency) / baseline;
  if (dropPct > 0.20) deduct(`Fuel efficiency ${Math.round(dropPct * 100)}% below class baseline`, 12);
  else if (dropPct > 0.12) deduct(`Fuel efficiency ${Math.round(dropPct * 100)}% below class baseline`, 6);
  else if (dropPct > 0.08) deduct(`Fuel efficiency slightly below baseline`, 2);

  // ── Driver Behavior [FMCSA]
  if (v.driver) {
    const { hardBrakingMonth, idleHoursMonth, speedViolationsMonth } = v.driver;
    if (hardBrakingMonth > 20) deduct(`Hard braking ${hardBrakingMonth} events (safe: <12)`, 8);
    else if (hardBrakingMonth > 12) deduct(`Hard braking above threshold (${hardBrakingMonth} events)`, 4);

    if (idleHoursMonth > 10) deduct(`Idle hours ${idleHoursMonth}h/month (ATA threshold: 6h)`, 6);
    else if (idleHoursMonth > 6) deduct(`Idle hours above threshold`, 3);

    if (speedViolationsMonth > 10) deduct(`Speed violations: ${speedViolationsMonth} (FMCSA safety risk)`, 6);
    else if (speedViolationsMonth > 5) deduct(`Speed violations: ${speedViolationsMonth}`, 3);
  }

  // ── Engine Hours [OEM heavy truck specs]
  if (v.engineHours > 15000) deduct("Engine hours >15,000 (major service zone)", 10);
  else if (v.engineHours > 10000) deduct("Engine hours >10,000", 5);

  return {
    vehicleId: v.id,
    score: Math.max(0, Math.min(100, Math.round(score))),
    deductions,
  };
}
