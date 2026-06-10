import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const drivers = await prisma.driver.findMany({
      where: { orgId: scope },
      include: { vehicle: { select: { unit: true, id: true } } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(drivers);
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
      name, phone = "", licenseClass = "A", licenseExpiry,
      status = "active", safetyScore = 100,
      milesDrivenMonth = 0, idleHoursMonth = 0,
      hardBrakingMonth = 0, speedViolationsMonth = 0,
      fuelWastedIdleGallons = 0, hireDate,
      coachingFlag = false, vehicleId = null,
    } = body;

    if (!name) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }

    const today = new Date().toISOString().split("T")[0];

    const driver = await prisma.driver.create({
      data: {
        orgId: scope,
        name,
        phone,
        licenseClass,
        licenseExpiry: licenseExpiry ?? today,
        status,
        safetyScore: Number(safetyScore),
        milesDrivenMonth: Number(milesDrivenMonth),
        idleHoursMonth: Number(idleHoursMonth),
        hardBrakingMonth: Number(hardBrakingMonth),
        speedViolationsMonth: Number(speedViolationsMonth),
        fuelWastedIdleGallons: Number(fuelWastedIdleGallons),
        hireDate: hireDate ?? today,
        coachingFlag: Boolean(coachingFlag),
        ...(vehicleId ? { vehicle: { connect: { id: vehicleId } } } : {}),
      },
    });

    return NextResponse.json(driver, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
