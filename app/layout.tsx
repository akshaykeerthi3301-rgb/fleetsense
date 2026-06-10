import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "FleetSense — Predictive Fleet Intelligence",
  description: "AI-powered fleet cost optimization and predictive maintenance for mid-market fleets",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-gray-50">
        <ClerkProvider>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
