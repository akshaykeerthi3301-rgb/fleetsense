import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const predictions = await prisma.maintenancePrediction.findMany({
      where: { orgId: scope },
      include: { vehicle: { select: { unit: true, make: true, model: true } } },
      orderBy: [{ severity: "asc" }, { daysUntilRecommended: "asc" }],
    });
    return NextResponse.json(predictions);
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}
