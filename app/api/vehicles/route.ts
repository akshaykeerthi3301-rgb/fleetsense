import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { orgId: scope },
      include: { driver: true },
      orderBy: { unit: "asc" },
    });
    return NextResponse.json(vehicles);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const body = await req.json();

    const {
      unit, make, model, year, type, vin, plate, status = "active",
      mileage = 0, engineHours = 0, healthScore = 100, fuelEfficiency = 6.5,
      lastServiceDate, nextServiceMiles, dtcCodes = [],
      monthlyFuelCost = 0, yearlyMaintCost = 0, insuranceRiskFactor = 1.0,
      locationCity = "", locationX = 30.2672, locationY = -97.7431,
      assignedDriverId = null,
    } = body;

    if (!unit || !make || !model || !year || !type || !vin) {
      return NextResponse.json(
        { error: "Required: unit, make, model, year, type, vin" },
        { status: 400 }
      );
    }

    // Check for duplicate VIN in this org
    const existing = await prisma.vehicle.findFirst({ where: { orgId: scope, vin: vin.toUpperCase() } });
    if (existing) {
      return NextResponse.json({ error: `VIN ${vin} already exists as unit ${existing.unit}` }, { status: 409 });
    }

    const today = new Date().toISOString().split("T")[0];

    const vehicle = await prisma.vehicle.create({
      data: {
        orgId: scope,
        unit,
        make,
        model,
        year: Number(year),
        type,
        vin: vin.toUpperCase(),
        plate: plate ?? "",
        status,
        mileage: Number(mileage),
        engineHours: Number(engineHours),
        healthScore: Number(healthScore),
        fuelEfficiency: Number(fuelEfficiency),
        lastServiceDate: lastServiceDate ?? today,
        nextServiceMiles: nextServiceMiles ?? Number(mileage) + 10000,
        dtcCodes,
        monthlyFuelCost: Number(monthlyFuelCost),
        yearlyMaintCost: Number(yearlyMaintCost),
        insuranceRiskFactor: Number(insuranceRiskFactor),
        locationCity,
        locationX: Number(locationX),
        locationY: Number(locationY),
        assignedDriverId,
      },
    });

    return NextResponse.json(vehicle, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
