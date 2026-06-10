"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, Truck, Plus, Trash2, MapPin } from "lucide-react";
import { cn, statusBadge, healthColor } from "@/lib/utils";
import type { VehicleStatus, VehicleWithCoords } from "@/lib/types";
import { VEHICLES, DRIVERS } from "@/lib/data";

// Dynamic import to avoid SSR (Leaflet requires browser APIs)
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-slate-900 rounded-xl">
      <div className="text-center text-slate-400">
        <div className="w-8 h-8 border-2 border-slate-600 border-t-emerald-400 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm">Loading map…</p>
      </div>
    </div>
  ),
});

interface Geofence { id: string; name: string; lat: number; lng: number; radiusMiles: number; }

const STATUS_FILTER: (VehicleStatus | "all")[] = ["all","active","maintenance","idle","offline"];

// Per-vehicle heading (degrees) so they travel in a consistent direction
const headings: Record<string, number> = {};
function getHeading(id: string) {
  if (!headings[id]) headings[id] = Math.random() * 360;
  return headings[id];
}
// Slightly rotate heading each tick — simulates turns on a route
function nudgeHeading(id: string) {
  headings[id] = (headings[id] + (Math.random() * 20 - 10) + 360) % 360;
}

export default function MapPage() {
  const [vehicles, setVehicles] = useState<VehicleWithCoords[]>(
    VEHICLES.map(v => ({ ...v, locationX: v.locationX ?? 31.0, locationY: v.locationY ?? -100.0 }))
  );
  // Live positions: updated every 4 s for active vehicles
  const [positions, setPositions] = useState<Record<string, [number, number]>>({});
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithCoords | null>(null);
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | "all">("all");
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [showAddFence, setShowAddFence] = useState(false);
  const [newFence, setNewFence] = useState({ name: "", lat: "", lng: "", radiusMiles: "1.0" });
  const [addingFence, setAddingFence] = useState(false);
  const [showFences, setShowFences] = useState(false);

  // Fetch vehicles + geofences once
  useEffect(() => {
    fetch("/api/vehicles").then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return;
      setVehicles(d);
      // Seed initial positions from DB coordinates
      const init: Record<string, [number, number]> = {};
      d.forEach((v: VehicleWithCoords) => { init[v.id] = [v.locationX, v.locationY]; });
      setPositions(init);
    });
    fetch("/api/geofences").then(r => r.ok ? r.json() : null).then(d => d && setGeofences(d));
  }, []);

  // Simulate live GPS movement for active vehicles every 4 s
  useEffect(() => {
    const tick = setInterval(() => {
      setPositions(prev => {
        const next = { ...prev };
        vehicles.forEach(v => {
          if (v.status !== "active") return;          // only active trucks move
          const [lat, lng] = prev[v.id] ?? [v.locationX, v.locationY];
          nudgeHeading(v.id);
          const hdg = (getHeading(v.id) * Math.PI) / 180;
          const speed = 0.0004 + Math.random() * 0.0002;  // ~0.04 km per tick at map scale
          next[v.id] = [lat + Math.cos(hdg) * speed, lng + Math.sin(hdg) * speed];
        });
        return next;
      });
      setLastUpdated(new Date());
    }, 4000);
    return () => clearInterval(tick);
  }, [vehicles]);

  const displayed = statusFilter === "all" ? vehicles : vehicles.filter(v => v.status === statusFilter);
  const counts = {
    all:         vehicles.length,
    active:      vehicles.filter(v => v.status === "active").length,
    maintenance: vehicles.filter(v => v.status === "maintenance").length,
    idle:        vehicles.filter(v => v.status === "idle").length,
    offline:     vehicles.filter(v => v.status === "offline").length,
  };

  async function addGeofence() {
    if (!newFence.name || !newFence.lat || !newFence.lng) return;
    setAddingFence(true);
    try {
      const res = await fetch("/api/geofences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newFence.name,
          lat: parseFloat(newFence.lat),
          lng: parseFloat(newFence.lng),
          radiusMiles: parseFloat(newFence.radiusMiles),
        }),
      });
      if (res.ok) {
        const fence = await res.json();
        setGeofences(prev => [...prev, fence]);
        setNewFence({ name: "", lat: "", lng: "", radiusMiles: "1.0" });
        setShowAddFence(false);
      }
    } catch {}
    setAddingFence(false);
  }

  async function deleteGeofence(id: string) {
    try {
      await fetch("/api/geofences", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setGeofences(prev => prev.filter(g => g.id !== id));
    } catch {}
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-8rem)]">
      {/* Map */}
      <div className="flex-1 relative overflow-hidden rounded-xl">
        {/* Filter Pills overlay */}
        <div className="absolute top-3 left-3 z-[1000] flex gap-1 bg-white/90 backdrop-blur-sm shadow rounded-xl p-1">
          {STATUS_FILTER.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={cn("px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize transition-all",
                statusFilter === s ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"
              )}>
              {s} ({counts[s as keyof typeof counts]})
            </button>
          ))}
        </div>

        {/* Geofence toggle */}
        <button
          onClick={() => setShowFences(v => !v)}
          className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 px-3 py-1.5 bg-white/90 backdrop-blur-sm shadow rounded-lg text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors">
          <MapPin className="w-3.5 h-3.5" />
          Geofences ({geofences.length})
        </button>

        {/* Live indicator */}
        <div className="absolute bottom-3 left-3 z-[1000] flex items-center gap-2 bg-white/90 backdrop-blur-sm shadow rounded-lg px-2.5 py-1">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs text-emerald-600 font-medium">Live GPS</span>
          {lastUpdated && (
            <span className="text-[10px] text-gray-400">
              · updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
        </div>

        <LeafletMap
          vehicles={vehicles}
          filtered={displayed}
          positions={positions}
          geofences={geofences}
          selectedId={selectedVehicle?.id ?? null}
          onSelect={v => setSelectedVehicle(v)}
        />
      </div>

      {/* Side Panel */}
      <div className="w-72 flex flex-col gap-3 overflow-y-auto">
        {/* Vehicle Detail */}
        {selectedVehicle ? (
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Truck className="w-4 h-4 text-slate-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{selectedVehicle.unit}</p>
                  <p className="text-xs text-gray-500">{selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}</p>
                </div>
              </div>
              <button onClick={() => setSelectedVehicle(null)} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
            </div>

            <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize block w-fit", statusBadge(selectedVehicle.status))}>
              {selectedVehicle.status}
            </span>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-500">Health Score</span>
                <span className={cn("font-semibold", healthColor(selectedVehicle.healthScore))}>{selectedVehicle.healthScore}/100</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${
                  selectedVehicle.healthScore >= 85 ? "bg-emerald-500" :
                  selectedVehicle.healthScore >= 70 ? "bg-blue-500" :
                  selectedVehicle.healthScore >= 55 ? "bg-amber-500" :
                  selectedVehicle.healthScore >= 40 ? "bg-orange-500" : "bg-red-500"
                }`} style={{ width: `${selectedVehicle.healthScore}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-400">Location</p>
                <p className="font-medium">{selectedVehicle.locationCity}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-400">Driver</p>
                <p className="font-medium">{DRIVERS.find(d => d.id === selectedVehicle.assignedDriverId)?.name ?? "Unassigned"}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-400">Mileage</p>
                <p className="font-medium">{selectedVehicle.mileage.toLocaleString()} mi</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-gray-400">Fuel Eff.</p>
                <p className="font-medium">{selectedVehicle.fuelEfficiency} MPG</p>
              </div>
            </div>

            {selectedVehicle.dtcCodes.length > 0 && (
              <div className="flex items-start gap-2 p-2.5 bg-red-50 rounded-lg">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold text-red-700">Active Fault Codes</p>
                  <p className="text-[11px] text-red-600">{selectedVehicle.dtcCodes.join(", ")}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 text-center py-6">Click any vehicle marker to view details</p>
          </div>
        )}

        {/* Fleet Status */}
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-700 mb-3">Fleet Status</p>
          <div className="space-y-2">
            {(["active","maintenance","idle","offline"] as VehicleStatus[]).map(s => (
              <div key={s} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn("w-2 h-2 rounded-full", {
                    active:"bg-emerald-500", maintenance:"bg-amber-500", idle:"bg-slate-400", offline:"bg-red-500"
                  }[s])} />
                  <span className="text-xs text-gray-600 capitalize">{s}</span>
                </div>
                <span className="text-xs font-semibold text-gray-800">{counts[s]}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden flex">
            <div className="bg-emerald-500 h-full" style={{width:`${counts.active/Math.max(vehicles.length,1)*100}%`}} />
            <div className="bg-amber-500 h-full" style={{width:`${counts.maintenance/Math.max(vehicles.length,1)*100}%`}} />
            <div className="bg-slate-400 h-full" style={{width:`${counts.idle/Math.max(vehicles.length,1)*100}%`}} />
            <div className="bg-red-500 h-full" style={{width:`${counts.offline/Math.max(vehicles.length,1)*100}%`}} />
          </div>
        </div>

        {/* Geofences Panel */}
        {showFences && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-gray-700">Active Geofences</p>
              <button
                onClick={() => setShowAddFence(v => !v)}
                className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>

            {/* Add Geofence Form */}
            {showAddFence && (
              <div className="mb-3 p-3 bg-indigo-50 rounded-lg space-y-2">
                <input
                  value={newFence.name}
                  onChange={e => setNewFence(f => ({ ...f, name: e.target.value }))}
                  placeholder="Zone name"
                  className="w-full text-xs px-2.5 py-1.5 border border-indigo-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={newFence.lat}
                    onChange={e => setNewFence(f => ({ ...f, lat: e.target.value }))}
                    placeholder="Latitude"
                    type="number"
                    className="text-xs px-2.5 py-1.5 border border-indigo-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  />
                  <input
                    value={newFence.lng}
                    onChange={e => setNewFence(f => ({ ...f, lng: e.target.value }))}
                    placeholder="Longitude"
                    type="number"
                    className="text-xs px-2.5 py-1.5 border border-indigo-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    value={newFence.radiusMiles}
                    onChange={e => setNewFence(f => ({ ...f, radiusMiles: e.target.value }))}
                    placeholder="Radius (mi)"
                    type="number"
                    step="0.1"
                    className="flex-1 text-xs px-2.5 py-1.5 border border-indigo-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  />
                  <button
                    onClick={addGeofence}
                    disabled={addingFence}
                    className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                    {addingFence ? "…" : "Add"}
                  </button>
                </div>
              </div>
            )}

            {/* Geofence List */}
            <div className="space-y-1.5">
              {geofences.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-3">No geofences yet</p>
              ) : (
                geofences.map(g => (
                  <div key={g.id} className="flex items-center justify-between p-2 bg-indigo-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3 h-3 text-indigo-500" />
                      <div>
                        <p className="text-xs font-medium text-gray-800">{g.name}</p>
                        <p className="text-[10px] text-gray-400">{g.radiusMiles} mi · {g.lat.toFixed(3)}, {g.lng.toFixed(3)}</p>
                      </div>
                    </div>
                    <button onClick={() => deleteGeofence(g.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
