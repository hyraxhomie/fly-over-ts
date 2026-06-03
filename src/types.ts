export type AircraftKind = "plane" | "helicopter";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Flight {
  id: string;
  callsign: string;
  kind: AircraftKind;
  /** current position */
  position: LatLng;
  /** heading in degrees, 0 = north, clockwise */
  heading: number;
  /** ground speed in knots */
  speedKts: number;
  /** altitude in feet */
  altitudeFt: number;
  /** vertical trend for a little life in the HUD */
  verticalRateFpm: number;
  origin: string;
  destination: string;
  model: string;
  /** ICAO 24-bit address — present for live aircraft, used as the stable id */
  icao24?: string;
  /** country of registration — only known for live aircraft */
  country?: string;
}
