import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Zap } from "lucide-react";

// No Clerk on the demo/pilot deployment — there is nothing to sign into.
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

export default function SignInPage() {
  if (!clerkConfigured) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-white font-bold text-xl tracking-tight">FleetSense</span>
            <p className="text-slate-400 text-xs">Predictive Fleet Intelligence</p>
          </div>
        </div>

        <SignIn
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
              formFieldInput: "bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500/20 rounded-lg",
              formButtonPrimary: "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors",
              footerActionLink: "text-emerald-400 hover:text-emerald-300",
              identityPreviewText: "text-slate-300",
              identityPreviewEditButton: "text-emerald-400",
            },
          }}
          forceRedirectUrl="/dashboard"
          signUpUrl="/sign-up"
        />
      </div>
    </div>
  );
}
