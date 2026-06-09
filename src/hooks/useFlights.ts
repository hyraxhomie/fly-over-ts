import { useEffect, useRef, useState } from "react";
import type { Flight, LatLng } from "../types";
import {
  advanceFlights,
  createFlights,
  deadReckonFlights,
} from "../lib/mockFlights";
import { fetchLiveFlights } from "../lib/opensky";

export type FlightSource = "live" | "demo";

export type FlightStatus =
  | "idle" // no location yet
  | "loading" // first live fetch in flight
  | "live" // live data, aircraft present
  | "empty" // live data, but nothing overhead right now
  | "demo" // running the simulation
  | "error"; // live fetch failed

export interface FlightsState {
  flights: Flight[];
  status: FlightStatus;
  error: string | null;
  /** ms timestamp of the last successful live snapshot */
  updatedAt: number | null;
}

interface Options {
  source: FlightSource;
  radiusM?: number;
  paused?: boolean;
  /** how often to poll the live API, ms */
  pollMs?: number;
  /** demo-only knobs */
  demoCount?: number;
  /** demo runs sped-up; live runs in real time */
  demoTimeScale?: number;
  /** cap position updates per second (battery-friendly on phones) */
  motionFps?: number;
}

const isHidden = () =>
  typeof document !== "undefined" && document.visibilityState === "hidden";

/**
 * Owns the flight simulation/feed. Two cooperating effects:
 *
 *   1. A *source* effect that fills `flights` — either seeding the demo fleet
 *      once, or polling OpenSky on an interval (each poll snaps to truth).
 *   2. An *animation* effect that ticks `flights` forward every frame —
 *      `advanceFlights` (with respawn) for demo, `deadReckonFlights` for live
 *      so real aircraft glide smoothly between polls.
 *
 * Both call `setFlights` with functional updates, so they compose safely.
 */
export function useFlights(
  center: LatLng | null,
  {
    source,
    radiusM = 30_000,
    paused = false,
    pollMs = 15_000,
    demoCount = 18,
    demoTimeScale = 12,
    motionFps = 20,
  }: Options,
): FlightsState {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [status, setStatus] = useState<FlightStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // ---- Source effect: seed demo, or poll live ----
  useEffect(() => {
    setError(null);
    if (!center) {
      setFlights([]);
      setStatus("idle");
      return;
    }

    if (source === "demo") {
      setFlights(createFlights(center, demoCount, radiusM));
      setStatus("demo");
      return;
    }

    // live
    let cancelled = false;
    const controller = new AbortController();
    setStatus((s) => (s === "live" || s === "empty" ? s : "loading"));

    const poll = async () => {
      // Don't spend rate-limit credits while the tab is backgrounded.
      if (isHidden()) return;
      try {
        const { flights: fresh, updatedAt: ts } = await fetchLiveFlights(
          center,
          radiusM,
          controller.signal,
        );
        if (cancelled) return;
        setFlights(fresh);
        setUpdatedAt(ts);
        setError(null);
        setStatus(fresh.length ? "live" : "empty");
      } catch (e) {
        if (cancelled || controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Live feed unavailable.");
        setStatus("error");
      }
    };

    poll();
    const interval = setInterval(poll, pollMs);
    // Refresh the moment the user comes back to the tab.
    const onVisible = () => {
      if (!isHidden()) poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [center, source, radiusM, demoCount, pollMs]);

  // ---- Animation effect: tick positions forward, throttled to motionFps ----
  useEffect(() => {
    if (!center || paused) return;
    lastFrameRef.current = null;
    const minIntervalMs = 1000 / motionFps;

    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const last = lastFrameRef.current;
      if (last === null) {
        lastFrameRef.current = now;
        return;
      }
      const elapsed = now - last;
      if (elapsed < minIntervalMs) return; // not time for an update yet
      lastFrameRef.current = now;

      const dt = Math.min(elapsed / 1000, 0.25);
      setFlights((prev) =>
        source === "demo"
          ? advanceFlights(prev, center, dt * demoTimeScale, radiusM)
          : deadReckonFlights(prev, dt),
      );
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [center, source, radiusM, paused, demoTimeScale, motionFps]);

  return { flights, status, error, updatedAt };
}
