import { boundingBox, geometryPoints } from "./catalogBounds";
import type { Entry, Geometry, LngLat } from "./schema";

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
  const box = boundingBox(gs.flatMap(geometryPoints));
  return box ? [[box[0], box[1]], [box[2], box[3]]] : null;
}

export type HitRating = "hit" | "near" | "miss";

interface HitRadii {
  hit: number;
  nearMiss: number;
}

const STREET_RADII: HitRadii = { hit: 60, nearMiss: 150 };
const POINT_RADII: HitRadii = { hit: 150, nearMiss: 400 };

export interface GuessResult {
  rating: HitRating;
  meters: number;
  closerEntryName?: string;
}

function radiiFor(g: Geometry): HitRadii {
  return g.type === "Point" ? POINT_RADII : STREET_RADII;
}

function isSameKind(a: Geometry, b: Geometry): boolean {
  return (a.type === "Point") === (b.type === "Point");
}

function nearestOtherEntry(guess: LngLat, target: Entry, entries: Entry[]): { name: string; meters: number } | null {
  let nearest: { name: string; meters: number } | null = null;
  for (const other of entries) {
    if (other.id === target.id || !other.geometry || !target.geometry || !isSameKind(other.geometry, target.geometry)) continue;
    const meters = distanceTo(guess, other.geometry);
    if (!nearest || meters < nearest.meters) nearest = { name: other.name, meters };
  }
  return nearest;
}

export function rateHit(meters: number, radii: HitRadii = STREET_RADII, closerEntryExists = false): HitRating {
  if (meters <= radii.hit && !closerEntryExists) return "hit";
  if (meters <= radii.nearMiss) return "near";
  return "miss";
}

export function rateGuess(guess: LngLat, target: Entry, entries: Entry[]): GuessResult {
  if (!target.geometry) return { rating: "miss", meters: Infinity };
  const meters = distanceTo(guess, target.geometry);
  const nearest = nearestOtherEntry(guess, target, entries);
  const closer = nearest && nearest.meters < meters ? nearest : null;
  const rating = rateHit(meters, radiiFor(target.geometry), !!closer);
  return { rating, meters, ...(closer && rating !== "hit" ? { closerEntryName: closer.name } : {}) };
}
