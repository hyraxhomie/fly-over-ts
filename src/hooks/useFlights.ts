import { useEffect, useRef, useState } from "react";
import type { Flight, LatLng } from "../types";
import { advanceFlights, createFlights } from "../lib/mockFlights";

interface Options {
  /** how many aircraft to keep in the air */
  count?: number;
  /** spawn ring radius in meters */
  radiusM?: number;
  /** simulation speed multiplier (1 = real-ish time) */
  timeScale?: number;
  paused?: boolean;
}

/**
 * Owns the animated mock-flight simulation. Recreates the fleet whenever the
 * center moves (i.e. a new address is searched) and ticks it forward on every
 * animation frame.
 */
export function useFlights(
  center: LatLng | null,
  { count = 18, radiusM = 30_000, timeScale = 12, paused = false }: Options = {},
): Flight[] {
  const [flights, setFlights] = useState<Flight[]>([]);
  const lastRef = useRef<number | null>(null);

  // (Re)seed the fleet when the center changes.
  useEffect(() => {
    if (!center) {
      setFlights([]);
      return;
    }
    setFlights(createFlights(center, count, radiusM));
    lastRef.current = null;
  }, [center, count, radiusM]);

  useEffect(() => {
    if (!center || paused) return;

    let raf = 0;
    const tick = (now: number) => {
      const last = lastRef.current;
      lastRef.current = now;
      if (last !== null) {
        const dt = Math.min((now - last) / 1000, 0.1) * timeScale;
        setFlights((prev) => advanceFlights(prev, center, dt, radiusM));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [center, radiusM, timeScale, paused]);

  return flights;
}
