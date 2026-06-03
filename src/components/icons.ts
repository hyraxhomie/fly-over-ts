import L from "leaflet";
import type { Flight } from "../types";

const PLANE_PATH =
  "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";

// A compact top-down helicopter glyph: fuselage + main + tail rotor.
const HELI_SVG = `
  <g>
    <line x1="3" y1="5" x2="21" y2="19" />
    <line x1="21" y1="5" x2="3" y2="19" />
    <ellipse cx="12" cy="12" rx="2.4" ry="3.6" fill="currentColor" stroke="none"/>
    <line x1="12" y1="15" x2="12" y2="21" />
    <line x1="10" y1="21" x2="14" y2="21" />
  </g>`;

/**
 * Build a Leaflet divIcon for a flight: an SVG glyph rotated to the heading,
 * tinted by kind, with a soft glow and selection ring.
 */
export function flightIcon(flight: Flight, selected: boolean): L.DivIcon {
  const color = flight.kind === "helicopter" ? "#7ee787" : "#58d3ff";
  const size = flight.kind === "helicopter" ? 22 : 26;
  const glow = selected ? 14 : 6;

  const inner =
    flight.kind === "helicopter"
      ? HELI_SVG
      : `<path d="${PLANE_PATH}" fill="currentColor" stroke="none"/>`;

  const html = `
    <div class="flight-glyph ${selected ? "is-selected" : ""}"
         style="--c:${color}; --glow:${glow}px; transform: rotate(${flight.heading}deg);">
      <svg viewBox="0 0 24 24" width="${size}" height="${size}"
           fill="none" stroke="currentColor" stroke-width="1.6"
           stroke-linecap="round" stroke-linejoin="round">
        ${inner}
      </svg>
    </div>`;

  return L.divIcon({
    html,
    className: "flight-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function homeIcon(): L.DivIcon {
  return L.divIcon({
    html: `<div class="home-marker"><div class="home-dot"></div><div class="home-pulse"></div></div>`,
    className: "home-icon",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}
