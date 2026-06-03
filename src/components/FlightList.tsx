import type { Flight, LatLng } from "../types";
import { distanceM } from "../lib/geo";

interface Props {
  flights: Flight[];
  home: LatLng | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const fmtAlt = (ft: number) => `${Math.round(ft / 100) * 100} ft`;
const fmtMiles = (m: number) => `${(m / 1609).toFixed(1)} mi`;

export function FlightList({ flights, home, selectedId, onSelect }: Props) {
  const rows = [...flights]
    .map((f) => ({
      flight: f,
      dist: home ? distanceM(f.position, home) : 0,
    }))
    .sort((a, b) => a.dist - b.dist);

  const planes = flights.filter((f) => f.kind === "plane").length;
  const helis = flights.length - planes;

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Overhead now</h2>
        <div className="counts">
          <span className="chip chip-plane">{planes} planes</span>
          <span className="chip chip-heli">{helis} helis</span>
        </div>
      </div>

      <ul className="flight-list">
        {rows.map(({ flight, dist }) => (
          <li
            key={flight.id}
            className={`flight-row ${flight.id === selectedId ? "is-selected" : ""}`}
            onClick={() => onSelect(flight.id)}
          >
            <span
              className={`dot ${flight.kind === "helicopter" ? "dot-heli" : "dot-plane"}`}
            />
            <div className="flight-row-main">
              <div className="flight-row-top">
                <span className="callsign">{flight.callsign}</span>
                <span className="dist">{home ? fmtMiles(dist) : "—"}</span>
              </div>
              <div className="flight-row-sub">
                <span>{flight.model || flight.country || "Aircraft"}</span>
                <span>{fmtAlt(flight.altitudeFt)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
