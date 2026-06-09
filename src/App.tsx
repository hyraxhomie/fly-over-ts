import { useEffect, useMemo, useState } from "react";
import { MapView } from "./components/MapView";
import { SearchBar } from "./components/SearchBar";
import { FlightList } from "./components/FlightList";
import { FlightDetail } from "./components/FlightDetail";
import { StatusBar } from "./components/StatusBar";
import { useFlights, type FlightSource } from "./hooks/useFlights";
import { distanceM } from "./lib/geo";
import type { LatLng } from "./types";

const RADIUS_M = 30_000;
const STORAGE_KEY = "flyover.home";

interface SavedHome {
  home: LatLng;
  label: string;
}

/**
 * Restore the last location so the app loads straight into the sky view — from
 * a `?lat=&lng=&label=` URL (shareable/bookmarkable) or from localStorage.
 */
function validHome(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

function loadSavedHome(): SavedHome | null {
  const params = new URLSearchParams(window.location.search);
  const latStr = params.get("lat");
  const lngStr = params.get("lng");
  // Note: only treat the URL as a location if BOTH params are actually
  // present — Number(null) is 0, which would otherwise "restore" 0°,0°.
  if (latStr !== null && lngStr !== null) {
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (validHome(lat, lng)) {
      const label =
        params.get("label") || `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
      return { home: { lat, lng }, label };
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (validHome(o?.home?.lat, o?.home?.lng)) {
        return { home: o.home, label: o.label ?? "" };
      }
    }
  } catch {
    /* ignore malformed storage */
  }
  return null;
}

export default function App() {
  const saved = useMemo(loadSavedHome, []);
  const [home, setHome] = useState<LatLng | null>(saved?.home ?? null);
  const [label, setLabel] = useState<string>(saved?.label ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [source, setSource] = useState<FlightSource>("live");
  const [sheetOpen, setSheetOpen] = useState(false);

  const { flights, status, error, updatedAt } = useFlights(home, {
    source,
    radiusM: RADIUS_M,
    paused,
  });

  // Persist the chosen location for next launch.
  useEffect(() => {
    if (home) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ home, label }));
    }
  }, [home, label]);

  // Only show aircraft still inside the range ring — once one leaves the
  // circle it stops rendering, so the ring reads as "what we're watching".
  const visible = useMemo(
    () =>
      home
        ? flights.filter((f) => distanceM(f.position, home) <= RADIUS_M)
        : [],
    [flights, home],
  );

  const selected = useMemo(
    () => visible.find((f) => f.id === selectedId) ?? null,
    [visible, selectedId],
  );

  return (
    <div className="app">
      <MapView
        home={home}
        flights={visible}
        selectedId={selectedId}
        onSelect={setSelectedId}
        radiusM={RADIUS_M}
      />

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">✈</span>
          <span className="brand-name">Fly Over</span>
        </div>
        <SearchBar
          onLocate={(loc, lbl) => {
            setHome(loc);
            setLabel(lbl);
            setSelectedId(null);
          }}
        />
        {home && (
          <button
            className="pause-btn"
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Resume" : "Pause"}
          >
            {paused ? "▶" : "❚❚"}
          </button>
        )}
      </header>

      {home && (
        <aside className={`sidebar ${sheetOpen ? "is-open" : ""}`}>
          <button
            className="sheet-handle"
            onClick={() => setSheetOpen((o) => !o)}
            aria-expanded={sheetOpen}
          >
            <span className="sheet-grip" />
            <span className="sheet-summary">{visible.length} overhead</span>
            <span className="sheet-chevron">{sheetOpen ? "▾" : "▴"}</span>
          </button>
          <div className="locale">
            <span className="locale-label">Watching the skies over</span>
            <span className="locale-name">
              {label.split(",").slice(0, 2).join(", ")}
            </span>
          </div>
          <StatusBar
            status={status}
            error={error}
            updatedAt={updatedAt}
            source={source}
            onSourceChange={(s) => {
              setSource(s);
              setSelectedId(null);
            }}
          />
          <FlightList
            flights={visible}
            home={home}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              setSheetOpen(false); // on mobile, drop back to the map
            }}
          />
        </aside>
      )}

      {selected && (
        <FlightDetail
          flight={selected}
          home={home}
          onClose={() => setSelectedId(null)}
        />
      )}

      {!home && (
        <div className="welcome">
          <h1>See what's flying over your house</h1>
          <p>Enter an address above and watch the sky come alive.</p>
        </div>
      )}
    </div>
  );
}
