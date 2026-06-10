"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Shield, Star, TrendingDown, CheckCircle } from "lucide-react";
import { cn, fmt$ } from "@/lib/utils";
import { INSURANCE_CARRIERS, VEHICLES, DRIVERS } from "@/lib/data";

export default function InsurancePage() {
  const current = INSURANCE_CARRIERS.find(c => c.isCurrent)!;
  const bestAlt = [...INSURANCE_CARRIERS].filter(c => !c.isCurrent).sort((a,b) => a.annualPremium - b.annualPremium)[0];
  const potentialSaving = current.annualPremium - bestAlt.annualPremium;

  const avgRisk = (VEHICLES.reduce((s,v) => s+v.insuranceRiskFactor, 0) / VEHICLES.length).toFixed(2);
  const highRisk = VEHICLES.filter(v => v.insuranceRiskFactor > 1.4).length;
  const coachingNeeded = DRIVERS.filter(d => d.coachingFlag).length;

  const chartData = INSURANCE_CARRIERS.map(c => ({
    name: c.name.split(" ")[0],
    premium: c.annualPremium,
    isCurrent: c.isCurrent,
  }));

  return (
    <div className="space-y-5">
      {/* Top KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Current Premium</p>
          <p className="text-2xl font-bold text-gray-900">{fmt$(current.annualPremium)}</p>
          <p className="text-xs text-gray-500">per year</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-xs text-emerald-700 mb-1">Potential Savings</p>
          <p className="text-2xl font-bold text-emerald-700">{fmt$(potentialSaving)}</p>
          <p className="text-xs text-emerald-600">vs {bestAlt.name.split(" ")[0]}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Fleet Risk Factor</p>
          <p className="text-2xl font-bold text-gray-900">{avgRisk}x</p>
          <p className="text-xs text-gray-500">{highRisk} high-risk vehicles</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Coaching Needed</p>
          <p className="text-2xl font-bold text-amber-600">{coachingNeeded}</p>
          <p className="text-xs text-gray-500">drivers · impacts rate</p>
        </div>
      </div>

      {/* Premium Comparison Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Annual Premium Comparison</h2>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => fmt$(v)} />
            <Bar dataKey="premium" radius={[6,6,0,0]}
              fill="#10b981"
              label={{ position:"top", fontSize:10, formatter: (v: number) => fmt$(v) }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Carrier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {INSURANCE_CARRIERS.map(c => (
          <div key={c.id} className={cn("bg-white rounded-xl border p-5 hover:shadow-md transition-shadow",
            c.isCurrent ? "border-blue-300 ring-1 ring-blue-200" :
            c === bestAlt ? "border-emerald-300 ring-1 ring-emerald-200" : "border-gray-200"
          )}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{c.name}</h3>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-[10px] text-gray-500">AM Best {c.rating}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                {c.isCurrent && <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Current</span>}
                {c === bestAlt && !c.isCurrent && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                    <TrendingDown className="w-2.5 h-2.5" /> Best Rate
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-3">
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-gray-500">Annual</p>
                <p className="text-sm font-bold text-gray-900">{fmt$(c.annualPremium)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-gray-500">Deductible</p>
                <p className="text-sm font-bold text-gray-900">{fmt$(c.deductible)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-[10px] text-gray-500">Coverage</p>
                <p className="text-sm font-bold text-gray-900">${(c.coverageLimit/1000000).toFixed(0)}M</p>
              </div>
            </div>

            {c.discount && (
              <div className="flex items-center gap-1.5 p-2 bg-emerald-50 rounded-lg mb-3">
                <CheckCircle className="w-3 h-3 text-emerald-500 shrink-0" />
                <p className="text-[11px] text-emerald-700">{c.discount}</p>
              </div>
            )}

            <p className="text-[11px] text-gray-500">{c.notes}</p>
            <p className="text-[10px] text-gray-400 mt-1">Renewal: {c.renewal}</p>
          </div>
        ))}
      </div>

      {/* Risk Reduction Tips */}
      <div className="bg-slate-900 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-3">💡 How to reduce your premium by up to {fmt$(potentialSaving)}/year</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { title:"Reduce coaching-needed drivers", desc:`${coachingNeeded} drivers flagged. Address safety scores to qualify for Canal Insurance's 8% safety program discount.`, saving:"~$14,900" },
            { title:"Install dashcams on all vehicles", desc:`Great West Casualty offers 5% dashcam discount. ${VEHICLES.filter(v=>v.healthScore<50).length} at-risk vehicles especially benefit.`, saving:"~$8,640" },
            { title:"Repair high-risk vehicles", desc:`${highRisk} vehicles have risk factor >1.4x. Completing scheduled maintenance lowers risk score and unlocks lower rates.`, saving:"~$6,200" },
          ].map(tip => (
            <div key={tip.title} className="bg-white/10 rounded-lg p-3">
              <p className="text-xs font-semibold text-white mb-1">{tip.title}</p>
              <p className="text-[11px] text-slate-300 mb-2">{tip.desc}</p>
              <p className="text-xs font-bold text-emerald-400">Save {tip.saving}/yr</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
