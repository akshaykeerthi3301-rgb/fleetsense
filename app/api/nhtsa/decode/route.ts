import { NextResponse } from "next/server";

interface VPICResult {
  Make: string;
  Model: string;
  ModelYear: string;
  VehicleType: string;
  BodyClass: string;
  GVWR: string;
  Trim: string;
  FuelTypePrimary: string;
  EngineCylinders: string;
  DisplacementL: string;
  TransmissionStyle: string;
  ErrorCode: string;
  ErrorText: string;
  NHTSACampaignNumber?: string;
}

function mapVehicleType(vehicleType: string, bodyClass: string): string {
  const body = bodyClass.toLowerCase();
  const vtype = vehicleType.toLowerCase();

  if (body.includes("truck-tractor") || body.includes("tractor")) return "semi";
  if (body.includes("flatbed") || body.includes("stake")) return "flatbed";
  if (body.includes("box truck") || body.includes("straight truck") || body.includes("box")) return "box";
  if (body.includes("van") || vtype.includes("van")) return "van";
  if (body.includes("pickup")) return "pickup";
  if (vtype.includes("truck")) return "box";
  return "box";
}

export async function POST(req: Request) {
  try {
    const { vins } = await req.json() as { vins: string[] };
    if (!Array.isArray(vins) || vins.length === 0) {
      return NextResponse.json({ error: "vins array required" }, { status: 400 });
    }
    if (vins.length > 50) {
      return NextResponse.json({ error: "Max 50 VINs per request" }, { status: 400 });
    }

    const results = await Promise.all(
      vins.map(async (vin) => {
        const clean = vin.trim().toUpperCase();
        if (clean.length !== 17) {
          return { vin: clean, error: "VIN must be 17 characters", valid: false };
        }

        try {
          const url = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${clean}?format=json`;
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) return { vin: clean, error: "NHTSA unavailable", valid: false };

          const data = await res.json();
          const r: VPICResult = data.Results[0];

          // ErrorCode "0" = clean decode. "1" = check digit warning but data is still valid.
          // Treat anything without a Make as a failure.
          if (!r.Make) {
            return { vin: clean, error: r.ErrorText || "Could not decode VIN — check the VIN and try again", valid: false };
          }

          // Also fetch recall count for this vehicle
          let recallCount = 0;
          try {
            const recallRes = await fetch(
              `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(r.Make)}&model=${encodeURIComponent(r.Model)}&modelYear=${r.ModelYear}`,
              { cache: "no-store" }
            );
            if (recallRes.ok) {
              const recallData = await recallRes.json();
              recallCount = recallData.Count ?? 0;
            }
          } catch { /* ignore recall fetch errors */ }

          return {
            vin: clean,
            valid: true,
            make:          r.Make,
            model:         r.Model,
            year:          parseInt(r.ModelYear) || 0,
            type:          mapVehicleType(r.VehicleType, r.BodyClass),
            bodyClass:     r.BodyClass,
            gvwr:          r.GVWR,
            trim:          r.Trim,
            fuelType:      r.FuelTypePrimary,
            engineCyl:     r.EngineCylinders,
            displacement:  r.DisplacementL,
            transmission:  r.TransmissionStyle,
            recallCount,
          };
        } catch (err) {
          return { vin: clean, error: String(err), valid: false };
        }
      })
    );

    return NextResponse.json({ results, total: vins.length, valid: results.filter(r => r.valid).length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
