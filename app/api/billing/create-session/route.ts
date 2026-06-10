import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";

export const dynamic = "force-dynamic";
import { stripe, PLANS } from "@/lib/stripe";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const { orgId } = await auth();
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { plan = "monthly" } = await req.json();
  const price = plan === "annual" ? PLANS.annual : PLANS.monthly;

  if (!price.priceId) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  try {
    // Get or create Stripe customer
    let customerId: string | undefined;
    if (orgId) {
      const org = await prisma.organization.findUnique({ where: { id: orgId } });
      customerId = org?.stripeCustomerId ?? undefined;
    }

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.emailAddresses[0]?.emailAddress,
        name: user.fullName ?? undefined,
        metadata: { orgId: orgId ?? "", userId: user.id },
      });
      customerId = customer.id;
      if (orgId) {
        await prisma.organization.upsert({
          where: { id: orgId },
          update: { stripeCustomerId: customer.id },
          create: { id: orgId, name: orgId, stripeCustomerId: customer.id },
        });
      }
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: price.priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?canceled=true`,
      subscription_data: {
        metadata: { orgId: orgId ?? "", userId: user.id },
        trial_period_days: 14,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("Stripe error:", e);
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }
}
