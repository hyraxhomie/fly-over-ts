import { useState } from "react";
import { geocode } from "../lib/geocode";
import type { LatLng } from "../types";

interface Props {
  onLocate: (loc: LatLng, label: string) => void;
}

export function SearchBar({ onLocate }: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setStatus("loading");
    setMessage("");
    try {
      const hit = await geocode(q);
      if (!hit) {
        setStatus("error");
        setMessage("No match — try a more specific address.");
        return;
      }
      setStatus("idle");
      setMessage(hit.label);
      onLocate({ lat: hit.lat, lng: hit.lng }, hit.label);
    } catch {
      setStatus("error");
      setMessage("Lookup failed. Check your connection and retry.");
    }
  }

  return (
    <form className="search" onSubmit={submit}>
      <div className="search-row">
        <svg className="search-pin" viewBox="0 0 24 24" width="18" height="18">
          <path
            fill="currentColor"
            d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
          />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter your address or city…"
          aria-label="Address"
          autoFocus
        />
        <button type="submit" disabled={status === "loading"}>
          {status === "loading" ? "…" : "Watch the sky"}
        </button>
      </div>
      {message && (
        <p className={`search-msg ${status === "error" ? "is-error" : ""}`}>
          {message}
        </p>
      )}
    </form>
  );
}
