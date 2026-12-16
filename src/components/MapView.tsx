"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, LayerSpecification, Map as MlMap, StyleSpecification } from "maplibre-gl";
import type { BoundingBox } from "@/lib/catalogBounds";
import { bounds } from "@/lib/geo";
import { mapSource, attribution } from "@/lib/mapStyle";
import type { Geometry, LngLat } from "@/lib/schema";
import { pickStreet, type StreetPick } from "@/lib/streetPicking";

export interface MapViewProps {
  target?: Geometry | null;
  marker?: LngLat | null;
  start?: LngLat | null;
  blind?: boolean;
  hideTarget?: boolean;
  area?: BoundingBox | null;
  onMapClick?: (p: LngLat) => void;
  onStreetPick?: (pick: StreetPick) => void;
  heightClass?: string;
  ariaLabel: string;
}

const EMPTY_COLLECTION = { type: "FeatureCollection" as const, features: [] };

const GERMANY_CENTER: LngLat = [10.45, 51.16];
const OVERVIEW_ZOOM = 5.5;
const START_ZOOM = 12.5;
const AREA_FIT = { padding: 24, maxZoom: START_ZOOM };
const LOAD_TIMEOUT_MS = 15_000;
const TARGET_RED = "#a8261d";
const START_BLACK = "#1b1a17";
const MARKER_BLUE = "#1d5fae";
const WHITE = "#ffffff";
const MAP_FILLS_FRAME = { position: "absolute", inset: 0 } as const;

const OVERLAY_LAYERS: LayerSpecification[] = [
  {
    id: "ot-ziel-rand",
    type: "line",
    source: "ot-ziel",
    paint: { "line-color": WHITE, "line-width": 9 },
    filter: ["!=", ["geometry-type"], "Point"],
  },
  {
    id: "ot-ziel-rule",
    type: "line",
    source: "ot-ziel",
    paint: { "line-color": TARGET_RED, "line-width": 5 },
    layout: { "line-cap": "round", "line-join": "round" },
    filter: ["!=", ["geometry-type"], "Point"],
  },
  {
    id: "ot-ziel-punkt",
    type: "circle",
    source: "ot-ziel",
    paint: { "circle-radius": 9, "circle-color": TARGET_RED, "circle-stroke-color": WHITE, "circle-stroke-width": 3 },
    filter: ["==", ["geometry-type"], "Point"],
  },
  {
    id: "ot-start",
    type: "circle",
    source: "ot-start",
    paint: { "circle-radius": 7, "circle-color": START_BLACK, "circle-stroke-color": WHITE, "circle-stroke-width": 2 },
  },
  {
    id: "ot-marke",
    type: "circle",
    source: "ot-marke",
    paint: { "circle-radius": 8, "circle-color": MARKER_BLUE, "circle-stroke-color": WHITE, "circle-stroke-width": 3 },
  },
];

function addOverlayLayers(map: MlMap) {
  for (const source of ["ot-ziel", "ot-start", "ot-marke"]) map.addSource(source, { type: "geojson", data: EMPTY_COLLECTION });
  for (const layer of OVERLAY_LAYERS) map.addLayer(layer);
}

function toFeatureCollection(g: Geometry | null | undefined) {
  if (!g) return EMPTY_COLLECTION;
  return { type: "FeatureCollection" as const, features: [{ type: "Feature" as const, properties: {}, geometry: g }] };
}

function point(p: LngLat | null | undefined) {
  return toFeatureCollection(p ? { type: "Point", coordinates: p } : null);
}

function setLabelsHidden(map: MlMap, blind: boolean) {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type !== "symbol" || layer.id.startsWith("ot-")) continue;
    map.setLayoutProperty(layer.id, "visibility", blind ? "none" : "visible");
  }
}

export function MapView({
  target,
  marker,
  start,
  blind = false,
  hideTarget = false,
  area,
  onMapClick,
  onStreetPick,
  heightClass = "h-72",
  ariaLabel,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [forceOffline, setForceOffline] = useState(false);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const streetPickRef = useRef(onStreetPick);
  streetPickRef.current = onStreetPick;

  useEffect(() => {
    let cancelled = false;
    let map: MlMap | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const [ml, source] = await Promise.all([import("maplibre-gl"), mapSource(forceOffline)]);
      ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      if (cancelled || !container.current) return;
      if (!source) {
        setError("Die Karte ist offline nicht verfügbar. Mit Internetverbindung wird sie wieder angezeigt.");
        return;
      }
      map = new ml.Map({
        container: container.current,
        style: source.style as string | StyleSpecification,
        center: start ?? GERMANY_CENTER,
        zoom: start ? START_ZOOM : OVERVIEW_ZOOM,
        ...(area && { bounds: area, fitBoundsOptions: AREA_FIT }),
        attributionControl: { compact: true, customAttribution: attribution(source.kind) },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        cooperativeGestures: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.on("error", (e) => {
        const text = String(e.error?.message ?? "");
        if (text.includes("Failed to fetch")) {
          if (source.kind === "basemap") setForceOffline(true);
          else setError("Kartenkacheln konnten nicht geladen werden.");
        } else if (/worker/i.test(text)) setError("Die Karte konnte nicht starten.");
      });
      timeout = setTimeout(() => {
        if (!cancelled && map && !map.isStyleLoaded() && document.visibilityState === "visible") setError("Die Karte lädt nicht.");
      }, LOAD_TIMEOUT_MS);
      map.on("load", () => {
        if (!map) return;
        setError(null);
        addOverlayLayers(map);
        setReady(true);
      });
      map.on("click", (e) => {
        if (!map) return;
        if (streetPickRef.current) streetPickRef.current(pickStreet(map, [e.point.x, e.point.y]));
        else clickRef.current?.([e.lngLat.lng, e.lngLat.lat]);
      });
      mapRef.current = map;
    })();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [attempt, forceOffline]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    setLabelsHidden(map, blind);
  }, [ready, blind]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("ot-start") as GeoJSONSource).setData(point(start));
    (map.getSource("ot-marke") as GeoJSONSource).setData(point(marker));
  }, [ready, marker, start]);

  const markerRef = useRef(marker);
  markerRef.current = marker;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("ot-ziel") as GeoJSONSource).setData(toFeatureCollection(hideTarget ? null : target));
    const m = markerRef.current;
    const visible = [!hideTarget ? target : null, m ? ({ type: "Point", coordinates: m } as Geometry) : null].filter(
      (g): g is Geometry => !!g,
    );
    const r = hideTarget ? null : bounds(visible);
    if (r) map.fitBounds(r, { padding: 48, maxZoom: 16.5, duration: 400 });
    else if (area) map.fitBounds(area, { ...AREA_FIT, duration: 0 });
  }, [ready, target, hideTarget, area]);

  return (
    <div className={`relative ${heightClass} w-full border border-rule bg-surface`}>
      <div ref={container} style={MAP_FILLS_FRAME} role="region" aria-label={ariaLabel} />
      {!ready && !error && (
        <div className="absolute inset-0 flex items-center justify-center text-[15px] text-muted pointer-events-none" role="status">
          Karte wird geladen …
        </div>
      )}
      {error && (
        <div className="absolute inset-x-0 top-0 m-2 p-2 bg-surface border border-rule text-[15px] flex flex-wrap items-center gap-x-3" role="status">
          <span>{error}</span>
          <button
            type="button"
            className="underline"
            onClick={() => {
              setError(null);
              setAttempt((v) => v + 1);
            }}
          >
            Erneut versuchen
          </button>
        </div>
      )}
    </div>
  );
}
