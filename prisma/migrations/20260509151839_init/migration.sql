-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "vin" TEXT NOT NULL,
    "plate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "mileage" INTEGER NOT NULL,
    "engineHours" INTEGER NOT NULL,
    "healthScore" INTEGER NOT NULL,
    "fuelEfficiency" DOUBLE PRECISION NOT NULL,
    "lastServiceDate" TEXT NOT NULL,
    "nextServiceMiles" INTEGER NOT NULL,
    "dtcCodes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "monthlyFuelCost" INTEGER NOT NULL,
    "yearlyMaintCost" INTEGER NOT NULL,
    "insuranceRiskFactor" DOUBLE PRECISION NOT NULL,
    "locationCity" TEXT NOT NULL,
    "locationX" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "locationY" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "assignedDriverId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseClass" TEXT NOT NULL,
    "licenseExpiry" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "safetyScore" INTEGER NOT NULL,
    "milesDrivenMonth" INTEGER NOT NULL,
    "idleHoursMonth" DOUBLE PRECISION NOT NULL,
    "hardBrakingMonth" INTEGER NOT NULL,
    "speedViolationsMonth" INTEGER NOT NULL,
    "fuelWastedIdleGallons" DOUBLE PRECISION NOT NULL,
    "hireDate" TEXT NOT NULL,
    "coachingFlag" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Driver_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaintenancePrediction" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "component" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "probability" INTEGER NOT NULL,
    "severity" TEXT NOT NULL,
    "dtcCode" TEXT,
    "estimatedFailureDate" TEXT NOT NULL,
    "costIfActNow" INTEGER NOT NULL,
    "costIfBreakdown" INTEGER NOT NULL,
    "recommendedDate" TEXT NOT NULL,
    "daysUntilRecommended" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "mileageAtPrediction" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaintenancePrediction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuelAnomaly" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "liters" DOUBLE PRECISION NOT NULL,
    "expected" DOUBLE PRECISION NOT NULL,
    "variance" DOUBLE PRECISION NOT NULL,
    "location" TEXT NOT NULL,
    "flaggedBy" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "estimatedLoss" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FuelAnomaly_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyFuelStat" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "gallons" DOUBLE PRECISION NOT NULL,
    "cost" INTEGER NOT NULL,
    "miles" INTEGER NOT NULL,

    CONSTRAINT "DailyFuelStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplianceItem" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "vehicleUnit" TEXT,
    "driverName" TEXT,
    "dueDate" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplianceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsuranceCarrier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "annualPremium" INTEGER NOT NULL,
    "deductible" INTEGER NOT NULL,
    "coverageLimit" INTEGER NOT NULL,
    "rating" TEXT NOT NULL,
    "renewal" TEXT NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "discount" TEXT,
    "notes" TEXT,

    CONSTRAINT "InsuranceCarrier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FleetAlert" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "vehicleId" TEXT,
    "driverId" TEXT,
    "acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "category" TEXT NOT NULL,
    "actionUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FleetAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CostPerMile" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "fuel" DOUBLE PRECISION NOT NULL,
    "maintenance" DOUBLE PRECISION NOT NULL,
    "insurance" DOUBLE PRECISION NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "CostPerMile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_unit_key" ON "Vehicle"("unit");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_vin_key" ON "Vehicle"("vin");

-- CreateIndex
CREATE UNIQUE INDEX "DailyFuelStat_date_key" ON "DailyFuelStat"("date");

-- CreateIndex
CREATE UNIQUE INDEX "CostPerMile_month_key" ON "CostPerMile"("month");

-- AddForeignKey
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_assignedDriverId_fkey" FOREIGN KEY ("assignedDriverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenancePrediction" ADD CONSTRAINT "MaintenancePrediction_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuelAnomaly" ADD CONSTRAINT "FuelAnomaly_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FleetAlert" ADD CONSTRAINT "FleetAlert_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FleetAlert" ADD CONSTRAINT "FleetAlert_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
