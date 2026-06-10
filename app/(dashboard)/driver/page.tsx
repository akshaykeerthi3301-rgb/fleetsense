"use client";

import { useState } from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";
import { CheckCircle, AlertTriangle, Camera, ChevronUp } from "lucide-react";
import { cn, healthColor } from "@/lib/utils";
import { DRIVERS, VEHICLES } from "@/lib/data";

const ME = DRIVERS.find(d => d.id === "D001")!;
const MY_VEHICLE = VEHICLES.find(v => v.assignedDriverId === "D001");

const DVIR_GROUPS = [
  { group:"Exterior", items:["Lights (headlights, brake lights, turn signals)","Tires (pressure, tread, sidewall condition)","Mirrors (adjustment, cracks)","Body (dents, damage, unsecured panels)"] },
  { group:"Mechanical",items:["Brakes (pedal feel, air pressure)","Engine (oil level, coolant, belts)","Fluid levels (transmission, power steering, washer)","Air filter (if accessible)"] },
  { group:"Cab",       items:["Seatbelt (buckle, retract)","Horn (functional)","Wipers (blades, fluid)","Dashboard warning lights"] },
  { group:"Cargo",     items:["Cargo secured (no shifting)","Doors / seals intact"] },
];

const COACHING_TIPS = [
  { title:"Reduce Idle Time",  icon:"⏱",  tip:`Your idle time is ${ME.idleHoursMonth} hours this month. Set engine auto-shutoff to 5 minutes to save ~$${Math.round(ME.fuelWastedIdleGallons*3.84)} in fuel.` },
  { title:"Smooth Braking",    icon:"🛑",  tip:`${ME.hardBrakingMonth} hard-braking events this month. Increase following distance to 6 seconds to reduce brake wear and improve fuel efficiency.`           },
  { title:"Speed Management",  icon:"🚦",  tip:`${ME.speedViolationsMonth} speed violations recorded. Cruise control on highways saves 7-14% fuel and keeps your score high.`                             },
];

