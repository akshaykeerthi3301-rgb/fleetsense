"use client";

import { usePathname } from "next/navigation";
import { Bell, Search, RefreshCw } from "lucide-react";

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard":   { title: "Dashboard",           subtitle: "Fleet overview and KPIs"                     },
  "/map":         { title: "Live Fleet Map",       subtitle: "Real-time vehicle positions across Texas"    },
  "/vehicles":    { title: "Vehicle Fleet",        subtitle: "45 vehicles · health, status & assignments" },
  "/maintenance": { title: "Predictive Maintenance",subtitle: "AI-powered failure forecasting"            },
  "/fuel":        { title: "Fuel Intelligence",    subtitle: "Consumption, costs & anomaly detection"     },
  "/drivers":     { title: "Driver Management",    subtitle: "Safety scores, coaching & performance"      },
  "/compliance":  { title: "Compliance Center",    subtitle: "DOT, licensing & regulatory deadlines"      },
  "/insurance":   { title: "Insurance Optimizer",  subtitle: "Risk scoring & carrier comparisons"         },
  "/alerts":      { title: "Alert Center",         subtitle: "Real-time fleet notifications"              },
  "/reports":     { title: "Reports & ROI",        subtitle: "Savings attribution & cost analytics"       },
  "/driver":      { title: "Driver Portal",        subtitle: "Mobile-first driver interface"              },
  "/settings":    { title: "Settings",             subtitle: "Integrations, team & preferences"           },
  "/billing":     { title: "Billing & Subscription", subtitle: "Manage your FleetSense Pro plan"           },
};

export default function Header() {
  const path = usePathname();
  const base = "/" + path.split("/")[1];
  const meta = TITLES[base] ?? { title: "FleetSense", subtitle: "" };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 gap-4 shrink-0">
      <div className="flex-1">
        <h1 className="text-gray-900 font-semibold text-lg leading-none">{meta.title}</h1>
        {meta.subtitle && <p className="text-gray-500 text-xs mt-0.5">{meta.subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            className="pl-8 pr-3 py-1.5 text-sm bg-gray-100 border border-gray-200 rounded-lg w-44 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400"
          />
        </div>
        <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
        <button className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>
      </div>
    </header>
  );
}
