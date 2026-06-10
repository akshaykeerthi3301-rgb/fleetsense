"use client";

import { useState } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { AlertTriangle, CheckCircle, Fuel } from "lucide-react";
import { cn, fmt$ } from "@/lib/utils";
import { DAILY_FUEL, FUEL_ANOMALIES, VEHICLES } from "@/lib/data";

const ANOMALY_COLORS: Record<string,string> = {
  gps_mismatch:   "bg-red-500/20 text-red-400 border border-red-500/30",
  volume_anomaly: "bg-orange-500/20 text-orange-400 border border-orange-500/30",
  off_route:      "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  card_sharing:   "bg-purple-500/20 text-purple-400 border border-purple-500/30",
};

export default function FuelPage() {
  const [tab, setTab] = useState<"overview"|"anomalies">("overview");

  const last30Days = DAILY_FUEL.slice(-30);
  const totalGallons = last30Days.reduce((s, d) => s + d.gallons, 0);
  const totalCost = last30Days.reduce((s, d) => s + d.cost, 0);
  const avgMPG = (last30Days.reduce((s,d) => s+d.miles,0) / totalGallons).toFixed(1);
  const totalLoss = FUEL_ANOMALIES.reduce((s, a) => s + a.estimatedLoss, 0);

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label:"30-Day Gallons",   value: totalGallons.toLocaleString(),       sub:"consumed"            },
          { label:"30-Day Fuel Cost", value: fmt$(totalCost),                      sub:"fleet total"         },
          { label:"Fleet Avg MPG",    value: avgMPG + " MPG",                     sub:"across 45 vehicles"  },
          { label:"Anomaly Losses",   value: fmt$(totalLoss),                      sub:"estimated this month"},
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
              <Fuel className="w-4.5 h-4.5 text-amber-600" />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{k.value}</p>
              <p className="text-[11px] text-gray-500">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex border-b border-gray-200">
          {(["overview","anomalies"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn("px-5 py-3 text-sm font-medium capitalize border-b-2 transition-colors",
                tab===t ? "border-emerald-500 text-emerald-600" : "border-transparent text-gray-500 hover:text-gray-700"
              )}>{t === "anomalies" ? `Anomalies (${FUEL_ANOMALIES.length})` : t}</button>
          ))}
        </div>

        <div className="p-5">
          {tab === "overview" ? (
            <div className="space-y-6">
              {/* Consumption Chart */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Daily Fuel Consumption (last 30 days)</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={last30Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: number, name: string) => [name === "cost" ? fmt$(v) : v.toLocaleString(), name]} />
                    <Area type="monotone" dataKey="gallons" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} name="Gallons" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Cost Chart */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Daily Fuel Cost</h3>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={last30Days}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => [fmt$(v), "Cost"]} />
                    <Bar dataKey="cost" fill="#3b82f6" radius={[2,2,0,0]} name="Cost" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Top 10 Spenders */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Top 10 Fuel Spenders (this month)</h3>
                <div className="space-y-2">
                  {[...VEHICLES].sort((a,b) => b.monthlyFuelCost - a.monthlyFuelCost).slice(0,10).map((v,i) => (
                    <div key={v.id} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-400 w-4">{i+1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-0.5">
                          <span className="font-medium text-gray-800">{v.unit} — {v.make} {v.model}</span>
                          <span className="font-bold text-amber-600">{fmt$(v.monthlyFuelCost)}</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full">
                          <div className="h-full bg-amber-400 rounded-full" style={{width:`${(v.monthlyFuelCost/4620*100).toFixed(0)}%`}} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg border border-red-100 mb-4">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                <p className="text-xs text-red-700">
                  <span className="font-semibold">{FUEL_ANOMALIES.filter(a=>a.status==="open").length} open anomalies</span> · Estimated losses: {fmt$(totalLoss)}
                </p>
              </div>

              {FUEL_ANOMALIES.map(a => {
                const vehicle = VEHICLES.find(v => v.id === a.vehicleId);
                return (
                  <div key={a.id} className={cn("p-4 rounded-xl border", a.status === "reviewed" ? "opacity-60 bg-gray-50" : "bg-white border-orange-200")}>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{vehicle?.unit} — {a.type.replace(/_/g, " ").toUpperCase()}</p>
                        <p className="text-xs text-gray-500">{a.date} · {a.location}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {a.estimatedLoss > 0 && (
                          <span className="text-xs font-bold text-red-600">{fmt$(a.estimatedLoss)} loss</span>
                        )}
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-medium", ANOMALY_COLORS[a.type])}>
                          {a.type.replace(/_/g," ")}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-xs mb-2">
                      <div><p className="text-gray-400">Actual</p><p className="font-semibold">{a.liters.toFixed(1)} L</p></div>
                      <div><p className="text-gray-400">Expected</p><p className="font-semibold">{a.expected.toFixed(1)} L</p></div>
                      <div><p className="text-gray-400">Variance</p><p className={cn("font-semibold", a.variance > 0 ? "text-red-600" : "text-gray-600")}>{a.variance > 0 ? `+${a.variance.toFixed(1)}%` : "—"}</p></div>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-gray-500">Flagged by: {a.flaggedBy}</p>
                      <span className={cn("flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full",
                        a.status === "open" ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
                      )}>
                        {a.status === "reviewed" ? <><CheckCircle className="w-2.5 h-2.5" /> Reviewed</> : "● Open"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