export default function DriverPortalPage() {
  const [tab, setTab] = useState<"stats"|"dvir"|"coaching">("stats");
  const [checklist, setChecklist] = useState<Record<string,boolean>>({});
  const [defects, setDefects] = useState<Record<string,boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  function toggle(item: string) { setChecklist(p => ({ ...p, [item]: !p[item] })); }
  function toggleDefect(item: string) { setDefects(p => ({ ...p, [item]: !p[item] })); }

  const allChecked = DVIR_GROUPS.flatMap(g => g.items).every(i => checklist[i]);

  const radialData = [{ name:"score", value: ME.safetyScore, fill:"#10b981" }];

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Driver Header */}
      <div className="bg-slate-900 rounded-2xl p-5 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center text-xl font-bold">
              {ME.name.split(" ").map(n=>n[0]).join("")}
            </div>
            <div>
              <p className="font-bold text-base">{ME.name}</p>
              <p className="text-slate-400 text-xs">CDL Class {ME.licenseClass} · {MY_VEHICLE?.unit ?? "No vehicle"}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={cn("text-3xl font-bold", healthColor(ME.safetyScore))}>{ME.safetyScore}</p>
            <p className="text-slate-400 text-xs">Safety Score</p>
            <div className="flex items-center justify-end gap-1 mt-1">
              <ChevronUp className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-emerald-400">+3 pts this week</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label:"Miles Today",   value:"284 mi" },
            { label:"Idle Hrs",      value:`${ME.idleHoursMonth}h` },
            { label:"Hard Brakes",   value:`${ME.hardBrakingMonth}` },
          ].map(m => (
            <div key={m.label} className="bg-white/10 rounded-xl p-2.5 text-center">
              <p className="text-sm font-bold text-white">{m.value}</p>
              <p className="text-[10px] text-slate-400">{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex border-b border-gray-200">
          {(["stats","dvir","coaching"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn("flex-1 py-3 text-xs font-medium capitalize border-b-2 transition-colors",
                tab===t ? "border-emerald-500 text-emerald-600" : "border-transparent text-gray-500"
              )}>{t === "dvir" ? "Pre-Trip DVIR" : t === "coaching" ? "Coaching" : "Today's Stats"}</button>
          ))}
        </div>

        <div className="p-4">
          {tab === "stats" && (
            <div className="space-y-3">
              <div className="flex justify-center">
                <div className="relative w-32 h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart innerRadius="60%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
                      <RadialBar dataKey="value" background={{ fill:"#f1f5f9" }} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className={cn("text-2xl font-bold", healthColor(ME.safetyScore))}>{ME.safetyScore}</p>
                    <p className="text-[10px] text-gray-500">/ 100</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { label:"Miles This Month",    value:`${ME.milesDrivenMonth.toLocaleString()} mi`, warn:false },
                  { label:"Idle Hours",          value:`${ME.idleHoursMonth} hrs`,                   warn:ME.idleHoursMonth>6 },
                  { label:"Hard Braking Events", value:`${ME.hardBrakingMonth}`,                     warn:ME.hardBrakingMonth>5 },
                  { label:"Speed Violations",    value:`${ME.speedViolationsMonth}`,                 warn:ME.speedViolationsMonth>2 },
                  { label:"Fuel Wasted (Idle)",  value:`${ME.fuelWastedIdleGallons} gal`,            warn:ME.fuelWastedIdleGallons>15 },
                  { label:"Assigned Vehicle",    value:MY_VEHICLE?.unit ?? "—",                     warn:false },
                ].map(m => (
                  <div key={m.label} className={cn("p-2.5 rounded-xl", m.warn ? "bg-amber-50 border border-amber-200" : "bg-gray-50")}>
                    <p className="text-gray-400">{m.label}</p>
                    <p className={cn("font-semibold mt-0.5", m.warn ? "text-amber-700" : "text-gray-800")}>{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "dvir" && (
            <div className="space-y-4">
              {submitted ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                  <p className="text-sm font-bold text-gray-900">DVIR Submitted</p>
                  <p className="text-xs text-gray-500 mt-1">Pre-trip inspection recorded at {new Date().toLocaleTimeString()}</p>
                  <button onClick={() => { setSubmitted(false); setChecklist({}); setDefects({}); }}
                    className="mt-4 text-xs font-medium text-emerald-600 underline">Start new inspection</button>
                </div>
              ) : (
                <>
                  {DVIR_GROUPS.map(g => (
                    <div key={g.group}>
                      <p className="text-xs font-semibold text-gray-700 mb-2">{g.group}</p>
                      <div className="space-y-1.5">
                        {g.items.map(item => (
                          <div key={item} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-lg">
                            <input type="checkbox" checked={!!checklist[item]} onChange={() => toggle(item)}
                              className="w-4 h-4 rounded accent-emerald-500 shrink-0" />
                            <span className="flex-1 text-xs text-gray-700">{item}</span>
                            <button onClick={() => toggleDefect(item)}
                              className={cn("text-[10px] px-2 py-0.5 rounded border transition-colors shrink-0",
                                defects[item] ? "bg-red-100 border-red-300 text-red-600" : "bg-white border-gray-200 text-gray-400 hover:border-red-300"
                              )}>
                              {defects[item] ? <AlertTriangle className="w-3 h-3" /> : "OK"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-2">
                    <button className="flex items-center gap-1.5 text-xs text-gray-500 border border-gray-200 px-3 py-2 rounded-lg hover:bg-gray-50">
                      <Camera className="w-3.5 h-3.5" /> Add Photo
                    </button>
                    <button disabled={!allChecked} onClick={() => setSubmitted(true)}
                      className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 bg-emerald-600 text-white rounded-xl disabled:opacity-40 hover:bg-emerald-700 transition-colors">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Submit DVIR ({Object.values(checklist).filter(Boolean).length}/{DVIR_GROUPS.flatMap(g=>g.items).length})
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "coaching" && (
            <div className="space-y-3">
              <div className="text-center pb-2">
                <p className="text-xs text-gray-500">Your safety score vs fleet average</p>
                <div className="flex items-center justify-center gap-6 mt-2">
                  <div>
                    <p className={cn("text-2xl font-bold", healthColor(ME.safetyScore))}>{ME.safetyScore}</p>
                    <p className="text-[10px] text-gray-400">You</p>
                  </div>
                  <div className="w-px h-8 bg-gray-200" />
                  <div>
                    <p className="text-2xl font-bold text-gray-700">{Math.round(DRIVERS.reduce((s,d)=>s+d.safetyScore,0)/DRIVERS.length)}</p>
                    <p className="text-[10px] text-gray-400">Fleet Avg</p>
                  </div>
                </div>
              </div>

              {COACHING_TIPS.map(tip => (
                <div key={tip.title} className="bg-blue-50 border border-blue-100 rounded-xl p-3.5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-base">{tip.icon}</span>
                    <p className="text-xs font-semibold text-blue-900">{tip.title}</p>
                  </div>
                  <p className="text-[11px] text-blue-700 leading-relaxed">{tip.tip}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
