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

## Run (development)

```bash
npm install
npm run dev      # http://localhost:5173 (Vite proxies OpenSky for you)
```

## Host it at home

For an always-on display you reach from your phone, run the bundled server
([`server/index.mjs`](server/index.mjs)). It serves the built app **and**
proxies OpenSky behind a short shared cache, so multiple devices/refreshes cost
one upstream call.

```bash
cp .env.example .env   # optional: add OpenSky credentials, see below
npm run host           # build + serve on http://0.0.0.0:8787
```

Then open `http://<your-box-ip>:8787` on your phone (same Wi-Fi). The app
remembers your address (localStorage), so it's a one-tap bookmark; you can also
deep-link a location with `?lat=..&lng=..&label=..`.

**Keep it running across reboots** — either:

- **Docker:** `docker build -t flyover . && docker run -p 8787:8787 --env-file .env flyover`
- **systemd (Linux/Pi):** see [`deploy/flyover.service`](deploy/flyover.service)

### Rate limits & credentials

Anonymous OpenSky has a small daily credit budget — far too little for an
all-day display. Create an API client at opensky-network.org and put the
credentials in `.env` (`OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET`); the
server fetches an OAuth2 token and authenticates upstream. The shared cache
(`CACHE_TTL_MS`, default 12s) plus visibility-gated polling (the client stops
polling when the tab is hidden) keep usage low. Secrets stay **server-side** —
never in the client bundle.

> The dev server (`npm run dev`) still proxies straight to OpenSky without the
> cache; the host server is the production path. Override the client's API base
> with `VITE_OPENSKY_BASE` if you front it with a different proxy.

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
- `server/index.mjs` — the host server: static serving, the cached/authenticated
  OpenSky proxy, and bbox validation.

Performance notes: live markers reuse their Leaflet icon and only rebuild it
when heading/selection changes (position updates flow through cheap
`setLatLng`); motion is throttled (`motionFps`); and polling pauses while the
tab is backgrounded.

### Live data & the proxy

OpenSky's API only sends CORS headers for its own origin, so the browser can't
call it directly. In dev, `vite.config.ts` proxies `/opensky/*` →
`https://opensky-network.org/*`; in production the host server above does the
same thing with a shared cache and optional auth. Override the base with
`VITE_OPENSKY_BASE` to front it with a different proxy.

> Note: the free feed carries no aircraft type, so plane-vs-helicopter is a
> heuristic (slow + low ⇒ helicopter) and route/model aren't shown for live
> aircraft — only what `/states/all` provides (callsign, country, ICAO, etc.).
