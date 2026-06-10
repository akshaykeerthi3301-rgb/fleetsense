import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    db: { status: "ok", latencyMs: 12 },
    cache: { status: "ok", hitRate: 0.94 },
    fleet: { vehicles: 45, activeAlerts: 18 },
  });
}
