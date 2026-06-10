"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Truck, AlertTriangle, Wrench, Activity, Calendar, Gauge, ShieldAlert, ExternalLink } from "lucide-react";
import { cn, healthBg, healthColor, statusBadge, fmtMiles, fmt$, severityBg } from "@/lib/utils";
import type { Vehicle, MaintenancePrediction } from "@/lib/types";
import { VEHICLES, MAINTENANCE_PREDICTIONS, DRIVERS } from "@/lib/data";

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [vehicle, setVehicle] = useState<Vehicle | null>(
    VEHICLES.find(v => v.id === id) ?? null
  );
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<MaintenancePrediction[]>(
    MAINTENANCE_PREDICTIONS.filter(p => p.vehicleId === id)
  );

  interface NHTSARecall {
    NHTSACampaignNumber: string;
    Component: string;
    Summary: string;
    Consequence: string;
    Remedy: string;
    ReportReceivedDate: string;
  }
  const [recalls, setRecalls] = useState<NHTSARecall[]>([]);
  const [recallsLoading, setRecallsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/vehicles").then(r => r.ok ? r.json() : null),
      fetch("/api/maintenance").then(r => r.ok ? r.json() : null),
    ]).then(([vehicleData, predData]) => {
      if (vehicleData) {
        const v = vehicleData.find((v: Vehicle) => v.id === id);
        if (v) setVehicle(v);
      }
      if (predData) {
        const preds = predData.filter((p: MaintenancePrediction) => p.vehicleId === id);
        if (preds.length > 0) setPredictions(preds);
      }
    }).finally(() => setLoading(false));

    // Fetch real NHTSA recalls
    fetch(`/api/recalls?vehicleId=${id}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.recalls) setRecalls(d.recalls); })
      .finally(() => setRecallsLoading(false));
  }, [id]);

  const driver = DRIVERS.find(d => d.id === vehicle?.assignedDriverId);

  if (!loading && !vehicle) return (
    <div className="text-center py-16 text-gray-400">
      <Truck className="w-10 h-10 mx-auto mb-3 opacity-30" />
      <p className="text-sm">Vehicle not found</p>
      <Link href="/vehicles" className="text-emerald-600 text-sm mt-2 inline-block hover:underline">
        ← Back to vehicles
      </Link>
    </div>
  );

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Back */}
      <Link href="/vehicles"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Vehicles
      </Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
              <Truck className="w-6 h-6 text-slate-600" />
            </div>
            <div>
              {loading ? (
                <>
                  <Skeleton className="h-6 w-24 mb-1" />
                  <Skeleton className="h-4 w-40" />
                </>
              ) : (
                <>
                  <h1 className="text-xl font-bold text-gray-900">{vehicle?.unit}</h1>
                  <p className="text-sm text-gray-500">
                    {vehicle?.year} {vehicle?.make} {vehicle?.model} · {vehicle?.type.toUpperCase()}
                  </p>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">VIN: {vehicle?.vin}</p>
                </>
              )}
            </div>
          </div>
          {!loading && vehicle && (
            <span className={cn("text-xs font-semibold px-3 py-1 rounded-full capitalize", statusBadge(vehicle.status))}>
              {vehicle.status}
            </span>
          )}
        </div>

        {/* Health Bar */}
        {vehicle && (
          <div className="mt-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-gray-500 font-medium">Health Score</span>
              <span className={cn("font-bold", healthColor(vehicle.healthScore))}>{vehicle.healthScore}/100</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div className={cn("h-full rounded-full transition-all", healthBg(vehicle.healthScore))}
                style={{ width: `${vehicle.healthScore}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {vehicle ? [
          { label: "Mileage",          value: fmtMiles(vehicle.mileage),                 icon: Gauge    },
          { label: "Engine Hours",     value: vehicle.engineHours.toLocaleString() + " h", icon: Activity },
          { label: "Monthly Fuel",     value: fmt$(vehicle.monthlyFuelCost),              icon: Gauge    },
          { label: "Fuel Efficiency",  value: vehicle.fuelEfficiency + " MPG",            icon: Activity },
          { label: "Location",         value: vehicle.locationCity,                       icon: Activity },
          { label: "Last Service",     value: vehicle.lastServiceDate,                    icon: Calendar },
          { label: "Next Service",     value: fmtMiles(vehicle.nextServiceMiles),         icon: Wrench   },
          { label: "Annual Maint.",    value: fmt$(vehicle.yearlyMaintCost),              icon: Wrench   },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-3">
            <p className="text-[10px] text-gray-500">{label}</p>
            <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
          </div>
        )) : Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>

      {/* Driver Assignment */}
      {vehicle && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Assigned Driver</h2>
          {driver ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-sm font-bold text-slate-600">
                {driver.name.split(" ").map(n => n[0]).join("")}
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">{driver.name}</p>
                <p className="text-xs text-gray-500">CDL Class {driver.licenseClass} · Safety score: {driver.safetyScore}</p>
                <p className="text-xs text-gray-400">{driver.phone}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-gray-500">Miles this month</p>
                <p className="text-sm font-bold text-gray-800">{driver.milesDrivenMonth.toLocaleString()}</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400">No driver assigned</p>
          )}
        </div>
      )}

      {/* DTC Codes */}
      {vehicle && vehicle.dtcCodes.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-700">Active Fault Codes</p>
            <div className="flex gap-2 flex-wrap mt-1.5">
              {vehicle.dtcCodes.map(code => (
                <span key={code} className="text-xs font-mono bg-red-100 text-red-700 px-2.5 py-1 rounded-lg">{code}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Maintenance Predictions */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Wrench className="w-4 h-4 text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-900">
            Maintenance Predictions {predictions.length > 0 ? `(${predictions.length})` : ""}
          </h2>
        </div>
        {predictions.length > 0 ? (
          <div className="space-y-3">
            {predictions.map(p => (
              <div key={p.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-xs font-semibold text-gray-800">{p.component}</p>
                    <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full capitalize", severityBg(p.severity))}>
                      {p.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{p.description}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] text-gray-400">
                      {p.daysUntilRecommended <= 0
                        ? `⚠️ Overdue ${Math.abs(p.daysUntilRecommended)}d`
                        : `📅 ${p.daysUntilRecommended}d away`}
                    </span>
                    <span className="text-[10px] text-gray-400">{p.probability}% probability</span>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="text-sm font-bold text-emerald-600">{fmt$(p.costIfActNow)}</p>
                  <p className="text-[10px] text-gray-400">act now</p>
                  <p className="text-[10px] text-red-500 line-through">{fmt$(p.costIfBreakdown)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-center text-gray-400 py-4">No active predictions for this vehicle</p>
        )}
      </div>

      {/* NHTSA Safety Recalls */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-500" />
            <h2 className="text-sm font-semibold text-gray-900">
              NHTSA Safety Recalls
              {!recallsLoading && recalls.length > 0 && (
                <span className="ml-1.5 text-[10px] font-medium bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">
                  {recalls.length}
                </span>
              )}
            </h2>
          </div>
          <a
            href={`https://www.nhtsa.gov/vehicle/recalls#${vehicle ? `${vehicle.year}/${vehicle.make.toUpperCase()}/${vehicle.model.toUpperCase()}/PV` : ""}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-indigo-600 hover:underline flex items-center gap-0.5"
          >
            nhtsa.gov <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>

        {recallsLoading ? (
          <div className="space-y-2">
            {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
          </div>
        ) : recalls.length === 0 ? (
          <div className="flex items-center gap-2 py-3 text-emerald-600">
            <span className="text-sm">✅</span>
            <p className="text-xs font-medium">No open safety recalls found for this vehicle.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recalls.map(r => (
              <div key={r.NHTSACampaignNumber} className="p-3 bg-red-50 border border-red-100 rounded-xl">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-xs font-semibold text-gray-900">{r.Component}</p>
                  <span className="shrink-0 text-[10px] font-mono bg-red-100 text-red-700 px-2 py-0.5 rounded">
                    {r.NHTSACampaignNumber}
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 leading-relaxed line-clamp-3">{r.Summary}</p>
                {r.Consequence && (
                  <p className="text-[10px] text-amber-700 mt-1.5">
                    <span className="font-medium">Risk:</span> {r.Consequence.slice(0, 140)}
                    {r.Consequence.length > 140 ? "…" : ""}
                  </p>
                )}
                {r.Remedy && (
                  <p className="text-[10px] text-emerald-700 mt-1">
                    <span className="font-medium">Remedy:</span> {r.Remedy.slice(0, 120)}
                    {r.Remedy.length > 120 ? "…" : ""}
                  </p>
                )}
                <p className="text-[10px] text-gray-400 mt-1.5">
                  Issued: {new Date(r.ReportReceivedDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
