import { useEffect, useState } from "react";
import type { FlightSource, FlightStatus } from "../hooks/useFlights";

interface Props {
  status: FlightStatus;
  error: string | null;
  updatedAt: number | null;
  source: FlightSource;
  onSourceChange: (s: FlightSource) => void;
}

function ago(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.round(s / 60)}m ago`;
}

export function StatusBar({
  status,
  error,
  updatedAt,
  source,
  onSourceChange,
}: Props) {
  // Re-render once a second so the "updated Ns ago" label stays current.
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const live = source === "live";

  let dotClass = "status-dot";
  let text: string;
  if (!live) {
    dotClass += " is-demo";
    text = "Simulated flights";
  } else if (status === "loading") {
    dotClass += " is-loading";
    text = "Connecting to live feed…";
  } else if (status === "error") {
    dotClass += " is-error";
    text = error ?? "Live feed unavailable";
  } else if (status === "empty") {
    dotClass += " is-empty";
    text = "No aircraft overhead right now";
  } else {
    dotClass += " is-live";
    text = updatedAt ? `Live · updated ${ago(updatedAt)}` : "Live";
  }

  return (
    <div className="statusbar">
      <div className="status-line">
        <span className={dotClass} />
        <span className="status-text">{text}</span>
      </div>
      <div className="source-toggle" role="group" aria-label="Data source">
        <button
          className={live ? "is-active" : ""}
          onClick={() => onSourceChange("live")}
        >
          Live
        </button>
        <button
          className={!live ? "is-active" : ""}
          onClick={() => onSourceChange("demo")}
        >
          Demo
        </button>
      </div>
    </div>
  );
}
