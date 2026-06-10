"use client";

import { useEffect, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Truck, AlertTriangle, DollarSign, Activity, TrendingUp, Wrench, Shield, Users, RefreshCw, PlusCircle } from "lucide-react";
import Link from "next/link";
import { fmt$, healthBg, healthColor, healthLabel, severityBg, severityDot } from "@/lib/utils";
import type { FleetSummary, FleetAlert, MaintenancePrediction, Vehicle } from "@/lib/types";

const ZERO_SUMMARY: FleetSummary = {
  totalVehicles: 0, activeVehicles: 0, avgHealthScore: 0,
  totalMonthlyFuelCost: 0, totalMonthlySavings: 0,
  activeAlerts: 0, insuranceScore: 0, totalDrivers: 0, coachingNeeded: 0,
};

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-[200px] flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
      <Activity className="w-8 h-8 mb-2 opacity-30" />
      <p className="text-xs font-medium">{message}</p>
      <p className="text-[10px] mt-0.5 text-gray-300">Data will appear as your fleet logs activity</p>
    </div>
  );
}

export default function DashboardPage() {
  const [summary, setSummary]         = useState<FleetSummary>(ZERO_SUMMARY);
  const [alerts, setAlerts]           = useState<FleetAlert[]>([]);
  const [predictions, setPredictions] = useState<MaintenancePrediction[]>([]);
  const [vehicles, setVehicles]       = useState<Vehicle[]>([]);
  const [loading, setLoading]         = useState(true);
  const [lastSynced, setLastSynced]   = useState<Date | null>(null);

  async function fetchAll() {
    setLoading(true);
    await Promise.all([
      fetch("/api/fleet-summary").then(r => r.ok ? r.json() : null).then(d => d && setSummary(d)),
      fetch("/api/alerts").then(r => r.ok ? r.json() : null).then(d => Array.isArray(d) && setAlerts(d)),
      fetch("/api/maintenance").then(r => r.ok ? r.json() : null).then(d => Array.isArray(d) && setPredictions(d)),
      fetch("/api/vehicles").then(r => r.ok ? r.json() : null).then(d => Array.isArray(d) && setVehicles(d)),
    ]);
    setLastSynced(new Date());
    setLoading(false);
  }

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30_000);
    return () => clearInterval(interval);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const unacked       = alerts.filter(a => !a.acknowledged);
  const criticalPreds = predictions.filter(p => p.severity === "critical");
  const n             = vehicles.length;

  const healthBuckets = [
    { label: "Excellent (85–100)", bg: "bg-emerald-500", count: vehicles.filter(v => v.healthScore >= 85).length },
    { label: "Good (70–84)",       bg: "bg-blue-500",    count: vehicles.filter(v => v.healthScore >= 70 && v.healthScore < 85).length },
    { label: "Fair (55–69)",       bg: "bg-amber-500",   count: vehicles.filter(v => v.healthScore >= 55 && v.healthScore < 70).length },
    { label: "Poor (40–54)",       bg: "bg-orange-500",  count: vehicles.filter(v => v.healthScore >= 40 && v.healthScore < 55).length },
    { label: "Critical (<40)",     bg: "bg-red-500",     count: vehicles.filter(v => v.healthScore < 40).length },
  ];

  const kpis = [
    { label: "Total Vehicles",     value: summary.totalVehicles,                            sub: n > 0 ? `${summary.activeVehicles} active` : "Add your first vehicle",  icon: Truck,         color: "bg-blue-500"     },
    { label: "Active Alerts",      value: summary.activeAlerts,                             sub: `${unacked.length} unacknowledged`,                                     icon: AlertTriangle,  color: "bg-red-500"     },
    { label: "Monthly Fuel Spend", value: summary.totalMonthlyFuelCost > 0 ? fmt$(summary.totalMonthlyFuelCost) : "—",  sub: n > 0 ? "across all vehicles" : "No vehicles yet",  icon: DollarSign, color: "bg-amber-500"  },
    { label: "Monthly Savings",    value: summary.totalMonthlySavings > 0 ? fmt$(summary.totalMonthlySavings) : "—",    sub: "vs reactive maintenance",                          icon: TrendingUp, color: "bg-emerald-500" },
    { label: "Avg Health Score",   value: summary.avgHealthScore > 0 ? summary.avgHealthScore + "/100" : "—",           sub: summary.avgHealthScore > 0 ? healthLabel(summary.avgHealthScore) : "No data yet",  icon: Activity, color: "bg-purple-500" },
    { label: "Coaching Needed",    value: summary.coachingNeeded,                           sub: `of ${summary.totalDrivers} driver${summary.totalDrivers !== 1 ? "s" : ""}`, icon: Users,        color: "bg-orange-500"  },
    { label: "Critical Failures",  value: criticalPreds.length,                             sub: "predicted this month",                                                 icon: Wrench,         color: "bg-rose-500"    },
    { label: "Insurance Score",    value: summary.insuranceScore > 0 ? summary.insuranceScore + "/100" : "—",           sub: summary.insuranceScore > 0 ? "fleet risk rating" : "No data yet", icon: Shield, color: "bg-teal-500"  },
  ];

  const isEmpty = !loading && n === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        {isEmpty && (
          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5">
            <PlusCircle className="w-4 h-4 text-indigo-500 shrink-0" />
            <p className="text-xs text-indigo-700 font-medium">
              Fleet is empty — <Link href="/vehicles" className="underline underline-offset-2 hover:text-indigo-900">add your first vehicle</Link> to begin tracking.
            </p>
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {lastSynced && (
            <span className="text-xs text-gray-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live · updated {lastSynced.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
          <button onClick={fetchAll} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Syncing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs font-medium text-gray-500">{label}</p>
              <div className={`w-8 h-8 rounded-lg ${color} flex items-center justify-center`}>
                <Icon className="w-4 h-4 text-white" />
              </div>
            </div>
            {loading
              ? <Skeleton className="h-7 w-20 mb-1" />
              : <p className="text-2xl font-bold text-gray-900">{value}</p>
            }
            <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Monthly Savings Attribution</h2>
          <EmptyChart message="No savings data yet" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Cost Per Mile (last 30 days)</h2>
          <EmptyChart message="No cost-per-mile data yet" />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Alerts */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900">Recent Alerts</h2>
            <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
              {unacked.length} active
            </span>
          </div>
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full mb-2" />)
            : alerts.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-300">
                  <AlertTriangle className="w-7 h-7 mb-2" />
                  <p className="text-xs text-gray-400">No alerts yet</p>
                </div>
              )
              : (
                <div className="space-y-2">
                  {alerts.slice(0, 6).map(a => (
                    <div key={a.id} className={`flex items-start gap-3 p-2.5 rounded-lg ${a.acknowledged ? "opacity-50" : ""}`}>
                      <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${severityDot(a.severity)}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{a.title}</p>
                        <p className="text-[11px] text-gray-500 truncate">{a.message}</p>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${severityBg(a.severity)}`}>{a.severity}</span>
                    </div>
                  ))}
                </div>
              )
          }
        </div>

        {/* Critical Predictions */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-900">Critical Predictions</h2>
            <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
              {criticalPreds.length} critical
            </span>
          </div>
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full mb-2" />)
            : predictions.length === 0
              ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-300">
                  <Wrench className="w-7 h-7 mb-2" />
                  <p className="text-xs text-gray-400">No predictions yet</p>
                  <p className="text-[10px] text-gray-300 mt-0.5">Will populate after vehicles are added</p>
                </div>
              )
              : (
                <div className="space-y-2">
                  {predictions.slice(0, 6).map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-gray-50">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${
                        p.severity === "critical" ? "bg-red-500" :
                        p.severity === "high"     ? "bg-orange-500" :
                        p.severity === "medium"   ? "bg-amber-500" : "bg-blue-500"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800">{p.component}</p>
                        <p className="text-[11px] text-gray-500">
                          {(p as MaintenancePrediction & { vehicle?: { unit: string } }).vehicle?.unit ?? p.vehicleId}
                          {" · "}
                          {p.daysUntilRecommended <= 0 ? "⚠️ Overdue" : `📅 ${p.daysUntilRecommended}d`}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-red-600">{fmt$(p.costIfActNow)}</p>
                        <p className="text-[10px] text-gray-400">act now</p>
                      </div>
                    </div>
                  ))}
                </div>
              )
          }
        </div>
      </div>

      {/* Health Distribution */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Fleet Health Distribution</h2>
          {n > 0
            ? <span className="text-xs text-gray-400">{n} vehicle{n !== 1 ? "s" : ""} · live data</span>
            : <span className="text-xs text-gray-400">No vehicles enrolled</span>
          }
        </div>
        {n === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-8 text-gray-300">
            <Truck className="w-8 h-8 mb-2" />
            <p className="text-xs text-gray-400">Health data appears once vehicles are added</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-3">
              {healthBuckets.map(({ label, bg, count }) => (
                <div key={label} className="text-center">
                  {loading
                    ? <Skeleton className="w-10 h-10 rounded-full mx-auto mb-2" />
                    : <div className={`w-10 h-10 rounded-full ${count > 0 ? bg : "bg-gray-100"} flex items-center justify-center text-white font-bold text-sm mx-auto mb-2`}>{count}</div>
                  }
                  <p className="text-[10px] text-gray-500 leading-tight">{label}</p>
                </div>
              ))}
            </div>
            {n > 0 && (
              <div className="mt-4 h-3 rounded-full overflow-hidden flex bg-gray-100">
                {healthBuckets.map(({ bg, count }) => (
                  count > 0 && (
                    <div key={bg} className={`${bg} h-full transition-all`}
                      style={{ width: `${(count / n * 100).toFixed(1)}%` }} />
                  )
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
