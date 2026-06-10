import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";
  try {
    const [anomalies, daily] = await Promise.all([
      prisma.fuelAnomaly.findMany({
        where: { orgId: scope },
        include: { vehicle: { select: { unit: true } } },
        orderBy: { date: "desc" },
      }),
      prisma.dailyFuelStat.findMany({
        where: { orgId: scope },
        orderBy: { date: "asc" },
      }),
    ]);
    return NextResponse.json({ anomalies, daily });
  } catch {
    return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
  }
}
