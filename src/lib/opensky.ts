import type { Flight, LatLng } from "../types";
import { boundingBox, distanceM } from "./geo";

/**
 * OpenSky `/states/all` returns positions as fixed-layout arrays ("state
 * vectors"). We only need a handful of the fields — see the index constants.
 * Docs: https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
 */
type StateVector = (number | string | boolean | null)[];

interface StatesResponse {
  time: number;
  states: StateVector[] | null;
}

const MS_TO_KTS = 1.943844;
const M_TO_FT = 3.28084;
const MS_TO_FPM = 196.850394;

// Keep the busiest skies responsive: cap at the nearest N aircraft.
const MAX_FLIGHTS = 80;

export interface LiveResult {
  flights: Flight[];
  /** server timestamp of the snapshot, in ms */
  updatedAt: number;
}

/**
 * In dev the request goes through the Vite proxy (`/opensky` → opensky-network.org)
 * because the API only allows its own origin via CORS. An explicit base can be
 * supplied for a production proxy via VITE_OPENSKY_BASE.
 */
const BASE = import.meta.env.VITE_OPENSKY_BASE ?? "/opensky";

function num(v: StateVector[number]): number | null {
  return typeof v === "number" ? v : null;
}

/**
 * Best-effort plane/helicopter split. The free `states/all` feed carries no
 * aircraft category, so we infer rotorcraft from a slow + low profile. It's a
 * heuristic for visual variety, not a guarantee.
 */
function inferKind(speedMs: number | null, altM: number | null): Flight["kind"] {
  if (speedMs !== null && altM !== null && speedMs < 26 && altM < 900) {
    return "helicopter";
  }
  return "plane";
}

function toFlight(s: StateVector): Flight | null {
  const icao24 = String(s[0] ?? "").trim();
  const lng = num(s[5]);
  const lat = num(s[6]);
  const onGround = s[8] === true;

  // Skip anything we can't place on the map, and grounded aircraft.
  if (!icao24 || lat === null || lng === null || onGround) return null;

  const speedMs = num(s[9]);
  const altM = num(s[13]) ?? num(s[7]); // prefer geometric, fall back to baro
  const rawCallsign = String(s[1] ?? "").trim();

  return {
    id: icao24,
    icao24,
    callsign: rawCallsign || icao24.toUpperCase(),
    kind: inferKind(speedMs, altM),
    position: { lat, lng },
    heading: num(s[10]) ?? 0,
    speedKts: (speedMs ?? 0) * MS_TO_KTS,
    altitudeFt: (altM ?? 0) * M_TO_FT,
    verticalRateFpm: (num(s[11]) ?? 0) * MS_TO_FPM,
    origin: "",
    destination: "",
    model: "",
    country: String(s[2] ?? "").trim() || undefined,
  };
}

export async function fetchLiveFlights(
  center: LatLng,
  radiusM: number,
  signal?: AbortSignal,
): Promise<LiveResult> {
  const box = boundingBox(center, radiusM);
  const url =
    `${BASE}/api/states/all` +
    `?lamin=${box.lamin}&lomin=${box.lomin}` +
    `&lamax=${box.lamax}&lomax=${box.lomax}`;

  const res = await fetch(url, { signal });
  if (res.status === 429) {
    throw new Error("Rate limited by OpenSky — try again shortly or use Demo.");
  }
  if (!res.ok) {
    throw new Error(`OpenSky request failed (${res.status})`);
  }

  const data: StatesResponse = await res.json();
  const flights = (data.states ?? [])
    .map(toFlight)
    .filter((f): f is Flight => f !== null)
    .sort(
      (a, b) =>
        distanceM(a.position, center) - distanceM(b.position, center),
    )
    .slice(0, MAX_FLIGHTS);

  return { flights, updatedAt: (data.time ?? Date.now() / 1000) * 1000 };
}
