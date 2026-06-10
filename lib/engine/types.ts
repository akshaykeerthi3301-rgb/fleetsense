// Input data shape the prediction engine needs from the DB
export interface VehicleInput {
  id: string;
  orgId: string;
  unit: string;
  make: string;
  model: string;
  year: number;
  type: string;           // semi | box | van | pickup | flatbed
  mileage: number;        // total odometer miles
  engineHours: number;    // total engine hours
  fuelEfficiency: number; // current MPG
  lastServiceDate: string; // ISO date string
  nextServiceMiles: number;
  dtcCodes: string[];
  monthlyFuelCost: number;
  yearlyMaintCost: number;
  // From assigned driver (optional)
  driver?: {
    idleHoursMonth: number;
    hardBrakingMonth: number;
    speedViolationsMonth: number;
    fuelWastedIdleGallons: number;
  } | null;
}

export type Severity = "critical" | "high" | "medium" | "low";

export interface PredictionOutput {
  vehicleId: string;
  orgId: string;
  component: string;
  category: string;
  probability: number;       // 0–100
  severity: Severity;
  description: string;
  dtcCode?: string;
  estimatedFailureDate: string;
  costIfActNow: number;
  costIfBreakdown: number;
  recommendedDate: string;
  daysUntilRecommended: number;
  mileageAtPrediction: number;
  ruleId: string;            // for auditability
  source: string;            // industry citation
}

export interface HealthScoreOutput {
  vehicleId: string;
  score: number;             // 0–100
  deductions: { reason: string; points: number }[];
}

export interface FuelAnomalyOutput {
  vehicleId: string;
  orgId: string;
  type: string;
  date: string;
  liters: number;
  expected: number;
  variance: number;
  location: string;
  flaggedBy: string;
  estimatedLoss: number;
  status: string;
}
