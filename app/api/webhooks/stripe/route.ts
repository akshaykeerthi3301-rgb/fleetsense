import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/db";
import type Stripe from "stripe";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = (await headers()).get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const sub = (event.data.object as Stripe.Subscription);

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const orgId = sub.metadata?.orgId;
      if (orgId) {
        await prisma.organization.upsert({
          where: { id: orgId },
          update: {
            subscriptionStatus: sub.status,
            stripeSubId: sub.id,
            planId: "pro",
          },
          create: {
            id: orgId,
            name: orgId,
            subscriptionStatus: sub.status,
            stripeSubId: sub.id,
          },
        });
      }
      break;
    }
    case "customer.subscription.deleted": {
      const orgId = sub.metadata?.orgId;
      if (orgId) {
        await prisma.organization.update({
          where: { id: orgId },
          data: { subscriptionStatus: "canceled" },
        });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
