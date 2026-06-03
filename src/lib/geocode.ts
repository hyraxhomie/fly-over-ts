import type { LatLng } from "../types";

export interface GeocodeResult extends LatLng {
  label: string;
}

/**
 * Geocode a free-form address using OpenStreetMap's Nominatim service. It's
 * free and key-less; usage policy asks for a descriptive User-Agent/Referer,
 * which the browser supplies via Referer automatically.
 */
export async function geocode(query: string): Promise<GeocodeResult | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Geocoding failed (${res.status})`);
  }

  const data: Array<{ lat: string; lon: string; display_name: string }> =
    await res.json();
  if (!data.length) return null;

  const hit = data[0];
  return {
    lat: Number(hit.lat),
    lng: Number(hit.lon),
    label: hit.display_name,
  };
}
