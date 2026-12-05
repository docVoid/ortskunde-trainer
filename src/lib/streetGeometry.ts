import { distanceTo } from "./geo";
import type { Geometry, LngLat } from "./schema";

export type Line = LngLat[];

const COORDINATE_DECIMALS = 6;
export const CONNECTION_TOLERANCE_METERS = 30;

export function linesOf(geometry: Geometry | null | undefined): Line[] {
  if (!geometry || geometry.type === "Point") return [];
  return geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
}

function rounded([lng, lat]: LngLat): LngLat {
  return [Number(lng.toFixed(COORDINATE_DECIMALS)), Number(lat.toFixed(COORDINATE_DECIMALS))];
}

function withoutRepeatedPoints(line: Line): Line {
  return line.filter((point, i) => i === 0 || point[0] !== line[i - 1][0] || point[1] !== line[i - 1][1]);
}

function lineKey(line: Line): string {
  const forward = JSON.stringify(line);
  const backward = JSON.stringify([...line].reverse());
  return forward < backward ? forward : backward;
}

export function cleanedLines(lines: Line[]): Line[] {
  const unique = new Map<string, Line>();
  for (const line of lines) {
    const cleaned = withoutRepeatedPoints(line.map(rounded));
    if (cleaned.length >= 2) unique.set(lineKey(cleaned), cleaned);
  }
  return [...unique.values()];
}

function endsNear(line: Line, other: Line, toleranceMeters: number): boolean {
  const otherGeometry: Geometry = { type: "LineString", coordinates: other };
  return [line[0], line[line.length - 1]].some((end) => distanceTo(end, otherGeometry) <= toleranceMeters);
}

function linesTouch(a: Line, b: Line, toleranceMeters: number): boolean {
  return endsNear(a, b, toleranceMeters) || endsNear(b, a, toleranceMeters);
}

export function connectedLines(seed: Line[], candidates: Line[], toleranceMeters = CONNECTION_TOLERANCE_METERS): Line[] {
  const included = [...seed];
  let remaining = candidates.filter((c) => !seed.includes(c));
  let grown = true;
  while (grown) {
    const touching = remaining.filter((c) => included.some((line) => linesTouch(line, c, toleranceMeters)));
    grown = touching.length > 0;
    included.push(...touching);
    remaining = remaining.filter((c) => !touching.includes(c));
  }
  return included;
}

export function lineGeometry(lines: Line[]): Geometry | null {
  const cleaned = cleanedLines(lines);
  if (cleaned.length === 0) return null;
  return cleaned.length === 1 ? { type: "LineString", coordinates: cleaned[0] } : { type: "MultiLineString", coordinates: cleaned };
}

export function mergedLineGeometry(existing: Geometry | null, added: Geometry): Geometry | null {
  return lineGeometry([...linesOf(existing), ...linesOf(added)]);
}
