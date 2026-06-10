export type VehicleStatus = "active" | "maintenance" | "idle" | "offline";
export type VehicleType = "semi" | "box" | "van" | "pickup" | "flatbed";
export type Severity = "low" | "medium" | "high" | "critical";
export type AlertType = "maintenance" | "fuel" | "compliance" | "driver" | "geofence";

export interface Vehicle {
  id: string;
  unit: string;
  make: string;
  model: string;
  year: number;
  type: VehicleType;
  vin: string;
  plate: string;
  status: VehicleStatus;
  mileage: number;
  engineHours: number;
  healthScore: number;
  fuelEfficiency: number;
  lastServiceDate: string;
  nextServiceMiles: number;
  dtcCodes: string[];
  assignedDriverId?: string | null;
  locationCity: string;
  locationX: number;
  locationY: number;
  monthlyFuelCost: number;
  yearlyMaintCost: number;
  insuranceRiskFactor: number;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseClass: string;
  licenseExpiry: string;
  status: string;
  vehicleId?: string | null;
  safetyScore: number;
  milesDrivenMonth: number;
  idleHoursMonth: number;
  hardBrakingMonth: number;
  speedViolationsMonth: number;
  fuelWastedIdleGallons: number;
  hireDate: string;
  coachingFlag: boolean;
}

export interface MaintenancePrediction {
  id: string;
  vehicleId: string;
  component: string;
  category: string;
  probability: number;
  severity: Severity;
  dtcCode?: string | null;
  estimatedFailureDate: string;
  costIfActNow: number;
  costIfBreakdown: number;
  recommendedDate: string;
  daysUntilRecommended: number;
  description: string;
  mileageAtPrediction: number;
}

export interface FuelAnomaly {
  id: string;
  vehicleId: string;
  type: string;
  date: string;
  liters: number;
  expected: number;
  variance: number;
  location: string;
  flaggedBy: string;
  status: string;
  estimatedLoss: number;
}

export interface FleetAlert {
  id: string;
  type: AlertType;
  severity: Severity;
  title: string;
  message: string;
  vehicleId?: string | null;
  driverId?: string | null;
  timestamp: string;
  acknowledged: boolean;
  category: string;
  actionUrl?: string | null;
}

export interface ComplianceItem {
  id: string;
  category: string;
  item: string;
  vehicleUnit?: string | null;
  driverName?: string | null;
  dueDate: string;
  status: "overdue" | "due_soon" | "compliant";
  priority: string;
  notes?: string | null;
}

export interface InsuranceCarrier {
  id: string;
  name: string;
  annualPremium: number;
  deductible: number;
  coverageLimit: number;
  rating: string;
  renewal: string;
  isCurrent: boolean;
  discount?: string | null;
  notes?: string | null;
}

export interface CostPerMile {
  month: string;
  fuel: number;
  maintenance: number;
  insurance: number;
  total: number;
}

export interface FleetSummary {
  totalVehicles: number;
  activeVehicles: number;
  avgHealthScore: number;
  totalMonthlyFuelCost: number;
  totalMonthlySavings: number;
  activeAlerts: number;
  insuranceScore: number;
  totalDrivers: number;
  coachingNeeded: number;
}

export interface DailyFuel {
  date: string;
  gallons: number;
  cost: number;
  miles: number;
}

// Vehicle extended with real lat/lng DB coordinates
export type VehicleWithCoords = Vehicle & { locationX: number; locationY: number };
