import type { AircraftKind, Flight, LatLng } from "../types";
import { distanceM, knotsToMeters, moveAlong } from "./geo";

const AIRLINES = [
  { code: "UAL", name: "United" },
  { code: "DAL", name: "Delta" },
  { code: "AAL", name: "American" },
  { code: "SWA", name: "Southwest" },
  { code: "JBU", name: "JetBlue" },
  { code: "BAW", name: "British Airways" },
  { code: "DLH", name: "Lufthansa" },
  { code: "AFR", name: "Air France" },
];

const PLANE_MODELS = [
  "Boeing 737-800",
  "Airbus A320neo",
  "Boeing 787-9",
  "Airbus A321",
  "Embraer E175",
  "Boeing 777-300ER",
];

const HELI_MODELS = ["Bell 206", "Robinson R44", "Airbus H125", "Sikorsky S-76"];

const HELI_CALLSIGNS = ["N911LA", "POLICE2", "MEDEVAC1", "N57SkyView", "TRAFFIC4"];

const CITIES = [
  "JFK", "LAX", "ORD", "SFO", "SEA", "DEN", "MIA", "BOS", "ATL", "LHR",
  "CDG", "FRA", "AMS", "DXB", "NRT", "YYZ",
];

let seq = 0;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Spawn a flight on a random bearing somewhere on a ring around `center` so it
 * looks like it's transiting the area. The radius is in meters.
 */
function spawnFlight(center: LatLng, radiusM: number): Flight {
  const kind: AircraftKind = Math.random() < 0.22 ? "helicopter" : "plane";

  // Random point on the spawn ring.
  const spawnBearing = randBetween(0, 360);
  const position = moveAlong(center, spawnBearing, radiusM * randBetween(0.6, 1));

  // Aim the flight back across the area (toward the far side of the circle)
  // with a little jitter so paths aren't all dead-center.
  const heading = (spawnBearing + 180 + randBetween(-55, 55) + 360) % 360;

  seq += 1;

  if (kind === "helicopter") {
    return {
      id: `H${seq}`,
      callsign: pick(HELI_CALLSIGNS),
      kind,
      position,
      heading,
      speedKts: randBetween(90, 140),
      altitudeFt: Math.round(randBetween(700, 2500) / 100) * 100,
      verticalRateFpm: randBetween(-400, 400),
      origin: "Helipad",
      destination: "Helipad",
      model: pick(HELI_MODELS),
    };
  }

  const airline = pick(AIRLINES);
  return {
    id: `P${seq}`,
    callsign: `${airline.code}${Math.floor(randBetween(100, 9999))}`,
    kind,
    position,
    heading,
    speedKts: randBetween(360, 520),
    altitudeFt: Math.round(randBetween(18000, 39000) / 500) * 500,
    verticalRateFpm: randBetween(-1200, 1200),
    origin: pick(CITIES),
    destination: pick(CITIES),
    model: pick(PLANE_MODELS),
  };
}

/**
 * Advance real aircraft purely by their last known velocity vector ("dead
 * reckoning"). Used to interpolate smoothly between live API polls — no
 * respawning and no random drift, because a fresh poll is the source of truth.
 */
export function deadReckonFlights(flights: Flight[], dtSeconds: number): Flight[] {
  return flights.map((f) => {
    if (f.speedKts <= 0) return f;
    const meters = knotsToMeters(f.speedKts, dtSeconds);
    const position = moveAlong(f.position, f.heading, meters);
    const altitudeFt = Math.max(
      0,
      f.altitudeFt + (f.verticalRateFpm / 60) * dtSeconds,
    );
    return { ...f, position, altitudeFt };
  });
}

export function createFlights(center: LatLng, count: number, radiusM: number): Flight[] {
  return Array.from({ length: count }, () => spawnFlight(center, radiusM));
}

/**
 * Advance every flight by `dtSeconds`. Any flight that has wandered well beyond
 * the spawn ring is respawned so the sky stays busy. Returns a new array.
 */
export function advanceFlights(
  flights: Flight[],
  center: LatLng,
  dtSeconds: number,
  radiusM: number,
): Flight[] {
  return flights.map((f) => {
    const meters = knotsToMeters(f.speedKts, dtSeconds);
    const next = moveAlong(f.position, f.heading, meters);

    // Drift heading/altitude a touch for a more organic feel.
    const heading = (f.heading + randBetween(-0.15, 0.15) + 360) % 360;
    const altitudeFt = Math.max(
      400,
      f.altitudeFt + (f.verticalRateFpm / 60) * dtSeconds,
    );

    if (distanceM(next, center) > radiusM * 1.35) {
      return spawnFlight(center, radiusM);
    }

    return { ...f, position: next, heading, altitudeFt };
  });
}
