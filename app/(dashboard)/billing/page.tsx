"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, Zap, Truck, Wrench, BarChart3, Shield, Bell, Users, CreditCard, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: Truck,    text: "Unlimited vehicles & drivers"           },
  { icon: Wrench,   text: "AI predictive maintenance engine"        },
  { icon: BarChart3,text: "Fuel anomaly detection & reporting"      },
  { icon: Shield,   text: "DOT compliance tracking & alerts"        },
  { icon: Bell,     text: "Real-time alerts (SMS, email, Slack)"    },
  { icon: Users,    text: "Multi-seat team access"                  },
];

const TESTIMONIALS = [
  { quote: "Saved us from a $18K roadside breakdown on I-35. Paid for 5 years of FleetSense.", name: "Operations Manager", co: "Regional Freight Co." },
  { quote: "Fuel costs dropped 12% in the first month. The idle-time alerts alone were worth it.", name: "Fleet Director", co: "Southwest Distribution" },
];

export default function BillingPage() {
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();
  const params = useSearchParams();

  const success = params.get("success");
  const canceled = params.get("canceled");

  async function subscribe(plan: "monthly" | "annual") {
    setLoading(plan);
    try {
      const res = await fetch("/api/billing/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      if (url) window.location.href = url;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      alert(msg);
    } finally {
      setLoading(null);
    }
  }

  async function openPortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const { url, error } = await res.json();
      if (error) throw new Error(error);
      if (url) window.location.href = url;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      alert(msg);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">

      {/* Success / Cancel banners */}
      {success && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">Subscription active!</p>
            <p className="text-xs text-emerald-600 mt-0.5">Your 14-day free trial has started. No charge until trial ends.</p>
          </div>
          <button onClick={() => router.replace("/billing")} className="ml-auto text-xs text-emerald-600 hover:underline">Dismiss</button>
        </div>
      )}
      {canceled && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          Checkout canceled — your subscription has not changed.
        </div>
      )}

      {/* Hero */}
      <div className="bg-slate-900 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-emerald-400" />
          <span className="text-emerald-400 text-xs font-semibold uppercase tracking-wider">FleetSense Pro</span>
        </div>
        <h1 className="text-2xl font-bold mb-1">One plan. Everything included.</h1>
        <p className="text-slate-400 text-sm">Predictive maintenance, fuel intelligence, compliance, driver coaching — all in one platform.</p>
      </div>

      {/* Pricing Toggle + Card */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Billing toggle */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">Choose billing cycle</p>
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            {(["monthly", "annual"] as const).map(b => (
              <button key={b} onClick={() => setBilling(b)}
                className={cn("px-3 py-1.5 text-xs font-medium rounded-md transition-all capitalize",
                  billing === b ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"
                )}>
                {b}
                {b === "annual" && <span className="ml-1.5 text-emerald-600 font-semibold">Save 30%</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-end gap-2 mb-1">
            <span className="text-4xl font-bold text-gray-900">
              {billing === "monthly" ? "$299" : "$208"}
            </span>
            <span className="text-gray-500 text-sm mb-1">/ month</span>
            {billing === "annual" && (
              <span className="mb-1 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                Billed $2,499/year
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mb-5">14-day free trial · No credit card required to start</p>

          {/* Features grid */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            {FEATURES.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                  <Icon className="w-3 h-3 text-emerald-600" />
                </div>
                <span className="text-xs text-gray-700">{text}</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => subscribe(billing)}
            disabled={!!loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading === billing ? (
              <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Redirecting to checkout...</>
            ) : (
              <><CreditCard className="w-4 h-4" /> Start Free Trial</>
            )}
          </button>

          <p className="text-center text-xs text-gray-400 mt-3">
            Powered by Stripe · Cancel anytime · SOC 2 compliant
          </p>
        </div>
      </div>

      {/* Manage existing subscription */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">Manage your subscription</p>
          <p className="text-xs text-gray-500 mt-0.5">Update payment method, view invoices, or cancel via the billing portal.</p>
        </div>
        <button
          onClick={openPortal}
          disabled={!!loading}
          className="flex items-center gap-1.5 text-xs font-medium px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-60 shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {loading === "portal" ? "Opening..." : "Billing Portal"}
        </button>
      </div>

      {/* Testimonials */}
      <div className="grid grid-cols-2 gap-4">
        {TESTIMONIALS.map(t => (
          <div key={t.name} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-700 italic leading-relaxed mb-3">&ldquo;{t.quote}&rdquo;</p>
            <p className="text-xs font-semibold text-gray-800">{t.name}</p>
            <p className="text-[10px] text-gray-400">{t.co}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
