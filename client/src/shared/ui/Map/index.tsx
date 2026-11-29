"use client";

import { useRef, useEffect } from "react";
import { cn } from "@/shared/lib/helpers/cn";
import mapboxgl from "mapbox-gl";
import { useConfig } from "@/shared/lib/providers/config";
import styles from "./index.module.css";
import "mapbox-gl/dist/mapbox-gl.css";

interface IProps {
  className?: string;
  center: [number, number];
  zoom?: number | null;
  scrollZoom?: boolean;
  setMarker?: boolean;
  dragPan?: boolean;
  dragRotate?: boolean;
  doubleClickZoom?: boolean;
  onMapChange?: (map: mapboxgl.Map | null) => void;
}

export const Map = ({
  className,
  center,
  zoom = null,
  scrollZoom = false,
  setMarker = false,
  dragPan = false,
  dragRotate = false,
  doubleClickZoom = false,
  onMapChange,
  ...props
}: IProps) => {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const config = useConfig();
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      mapRef.current = new mapboxgl.Map({
        container: mapContainerRef.current as HTMLElement,
        accessToken: config.mapbox.accessToken,
        style: config.mapbox.mapStyle,
        center: center,
        zoom: zoom ?? 12,
        attributionControl: true,
        testMode: config.mapbox.testMode,
        scrollZoom,
        dragPan: dragPan,
        dragRotate: dragRotate,
        minZoom: 3,
        doubleClickZoom: doubleClickZoom,
      });

      if (setMarker) {
        new mapboxgl.Marker({ pitchAlignment: "map" })
          .setLngLat(center)
          .addTo(mapRef.current);
      }

      mapRef.current.on("error", (e) => {
        console.error("Map error:", e);
      });
      onMapChange?.(mapRef.current);
    } catch (error) {
      console.error("Failed to create map:", error);
    }

    return () => {
      if (mapRef.current) {
        onMapChange?.(null);
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [
    config.mapbox.accessToken,
    config.mapbox.mapStyle,
    config.mapbox.testMode,
    center,
    setMarker,
    dragPan,
    zoom,
    dragRotate,
    doubleClickZoom,
    scrollZoom,
    onMapChange,
  ]);

  return (
    <div
      id="map-container"
      className={cn(styles.wrapper, className)}
      ref={mapContainerRef}
      {...props}
    />
  );
};
