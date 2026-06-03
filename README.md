# Fly Over

A clean flight-visualization UI — like FlightRadar24, but built to be something
nice to look at when planes pass over your house. Enter an address and watch
real aircraft transit the sky above it.

- **Live** — real positions from the OpenSky Network, polled and smoothly
  interpolated between updates.
- **Demo** — a self-contained simulation (toggle in the sidebar). Handy as a
  fallback when nothing's overhead or the live feed is rate-limited.

## Stack

- **Vite + React + TypeScript**
- **react-leaflet / Leaflet** with the CARTO dark basemap
- **Nominatim** (OpenStreetMap) for key-less address geocoding
- **OpenSky Network** `/states/all` for live aircraft positions

## Run

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # typecheck + production bundle
```

## How it works

- `src/lib/geo.ts` — spherical "move along a heading" math (used every frame)
  plus the lat/lng `boundingBox` used to query the API by region.
- `src/lib/opensky.ts` — fetches `/states/all` for the bounding box around your
  address and maps the raw state-vector arrays into `Flight` objects.
- `src/lib/mockFlights.ts` — the Demo fleet, plus `deadReckonFlights`, which
  glides live aircraft along their last-known velocity vector between polls.
- `src/hooks/useFlights.ts` — owns both sources. One effect fills `flights`
  (seed the demo fleet, or poll OpenSky on an interval); a second effect ticks
  positions forward every `requestAnimationFrame` so motion stays smooth.
- `src/components/MapView.tsx` — the map, home marker, range ring, and the
  heading-rotated aircraft glyphs.
- `src/components/StatusBar.tsx` — the Live/Demo toggle and feed status.

### Live data & the proxy

OpenSky's API only sends CORS headers for its own origin, so the browser can't
call it directly. In dev, `vite.config.ts` proxies `/opensky/*` →
`https://opensky-network.org/*`. **A production build needs its own proxy** (a
serverless function or reverse proxy); point the app at it with
`VITE_OPENSKY_BASE`.

Anonymous access is rate-limited (a daily credit budget, ~10s resolution). On a
`429` the app surfaces a "rate limited" status — switch to Demo, or add OpenSky
credentials behind your proxy to raise the limits. The poll interval lives in
`useFlights` (`pollMs`, default 15s).

> Note: the free feed carries no aircraft type, so plane-vs-helicopter is a
> heuristic (slow + low ⇒ helicopter) and route/model aren't shown for live
> aircraft — only what `/states/all` provides (callsign, country, ICAO, etc.).
