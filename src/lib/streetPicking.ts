import type { GeoJSONFeature, MapGeoJSONFeature, Map as MlMap, PointLike } from "maplibre-gl";
import { connectedLines, lineGeometry, type Line } from "./streetGeometry";
import type { Geometry } from "./schema";

export type StreetPick = { kind: "street"; name: string; geometry: Geometry } | { kind: "zoomIn" } | { kind: "noStreet" };

const MIN_STREET_PICK_ZOOM = 14;
const STREET_SOURCE_LAYERS = new Set(["Verkehrslinie", "roads"]);
const NAME_PROPERTIES = ["name:de", "name"] as const;
const CLICK_TOLERANCE_PX = 8;

function isLine(feature: GeoJSONFeature): boolean {
  return feature.geometry.type === "LineString" || feature.geometry.type === "MultiLineString";
}

function isStreet(feature: MapGeoJSONFeature): boolean {
  return STREET_SOURCE_LAYERS.has(feature.sourceLayer ?? "") && isLine(feature);
}

function streetName(feature: MapGeoJSONFeature): { property: string; name: string } | null {
  for (const property of NAME_PROPERTIES) {
    const value = feature.properties[property];
    if (typeof value === "string" && value.trim()) return { property, name: value.trim() };
  }
  return null;
}

function featureLines(feature: GeoJSONFeature): Line[] {
  const geometry = feature.geometry;
  if (geometry.type === "LineString") return [geometry.coordinates as Line];
  if (geometry.type === "MultiLineString") return geometry.coordinates as Line[];
  return [];
}

function clickBox([x, y]: [number, number]): [PointLike, PointLike] {
  return [
    [x - CLICK_TOLERANCE_PX, y - CLICK_TOLERANCE_PX],
    [x + CLICK_TOLERANCE_PX, y + CLICK_TOLERANCE_PX],
  ];
}

export function pickStreet(map: MlMap, screenPoint: [number, number]): StreetPick {
  if (map.getZoom() < MIN_STREET_PICK_ZOOM) return { kind: "zoomIn" };
  const clicked = map.queryRenderedFeatures(clickBox(screenPoint)).filter(isStreet);
  const named = clicked.map((feature) => ({ feature, label: streetName(feature) })).find((c) => c.label);
  if (!named?.label) return { kind: "noStreet" };
  const { feature, label } = named;
  const sameName = map
    .querySourceFeatures(feature.source, { sourceLayer: feature.sourceLayer, filter: ["==", ["get", label.property], label.name] })
    .filter(isLine)
    .flatMap(featureLines);
  const geometry = lineGeometry(connectedLines(featureLines(feature), sameName));
  return geometry ? { kind: "street", name: label.name, geometry } : { kind: "noStreet" };
}
