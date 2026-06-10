import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder_not_configured", {
  apiVersion: "2026-04-22.dahlia",
});

export const PLANS = {
  monthly: {
    name: "FleetSense Pro",
    priceId: process.env.STRIPE_PRICE_MONTHLY ?? "",
    amount: 29900,     // $299/month
    interval: "month" as const,
  },
  annual: {
    name: "FleetSense Pro (Annual)",
    priceId: process.env.STRIPE_PRICE_ANNUAL ?? "",
    amount: 249900,    // $2,499/year (save ~2 months)
    interval: "year" as const,
  },
};
