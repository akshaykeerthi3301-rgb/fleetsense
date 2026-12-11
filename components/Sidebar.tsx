"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser, UserButton } from "@clerk/nextjs";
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

const ADMIN_EMAILS = ["akshaykeerthi3301@gmail.com"];

// Inlined at build time. False on the demo/pilot deployment (no Clerk keys),
// where Clerk hooks would throw because there is no ClerkProvider.
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

function AdminBadge() {
  return (
    <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
      ADMIN
    </span>
  );
}

// Clerk-aware user row — only rendered when ClerkProvider is mounted.
function ClerkUserRow() {
  const { user } = useUser();

  const isAdmin = !user
    ? true
    : ADMIN_EMAILS.includes(user.primaryEmailAddress?.emailAddress ?? "")
      || user.publicMetadata?.role === "admin";
  const displayName = user?.fullName ?? user?.firstName ?? "Fleet Admin";
  const displayRole = user?.organizationMemberships?.[0]?.organization?.name ?? "Personal Fleet";

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg mt-1">
      {user ? (
        <UserButton
          appearance={{
            elements: {
              avatarBox: "w-7 h-7",
              userButtonTrigger: "focus:shadow-none",
            },
          }}
        />
      ) : (
        <div className="w-7 h-7 rounded-full bg-emerald-700 flex items-center justify-center text-emerald-200 text-xs font-bold">
          A
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-slate-300 text-xs font-medium truncate">{displayName}</p>
          {isAdmin && <AdminBadge />}
        </div>
        <p className="text-slate-500 text-[10px] truncate">{displayRole}</p>
      </div>
    </div>
  );
}

// Plain user row — used on deployments without Clerk (demo/pilot, localhost).
function PlainUserRow() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg mt-1">
      <div className="w-7 h-7 rounded-full bg-emerald-700 flex items-center justify-center text-emerald-200 text-xs font-bold">
        A
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-slate-300 text-xs font-medium truncate">Fleet Admin</p>
          <AdminBadge />
        </div>
        <p className="text-slate-500 text-[10px] truncate">Personal Fleet</p>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const path = usePathname();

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

        {clerkConfigured ? <ClerkUserRow /> : <PlainUserRow />}
      </div>
    </aside>
  );
}
