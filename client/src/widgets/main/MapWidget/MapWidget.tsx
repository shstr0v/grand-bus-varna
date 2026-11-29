"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONFeature, Map as MapboxMap, MapMouseEvent } from "mapbox-gl";
import { Map } from "@/shared/ui/Map";
import { MapLocationWidget } from "../MapLocationWidget/MapLocationWidget";
import { MapToolbarWidget } from "../MapToolbarWidget/MapToolbarWidget";
import { MapZoomWidget } from "../MapZoomWidget/MapZoomWidget";
import { type SelectedStop, StopScheduleWidget } from "../StopScheduleWidget/StopScheduleWidget";
import { BusTripDrawer } from "../BusTripDrawer/BusTripDrawer";
import type { SelectedBus } from "@/shared/transport/bus-trip";
import { BUS_LAYERS } from "./bus-layers";
import { useLiveBuses } from "./useLiveBuses";
import styles from "./index.module.css";

const DEFAULT_CENTER: [number, number] = [27.919648, 43.20566];
const DEFAULT_ZOOM: number = 14;
const STOPS_LAYER = "stops";

function readStop(feature: GeoJSONFeature | undefined): SelectedStop | null {
  const idValue = feature?.properties?.id;
  const name = feature?.properties?.name;
  const id = typeof idValue === "number"
    ? idValue
    : typeof idValue === "string" && idValue.trim() !== ""
      ? Number(idValue)
      : Number.NaN;
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  if (typeof name !== "string" || name.trim() === "") return null;
  return { id, name };
}

export function MapWidget() {
  const [map, setMap] = useState<MapboxMap | null>(null);
  const [stop, setStop] = useState<SelectedStop | null>(null);
  const [bus, setBus] = useState<SelectedBus | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [visibleLines, setVisibleLines] = useState<ReadonlySet<number> | null>(null);
  const status = useLiveBuses(map, visibleLines);

  useEffect(() => {
    if (!map) return;
    const canvas = map.getCanvas();
    const hit = (event: MapMouseEvent) => {
      const layers = [...BUS_LAYERS, STOPS_LAYER].filter(id => map.getLayer(id));
      if (!layers.length) return;
      const features = map.queryRenderedFeatures(event.point, { layers });
      return features.find(feature => feature.layer && BUS_LAYERS.includes(feature.layer.id)) ?? features[0];
    };

    const onClick = (event: MapMouseEvent) => {
      const feature = hit(event);
      if (!feature) return;
      if (feature.layer && BUS_LAYERS.includes(feature.layer.id)) {
        const { device, line, side, label } = feature.properties ?? {};
        if (typeof device !== "string" || (side !== 0 && side !== 1)) return;
        setStop(null);
        setBus({ device, line, side, label: String(label ?? line) });
      } else {
        const selected = readStop(feature);
        if (selected) {
          setBus(null);
          setStop(selected);
        }
      }
    };
    const onMove = (event: MapMouseEvent) => { canvas.style.cursor = hit(event) ? "pointer" : ""; };
    map.on("click", onClick);
    map.on("mousemove", onMove);
    return () => {
      map.off("click", onClick);
      map.off("mousemove", onMove);
      canvas.style.cursor = "";
    };
  }, [map]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const controls = controlsRef.current;
    if (!viewport || !controls) return;

    const fitControls = () => {
      Object.assign(controls.style, {
        left: `${viewport.offsetLeft}px`,
        top: `${viewport.offsetTop}px`,
        width: `${viewport.width}px`,
        height: `${viewport.height}px`,
      });
    };

    fitControls();
    viewport.addEventListener("resize", fitControls);
    viewport.addEventListener("scroll", fitControls);
    return () => {
      viewport.removeEventListener("resize", fitControls);
      viewport.removeEventListener("scroll", fitControls);
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <Map
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollZoom
        dragPan
        dragRotate
        doubleClickZoom
        onMapChange={setMap}
        className="absolute inset-0 z-0 h-full w-full"
      />
      <div ref={controlsRef} className={styles.controls}>
        <div role="status" className={styles.notice}>
          {status === "unavailable" && "Данните за движение временно са недостъпни."}
          {status === "partial" && "Липсват данни за част от линиите или посоките."}
        </div>
        <MapZoomWidget map={map} />
        <MapLocationWidget map={map} />
        <MapToolbarWidget onFilter={setVisibleLines} />
      </div>
      {bus && <BusTripDrawer key={JSON.stringify(bus)} bus={bus} onClosed={() => setBus(null)} />}
      <StopScheduleWidget stop={stop} onClose={() => setStop(null)} />
    </div>
  );
}
