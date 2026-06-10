-- WorkOrder table
CREATE TABLE IF NOT EXISTS "WorkOrder" (
  "id"            TEXT NOT NULL PRIMARY KEY,
  "orgId"         TEXT NOT NULL DEFAULT 'org_demo',
  "vehicleId"     TEXT NOT NULL,
  "component"     TEXT NOT NULL,
  "shop"          TEXT NOT NULL,
  "priority"      TEXT NOT NULL,
  "scheduledDate" TEXT NOT NULL,
  "notes"         TEXT,
  "status"        TEXT NOT NULL DEFAULT 'open',
  "predictionId"  TEXT,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id")
);
CREATE INDEX IF NOT EXISTS "WorkOrder_orgId_idx" ON "WorkOrder"("orgId");

-- Dvir table
CREATE TABLE IF NOT EXISTS "Dvir" (
  "id"         TEXT NOT NULL PRIMARY KEY,
  "orgId"      TEXT NOT NULL DEFAULT 'org_demo',
  "vehicleId"  TEXT NOT NULL,
  "driverId"   TEXT,
  "type"       TEXT NOT NULL,
  "date"       TEXT NOT NULL,
  "odometer"   INTEGER,
  "defects"    TEXT[] NOT NULL DEFAULT '{}',
  "status"     TEXT NOT NULL DEFAULT 'satisfactory',
  "signature"  TEXT,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id")
);
CREATE INDEX IF NOT EXISTS "Dvir_orgId_idx" ON "Dvir"("orgId");

-- HosRecord table
CREATE TABLE IF NOT EXISTS "HosRecord" (
  "id"         TEXT NOT NULL PRIMARY KEY,
  "orgId"      TEXT NOT NULL DEFAULT 'org_demo',
  "driverId"   TEXT NOT NULL,
  "date"       TEXT NOT NULL,
  "driving"    DOUBLE PRECISION NOT NULL DEFAULT 0,
  "onDuty"     DOUBLE PRECISION NOT NULL DEFAULT 0,
  "sleeper"    DOUBLE PRECISION NOT NULL DEFAULT 0,
  "offDuty"    DOUBLE PRECISION NOT NULL DEFAULT 0,
  "violations" TEXT[] NOT NULL DEFAULT '{}',
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("driverId") REFERENCES "Driver"("id"),
  UNIQUE ("driverId", "date")
);
CREATE INDEX IF NOT EXISTS "HosRecord_orgId_idx" ON "HosRecord"("orgId");

-- Geofence table
CREATE TABLE IF NOT EXISTS "Geofence" (
  "id"          TEXT NOT NULL PRIMARY KEY,
  "orgId"       TEXT NOT NULL DEFAULT 'org_demo',
  "name"        TEXT NOT NULL,
  "lat"         DOUBLE PRECISION NOT NULL,
  "lng"         DOUBLE PRECISION NOT NULL,
  "radiusMiles" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  "active"      BOOLEAN NOT NULL DEFAULT true,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "Geofence_orgId_idx" ON "Geofence"("orgId");
