-- CreateTable: Organization
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subscriptionStatus" TEXT NOT NULL DEFAULT 'trialing',
    "stripeCustomerId" TEXT,
    "stripeSubId" TEXT,
    "planId" TEXT NOT NULL DEFAULT 'pro',
    "trialEndsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- Add orgId columns with defaults
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "Driver" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "MaintenancePrediction" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "FuelAnomaly" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "DailyFuelStat" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "ComplianceItem" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "InsuranceCarrier" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "FleetAlert" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';
ALTER TABLE "CostPerMile" ADD COLUMN IF NOT EXISTS "orgId" TEXT NOT NULL DEFAULT 'org_demo';

-- Drop old unique constraints
ALTER TABLE "DailyFuelStat" DROP CONSTRAINT IF EXISTS "DailyFuelStat_date_key";
ALTER TABLE "CostPerMile" DROP CONSTRAINT IF EXISTS "CostPerMile_month_key";

-- Remove old unique constraints on Vehicle/Driver
ALTER TABLE "Vehicle" DROP CONSTRAINT IF EXISTS "Vehicle_unit_key";
ALTER TABLE "Vehicle" DROP CONSTRAINT IF EXISTS "Vehicle_vin_key";

-- Add new compound unique constraints
ALTER TABLE "DailyFuelStat" ADD CONSTRAINT "DailyFuelStat_orgId_date_key" UNIQUE ("orgId", "date");
ALTER TABLE "CostPerMile" ADD CONSTRAINT "CostPerMile_orgId_month_key" UNIQUE ("orgId", "month");

-- Create indexes
CREATE INDEX IF NOT EXISTS "Vehicle_orgId_idx" ON "Vehicle"("orgId");
CREATE INDEX IF NOT EXISTS "Driver_orgId_idx" ON "Driver"("orgId");
CREATE INDEX IF NOT EXISTS "MaintenancePrediction_orgId_idx" ON "MaintenancePrediction"("orgId");
CREATE INDEX IF NOT EXISTS "FuelAnomaly_orgId_idx" ON "FuelAnomaly"("orgId");
CREATE INDEX IF NOT EXISTS "DailyFuelStat_orgId_idx" ON "DailyFuelStat"("orgId");
CREATE INDEX IF NOT EXISTS "ComplianceItem_orgId_idx" ON "ComplianceItem"("orgId");
CREATE INDEX IF NOT EXISTS "InsuranceCarrier_orgId_idx" ON "InsuranceCarrier"("orgId");
CREATE INDEX IF NOT EXISTS "FleetAlert_orgId_idx" ON "FleetAlert"("orgId");
CREATE INDEX IF NOT EXISTS "CostPerMile_orgId_idx" ON "CostPerMile"("orgId");
