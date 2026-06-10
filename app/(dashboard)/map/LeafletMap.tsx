"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import { useEffect } from "react";
import type { VehicleWithCoords } from "@/lib/types";

// Fix Leaflet default marker icon paths broken by webpack
delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Vehicle coordinates come directly from DB (locationX = lat, locationY = lng)
function vehicleCoords(v: VehicleWithCoords): [number, number] {
  return [v.locationX, v.locationY];
}

const STATUS_COLOR: Record<string, string> = {
  active:      "#10b981",
  maintenance: "#f59e0b",
  idle:        "#94a3b8",
  offline:     "#ef4444",
};

function createVehicleIcon(status: string, hasDTC: boolean) {
  const color = STATUS_COLOR[status] ?? "#94a3b8";
  const pulse = status === "active" ? `
    <circle cx="12" cy="12" r="9" fill="${color}" opacity="0.3">
      <animate attributeName="r" values="9;13;9" dur="2s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite"/>
    </circle>
  ` : "";
  const dtcDot = hasDTC ? `<circle cx="18" cy="6" r="4" fill="#ef4444" stroke="white" stroke-width="1.5"/>` : "";

  return L.divIcon({
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      ${pulse}
      <circle cx="12" cy="12" r="7" fill="${color}" stroke="white" stroke-width="2"/>
      ${dtcDot}
    </svg>`,
  });
}

function GeofenceCircles({ geofences }: { geofences: Array<{ id: string; name: string; lat: number; lng: number; radiusMiles: number }> }) {
  return (
    <>
      {geofences.map(g => (
        <Circle
          key={g.id}
          center={[g.lat, g.lng]}
          radius={g.radiusMiles * 1609.34}
          pathOptions={{ color: "#6366f1", fillColor: "#6366f1", fillOpacity: 0.08, weight: 2, dashArray: "6 4" }}
        >
          <Popup>
            <div className="text-xs">
              <p className="font-semibold text-indigo-700">📍 {g.name}</p>
              <p className="text-gray-500">{g.radiusMiles} mi radius</p>
            </div>
          </Popup>
        </Circle>
      ))}
    </>
  );
}

function FitBounds({ vehicles }: { vehicles: VehicleWithCoords[] }) {
  const map = useMap();
  useEffect(() => {
    if (vehicles.length === 0) return;
    const points = vehicles.map(v => vehicleCoords(v));
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [40, 40] });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

interface Props {
  vehicles: VehicleWithCoords[];
  filtered: VehicleWithCoords[];
  positions: Record<string, [number, number]>;
  geofences: Array<{ id: string; name: string; lat: number; lng: number; radiusMiles: number }>;
  selectedId: string | null;
  onSelect: (v: VehicleWithCoords | null) => void;
}

export default function LeafletMap({ vehicles, filtered, positions, geofences, selectedId, onSelect }: Props) {
  return (
    <MapContainer
      center={[31.0, -100.0]}
      zoom={6}
      style={{ height: "100%", width: "100%" }}
      className="rounded-xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds vehicles={vehicles} />
      <GeofenceCircles geofences={geofences} />
      {filtered.map(v => {
        const coords = positions[v.id] ?? vehicleCoords(v);
        return (
          <Marker
            key={v.id}
            position={coords}
            icon={createVehicleIcon(v.status, v.dtcCodes.length > 0)}
            eventHandlers={{
              click: () => onSelect(selectedId === v.id ? null : v),
            }}
          >
            <Popup>
              <div className="text-xs min-w-[140px]">
                <p className="font-bold text-gray-900 text-sm">{v.unit}</p>
                <p className="text-gray-500">{v.year} {v.make} {v.model}</p>
                <p className="text-gray-500 mt-1">📍 {v.locationCity}</p>
                <p className="text-gray-400 mt-0.5" style={{fontSize:"10px"}}>
                  {coords[0].toFixed(4)}, {coords[1].toFixed(4)}
                </p>
                <p className="mt-1">
                  <span className="font-medium">Health:</span>{" "}
                  <span className={v.healthScore >= 70 ? "text-emerald-600" : v.healthScore >= 55 ? "text-amber-600" : "text-red-600"}>
                    {v.healthScore}/100
                  </span>
                </p>
                {v.dtcCodes.length > 0 && (
                  <p className="text-red-600 mt-1">⚠️ {v.dtcCodes.join(", ")}</p>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
