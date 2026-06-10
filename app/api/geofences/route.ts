import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const fences = await prisma.geofence.findMany({
      where: { orgId: scope },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(fences);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const body = await req.json();
    const fence = await prisma.geofence.create({
      data: {
        orgId:       scope,
        name:        body.name,
        lat:         body.lat,
        lng:         body.lng,
        radiusMiles: body.radiusMiles ?? 0.5,
        active:      true,
      },
    });
    return NextResponse.json(fence, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    await prisma.geofence.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
