import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "FleetSense — Predictive Fleet Intelligence",
  description: "AI-powered fleet cost optimization and predictive maintenance for mid-market fleets",
};

// Only mount ClerkProvider when Clerk is actually configured. On the demo/pilot
// deployment (no Clerk keys) ClerkProvider would throw "Missing publishableKey"
// and 500 the whole app, so we render children directly instead.
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-gray-50">
        {clerkConfigured ? <ClerkProvider>{children}</ClerkProvider> : children}
      </body>
    </html>
  );
}
