import type { Geometry, LngLat } from "./schema";

const EARTH_RADIUS = 6_371_000;
const RAD = Math.PI / 180;

export function distanceInMeters(a: LngLat, b: LngLat): number {
  const dLat = (b[1] - a[1]) * RAD;
  const dLng = (b[0] - a[0]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h));
}

function distanceToSegment(p: LngLat, a: LngLat, b: LngLat): number {
  const kx = Math.cos(p[1] * RAD) * RAD * EARTH_RADIUS;
  const ky = RAD * EARTH_RADIUS;
  const ax = (a[0] - p[0]) * kx;
  const ay = (a[1] - p[1]) * ky;
  const bx = (b[0] - p[0]) * kx;
  const by = (b[1] - p[1]) * ky;
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

export function distanceTo(p: LngLat, g: Geometry): number {
  if (g.type === "Point") return distanceInMeters(p, g.coordinates);
  const lines = g.type === "LineString" ? [g.coordinates] : g.coordinates;
  let min = Infinity;
  for (const l of lines) for (let i = 1; i < l.length; i++) min = Math.min(min, distanceToSegment(p, l[i - 1], l[i]));
  return min;
}

export function bounds(gs: Geometry[]): [LngLat, LngLat] | null {
  const pts = gs.flatMap((g) =>
    g.type === "Point" ? [g.coordinates] : g.type === "LineString" ? g.coordinates : g.coordinates.flat(),
  );
  if (pts.length === 0) return null;
  let w = Infinity, s = Infinity, o = -Infinity, n = -Infinity;
  for (const [x, y] of pts) {
    w = Math.min(w, x); s = Math.min(s, y); o = Math.max(o, x); n = Math.max(n, y);
  }
  return [[w, s], [o, n]];
}

const HIT_RADIUS_METERS = 150;
const NEAR_MISS_RADIUS_METERS = 400;

export function rateHit(m: number): "hit" | "near" | "miss" {
  if (m <= HIT_RADIUS_METERS) return "hit";
  if (m <= NEAR_MISS_RADIUS_METERS) return "near";
  return "miss";
}
