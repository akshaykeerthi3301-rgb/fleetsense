"use client";

import { useState, useEffect } from "react";
import { ClipboardCheck, Plus, X, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { VEHICLES } from "@/lib/data";

interface DvirRecord {
  id: string;
  vehicleId: string;
  type: "pre_trip" | "post_trip";
  date: string;
  defects: string[];
  status: "satisfactory" | "unsatisfactory";
  odometer?: number | null;
  signature?: string | null;
  vehicle?: { unit: string; make: string; model: string };
  createdAt?: string;
}

const COMMON_DEFECTS = [
  "Brakes — Air pressure low",
  "Brakes — Slack adjuster out of adjustment",
  "Tires — Low pressure (< 80 PSI)",
  "Tires — Excessive tread wear",
  "Lights — Headlight(s) inoperative",
  "Lights — Brake light(s) inoperative",
  "Steering — Excessive play",
  "Mirrors — Cracked / missing",
  "Windshield — Cracked (driver's view)",
  "Coupling — Kingpin loose",
  "Fuel system — Leak detected",
  "Exhaust — Leak / unusual smoke",
];

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function DvirPage() {
  const [dvirs, setDvirs] = useState<DvirRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    vehicleId: VEHICLES[0]?.id ?? "",
    type: "pre_trip" as "pre_trip" | "post_trip",
    date: new Date().toISOString().split("T")[0],
    odometer: "",
    signature: "",
    selectedDefects: [] as string[],
    customDefect: "",
  });
  const [tab, setTab] = useState<"list" | "new">("list");

  useEffect(() => {
    fetch("/api/dvir")
      .then(r => r.ok ? r.json() : [])
      .then(d => setDvirs(d))
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    total:          dvirs.length,
    satisfactory:   dvirs.filter(d => d.status === "satisfactory").length,
    unsatisfactory: dvirs.filter(d => d.status === "unsatisfactory").length,
    today:          dvirs.filter(d => d.date === new Date().toISOString().split("T")[0]).length,
  };

  function toggleDefect(defect: string) {
    setForm(f => ({
      ...f,
      selectedDefects: f.selectedDefects.includes(defect)
        ? f.selectedDefects.filter(d => d !== defect)
        : [...f.selectedDefects, defect],
    }));
  }

  async function submitDvir() {
    setSubmitting(true);
    const allDefects = [
      ...form.selectedDefects,
      ...(form.customDefect.trim() ? [form.customDefect.trim()] : []),
    ];
    const vehicle = VEHICLES.find(v => v.id === form.vehicleId);
    try {
      const res = await fetch("/api/dvir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId:   form.vehicleId,
          vehicleUnit: vehicle?.unit,
          type:        form.type,
          date:        form.date,
          odometer:    form.odometer ? parseInt(form.odometer) : null,
          defects:     allDefects,
          signature:   form.signature || null,
        }),
      });
      if (res.ok) {
        const newDvir = await res.json();
        setDvirs(prev => [{ ...newDvir, vehicle: vehicle ? { unit: vehicle.unit, make: vehicle.make, model: vehicle.model } : undefined }, ...prev]);
        setForm({
          vehicleId: VEHICLES[0]?.id ?? "",
          type: "pre_trip",
          date: new Date().toISOString().split("T")[0],
          odometer: "",
          signature: "",
          selectedDefects: [],
          customDefect: "",
        });
        setTab("list");
      }
    } catch {}
    setSubmitting(false);
  }

  return (
    <div className="space-y-4">
      {/* Header + Summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          {loading ? <Skeleton className="h-8 w-12 mx-auto mb-1" /> : (
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          )}
          <p className="text-xs text-gray-500">Total DVIRs</p>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.satisfactory}</p>
          <p className="text-xs text-emerald-600">Satisfactory</p>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-700">{stats.unsatisfactory}</p>
          <p className="text-xs text-red-600">Defects Found</p>
        </div>
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 text-center">
          <p className="text-2xl font-bold text-blue-700">{stats.today}</p>
          <p className="text-xs text-blue-600">Completed Today</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between border-b border-gray-200 px-4">
          <div className="flex">
            {(["list","new"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors",
                  tab === t ? "border-emerald-500 text-emerald-600" : "border-transparent text-gray-500 hover:text-gray-700"
                )}>
                {t === "list" ? `Inspection Log (${dvirs.length})` : "New DVIR"}
              </button>
            ))}
          </div>
          {tab === "list" && (
            <button onClick={() => setTab("new")}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">
              <Plus className="w-3.5 h-3.5" /> New Inspection
            </button>
          )}
        </div>

        <div className="p-4">
          {tab === "list" ? (
            <div className="space-y-2">
              {loading ? Array.from({length:5}).map((_,i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />) :
              dvirs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <ClipboardCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No inspection records yet</p>
                  <p className="text-xs mt-1">Submit your first DVIR using the form above</p>
                </div>
              ) : (
                dvirs.map(d => (
                  <div key={d.id} className={cn(
                    "flex items-start gap-3 p-3.5 rounded-xl border transition-all",
                    d.status === "unsatisfactory" ? "bg-red-50/60 border-red-200" : "bg-white border-gray-200"
                  )}>
                    <div className="mt-0.5 shrink-0">
                      {d.status === "satisfactory"
                        ? <CheckCircle className="w-4 h-4 text-emerald-500" />
                        : <AlertTriangle className="w-4 h-4 text-red-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-xs font-semibold text-gray-900">
                          {d.vehicle?.unit ?? d.vehicleId}
                          {d.vehicle && ` — ${d.vehicle.make} ${d.vehicle.model}`}
                        </p>
                        <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded capitalize">
                          {d.type.replace("_", " ")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-gray-400">
                        <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" /> {d.date}</span>
                        {d.odometer && <span>🛣️ {d.odometer.toLocaleString()} mi</span>}
                        {d.signature && <span>✍️ {d.signature}</span>}
                      </div>
                      {d.defects.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {d.defects.map((def, i) => (
                            <span key={i} className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded">{def}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className={cn(
                      "shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize",
                      d.status === "satisfactory" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    )}>
                      {d.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          ) : (
            /* New DVIR Form */
            <div className="max-w-2xl space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Vehicle *</label>
                  <select
                    value={form.vehicleId}
                    onChange={e => setForm(f => ({ ...f, vehicleId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400">
                    {VEHICLES.map(v => (
                      <option key={v.id} value={v.id}>{v.unit} — {v.make} {v.model}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Inspection Type *</label>
                  <select
                    value={form.type}
                    onChange={e => setForm(f => ({ ...f, type: e.target.value as "pre_trip" | "post_trip" }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400">
                    <option value="pre_trip">Pre-Trip Inspection</option>
                    <option value="post_trip">Post-Trip Inspection</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Date *</label>
                  <input type="date" value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 mb-1 block">Odometer Reading (mi)</label>
                  <input type="number" value={form.odometer}
                    onChange={e => setForm(f => ({ ...f, odometer: e.target.value }))}
                    placeholder="e.g. 187420"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
                </div>
              </div>

              {/* Defects Checklist */}
              <div>
                <label className="text-xs font-medium text-gray-700 mb-2 block">
                  Defects Found
                  {form.selectedDefects.length > 0 && (
                    <span className="ml-2 bg-red-100 text-red-700 text-[10px] px-1.5 py-0.5 rounded-full font-semibold">
                      {form.selectedDefects.length} selected
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COMMON_DEFECTS.map(defect => (
                    <label key={defect}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-all",
                        form.selectedDefects.includes(defect)
                          ? "border-red-300 bg-red-50 text-red-700"
                          : "border-gray-200 text-gray-700 hover:bg-gray-50"
                      )}>
                      <input type="checkbox"
                        checked={form.selectedDefects.includes(defect)}
                        onChange={() => toggleDefect(defect)}
                        className="accent-red-500 shrink-0" />
                      <span className="leading-tight">{defect}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-2">
                  <input
                    value={form.customDefect}
                    onChange={e => setForm(f => ({ ...f, customDefect: e.target.value }))}
                    placeholder="Other defect (describe)..."
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Signature */}
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">Driver Signature (name)</label>
                <input
                  value={form.signature}
                  onChange={e => setForm(f => ({ ...f, signature: e.target.value }))}
                  placeholder="Driver's full name"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400"
                />
              </div>

              {/* Status preview */}
              <div className={cn(
                "p-3 rounded-xl border text-sm font-medium flex items-center gap-2",
                form.selectedDefects.length > 0 || form.customDefect.trim()
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-700"
              )}>
                {form.selectedDefects.length > 0 || form.customDefect.trim()
                  ? <><AlertTriangle className="w-4 h-4 shrink-0" /> Unsatisfactory — {form.selectedDefects.length + (form.customDefect.trim() ? 1 : 0)} defect(s) reported</>
                  : <><CheckCircle className="w-4 h-4 shrink-0" /> Satisfactory — No defects</>}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setTab("list"); setForm(f => ({ ...f, selectedDefects: [], customDefect: "" })); }}
                  className="flex-1 py-2.5 text-sm font-medium border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                  <X className="w-4 h-4" /> Cancel
                </button>
                <button
                  onClick={submitDvir}
                  disabled={submitting || !form.vehicleId}
                  className="flex-1 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
                  {submitting
                    ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</>
                    : <><ClipboardCheck className="w-4 h-4" /> Submit DVIR</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
