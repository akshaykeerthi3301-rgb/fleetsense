import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

interface NHTSARecall {
  NHTSACampaignNumber: string;
  Component: string;
  Summary: string;
  Consequence: string;
  Remedy: string;
  ReportReceivedDate: string;
}

async function fetchRecalls(make: string, model: string, year: number): Promise<NHTSARecall[]> {
  try {
    const url =
      `https://api.nhtsa.gov/recalls/recallsByVehicle` +
      `?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&modelYear=${year}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results ?? [];
  } catch {
    return [];
  }
}

export async function GET() {
  return NextResponse.json({ message: "Use POST to trigger an NHTSA recall sync." });
}

export async function POST() {
  const { orgId } = await auth();
  const scope = orgId ?? "org_demo";

  try {
    const vehicles = await prisma.vehicle.findMany({ where: { orgId: scope } });

    let created = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const v of vehicles) {
      try {
        const recalls = await fetchRecalls(v.make, v.model, v.year);

        for (const recall of recalls) {
          // De-dup: skip if campaign # already stored in notes
          const existing = await prisma.complianceItem.findFirst({
            where: { orgId: scope, notes: { contains: recall.NHTSACampaignNumber } },
          });
          if (existing) { skipped++; continue; }

          // NHTSA date format: "12/15/2023 12:00:00 AM" or ISO
          let dueDate: string;
          try {
            const issued = new Date(recall.ReportReceivedDate);
            issued.setDate(issued.getDate() + 90); // 90-day remedy window
            dueDate = issued.toISOString().split("T")[0];
          } catch {
            dueDate = new Date(Date.now() + 90 * 86_400_000).toISOString().split("T")[0];
          }

          const now = new Date();
          const due = new Date(dueDate);
          const status: "overdue" | "due_soon" =
            due < now ? "overdue" : "due_soon";

          const summary = recall.Summary?.slice(0, 250) ?? "";
          const notes =
            `Campaign ${recall.NHTSACampaignNumber}` +
            (summary ? ` — ${summary}` : "");

          await prisma.complianceItem.create({
            data: {
              orgId: scope,
              category: "Safety Recall",
              item: `NHTSA Recall: ${recall.Component}`,
              vehicleUnit: v.unit,
              dueDate,
              status,
              priority: "high",
              notes,
            },
          });
          created++;
        }
      } catch (err) {
        errors.push(`${v.unit}: ${String(err)}`);
      }
    }

    return NextResponse.json({
      ok: true,
      vehicles: vehicles.length,
      created,
      skipped,
      errors: errors.slice(0, 5),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
