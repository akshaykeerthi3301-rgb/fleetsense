import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get("vehicleId");

  if (!vehicleId) {
    return NextResponse.json({ error: "vehicleId is required" }, { status: 400 });
  }

  try {
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    }

    const url =
      `https://api.nhtsa.gov/recalls/recallsByVehicle` +
      `?make=${encodeURIComponent(vehicle.make)}` +
      `&model=${encodeURIComponent(vehicle.model)}` +
      `&modelYear=${vehicle.year}`;

    const res = await fetch(url, { next: { revalidate: 3600 } });

    if (!res.ok) {
      return NextResponse.json({ vehicleId, recalls: [], count: 0 });
    }

    const data = await res.json();
    const recalls = data.results ?? [];

    return NextResponse.json({
      vehicleId,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      unit: vehicle.unit,
      recalls,
      count: recalls.length,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
