"use client";

import { useState, useEffect } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { AlertTriangle, TrendingDown, Users, Clock, UserPlus, X } from "lucide-react";
import { cn, healthBg, healthColor } from "@/lib/utils";
import type { Driver } from "@/lib/types";

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

const BLANK_FORM = {
  name: "", phone: "", licenseClass: "A", licenseExpiry: "",
  hireDate: new Date().toISOString().split("T")[0],
  status: "active", safetyScore: "100",
};

export default function DriversPage() {
  const [drivers, setDrivers]           = useState<Driver[]>([]);
  const [loading, setLoading]           = useState(true);
  const [selected, setSelected]         = useState<Driver | null>(null);
  const [showCoachingOnly, setShowCoachingOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm]                 = useState(BLANK_FORM);
  const [saving, setSaving]             = useState(false);
  const [formError, setFormError]       = useState("");

  async function loadDrivers() {
    setLoading(true);
    const res = await fetch("/api/drivers");
    if (res.ok) {
      const d = await res.json();
      setDrivers(d);
      if (!selected && d.length > 0) setSelected(d[0]);
    }
    setLoading(false);
  }

  useEffect(() => { loadDrivers(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function addDriver() {
    if (!form.name.trim()) { setFormError("Name is required"); return; }
    setSaving(true);
    setFormError("");
    const res = await fetch("/api/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, safetyScore: Number(form.safetyScore) }),
    });
    if (res.ok) {
      const d = await res.json();
      setDrivers(prev => [...prev, d].sort((a, b) => a.name.localeCompare(b.name)));
      setSelected(d);
      setShowAddModal(false);
      setForm(BLANK_FORM);
    } else {
      const err = await res.json();
      setFormError(err.error ?? "Failed to save driver");
    }
    setSaving(false);
  }

  const displayed  = showCoachingOnly ? drivers.filter(d => d.coachingFlag) : drivers;
  const fleetAvg   = drivers.length > 0 ? Math.round(drivers.reduce((s, d) => s + d.safetyScore, 0) / drivers.length) : 0;

  const radarData = selected ? [
    { metric: "Safety",  value: selected.safetyScore },
    { metric: "Idle",    value: Math.max(0, 100 - selected.idleHoursMonth * 4) },
    { metric: "Braking", value: Math.max(0, 100 - selected.hardBrakingMonth * 2) },
    { metric: "Speed",   value: Math.max(0, 100 - selected.speedViolationsMonth * 8) },
    { metric: "Fuel",    value: Math.max(0, 100 - selected.fuelWastedIdleGallons * 1.5) },
  ] : [];

  const hos = selected ? {
    driving:   Math.min(selected.milesDrivenMonth / 420, 11).toFixed(1),
    onDuty:    (Math.min(selected.milesDrivenMonth / 420, 11) + 1.5).toFixed(1),
    remaining: (11 - Math.min(selected.milesDrivenMonth / 420, 11)).toFixed(1),
    cycleUsed: Math.round((selected.milesDrivenMonth / (70 * 30)) * 100),
  } : null;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          {loading ? <Skeleton className="h-8 w-12 mx-auto mb-1" /> : (
            <p className="text-2xl font-bold text-gray-900">{drivers.length}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">Total Drivers</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{fleetAvg || "—"}</p>
          <p className="text-xs text-gray-500 mt-1">Avg Safety Score</p>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{drivers.filter(d => d.coachingFlag).length}</p>
          <p className="text-xs text-amber-700 mt-1">Need Coaching</p>
        </div>
      </div>

      {/* Empty state */}
      {!loading && drivers.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-dashed border-gray-300 text-center">
          <Users className="w-12 h-12 text-gray-200 mb-3" />
          <p className="text-sm font-semibold text-gray-500 mb-1">No drivers enrolled yet</p>
          <p className="text-xs text-gray-400 mb-4">Add your drivers to enable HOS tracking, safety scores and coaching flags.</p>
          <button onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-colors">
            <UserPlus className="w-4 h-4" /> Add First Driver
          </button>
        </div>
      )}

      {drivers.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Driver List */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-3 border-b border-gray-200 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">Drivers</h2>
              <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer mr-auto ml-2">
                <input type="checkbox" checked={showCoachingOnly} onChange={e => setShowCoachingOnly(e.target.checked)}
                  className="rounded accent-emerald-500" />
                Coaching only
              </label>
              <button onClick={() => setShowAddModal(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 text-white text-[11px] font-medium rounded-lg hover:bg-emerald-700 transition-colors">
                <UserPlus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {displayed.map(d => (
                <button key={d.id} onClick={() => setSelected(d)}
                  className={cn("w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors text-left",
                    selected?.id === d.id ? "bg-emerald-50" : ""
                  )}>
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                    {d.name.split(" ").map((n: string) => n[0]).join("")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 truncate">{d.name}</p>
                    <p className="text-[10px] text-gray-500">Score: {d.safetyScore}</p>
                  </div>
                  {d.coachingFlag && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  <div className="w-12">
                    <div className="h-1.5 bg-gray-100 rounded-full">
                      <div className={cn("h-full rounded-full", healthBg(d.safetyScore))} style={{ width: `${d.safetyScore}%` }} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Driver Detail */}
          {selected && (
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 flex items-center justify-center text-lg font-bold text-slate-600">
                      {selected.name.split(" ").map((n: string) => n[0]).join("")}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-gray-900">{selected.name}</h2>
                      <p className="text-xs text-gray-500">CDL Class {selected.licenseClass} · Hired {selected.hireDate}</p>
                      {selected.phone && <p className="text-xs text-gray-500">📞 {selected.phone}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-3xl font-bold", healthColor(selected.safetyScore))}>{selected.safetyScore}</p>
                    <p className="text-xs text-gray-500">Safety Score</p>
                    {selected.coachingFlag && (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full mt-1">
                        <TrendingDown className="w-2.5 h-2.5" /> Coaching needed
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: "Miles This Month",   value: selected.milesDrivenMonth.toLocaleString() + " mi" },
                    { label: "Idle Hours",         value: selected.idleHoursMonth + " hrs",       warn: selected.idleHoursMonth > 8 },
                    { label: "Hard Braking",       value: selected.hardBrakingMonth + " events",  warn: selected.hardBrakingMonth > 10 },
                    { label: "Speed Violations",   value: selected.speedViolationsMonth + " events", warn: selected.speedViolationsMonth > 3 },
                    { label: "Fuel Wasted (Idle)", value: selected.fuelWastedIdleGallons + " gal", warn: selected.fuelWastedIdleGallons > 20 },
                    { label: "License Expiry",     value: selected.licenseExpiry },
                  ].map(m => (
                    <div key={m.label} className={cn("bg-gray-50 rounded-lg p-2.5", m.warn ? "bg-amber-50" : "")}>
                      <p className="text-[10px] text-gray-500">{m.label}</p>
                      <p className={cn("text-sm font-semibold mt-0.5", m.warn ? "text-amber-700" : "text-gray-800")}>{m.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* HOS */}
              {hos && (
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-semibold text-gray-900">Hours of Service (HOS)</h3>
                    <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium ml-auto">
                      FMCSA §395 — 11h driving / 14h duty
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {[
                      { label: "Driving Today",   value: hos.driving + "h",   color: "text-blue-600",    bg: "bg-blue-50"    },
                      { label: "On Duty Today",   value: hos.onDuty + "h",    color: "text-indigo-600",  bg: "bg-indigo-50"  },
                      { label: "Drive Remaining", value: hos.remaining + "h", color: "text-emerald-600", bg: "bg-emerald-50" },
                      { label: "Cycle Used",      value: hos.cycleUsed + "%", color: hos.cycleUsed > 80 ? "text-red-600" : "text-gray-700", bg: hos.cycleUsed > 80 ? "bg-red-50" : "bg-gray-50" },
                    ].map(h => (
                      <div key={h.label} className={cn("rounded-xl p-3 text-center", h.bg)}>
                        <p className={cn("text-lg font-bold", h.color)}>{h.value}</p>
                        <p className="text-[10px] text-gray-500 leading-tight mt-0.5">{h.label}</p>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                      <span>Drive time used</span>
                      <span>{hos.driving}h / 11h limit</span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full transition-all",
                        parseFloat(hos.driving) >= 10 ? "bg-red-500" : parseFloat(hos.driving) >= 8 ? "bg-amber-500" : "bg-blue-500")}
                        style={{ width: `${Math.min(100, (parseFloat(hos.driving) / 11) * 100).toFixed(0)}%` }} />
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-2">Estimated from monthly mileage · Live HOS via ELD webhook</p>
                </div>
              )}

              {/* Charts */}
              {radarData.length > 0 && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <h3 className="text-xs font-semibold text-gray-700 mb-3">Performance Radar</h3>
                    <ResponsiveContainer width="100%" height={160}>
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                        <Radar dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <h3 className="text-xs font-semibold text-gray-700 mb-3">vs Fleet Average</h3>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={[
                        { name: "Safety",  driver: selected.safetyScore, fleet: fleetAvg },
                        { name: "Idle",    driver: Math.max(0, 100 - selected.idleHoursMonth * 4), fleet: 72 },
                        { name: "Braking", driver: Math.max(0, 100 - selected.hardBrakingMonth * 2), fleet: 78 },
                      ]} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="driver" fill="#10b981" name="Driver" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="fleet"  fill="#94a3b8" name="Fleet Avg" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Safety Leaderboard */}
      {drivers.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Safety Leaderboard</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 text-left">
                  {["#","Driver","Score","Miles","Idle Hrs","Hard Brake","Speed Viol","License Exp","Status"].map(h => (
                    <th key={h} className="px-4 py-3 text-gray-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...drivers].sort((a, b) => b.safetyScore - a.safetyScore).map((d, i) => (
                  <tr key={d.id} onClick={() => setSelected(d)}
                    className={cn("hover:bg-gray-50 transition-colors cursor-pointer", d.coachingFlag ? "bg-amber-50/40" : "")}>
                    <td className="px-4 py-2.5 text-gray-400 font-bold">{i + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{d.name}</td>
                    <td className="px-4 py-2.5"><span className={cn("font-bold", healthColor(d.safetyScore))}>{d.safetyScore}</span></td>
                    <td className="px-4 py-2.5 text-gray-700">{d.milesDrivenMonth.toLocaleString()}</td>
                    <td className={cn("px-4 py-2.5", d.idleHoursMonth > 8 ? "text-amber-600 font-semibold" : "text-gray-700")}>{d.idleHoursMonth}h</td>
                    <td className={cn("px-4 py-2.5", d.hardBrakingMonth > 10 ? "text-red-600 font-semibold" : "text-gray-700")}>{d.hardBrakingMonth}</td>
                    <td className={cn("px-4 py-2.5", d.speedViolationsMonth > 3 ? "text-red-600 font-semibold" : "text-gray-700")}>{d.speedViolationsMonth}</td>
                    <td className="px-4 py-2.5 text-gray-600">{d.licenseExpiry}</td>
                    <td className="px-4 py-2.5">
                      {d.coachingFlag
                        ? <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Coaching</span>
                        : <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Good</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Driver Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-gray-900">Add Driver</h2>
              <button onClick={() => { setShowAddModal(false); setFormError(""); }}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                  <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="John Smith"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                  <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    placeholder="(555) 000-0000"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">CDL Class</label>
                  <select value={form.licenseClass} onChange={e => setForm(p => ({ ...p, licenseClass: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400">
                    <option value="A">Class A</option>
                    <option value="B">Class B</option>
                    <option value="C">Class C</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">License Expiry</label>
                  <input type="date" value={form.licenseExpiry} onChange={e => setForm(p => ({ ...p, licenseExpiry: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Hire Date</label>
                  <input type="date" value={form.hireDate} onChange={e => setForm(p => ({ ...p, hireDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Initial Safety Score</label>
                  <input type="number" min={0} max={100} value={form.safetyScore} onChange={e => setForm(p => ({ ...p, safetyScore: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {formError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button onClick={() => { setShowAddModal(false); setFormError(""); }}
                  className="flex-1 py-2.5 text-sm font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button onClick={addDriver} disabled={saving}
                  className="flex-1 py-2.5 text-sm font-medium bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5">
                  {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</> : "Add Driver"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
