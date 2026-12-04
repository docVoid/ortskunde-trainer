import type { Catalog, Geometry, LngLat } from "./schema";

export type BoundingBox = [west: number, south: number, east: number, north: number];

const KILOMETERS_PER_DEGREE_LATITUDE = 111.32;
const RADIANS_PER_DEGREE = Math.PI / 180;

export function geometryPoints(geometry: Geometry): LngLat[] {
  if (geometry.type === "Point") return [geometry.coordinates];
  if (geometry.type === "LineString") return geometry.coordinates;
  return geometry.coordinates.flat();
}

export function boundingBox(points: LngLat[]): BoundingBox | null {
  if (points.length === 0) return null;
  const box: BoundingBox = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lng, lat] of points) {
    box[0] = Math.min(box[0], lng);
    box[1] = Math.min(box[1], lat);
    box[2] = Math.max(box[2], lng);
    box[3] = Math.max(box[3], lat);
  }
  return box;
}

export function catalogBounds(catalog: Catalog): BoundingBox | null {
  const points: LngLat[] = [catalog.start.point];
  for (const entry of catalog.entries) {
    if (entry.geometry) points.push(...geometryPoints(entry.geometry));
    if (entry.targetPoint) points.push(entry.targetPoint);
  }
  return boundingBox(points);
}

export function padBounds(box: BoundingBox, paddingKm: number): BoundingBox {
  const latitudePadding = paddingKm / KILOMETERS_PER_DEGREE_LATITUDE;
  const middleLatitude = (box[1] + box[3]) / 2;
  const longitudePadding = latitudePadding / Math.cos(middleLatitude * RADIANS_PER_DEGREE);
  return [box[0] - longitudePadding, box[1] - latitudePadding, box[2] + longitudePadding, box[3] + latitudePadding];
}

export function containsBox(outer: BoundingBox, inner: BoundingBox): boolean {
  return outer[0] <= inner[0] && outer[1] <= inner[1] && outer[2] >= inner[2] && outer[3] >= inner[3];
}
