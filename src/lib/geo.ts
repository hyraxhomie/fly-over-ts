import type { LatLng } from "../types";

const EARTH_RADIUS_M = 6_371_000;
const KTS_TO_MPS = 0.514444;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/**
 * Move a point along a heading by a given distance. Uses the spherical
 * "destination point given distance and bearing" formula — accurate enough for
 * the small distances we animate over and cheap to run every frame.
 */
export function moveAlong(
  start: LatLng,
  headingDeg: number,
  distanceM: number,
): LatLng {
  const angular = distanceM / EARTH_RADIUS_M;
  const bearing = toRad(headingDeg);
  const lat1 = toRad(start.lat);
  const lng1 = toRad(start.lng);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) +
      Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );

  return { lat: toDeg(lat2), lng: toDeg(lng2) };
}

/** Great-circle distance between two points, in meters. */
export function distanceM(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Convert knots of ground speed into meters travelled over `seconds`. */
export function knotsToMeters(speedKts: number, seconds: number): number {
  return speedKts * KTS_TO_MPS * seconds;
}

export interface BBox {
  lamin: number;
  lomin: number;
  lamax: number;
  lomax: number;
}

/**
 * Axis-aligned lat/lng bounding box that comfortably contains a circle of
 * `radiusM` around `center`. Longitude degrees shrink with latitude, so we
 * scale the lng span by 1/cos(lat). Used to query flight APIs by region.
 */
export function boundingBox(center: LatLng, radiusM: number): BBox {
  const latDelta = toDeg(radiusM / EARTH_RADIUS_M);
  const lngDelta =
    latDelta / Math.max(Math.cos(toRad(center.lat)), 0.01);
  return {
    lamin: center.lat - latDelta,
    lamax: center.lat + latDelta,
    lomin: center.lng - lngDelta,
    lomax: center.lng + lngDelta,
  };
}
