"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser, UserButton, Show } from "@clerk/nextjs";
import {
  LayoutDashboard, Map, Truck, Wrench, Fuel, Users, FileCheck,
  Shield, Bell, BarChart3, Settings, Zap, CreditCard, ClipboardCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard",   label: "Dashboard",   icon: LayoutDashboard },
  { href: "/map",         label: "Live Map",     icon: Map             },
  { href: "/vehicles",    label: "Vehicles",     icon: Truck           },
  { href: "/maintenance", label: "Maintenance",  icon: Wrench          },
  { href: "/fuel",        label: "Fuel",         icon: Fuel            },
  { href: "/drivers",     label: "Drivers",      icon: Users           },
  { href: "/compliance",  label: "Compliance",   icon: FileCheck       },
  { href: "/dvir",        label: "DVIR",         icon: ClipboardCheck  },
  { href: "/insurance",   label: "Insurance",    icon: Shield          },
  { href: "/alerts",      label: "Alerts",       icon: Bell            },
  { href: "/reports",     label: "Reports",      icon: BarChart3       },
];

export default function Sidebar() {
  const path = usePathname();
  const { user } = useUser();

  const displayName = user?.fullName ?? user?.firstName ?? "Fleet Admin";
  const displayRole = user?.organizationMemberships?.[0]?.organization?.name ?? "Personal Fleet";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <aside className="w-64 bg-slate-900 flex flex-col h-full border-r border-slate-800 shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="text-white font-bold text-base tracking-tight">FleetSense</span>
            <p className="text-slate-500 text-[10px]">Predictive Intelligence</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <Link key={href} href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                active
                  ? "bg-emerald-600/20 text-emerald-400"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-slate-800 space-y-0.5">
        <Link href="/settings"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
            path === "/settings"
              ? "bg-emerald-600/20 text-emerald-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          )}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </Link>
        <Link href="/billing"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
            path === "/billing"
              ? "bg-emerald-600/20 text-emerald-400"
              : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          )}
        >
          <CreditCard className="w-4 h-4" />
          <span>Billing</span>
        </Link>

        {/* User row */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg mt-1">
          <Show when="signed-in">
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-7 h-7",
                  userButtonTrigger: "focus:shadow-none",
                },
              }}
            />
          </Show>
          <Show when="signed-out">
            <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-slate-400 text-xs font-bold">
              ?
            </div>
          </Show>
          <div className="flex-1 min-w-0">
            <p className="text-slate-300 text-xs font-medium truncate">{displayName}</p>
            <p className="text-slate-500 text-[10px] truncate">{displayRole}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
