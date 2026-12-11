import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Zap, CheckCircle } from "lucide-react";

// No Clerk on the demo/pilot deployment — there is nothing to sign up for.
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

const perks = [
  "45-vehicle demo fleet pre-loaded",
  "AI maintenance predictions live",
  "14-day free trial, no credit card",
];

export default function SignUpPage() {
  if (!clerkConfigured) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />

      <div className="relative z-10 w-full max-w-4xl flex gap-12 items-center">
        {/* Left: value prop */}
        <div className="hidden lg:flex flex-col flex-1">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">FleetSense</span>
          </div>
          <h2 className="text-3xl font-bold text-white leading-tight mb-4">
            Stop reacting to<br />
            <span className="text-emerald-400">breakdowns.</span>
          </h2>
          <p className="text-slate-400 text-base mb-8 leading-relaxed">
            FleetSense predicts failures before they happen, cuts fuel waste,
            and keeps your fleet DOT-compliant automatically.
          </p>
          <div className="space-y-3">
            {perks.map(p => (
              <div key={p} className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                <span className="text-slate-300 text-sm">{p}</span>
              </div>
            ))}
          </div>
          <div className="mt-10 p-4 bg-slate-800/50 rounded-xl border border-slate-700">
            <p className="text-slate-300 text-sm italic leading-relaxed">
              &ldquo;FleetSense predicted our transmission failure 3 weeks early.
              Saved us an $18,000 breakdown on I-35.&rdquo;
            </p>
            <p className="text-slate-500 text-xs mt-2">— Operations Manager, Regional Freight Co.</p>
          </div>
        </div>

        {/* Right: sign up form */}
        <div className="w-full max-w-md">
          <div className="flex items-center justify-center gap-3 mb-6 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-xl tracking-tight">FleetSense</span>
          </div>

          <SignUp
            appearance={{
              elements: {
                rootBox: "w-full",
                card: "bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl",
                headerTitle: "text-white text-xl font-bold",
                headerSubtitle: "text-slate-400",
                socialButtonsBlockButton: "bg-slate-800 border border-slate-700 text-white hover:bg-slate-700",
                socialButtonsBlockButtonText: "text-slate-200 font-medium",
                dividerLine: "bg-slate-700",
                dividerText: "text-slate-500",
                formFieldLabel: "text-slate-300 text-sm font-medium",
                formFieldInput: "bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500 rounded-lg",
                formButtonPrimary: "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors",
                footerActionLink: "text-emerald-400 hover:text-emerald-300",
              },
            }}
            forceRedirectUrl="/dashboard"
            signInUrl="/sign-in"
          />
        </div>
      </div>
    </div>
  );
}
