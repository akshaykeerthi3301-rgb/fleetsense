import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { prisma } from "@/lib/db";

const ADMIN_EMAILS = ["akshaykeerthi3301@gmail.com"];

async function grantAdminIfEligible(userId: string, email: string) {
  if (!ADMIN_EMAILS.includes(email.toLowerCase())) return;
  try {
    await fetch(`https://api.clerk.com/v1/users/${userId}/metadata`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${process.env.CLERK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ public_metadata: { role: "admin", adminGrantedAt: new Date().toISOString() } }),
    });
  } catch (e) {
    console.error("Admin grant failed:", e);
  }
}

// Clerk webhook — fires when an organization is created
// so we auto-create the org record and seed demo data
export async function POST(req: Request) {
  const secret =
    process.env.CLERK_WEBHOOK_SECRET ?? process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!secret) {
    console.error("Clerk webhook: CLERK_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const body = await req.text();
  let payload: { type: string; data: any };
  try {
    payload = new Webhook(secret).verify(body, {
      "svix-id": req.headers.get("svix-id") ?? "",
      "svix-timestamp": req.headers.get("svix-timestamp") ?? "",
      "svix-signature": req.headers.get("svix-signature") ?? "",
    }) as { type: string; data: any };
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const { type, data } = payload;

  // Auto-grant admin on sign-up or email change — only for verified emails,
  // so a sign-up merely claiming an admin address can't trigger the grant
  if (type === "user.created" || type === "user.updated") {
    const verifiedAdminEmail = (data.email_addresses ?? []).find(
      (e: any) =>
        e.verification?.status === "verified" &&
        ADMIN_EMAILS.includes(e.email_address?.toLowerCase())
    );
    if (verifiedAdminEmail) {
      await grantAdminIfEligible(data.id, verifiedAdminEmail.email_address);
    }
  }

  if (type === "organization.created") {
    const orgId: string = data.id;
    const name: string = data.name;

    try {
      // Create the org record
      await prisma.organization.upsert({
        where: { id: orgId },
        update: { name },
        create: {
          id: orgId,
          name,
          subscriptionStatus: "trialing",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      // Copy demo data from org_demo into the new org
      const [vehicles, drivers] = await Promise.all([
        prisma.vehicle.findMany({ where: { orgId: "org_demo" } }),
        prisma.driver.findMany({ where: { orgId: "org_demo" } }),
      ]);

      // Create drivers first (without vehicle assignments to avoid FK issues)
      const driverMap = new Map<string, string>();
      for (const d of drivers) {
        const { id, orgId: _o, createdAt: _c, updatedAt: _u, ...rest } = d;
        const nd = await prisma.driver.create({ data: { ...rest, orgId } });
        driverMap.set(id, nd.id);
      }

      // Create vehicles with remapped driver IDs
      const vehicleMap = new Map<string, string>();
      for (const v of vehicles) {
        const { id, orgId: _o, createdAt: _c, updatedAt: _u, assignedDriverId, ...rest } = v;
        const nv = await prisma.vehicle.create({
          data: {
            ...rest,
            orgId,
            assignedDriverId: assignedDriverId ? driverMap.get(assignedDriverId) : null,
          },
        });
        vehicleMap.set(id, nv.id);
      }

      // Copy maintenance predictions
      const preds = await prisma.maintenancePrediction.findMany({ where: { orgId: "org_demo" } });
      for (const p of preds) {
        const { id: _id, orgId: _o, createdAt: _c, vehicleId, ...rest } = p;
        const nVehicleId = vehicleMap.get(vehicleId);
        if (nVehicleId) {
          await prisma.maintenancePrediction.create({ data: { ...rest, orgId, vehicleId: nVehicleId } });
        }
      }

      // Copy alerts
      const alerts = await prisma.fleetAlert.findMany({ where: { orgId: "org_demo" } });
      for (const a of alerts) {
        const { id: _id, orgId: _o, createdAt: _c, vehicleId, driverId, ...rest } = a;
        await prisma.fleetAlert.create({
          data: {
            ...rest,
            orgId,
            vehicleId: vehicleId ? vehicleMap.get(vehicleId) : null,
            driverId: driverId ? driverMap.get(driverId) : null,
          },
        });
      }

      // Copy fuel stats and cost-per-mile
      const [fuelStats, cpm] = await Promise.all([
        prisma.dailyFuelStat.findMany({ where: { orgId: "org_demo" } }),
        prisma.costPerMile.findMany({ where: { orgId: "org_demo" } }),
      ]);
      for (const fs of fuelStats) {
        const { id: _id, orgId: _o, ...rest } = fs;
        await prisma.dailyFuelStat.create({ data: { ...rest, orgId } });
      }
      for (const c of cpm) {
        const { id: _id, orgId: _o, ...rest } = c;
        await prisma.costPerMile.create({ data: { ...rest, orgId } });
      }

    } catch (e) {
      console.error("Clerk webhook error:", e);
    }
  }

  return NextResponse.json({ received: true });
}
