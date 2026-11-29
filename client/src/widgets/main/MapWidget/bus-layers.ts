import type { GeoJSONSource, Map as MapboxMap } from "mapbox-gl";
import { BADGE_PREFIX, PIN_IMAGE, PIXEL_RATIO } from "@/shared/ui/BusPin/map-images";

export const BUS_SOURCE = "varna-live-buses";
const BADGES = "varna-bus-numbers";
const PINS = "varna-bus-headings";
export const BUS_LAYERS = [PINS, BADGES];

export function installBusLayers(map: MapboxMap, images: Map<string, ImageData>) {
  for (const [id, image] of images) {
    if (!map.hasImage(id)) map.addImage(id, image, { pixelRatio: PIXEL_RATIO });
  }
  if (!map.getSource(BUS_SOURCE)) {
    map.addSource(BUS_SOURCE, {
      type: "geojson",
      promoteId: "device",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer(BADGES)) {
    map.addLayer({
      id: BADGES, source: BUS_SOURCE, type: "symbol",
      layout: {
        "icon-image": ["concat", BADGE_PREFIX, ["get", "label"]],
        "icon-anchor": "top-right",
        "icon-offset": [-5, 7],
        "icon-rotation-alignment": "viewport",
        "icon-pitch-alignment": "viewport",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });
  }
  if (!map.getLayer(PINS)) {
    map.addLayer({
      id: PINS, source: BUS_SOURCE, type: "symbol",
      layout: {
        "icon-image": PIN_IMAGE,
        "icon-rotate": ["get", "heading"],
        "icon-rotation-alignment": "map",
        "icon-pitch-alignment": "viewport",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
    });
  }
  return map.getSource<GeoJSONSource>(BUS_SOURCE);
}

export function removeBusLayers(map: MapboxMap, images?: Map<string, ImageData>) {
  if (!map.style) return;
  if (map.getLayer(PINS)) map.removeLayer(PINS);
  if (map.getLayer(BADGES)) map.removeLayer(BADGES);
  if (map.getSource(BUS_SOURCE)) map.removeSource(BUS_SOURCE);
  for (const id of images?.keys() ?? []) {
    if (map.hasImage(id)) map.removeImage(id);
  }
}
