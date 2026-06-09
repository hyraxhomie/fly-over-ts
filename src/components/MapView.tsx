import { memo, useEffect, useMemo } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { Flight, LatLng } from "../types";
import { flightIcon, homeIcon } from "./icons";

interface Props {
  home: LatLng | null;
  flights: Flight[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  radiusM: number;
}

const DEFAULT_CENTER: [number, number] = [40.7128, -74.006];

/**
 * A single aircraft marker. The Leaflet `divIcon` is the expensive bit (it
 * swaps DOM on every change), so we memoize it and only rebuild when the
 * heading bucket, selection, or callsign changes — not on every position tick.
 * Position updates then flow through Leaflet's cheap `setLatLng`.
 */
const FlightMarker = memo(function FlightMarker({
  flight,
  selected,
  onSelect,
}: {
  flight: Flight;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const icon = useMemo(
    () => flightIcon(flight, selected),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [flight.kind, Math.round(flight.heading), flight.callsign, selected],
  );
  return (
    <Marker
      position={[flight.position.lat, flight.position.lng]}
      icon={icon}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(flight.id) }}
    />
  );
});

/** Smoothly recenters the map when a new home location is set. */
function Recenter({ home }: { home: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (home) {
      map.flyTo([home.lat, home.lng], 11, { duration: 1.4 });
    }
  }, [home, map]);
  return null;
}

export function MapView({
  home,
  flights,
  selectedId,
  onSelect,
  radiusM,
}: Props) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={4}
      zoomControl={false}
      worldCopyJump
      className="map"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />

      <Recenter home={home} />

      {home && (
        <>
          <Circle
            center={[home.lat, home.lng]}
            radius={radiusM}
            pathOptions={{
              color: "#58d3ff",
              weight: 1,
              opacity: 0.35,
              fillOpacity: 0.04,
            }}
          />
          <Marker
            position={[home.lat, home.lng]}
            icon={homeIcon()}
            interactive={false}
          />
        </>
      )}

      {flights.map((f) => (
        <FlightMarker
          key={f.id}
          flight={f}
          selected={f.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </MapContainer>
  );
}
