// Fly Over host server.
//
// One small process that:
//   1. serves the built client from ../dist
//   2. proxies OpenSky's /states/all (avoids browser CORS) with a short-lived
//      shared cache, so many devices / refreshes cost one upstream call
//   3. optionally authenticates with OpenSky OAuth2 to raise rate limits
//
// Bind it to your LAN (HOST=0.0.0.0, default) and open http://<box-ip>:8787
// from your phone.

import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, "..", "dist");

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? "0.0.0.0";
// How long an upstream snapshot is reused. OpenSky updates ~every 10s, so a
// 12s cache keeps data fresh while collapsing concurrent clients into one call.
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS ?? 12_000);

const OPENSKY_API = "https://opensky-network.org/api";
const TOKEN_URL =
  "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
const CLIENT_ID = process.env.OPENSKY_CLIENT_ID;
const CLIENT_SECRET = process.env.OPENSKY_CLIENT_SECRET;

const BBOX_KEYS = ["lamin", "lomin", "lamax", "lomax"];

// ---- OAuth2 client-credentials token, cached until just before expiry ----
let token = { value: null, expiresAt: 0 };

async function getToken() {
  if (!CLIENT_ID || !CLIENT_SECRET) return null;
  if (token.value && Date.now() < token.expiresAt) return token.value;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }),
  });
  if (!res.ok) throw new Error(`OpenSky auth failed (${res.status})`);
  const json = await res.json();
  token = {
    value: json.access_token,
    expiresAt: Date.now() + (json.expires_in - 30) * 1000,
  };
  return token.value;
}

// ---- Shared response cache + in-flight de-duplication ----
const cache = new Map(); // key -> { at, status, body, contentType }
const inflight = new Map(); // key -> Promise

async function getStates(query) {
  const cached = cache.get(query);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached;
  if (inflight.has(query)) return inflight.get(query);

  const work = (async () => {
    const bearer = await getToken().catch(() => null);
    const res = await fetch(`${OPENSKY_API}/states/all?${query}`, {
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
    });
    const entry = {
      at: Date.now(),
      status: res.status,
      body: await res.text(),
      contentType: res.headers.get("content-type") ?? "application/json",
    };
    if (res.ok) cache.set(query, entry);
    return entry;
  })().finally(() => inflight.delete(query));

  inflight.set(query, work);
  return work;
}

const app = express();
app.disable("x-powered-by");

app.get("/healthz", (_req, res) =>
  res.json({ ok: true, auth: Boolean(CLIENT_ID), cacheTtlMs: CACHE_TTL_MS }),
);

app.get("/opensky/api/states/all", async (req, res) => {
  // Validate the bbox so this can't be used as an open OpenSky proxy.
  const params = new URLSearchParams();
  for (const k of BBOX_KEYS) {
    const v = Number(req.query[k]);
    if (!Number.isFinite(v)) {
      return res.status(400).json({ error: `missing/invalid ${k}` });
    }
    params.set(k, String(v));
  }
  const area =
    Math.abs(Number(req.query.lamax) - Number(req.query.lamin)) *
    Math.abs(Number(req.query.lomax) - Number(req.query.lomin));
  if (area > 100) {
    return res.status(400).json({ error: "bounding box too large" });
  }

  try {
    const entry = await getStates(params.toString());
    res.status(entry.status).type(entry.contentType).send(entry.body);
  } catch (e) {
    res.status(502).json({ error: e instanceof Error ? e.message : String(e) });
  }
});

// Serve the built SPA, falling back to index.html for client-side routes.
app.use(express.static(DIST, { maxAge: "1h", index: "index.html" }));
app.use((_req, res) => res.sendFile(path.join(DIST, "index.html")));

app.listen(PORT, HOST, () => {
  console.log(
    `Fly Over → http://${HOST}:${PORT}  ` +
      `(cache ${CACHE_TTL_MS}ms, OpenSky auth ${CLIENT_ID ? "on" : "anonymous"})`,
  );
});
