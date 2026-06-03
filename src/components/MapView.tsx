import { useEffect } from "react";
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
        <Marker
          key={f.id}
          position={[f.position.lat, f.position.lng]}
          icon={flightIcon(f, f.id === selectedId)}
          zIndexOffset={f.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(f.id) }}
        />
      ))}
    </MapContainer>
  );
}
