import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const dvirs = await prisma.dvir.findMany({
      where: { orgId: scope },
      include: { vehicle: { select: { unit: true, make: true, model: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json(dvirs);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const body = await req.json();
    const dvir = await prisma.dvir.create({
      data: {
        orgId:     scope,
        vehicleId: body.vehicleId,
        driverId:  body.driverId ?? null,
        type:      body.type,
        date:      body.date || new Date().toISOString().split("T")[0],
        odometer:  body.odometer ?? null,
        defects:   body.defects ?? [],
        status:    body.defects?.length > 0 ? "unsatisfactory" : "satisfactory",
        signature: body.signature ?? null,
      },
    });
    // If defects found, create a fleet alert
    if (body.defects?.length > 0) {
      await prisma.fleetAlert.create({
        data: {
          orgId:     scope,
          type:      "maintenance",
          severity:  "high",
          title:     `DVIR Defect — ${body.vehicleUnit ?? "Vehicle"}`,
          message:   `${body.defects.length} defect(s) reported: ${body.defects.join(", ")}`,
          vehicleId: body.vehicleId,
          category:  "DVIR",
          acknowledged: false,
        },
      });
    }
    return NextResponse.json(dvir, { status: 201 });
  } catch (e) {
    console.error("DVIR create error:", e);
    return NextResponse.json({ error: "Failed to create DVIR" }, { status: 500 });
  }
}
