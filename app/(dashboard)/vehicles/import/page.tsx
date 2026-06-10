"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, CheckCircle, XCircle, AlertTriangle, Upload, Truck, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DecodedVehicle {
  vin: string;
  valid: boolean;
  error?: string;
  make?: string;
  model?: string;
  year?: number;
  type?: string;
  bodyClass?: string;
  gvwr?: string;
  fuelType?: string;
  recallCount?: number;
  // user-editable fields
  unit: string;
  plate: string;
  mileage: string;
  locationCity: string;
  status: string;
}

const TYPE_LABELS: Record<string, string> = {
  semi: "Semi / Tractor", box: "Box Truck", van: "Van",
  pickup: "Pickup", flatbed: "Flatbed",
};

const SAMPLE_VINS = [
  "1XPBDP9X0MD330123",
  "3AKJGLD57FSGF6789",
  "1FUJGLD57GLGR4567",
].join("\n");

export default function VehicleImportPage() {
  const [vinInput, setVinInput]     = useState("");
  const [decoding, setDecoding]     = useState(false);
  const [decoded, setDecoded]       = useState<DecodedVehicle[]>([]);
  const [importing, setImporting]   = useState(false);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [errors, setErrors]         = useState<Record<string, string>>({});
  const [step, setStep]             = useState<"input" | "preview">("input");

  async function decodeVINs() {
    const vins = vinInput.split(/[\n,;]+/).map(v => v.trim()).filter(Boolean);
    if (vins.length === 0) return;
    setDecoding(true);
    setErrors({});

    try {
      const res = await fetch("/api/nhtsa/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vins }),
      });
      const data = await res.json();

      const rows: DecodedVehicle[] = (data.results ?? []).map((r: DecodedVehicle, i: number) => ({
        ...r,
        unit:         `FL-${String(i + 1).padStart(3, "0")}`,
        plate:        "",
        mileage:      "0",
        locationCity: "",
        status:       "active",
      }));

      setDecoded(rows);
      setStep("preview");
    } catch {
      setErrors({ global: "Failed to reach NHTSA API. Check your connection." });
    }
    setDecoding(false);
  }

  function updateRow(vin: string, field: keyof DecodedVehicle, value: string) {
    setDecoded(prev => prev.map(r => r.vin === vin ? { ...r, [field]: value } : r));
  }

  async function importVehicle(row: DecodedVehicle) {
    if (!row.valid || importedIds.has(row.vin)) return;

    const body = {
      unit:          row.unit,
      make:          row.make,
      model:         row.model,
      year:          row.year,
      type:          row.type,
      vin:           row.vin,
      plate:         row.plate,
      status:        row.status,
      mileage:       Number(row.mileage) || 0,
      locationCity:  row.locationCity,
      fuelEfficiency: row.type === "semi" ? 6.5 : row.type === "van" ? 18 : row.type === "pickup" ? 20 : 8,
    };

    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setImportedIds(prev => new Set([...prev, row.vin]));
      setErrors(prev => { const n = { ...prev }; delete n[row.vin]; return n; });
    } else {
      const err = await res.json();
      setErrors(prev => ({ ...prev, [row.vin]: err.error ?? "Import failed" }));
    }
  }

  async function importAll() {
    setImporting(true);
    const pending = decoded.filter(r => r.valid && !importedIds.has(r.vin));
    for (const row of pending) {
      await importVehicle(row);
    }
    setImporting(false);
  }

  const validRows    = decoded.filter(r => r.valid);
  const invalidRows  = decoded.filter(r => !r.valid);
  const pendingCount = validRows.filter(r => !importedIds.has(r.vin)).length;
  const doneCount    = importedIds.size;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Back */}
      <Link href="/vehicles"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Vehicles
      </Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
            <Upload className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Import Fleet via NHTSA</h1>
            <p className="text-xs text-gray-500">Paste VINs → NHTSA decodes make/model/year + recalls automatically</p>
          </div>
        </div>
      </div>

      {step === "input" && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              VINs <span className="text-gray-400 font-normal">(one per line, or comma-separated — max 50)</span>
            </label>
            <textarea
              value={vinInput}
              onChange={e => setVinInput(e.target.value)}
              rows={8}
              placeholder={"Paste your fleet VINs here, one per line:\n\n1XPBDP9X0MD330123\n3AKJGLD57FSGF6789\n..."}
              className="w-full font-mono text-sm bg-gray-50 border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 resize-none"
            />
            <p className="text-[10px] text-gray-400 mt-1">
              {vinInput.split(/[\n,;]+/).map(v => v.trim()).filter(Boolean).length} VINs entered
            </p>
          </div>

          {errors.global && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              <XCircle className="w-4 h-4 shrink-0" />
              {errors.global}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={decodeVINs}
              disabled={decoding || !vinInput.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {decoding
                ? <><RefreshCw className="w-4 h-4 animate-spin" /> Decoding with NHTSA…</>
                : <><Search className="w-4 h-4" /> Decode VINs</>
              }
            </button>
            <button
              onClick={() => setVinInput(SAMPLE_VINS)}
              className="text-xs text-indigo-600 hover:underline"
            >
              Try sample VINs
            </button>
          </div>
        </div>
      )}

      {step === "preview" && decoded.length > 0 && (
        <>
          {/* Summary bar */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-gray-700">{validRows.length} decoded</span>
            </div>
            {invalidRows.length > 0 && (
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-500" />
                <span className="text-sm text-red-600">{invalidRows.length} invalid</span>
              </div>
            )}
            {doneCount > 0 && (
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-500" />
                <span className="text-sm text-blue-600">{doneCount} imported</span>
              </div>
            )}
            <div className="ml-auto flex items-center gap-3">
              <button onClick={() => { setStep("input"); setDecoded([]); setImportedIds(new Set()); }}
                className="text-xs text-gray-500 hover:text-gray-700 underline">
                ← Edit VINs
              </button>
              {pendingCount > 0 && (
                <button onClick={importAll} disabled={importing}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 disabled:opacity-60 transition-colors">
                  {importing
                    ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Importing…</>
                    : <><Upload className="w-3.5 h-3.5" /> Import All ({pendingCount})</>
                  }
                </button>
              )}
              {pendingCount === 0 && doneCount > 0 && (
                <Link href="/vehicles"
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700 transition-colors">
                  <Truck className="w-3.5 h-3.5" /> View Fleet →
                </Link>
              )}
            </div>
          </div>

          {/* Invalid VINs */}
          {invalidRows.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-red-700 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Invalid VINs (will not be imported)
              </p>
              <div className="space-y-1">
                {invalidRows.map(r => (
                  <p key={r.vin} className="text-xs text-red-600 font-mono">
                    {r.vin} — {r.error}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Vehicle cards */}
          <div className="space-y-3">
            {validRows.map(row => {
              const done  = importedIds.has(row.vin);
              const error = errors[row.vin];
              return (
                <div key={row.vin}
                  className={cn(
                    "bg-white rounded-xl border p-4 transition-all",
                    done  ? "border-emerald-300 bg-emerald-50/30" : "border-gray-200",
                    error ? "border-red-300 bg-red-50/20" : ""
                  )}>
                  <div className="flex items-start gap-4">
                    {/* NHTSA data (read-only) */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                          <Truck className="w-3.5 h-3.5 text-slate-600" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {row.year} {row.make} {row.model}
                          </p>
                          <p className="text-[10px] text-gray-400 font-mono">{row.vin}</p>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-medium">
                          {TYPE_LABELS[row.type ?? ""] ?? row.type}
                        </span>
                        {(row.recallCount ?? 0) > 0 && (
                          <span className="text-[10px] px-2 py-0.5 bg-red-100 text-red-700 rounded-full font-medium flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            {row.recallCount} recall{row.recallCount !== 1 ? "s" : ""}
                          </span>
                        )}
                        {done && (
                          <span className="ml-auto text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-medium flex items-center gap-0.5">
                            <CheckCircle className="w-2.5 h-2.5" /> Imported
                          </span>
                        )}
                      </div>

                      {row.bodyClass && (
                        <p className="text-[10px] text-gray-400 mb-2">
                          {row.bodyClass}{row.gvwr ? ` · ${row.gvwr}` : ""}{row.fuelType ? ` · ${row.fuelType}` : ""}
                        </p>
                      )}

                      {/* Editable fields */}
                      {!done && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                          <div>
                            <label className="block text-[10px] text-gray-500 mb-0.5 font-medium">Unit #*</label>
                            <input
                              value={row.unit}
                              onChange={e => updateRow(row.vin, "unit", e.target.value)}
                              placeholder="FL-001"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 mb-0.5 font-medium">License Plate</label>
                            <input
                              value={row.plate}
                              onChange={e => updateRow(row.vin, "plate", e.target.value)}
                              placeholder="ABC-1234"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 mb-0.5 font-medium">Current Mileage</label>
                            <input
                              value={row.mileage}
                              onChange={e => updateRow(row.vin, "mileage", e.target.value)}
                              placeholder="0"
                              type="number"
                              min={0}
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-gray-500 mb-0.5 font-medium">Home Base / City</label>
                            <input
                              value={row.locationCity}
                              onChange={e => updateRow(row.vin, "locationCity", e.target.value)}
                              placeholder="Dallas, TX"
                              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400"
                            />
                          </div>
                        </div>
                      )}

                      {error && (
                        <p className="text-[11px] text-red-600 mt-1.5 flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> {error}
                        </p>
                      )}
                    </div>

                    {/* Import button (single) */}
                    {!done && (
                      <button
                        onClick={() => importVehicle(row)}
                        disabled={importing || !row.unit}
                        className="shrink-0 px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                      >
                        Import
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
