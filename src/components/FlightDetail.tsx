import type { Flight, LatLng } from "../types";
import { distanceM } from "../lib/geo";

interface Props {
  flight: Flight;
  home: LatLng | null;
  onClose: () => void;
}

const compass = (deg: number) => {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
};

export function FlightDetail({ flight, home, onClose }: Props) {
  const dist = home ? distanceM(flight.position, home) / 1609 : null;
  const climbing = flight.verticalRateFpm > 100;
  const descending = flight.verticalRateFpm < -100;

  const typeName = flight.kind === "helicopter" ? "Helicopter" : "Aircraft";
  const subtitle = flight.model ? `${typeName} · ${flight.model}` : typeName;
  const hasRoute = Boolean(flight.origin && flight.destination);

  return (
    <div className="detail">
      <div className="detail-head">
        <div>
          <div className="detail-callsign">{flight.callsign}</div>
          <div className="detail-kind">{subtitle}</div>
        </div>
        <button className="detail-close" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      {hasRoute && (
        <div className="route">
          <span>{flight.origin}</span>
          <span className="route-line" />
          <span>{flight.destination}</span>
        </div>
      )}

      <div className="stat-grid">
        <Stat label="Altitude" value={`${Math.round(flight.altitudeFt).toLocaleString()} ft`} />
        <Stat label="Speed" value={`${Math.round(flight.speedKts)} kts`} />
        <Stat label="Heading" value={`${Math.round(flight.heading)}° ${compass(flight.heading)}`} />
        <Stat
          label="Vertical"
          value={
            climbing ? "▲ climbing" : descending ? "▼ descending" : "● level"
          }
        />
        {dist !== null && (
          <Stat label="Distance" value={`${dist.toFixed(1)} mi`} />
        )}
        {flight.country && <Stat label="Registered" value={flight.country} />}
        {flight.icao24 && (
          <Stat label="ICAO" value={flight.icao24.toUpperCase()} />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
