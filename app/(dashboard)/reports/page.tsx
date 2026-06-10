"use client";

import { useState, useEffect } from "react";
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download, TrendingUp, DollarSign, Fuel, Wrench, Activity, Target, CheckCircle2, RefreshCw, Clock } from "lucide-react";
import { fmt$ } from "@/lib/utils";
import { MONTHLY_SAVINGS, COST_PER_MILE, VEHICLES } from "@/lib/data";
import type { BacktestResult } from "@/lib/engine/backtest";

const PERIODS = ["Last 30 days","Last Quarter","Last 12 Months"] as const;

const SAVINGS_ATTRIBUTION = [
  { category:"Predictive Maintenance", amount:48200, pct:37.6, color:"bg-emerald-500" },
  { category:"Fuel Efficiency Coaching",amount:32400, pct:25.3, color:"bg-blue-500"   },
  { category:"Idle Time Reduction",     amount:24600, pct:19.2, color:"bg-amber-500"  },
  { category:"Insurance Optimization",  amount:11040, pct:8.6,  color:"bg-purple-500" },
  { category:"Anomaly Prevention",      amount:11920, pct:9.3,  color:"bg-rose-500"   },
];

function PrecisionBar({ value, benchmark, label }: { value: number; benchmark: number; label: string }) {
  const pct = Math.round(value * 100);
  const bpct = Math.round(benchmark * 100);
  const beats = pct >= bpct;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center text-xs">
        <span className="font-medium text-gray-700">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`font-bold text-sm ${beats ? "text-emerald-600" : "text-amber-600"}`}>{pct}%</span>
          <span className="text-gray-400">vs {bpct}% benchmark</span>
          {beats && <span className="bg-emerald-100 text-emerald-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">↑ above</span>}
        </div>
      </div>
      <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
        {/* Benchmark marker */}
        <div className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10" style={{ left: `${bpct}%` }} />
        {/* Actual value */}
        <div
          className={`h-full rounded-full transition-all duration-700 ${beats ? "bg-emerald-500" : "bg-amber-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-end">
        <span className="text-[10px] text-gray-400">Industry benchmark: {bpct}%</span>
      </div>
    </div>
  );
}

async function exportPDF(params: { totalFuel: number; totalMaint: number; totalSavings: number; avgCPM: number }) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Header
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("FleetSense — Fleet Performance Report", 14, 12);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${new Date().toLocaleDateString("en-US", { year:"numeric",month:"long",day:"numeric" })} · 45 vehicles · TX Corridor`, 14, 22);

  doc.setTextColor(0, 0, 0);

  // KPI section
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Annual Fleet KPIs", 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [["Metric", "Value"]],
    body: [
      ["Annual Fuel Spend",  `$${params.totalFuel.toLocaleString()}`],
      ["Annual Maintenance", `$${params.totalMaint.toLocaleString()}`],
      ["Total Savings",      `$${params.totalSavings.toLocaleString()}`],
      ["Avg Cost / Mile",    `$${params.avgCPM.toFixed(2)}`],
    ],
    theme: "striped",
    headStyles: { fillColor: [15, 118, 110] },
  });

  // Savings attribution
  const afterKPI = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Savings Attribution", 14, afterKPI);

  autoTable(doc, {
    startY: afterKPI + 4,
    head: [["Category", "Amount", "% of Total"]],
    body: [
      ["Predictive Maintenance", "$48,200", "37.6%"],
      ["Fuel Efficiency Coaching","$32,400", "25.3%"],
      ["Idle Time Reduction",    "$24,600", "19.2%"],
      ["Insurance Optimization", "$11,040",  "8.6%"],
      ["Anomaly Prevention",     "$11,920",  "9.3%"],
    ],
    theme: "striped",
    headStyles: { fillColor: [15, 118, 110] },
  });

  // Footer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("FleetSense Predictive Intelligence Platform · Confidential", 14, pageH - 8);

  doc.save(`FleetSense-Report-${new Date().toISOString().split("T")[0]}.pdf`);
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<typeof PERIODS[number]>("Last 12 Months");
  const [backtest, setBacktest] = useState<BacktestResult | null>(null);
  const [btLoading, setBtLoading] = useState(true);
  const [btError, setBtError] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [recomputeMsg, setRecomputeMsg] = useState("");
  const [exporting, setExporting] = useState(false);

  const totalSavings = MONTHLY_SAVINGS.reduce((s,m) => s+m.maintenance+m.fuel+m.idle+m.insurance+m.anomaly, 0);
  const totalFuel = VEHICLES.reduce((s,v) => s+v.monthlyFuelCost, 0) * 12;
  const totalMaint = VEHICLES.reduce((s,v) => s+v.yearlyMaintCost, 0);
  const avgCPM = COST_PER_MILE[COST_PER_MILE.length-1].total;

  // Top vehicles by annual cost
  const topVehiclesByTCO = [...VEHICLES]
    .sort((a,b) => (b.monthlyFuelCost*12 + b.yearlyMaintCost) - (a.monthlyFuelCost*12 + a.yearlyMaintCost))
    .slice(0, 10);

  const tcoByType = ["semi","box","van","pickup","flatbed"].map(type => ({
    type,
    tco: Math.round(VEHICLES.filter(v=>v.type===type).reduce((s,v)=>s+v.monthlyFuelCost*12+v.yearlyMaintCost,0) / Math.max(1,VEHICLES.filter(v=>v.type===type).length)),
    count: VEHICLES.filter(v=>v.type===type).length,
  }));

  useEffect(() => {
    fetchBacktest();
  }, []);

  async function fetchBacktest() {
    setBtLoading(true);
    setBtError(false);
    try {
      const res = await fetch("/api/backtest");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setBacktest(data);
    } catch {
      setBtError(true);
    } finally {
      setBtLoading(false);
    }
  }

  async function runRecompute() {
    setRecomputing(true);
    setRecomputeMsg("");
    try {
      const res = await fetch("/api/compute", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setRecomputeMsg(`✓ Engine rerun: ${data.summary.vehiclesProcessed} vehicles, ${data.summary.predictionsGenerated} predictions generated.`);
        fetchBacktest();
      } else {
        setRecomputeMsg("Engine returned an error.");
      }
    } catch {
      setRecomputeMsg("Failed to reach engine.");
    } finally {
      setRecomputing(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1">
          {PERIODS.map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                period === p ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}>{p}</button>
          ))}
        </div>
        <button
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            try { await exportPDF({ totalFuel, totalMaint, totalSavings, avgCPM }); }
            catch { /* ignore */ }
            setExporting(false);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-xl hover:bg-slate-700 disabled:opacity-60 transition-colors">
          {exporting
            ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Exporting…</>
            : <><Download className="w-3.5 h-3.5" /> Export PDF</>}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label:"Annual Fuel Spend",  value: fmt$(totalFuel),   icon: Fuel,    color:"text-amber-500", bg:"bg-amber-50" },
          { label:"Annual Maint Cost",  value: fmt$(totalMaint),  icon: Wrench,  color:"text-blue-500",  bg:"bg-blue-50"  },
          { label:"Total Savings",      value: fmt$(totalSavings),icon: TrendingUp,color:"text-emerald-500",bg:"bg-emerald-50"},
          { label:"Avg Cost / Mile",    value: `$${avgCPM.toFixed(2)}`,icon:DollarSign,color:"text-purple-500",bg:"bg-purple-50"},
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${k.bg} flex items-center justify-center`}>
              <k.icon className={`w-5 h-5 ${k.color}`} />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{k.value}</p>
              <p className="text-xs text-gray-500">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Prediction Engine Accuracy ─────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
              <Activity className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Prediction Engine Accuracy</h2>
              <p className="text-xs text-gray-500">30-day backtest · Rule-based engine sourced from FMCSA / ATA / OEM data</p>
            </div>
          </div>
          <button
            onClick={runRecompute}
            disabled={recomputing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recomputing ? "animate-spin" : ""}`} />
            {recomputing ? "Running…" : "Rerun Engine"}
          </button>
        </div>

        {recomputeMsg && (
          <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-100 text-xs text-emerald-700 font-medium">
            {recomputeMsg}
          </div>
        )}

        {btLoading ? (
          <div className="px-5 py-12 text-center text-sm text-gray-400">Loading backtest results…</div>
        ) : btError ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm text-red-500 mb-2">Could not load backtest data.</p>
            <button onClick={fetchBacktest} className="text-xs text-indigo-600 underline">Try again</button>
          </div>
        ) : backtest ? (
          <div className="p-5 space-y-6">
            {/* Summary stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Vehicles Tested",      value: backtest.vehiclesTested,                           icon: Target,       color: "text-slate-600",   bg: "bg-slate-50"   },
                { label: "Predictions Generated",value: backtest.predictionsGenerated,                      icon: Activity,     color: "text-indigo-600",  bg: "bg-indigo-50"  },
                { label: "Confirmed Accurate",   value: backtest.confirmed,                                 icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
                { label: "Avg Lead Time",         value: `${backtest.avgLeadTimeDays}d`,                    icon: Clock,        color: "text-blue-600",    bg: "bg-blue-50"    },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                  <div className={`w-9 h-9 ${s.bg} rounded-lg flex items-center justify-center shrink-0`}>
                    <s.icon className={`w-4 h-4 ${s.color}`} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{s.value}</p>
                    <p className="text-[11px] text-gray-500 leading-tight">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Precision / Recall / F1 bars */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Accuracy vs Industry Benchmark ({backtest.industryBenchmark.source})
              </h3>
              <PrecisionBar
                label="Precision  (of predicted failures, how many were real)"
                value={backtest.precision}
                benchmark={backtest.industryBenchmark.precision}
              />
              <PrecisionBar
                label="Recall  (of real failures, how many did we predict)"
                value={backtest.recall}
                benchmark={backtest.industryBenchmark.recall}
              />
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-medium text-gray-700">F1 Score  (harmonic mean of precision &amp; recall)</span>
                  <span className="font-bold text-sm text-indigo-600">{Math.round(backtest.f1Score * 100)}%</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                    style={{ width: `${Math.round(backtest.f1Score * 100)}%` }} />
                </div>
              </div>
            </div>

            {/* Cost impact */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-emerald-50 rounded-xl p-4">
                <p className="text-xs text-emerald-600 font-medium mb-1">Cost Saved (30-day window)</p>
                <p className="text-xl font-bold text-emerald-700">{fmt$(backtest.costSaved)}</p>
                <p className="text-[11px] text-emerald-500 mt-0.5">Prevented breakdown costs</p>
              </div>
              <div className="bg-amber-50 rounded-xl p-4">
                <p className="text-xs text-amber-600 font-medium mb-1">False Positives</p>
                <p className="text-xl font-bold text-amber-700">{backtest.falsePositives}</p>
                <p className="text-[11px] text-amber-500 mt-0.5">Predicted but no breakdown (may still be valid preventive)</p>
              </div>
              <div className="bg-rose-50 rounded-xl p-4">
                <p className="text-xs text-rose-600 font-medium mb-1">Missed Breakdowns</p>
                <p className="text-xl font-bold text-rose-700">{backtest.missed}</p>
                <p className="text-[11px] text-rose-500 mt-0.5">Unplanned events not predicted</p>
              </div>
            </div>

            {/* Component accuracy table */}
            {backtest.byComponent.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Accuracy by Component
                </h3>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-semibold text-gray-600">Component</th>
                        <th className="text-right px-4 py-2.5 font-semibold text-gray-600">Predictions</th>
                        <th className="text-right px-4 py-2.5 font-semibold text-gray-600">Confirmed</th>
                        <th className="text-right px-4 py-2.5 font-semibold text-gray-600">Precision</th>
                        <th className="px-4 py-2.5" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {backtest.byComponent.map((c) => {
                        const pct = Math.round(c.precision * 100);
                        return (
                          <tr key={c.component} className="hover:bg-gray-50/50">
                            <td className="px-4 py-2.5 font-medium text-gray-800">{c.component}</td>
                            <td className="px-4 py-2.5 text-right text-gray-600">{c.predictions}</td>
                            <td className="px-4 py-2.5 text-right text-emerald-600 font-medium">{c.confirmed}</td>
                            <td className="px-4 py-2.5 text-right">
                              <span className={`font-bold ${pct >= 70 ? "text-emerald-600" : pct >= 50 ? "text-amber-600" : "text-rose-600"}`}>
                                {pct}%
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${pct >= 70 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-rose-400"}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <p className="text-[11px] text-gray-400">
              Backtest run: {backtest.runDate} · {backtest.vehiclesTested} vehicles · Methodology: 30-day rollback simulation with deterministic pseudo-random seed
            </p>
          </div>
        ) : null}
      </div>

      {/* Savings Attribution */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Savings Attribution — {fmt$(totalSavings)} total</h2>
        <div className="space-y-3">
          {SAVINGS_ATTRIBUTION.map(s => (
            <div key={s.category} className="flex items-center gap-3">
              <p className="text-xs text-gray-700 w-52 shrink-0">{s.category}</p>
              <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full flex items-center justify-end pr-2 ${s.color}`}
                  style={{width:`${s.pct}%`}}>
                  <span className="text-[10px] text-white font-medium">{s.pct}%</span>
                </div>
              </div>
              <p className="text-xs font-bold text-gray-800 w-20 text-right">{fmt$(s.amount)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Monthly Savings */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Monthly Savings (stacked)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={MONTHLY_SAVINGS}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => fmt$(v)} />
              <Area type="monotone" dataKey="maintenance" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Maintenance" />
              <Area type="monotone" dataKey="fuel"        stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="Fuel"        />
              <Area type="monotone" dataKey="idle"        stackId="1" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.6} name="Idle"        />
              <Area type="monotone" dataKey="insurance"   stackId="1" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.6} name="Insurance"   />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Cost Per Mile */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Cost Per Mile Breakdown</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={COST_PER_MILE}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${v.toFixed(2)}`} domain={[0.1,0.9]} />
              <Tooltip formatter={(v: number) => `$${v.toFixed(2)}/mi`} />
              <Line type="monotone" dataKey="fuel"        stroke="#f59e0b" strokeWidth={2} dot={false} name="Fuel"        />
              <Line type="monotone" dataKey="maintenance" stroke="#ef4444" strokeWidth={2} dot={false} name="Maintenance" />
              <Line type="monotone" dataKey="total"       stroke="#1e293b" strokeWidth={2.5} dot={false} name="Total"      />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* TCO by Type */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Avg Annual TCO by Vehicle Type</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={tcoByType} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <YAxis type="category" dataKey="type" tick={{ fontSize: 11 }} width={55} />
              <Tooltip formatter={(v: number) => fmt$(v)} />
              <Bar dataKey="tco" fill="#10b981" radius={[0,4,4,0]} name="Annual TCO" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top 10 by TCO */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Top 10 Vehicles by Annual TCO</h2>
          <div className="space-y-2">
            {topVehiclesByTCO.map((v, i) => {
              const tco = v.monthlyFuelCost * 12 + v.yearlyMaintCost;
              return (
                <div key={v.id} className="flex items-center gap-2">
                  <span className="text-[11px] text-gray-400 font-bold w-4">{i+1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-0.5">
                      <span className="font-medium text-gray-800">{v.unit} · {v.make} {v.model}</span>
                      <span className="font-bold text-red-600">{fmt$(tco)}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full">
                      <div className="h-full bg-red-400 rounded-full" style={{width:`${(tco/65800*100).toFixed(0)}%`}} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* IFTA CTA */}
      <div className="bg-slate-900 rounded-xl p-5 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-white">IFTA Q1 2025 Report Ready</h2>
          <p className="text-xs text-slate-400 mt-0.5">Quarterly fuel tax report for 45 vehicles across TX, NM, LA, OK corridors.</p>
          <p className="text-xs text-red-400 font-medium mt-1">⚠️ Q1 filing deadline was April 30 — file immediately to avoid penalties</p>
        </div>
        <button className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-emerald-500 text-white text-xs font-semibold rounded-xl hover:bg-emerald-400 transition-colors">
          <Download className="w-3.5 h-3.5" /> Export IFTA Q1
        </button>
      </div>
    </div>
  );
}
