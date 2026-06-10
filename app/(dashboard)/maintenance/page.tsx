"use client";

import { useState } from "react";
import { Wrench, AlertTriangle, X, CheckCircle } from "lucide-react";
import { cn, severityBg, fmt$, healthBg } from "@/lib/utils";
import type { MaintenancePrediction, Severity } from "@/lib/types";
import { MAINTENANCE_PREDICTIONS, VEHICLES } from "@/lib/data";

type WoForm = { shop: string; priority: Severity; notes: string; scheduledDate: string };

const SEV_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export default function MaintenancePage() {
  const [filter, setFilter] = useState<"all"|Severity>("all");
  const [workOrderTarget, setWorkOrderTarget] = useState<MaintenancePrediction | null>(null);
  const [woForm, setWoForm] = useState<WoForm>({ shop: "", priority: "high", notes: "", scheduledDate: "" });
  const [woSubmitted, setWoSubmitted] = useState<Set<string>>(new Set());
  const [woSubmitting, setWoSubmitting] = useState(false);

  const sorted = [...MAINTENANCE_PREDICTIONS].sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);
  const filtered = filter === "all" ? sorted : sorted.filter(p => p.severity === filter);

  const counts = {
    all: MAINTENANCE_PREDICTIONS.length,
    critical: MAINTENANCE_PREDICTIONS.filter(p => p.severity === "critical").length,
    high: MAINTENANCE_PREDICTIONS.filter(p => p.severity === "high").length,
    medium: MAINTENANCE_PREDICTIONS.filter(p => p.severity === "medium").length,
    low: MAINTENANCE_PREDICTIONS.filter(p => p.severity === "low").length,
  };

  const totalCostIfActNow = MAINTENANCE_PREDICTIONS.reduce((s, p) => s + p.costIfActNow, 0);
  const totalCostIfBreakdown = MAINTENANCE_PREDICTIONS.reduce((s, p) => s + p.costIfBreakdown, 0);

  function openWO(p: MaintenancePrediction) {
    setWorkOrderTarget(p);
    setWoForm({ shop: "", priority: p.severity, notes: "", scheduledDate: p.recommendedDate });
  }

  async function submitWO() {
    if (!workOrderTarget) return;
    setWoSubmitting(true);
    try {
      await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId:     workOrderTarget.vehicleId,
          component:     workOrderTarget.component,
          shop:          woForm.shop,
          priority:      woForm.priority,
          scheduledDate: woForm.scheduledDate,
          notes:         woForm.notes,
          predictionId:  workOrderTarget.id,
        }),
      });
    } catch {}
    setWoSubmitted(prev => new Set([...prev, workOrderTarget.id]));
    setWoSubmitting(false);
    setWorkOrderTarget(null);
  }

  return (
    <div className="space-y-4">
      {/* Summary Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{MAINTENANCE_PREDICTIONS.length}</p>
          <p className="text-xs text-gray-500 mt-1">Active Predictions</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{fmt$(totalCostIfActNow)}</p>
          <p className="text-xs text-gray-500 mt-1">Cost if Act Now</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{fmt$(totalCostIfBreakdown)}</p>
          <p className="text-xs text-gray-500 mt-1">Cost if Breakdown</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex gap-2 flex-wrap">
        {(["all","critical","high","medium","low"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn("px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all",
              filter === f ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}>
            {f} <span className="ml-1 opacity-70">({counts[f]})</span>
          </button>
        ))}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map(p => {
          const v = VEHICLES.find(x => x.id === p.vehicleId);
          const submitted = woSubmitted.has(p.id);
          return (
            <div key={p.id} className={cn("bg-white rounded-xl border p-4 hover:shadow-md transition-shadow",
              p.severity === "critical" ? "border-red-200" :
              p.severity === "high" ? "border-orange-200" : "border-gray-200"
            )}>
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                    <Wrench className="w-4 h-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{p.component}</p>
                    <p className="text-xs text-gray-500">{v?.unit} · {v?.make} {v?.model}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize", severityBg(p.severity))}>
                    {p.severity}
                  </span>
                  <span className="text-[10px] text-gray-400">{p.probability}% probability</span>
                </div>
              </div>

              {/* Probability Bar */}
              <div className="mb-3">
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={cn("h-full rounded-full", healthBg(100 - p.probability + 20))} style={{width:`${p.probability}%`}} />
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 mb-3 leading-relaxed">{p.description}</p>

              {/* Cost Comparison */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="bg-emerald-50 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-emerald-700">Act Now</p>
                  <p className="text-sm font-bold text-emerald-700">{fmt$(p.costIfActNow)}</p>
                </div>
                <div className="bg-red-50 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-red-700">Breakdown</p>
                  <p className="text-sm font-bold text-red-700">{fmt$(p.costIfBreakdown)}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-blue-700">You Save</p>
                  <p className="text-sm font-bold text-blue-700">{fmt$(p.costIfBreakdown - p.costIfActNow)}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {p.dtcCode && (
                    <span className="flex items-center gap-1 text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                      <AlertTriangle className="w-2.5 h-2.5" /> {p.dtcCode}
                    </span>
                  )}
                  <span className="text-[10px] text-gray-500">
                    {p.daysUntilRecommended <= 0 ? `⚠️ Overdue ${Math.abs(p.daysUntilRecommended)}d` : `📅 ${p.daysUntilRecommended}d away`}
                  </span>
                </div>
                {submitted ? (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                    <CheckCircle className="w-3 h-3" /> Work order created
                  </span>
                ) : (
                  <button onClick={() => openWO(p)}
                    className="text-[11px] font-semibold px-3 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">
                    Create work order
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Work Order Modal */}
      {workOrderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setWorkOrderTarget(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-gray-900">Create Work Order</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {workOrderTarget.component} · {VEHICLES.find(v => v.id === workOrderTarget.vehicleId)?.unit}
                </p>
              </div>
              <button onClick={() => setWorkOrderTarget(null)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Vehicle + Component (read-only) */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-[10px] text-gray-500 mb-0.5">Vehicle</p>
                <p className="text-sm font-semibold text-gray-800">{VEHICLES.find(v => v.id === workOrderTarget.vehicleId)?.unit}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-[10px] text-gray-500 mb-0.5">Component</p>
                <p className="text-sm font-semibold text-gray-800">{workOrderTarget.component}</p>
              </div>
            </div>

            {/* Cost Summary */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="bg-emerald-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-emerald-700">Act Now</p>
                <p className="text-sm font-bold text-emerald-700">{fmt$(workOrderTarget.costIfActNow)}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-red-700">Breakdown</p>
                <p className="text-sm font-bold text-red-700">{fmt$(workOrderTarget.costIfBreakdown)}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-blue-700">You Save</p>
                <p className="text-sm font-bold text-blue-700">{fmt$(workOrderTarget.costIfBreakdown - workOrderTarget.costIfActNow)}</p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-3 mb-5">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Assigned Shop</label>
                <input
                  value={woForm.shop}
                  onChange={e => setWoForm(f => ({ ...f, shop: e.target.value }))}
                  placeholder="e.g. Dallas Fleet Service"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Priority</label>
                  <select value={woForm.priority} onChange={e => setWoForm(f => ({ ...f, priority: e.target.value as Severity }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400">
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Scheduled Date</label>
                  <input type="date" value={woForm.scheduledDate} onChange={e => setWoForm(f => ({ ...f, scheduledDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Notes</label>
                <textarea value={woForm.notes} onChange={e => setWoForm(f => ({ ...f, notes: e.target.value }))}
                  rows={3} placeholder="Additional instructions for the shop..."
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 resize-none" />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button onClick={() => setWorkOrderTarget(null)}
                className="flex-1 py-2.5 text-sm font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button onClick={submitWO} disabled={woSubmitting}
                className="flex-1 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
                {woSubmitting ? (
                  <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating...</>
                ) : "Submit Work Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
