import { useMemo, useState } from "react";
import { MapView } from "./components/MapView";
import { SearchBar } from "./components/SearchBar";
import { FlightList } from "./components/FlightList";
import { FlightDetail } from "./components/FlightDetail";
import { StatusBar } from "./components/StatusBar";
import { useFlights, type FlightSource } from "./hooks/useFlights";
import type { LatLng } from "./types";

const RADIUS_M = 30_000;

export default function App() {
  const [home, setHome] = useState<LatLng | null>(null);
  const [label, setLabel] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [source, setSource] = useState<FlightSource>("live");

  const { flights, status, error, updatedAt } = useFlights(home, {
    source,
    radiusM: RADIUS_M,
    paused,
  });

  const selected = useMemo(
    () => flights.find((f) => f.id === selectedId) ?? null,
    [flights, selectedId],
  );

  return (
    <div className="app">
      <MapView
        home={home}
        flights={flights}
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
        <aside className="sidebar">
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
            flights={flights}
            home={home}
            selectedId={selectedId}
            onSelect={setSelectedId}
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
