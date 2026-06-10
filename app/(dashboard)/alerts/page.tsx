"use client";

import { useState, useEffect } from "react";
import { Bell, CheckCheck, Filter, AlertTriangle } from "lucide-react";
import { cn, severityBg, severityDot } from "@/lib/utils";
import type { FleetAlert } from "@/lib/types";
import { FLEET_ALERTS } from "@/lib/data";

const ALERT_TYPES = ["all","maintenance","fuel","compliance","driver","geofence"] as const;
const SEVERITIES = ["all","critical","high","medium","low"] as const;

const RULE_CONFIG = [
  { label:"Critical engine fault detected",     channel:["SMS","Email","Slack"], on:true  },
  { label:"Predictive failure within 48 hours", channel:["Email","Slack"],       on:true  },
  { label:"Fuel anomaly / theft detected",      channel:["Email","Slack"],       on:true  },
  { label:"Driver safety score drops below 65", channel:["Email"],               on:true  },
  { label:"Compliance item expires in 7 days",  channel:["Email"],               on:true  },
  { label:"Geofence violation",                 channel:["SMS"],                 on:false },
  { label:"Vehicle goes offline > 2 hours",     channel:["SMS","Email"],         on:true  },
];

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<FleetAlert[]>(FLEET_ALERTS);
  const [typeFilter, setTypeFilter] = useState<typeof ALERT_TYPES[number]>("all");
  const [sevFilter, setSevFilter] = useState<typeof SEVERITIES[number]>("all");
  const [tab, setTab] = useState<"feed"|"rules">("feed");
  const [rules, setRules] = useState(RULE_CONFIG);

  useEffect(() => {
    fetch("/api/alerts")
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setAlerts(d));
  }, []);

  const filtered = alerts.filter(a => {
    if (typeFilter !== "all" && a.type !== typeFilter) return false;
    if (sevFilter !== "all" && a.severity !== sevFilter) return false;
    return true;
  });

  function acknowledge(id: string) {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
    fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, acknowledged: true }),
    }).catch(() => {});
  }
  function acknowledgeAll() {
    const ids = alerts.filter(a => !a.acknowledged).map(a => a.id);
    setAlerts(prev => prev.map(a => ({ ...a, acknowledged: true })));
    Promise.all(ids.map(id =>
      fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, acknowledged: true }),
      })
    )).catch(() => {});
  }

  const unacked = alerts.filter(a => !a.acknowledged).length;

  function fmtTime(ts: string) {
    const diff = Date.now() - new Date(ts).getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h > 24) return `${Math.floor(h/24)}d ago`;
    if (h > 0) return `${h}h ago`;
    return `${m}m ago`;
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label:"All",           value: alerts.length,                           bg:"bg-gray-100 text-gray-700" },
          { label:"Critical",      value: alerts.filter(a=>a.severity==="critical").length, bg:"bg-red-100 text-red-700" },
          { label:"High",          value: alerts.filter(a=>a.severity==="high").length,     bg:"bg-orange-100 text-orange-700" },
          { label:"Unacknowledged",value: unacked,                                  bg:"bg-blue-100 text-blue-700" },
          { label:"Acknowledged",  value: alerts.length - unacked,                 bg:"bg-emerald-100 text-emerald-700" },
        ].map(s => (
          <div key={s.label} className={cn("rounded-xl p-3 text-center", s.bg)}>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs font-medium mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex border-b border-gray-200">
          {(["feed","rules"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn("px-5 py-3 text-sm font-medium capitalize border-b-2 transition-colors",
                tab===t ? "border-emerald-500 text-emerald-600" : "border-transparent text-gray-500 hover:text-gray-700"
              )}>{t === "feed" ? `Alert Feed (${filtered.length})` : "Notification Rules"}</button>
          ))}
        </div>

        <div className="p-4">
          {tab === "feed" ? (
            <>
              {/* Filters */}
              <div className="flex flex-wrap gap-2 mb-4">
                <Filter className="w-4 h-4 text-gray-400 self-center shrink-0" />
                <div className="flex gap-1 flex-wrap">
                  {ALERT_TYPES.map(t => (
                    <button key={t} onClick={() => setTypeFilter(t)}
                      className={cn("px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-all",
                        typeFilter === t ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      )}>{t}</button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {SEVERITIES.map(s => (
                    <button key={s} onClick={() => setSevFilter(s)}
                      className={cn("px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-all",
                        sevFilter === s ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      )}>{s}</button>
                  ))}
                </div>
                {unacked > 0 && (
                  <button onClick={acknowledgeAll}
                    className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">
                    <CheckCheck className="w-3.5 h-3.5" /> Acknowledge All
                  </button>
                )}
              </div>

              {/* Alert List */}
              <div className="space-y-2">
                {filtered.map(a => (
                  <div key={a.id} className={cn(
                    "flex items-start gap-3 p-3.5 rounded-xl border transition-all",
                    a.acknowledged ? "opacity-50 bg-gray-50 border-gray-100" :
                    a.severity === "critical" ? "bg-red-50/60 border-red-200" :
                    a.severity === "high" ? "bg-orange-50/60 border-orange-200" : "bg-white border-gray-200"
                  )}>
                    <div className={cn("w-2.5 h-2.5 rounded-full mt-1.5 shrink-0", severityDot(a.severity))} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-xs font-semibold text-gray-900">{a.title}</p>
                        <span className={cn("text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0", severityBg(a.severity))}>
                          {a.severity}
                        </span>
                        <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded capitalize">{a.type}</span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">{a.message}</p>
                      <p className="text-[10px] text-gray-400 mt-1">{fmtTime(a.timestamp)} · {a.category}</p>
                    </div>
                    {!a.acknowledged && (
                      <button onClick={() => acknowledge(a.id)}
                        className="shrink-0 text-[11px] font-medium px-2.5 py-1 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 transition-colors">
                        Ack
                      </button>
                    )}
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No alerts match your filters</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                <p className="text-xs text-blue-700 font-medium">Delivery Channels</p>
                <div className="flex gap-4 mt-2">
                  {["SMS","Email","Slack"].map(ch => (
                    <label key={ch} className="flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-emerald-500" />
                      {ch}
                    </label>
                  ))}
                </div>
              </div>

              {rules.map((rule, i) => (
                <div key={i} className="flex items-center gap-3 p-3.5 bg-white border border-gray-200 rounded-xl hover:shadow-sm transition-shadow">
                  <AlertTriangle className={cn("w-4 h-4 shrink-0", rule.on ? "text-amber-500" : "text-gray-300")} />
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-800">{rule.label}</p>
                    <div className="flex gap-1 mt-1">
                      {rule.channel.map(ch => (
                        <span key={ch} className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">{ch}</span>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => setRules(prev => prev.map((r, j) => j === i ? { ...r, on: !r.on } : r))}
                    className={cn("relative w-10 h-5 rounded-full transition-colors shrink-0",
                      rule.on ? "bg-emerald-500" : "bg-gray-200"
                    )}>
                    <span className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all",
                      rule.on ? "left-5.5 left-[22px]" : "left-0.5"
                    )} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
