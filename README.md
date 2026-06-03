# Fly Over

A clean flight-visualization UI — like FlightRadar24, but built to be something
nice to look at when planes pass over your house. Enter an address and watch
mock aircraft transit the sky above it.

> Data is currently **simulated**. The animation engine is wired so that real
> data (e.g. the OpenSky Network API) can be dropped in later.

## Stack

- **Vite + React + TypeScript**
- **react-leaflet / Leaflet** with the CARTO dark basemap
- **Nominatim** (OpenStreetMap) for key-less address geocoding

## Run

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # typecheck + production bundle
```

## How it works

- `src/lib/geo.ts` — spherical "move along a heading" math, used every frame.
- `src/lib/mockFlights.ts` — spawns aircraft on a ring around your location,
  flies them across it, and respawns any that drift out of range.
- `src/hooks/useFlights.ts` — owns the simulation; ticks it on
  `requestAnimationFrame` and reseeds when you search a new address.
- `src/components/MapView.tsx` — the map, the home marker, the range ring, and
  the heading-rotated aircraft glyphs.

### Swapping in real data

Replace the fleet produced by `useFlights` with live positions from a flights
API. Keep each aircraft shaped like `Flight` in `src/types.ts` and the map,
sidebar, and detail card will render it unchanged.
