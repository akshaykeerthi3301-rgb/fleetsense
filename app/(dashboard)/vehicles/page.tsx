"use client";

import { useEffect, useState } from "react";
import { Search, Filter, AlertTriangle, Truck, Upload } from "lucide-react";
import Link from "next/link";
import { cn, statusBadge, healthBg, healthColor, fmtMiles, fmt$ } from "@/lib/utils";
import type { Vehicle, Driver } from "@/lib/types";

type VehicleWithDriver = Vehicle & { driver?: Driver | null };

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleWithDriver[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  useEffect(() => {
    fetch("/api/vehicles")
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setVehicles(d));
  }, []);

  const filtered = vehicles.filter(v => {
    if (search && !v.unit.toLowerCase().includes(search.toLowerCase()) &&
        !v.make.toLowerCase().includes(search.toLowerCase()) &&
        !v.model.toLowerCase().includes(search.toLowerCase()) &&
        !v.locationCity.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== "all" && v.status !== statusFilter) return false;
    if (typeFilter !== "all" && v.type !== typeFilter) return false;
    return true;
  });

  const statuses = ["all","active","maintenance","idle","offline"];
  const types = ["all","semi","box","van","pickup","flatbed"];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by unit, make, model, city..."
            className="pl-8 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400" />
        </div>
        <Filter className="w-4 h-4 text-gray-400 shrink-0" />
        <div className="flex gap-1">
          {statuses.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all",
                statusFilter === s ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}>{s}</button>
          ))}
        </div>
        <div className="flex gap-1">
          {types.map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all",
                typeFilter === t ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}>{t}</button>
          ))}
        </div>
        <span className="text-xs text-gray-500 ml-auto">{filtered.length} vehicles</span>
        <Link href="/vehicles/import"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition-colors">
          <Upload className="w-3.5 h-3.5" /> Import via VIN
        </Link>
      </div>

      {/* Empty state */}
      {vehicles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-xl border border-dashed border-gray-300">
          <Truck className="w-12 h-12 text-gray-200 mb-3" />
          <p className="text-sm font-semibold text-gray-500 mb-1">No vehicles in your fleet yet</p>
          <p className="text-xs text-gray-400 mb-4">Import your vehicles using their VINs — NHTSA fills in make, model, year &amp; open recalls automatically.</p>
          <Link href="/vehicles/import"
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
            <Upload className="w-4 h-4" /> Import Fleet via VIN
          </Link>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(v => (
          <Link key={v.id} href={`/vehicles/${v.id}`} className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer">
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Truck className="w-4 h-4 text-slate-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{v.unit}</p>
                  <p className="text-xs text-gray-500">{v.year} {v.make} {v.model}</p>
                </div>
              </div>
              <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize", statusBadge(v.status))}>
                {v.status}
              </span>
            </div>

            {/* Health Bar */}
            <div className="mb-3">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-500">Health Score</span>
                <span className={cn("font-semibold", healthColor(v.healthScore))}>{v.healthScore}/100</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={cn("h-full rounded-full transition-all", healthBg(v.healthScore))} style={{width:`${v.healthScore}%`}} />
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Mileage</p>
                <p className="font-semibold text-gray-800">{fmtMiles(v.mileage)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Engine Hrs</p>
                <p className="font-semibold text-gray-800">{v.engineHours.toLocaleString()} h</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Monthly Fuel</p>
                <p className="font-semibold text-gray-800">{fmt$(v.monthlyFuelCost)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-500">Fuel Eff.</p>
                <p className="font-semibold text-gray-800">{v.fuelEfficiency} MPG</p>
              </div>
            </div>

            {/* DTC Codes */}
            {v.dtcCodes.length > 0 && (
              <div className="flex items-center gap-1.5 p-2 bg-red-50 rounded-lg mb-3">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <p className="text-[11px] text-red-700 font-medium">{v.dtcCodes.join(", ")}</p>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>📍 {v.locationCity}</span>
              {v.driver ? (
                <span className="text-emerald-600 font-medium">👤 {v.driver.name}</span>
              ) : (
                <span className="text-gray-400">Unassigned</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
