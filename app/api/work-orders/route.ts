import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const orders = await prisma.workOrder.findMany({
      where: { orgId: scope },
      include: { vehicle: { select: { unit: true, make: true, model: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(orders);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const body = await req.json();
    const order = await prisma.workOrder.create({
      data: {
        orgId: scope,
        vehicleId:     body.vehicleId,
        component:     body.component,
        shop:          body.shop || "Unassigned",
        priority:      body.priority,
        scheduledDate: body.scheduledDate || new Date().toISOString().split("T")[0],
        notes:         body.notes ?? null,
        predictionId:  body.predictionId ?? null,
        status:        "open",
      },
    });
    return NextResponse.json(order, { status: 201 });
  } catch (e) {
    console.error("Work order create error:", e);
    return NextResponse.json({ error: "Failed to create work order" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status } = await req.json();
    const order = await prisma.workOrder.update({
      where: { id },
      data: { status, updatedAt: new Date() },
    });
    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
