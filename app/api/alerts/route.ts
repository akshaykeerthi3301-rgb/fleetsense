import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const alerts = await prisma.fleetAlert.findMany({
      where: { orgId: scope },
      include: {
        vehicle: { select: { unit: true } },
        driver: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(alerts.map(a => ({
      ...a,
      timestamp: a.createdAt.toISOString(),
    })));
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, acknowledged } = await req.json();
    const alert = await prisma.fleetAlert.update({
      where: { id },
      data: { acknowledged },
    });
    return NextResponse.json(alert);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}
