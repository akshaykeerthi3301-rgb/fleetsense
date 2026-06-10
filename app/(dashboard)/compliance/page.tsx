"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, Clock, CheckCircle, FileCheck, RefreshCw, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComplianceItem } from "@/lib/types";
import { COMPLIANCE_ITEMS } from "@/lib/data";

export default function CompliancePage() {
  const [items, setItems] = useState<ComplianceItem[]>(COMPLIANCE_ITEMS);
  const [filter, setFilter] = useState<"all"|"overdue"|"due_soon"|"compliant">("all");
  const [resolving, setResolving] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ created: number; skipped: number } | null>(null);

  useEffect(() => {
    fetch("/api/compliance")
      .then(r => r.ok ? r.json() : null)
      .then(d => d && d.length > 0 && setItems(d));
  }, []);

  const overdue   = items.filter(c => c.status === "overdue");
  const due_soon  = items.filter(c => c.status === "due_soon");
  const compliant = items.filter(c => c.status === "compliant");
  const filtered  = filter === "all" ? items : items.filter(c => c.status === filter);

  async function syncNHTSA() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/nhtsa-sync", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setSyncResult({ created: data.created ?? 0, skipped: data.skipped ?? 0 });
        // Refresh compliance items
        const fresh = await fetch("/api/compliance");
        if (fresh.ok) {
          const d = await fresh.json();
          if (d?.length > 0) setItems(d);
        }
      }
    } catch {}
    setSyncing(false);
  }

  async function resolve(id: string) {
    setResolving(id);
    try {
      const res = await fetch("/api/compliance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "compliant" }),
      });
      if (res.ok) {
        setItems(prev => prev.map(c => c.id === id ? { ...c, status: "compliant" as const } : c));
      }
    } catch {}
    setResolving(null);
  }

  const statusIcon = (s: string) => {
    if (s === "overdue")   return <AlertTriangle className="w-4 h-4 text-red-500" />;
    if (s === "due_soon")  return <Clock className="w-4 h-4 text-amber-500" />;
    return <CheckCircle className="w-4 h-4 text-emerald-500" />;
  };

  const statusBg = (s: string) => {
    if (s === "overdue")  return "border-red-200 bg-red-50/40";
    if (s === "due_soon") return "border-amber-200 bg-amber-50/40";
    return "border-gray-200";
  };

  const priorityBadge = (p: string) => {
    if (p === "critical") return "bg-red-100 text-red-700";
    if (p === "high")     return "bg-orange-100 text-orange-700";
    if (p === "medium")   return "bg-amber-100 text-amber-700";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-red-700">{overdue.length}</p>
            <p className="text-xs text-red-600">Overdue</p>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-amber-700">{due_soon.length}</p>
            <p className="text-xs text-amber-600">Due Soon</p>
          </div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-700">{compliant.length}</p>
            <p className="text-xs text-emerald-600">Compliant</p>
          </div>
        </div>
      </div>

      {/* Filters + NHTSA Sync */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-2 flex-wrap">
        {(["all","overdue","due_soon","compliant"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn("px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all",
              filter === f ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            )}>{f.replace("_"," ")}</button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {syncResult && (
            <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              +{syncResult.created} recall{syncResult.created !== 1 ? "s" : ""} added
            </span>
          )}
          <button
            onClick={syncNHTSA}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", syncing && "animate-spin")} />
            {syncing ? "Syncing NHTSA…" : "Sync NHTSA Recalls"}
          </button>
        </div>
      </div>

      {/* Items */}
      <div className="space-y-2">
        {filtered.map(c => (
          <div key={c.id} className={cn("bg-white rounded-xl border p-4 hover:shadow-sm transition-shadow", statusBg(c.status))}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5">{statusIcon(c.status)}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900">{c.item}</p>
                    <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded capitalize", priorityBadge(c.priority))}>
                      {c.priority}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">Due: {c.dueDate}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <FileCheck className="w-3 h-3" /> {c.category}
                  </span>
                  {c.vehicleUnit && <span className="text-xs text-blue-600">🚛 {c.vehicleUnit}</span>}
                  {c.driverName && <span className="text-xs text-purple-600">👤 {c.driverName}</span>}
                </div>
                {c.notes && <p className="text-xs text-gray-500 mt-1">{c.notes}</p>}
              </div>
              {c.status !== "compliant" && (
                <button
                  onClick={() => resolve(c.id)}
                  disabled={resolving === c.id}
                  className="shrink-0 text-xs font-medium px-3 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors flex items-center gap-1.5">
                  {resolving === c.id ? (
                    <><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Resolving</>
                  ) : "Resolve"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
