import type { Map as MapboxMap, GeoJSONSource } from "mapbox-gl";
import { BADGE_PREFIX, PIXEL_RATIO, loadBusImages } from "@/shared/ui/BusPin/map-images";
import type { BusFleet } from "@/shared/transport/bus-fleet";
import { BUS_SOURCE, installBusLayers, removeBusLayers } from "./bus-layers";

export function renderBuses(map: MapboxMap, fleet: BusFleet) {
  let source: GeoJSONSource | undefined;
  let images: Awaited<ReturnType<typeof loadBusImages>> | undefined;
  let visibleLines: ReadonlySet<number> | null = null;
  let labels: Record<number, string> = {};
  let disposed = false;
  let frame: number | undefined;
  let expiry: number | undefined;
  let retry: number | undefined;
  let readyStyle = map.isStyleLoaded() ? map.style : undefined;

  function pause() {
    window.clearTimeout(expiry);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
  }

  function refresh() {
    if (disposed || document.hidden || !source || frame !== undefined) return;
    window.clearTimeout(expiry);
    frame = window.requestAnimationFrame(draw);
  }

  function draw() {
    frame = undefined;
    if (!source || !map.style || map.getSource(BUS_SOURCE) !== source) return;
    const now = performance.now();
    const { buses, animating, nextExpiry } = fleet.sample(now, visibleLines);
    if (!images) return;
    for (const { line } of buses) {
      const label = labels[line] ?? String(line);
      const id = BADGE_PREFIX + label;
      if (!images.images.has(id)) {
        const badge = images.createBadge(label);
        images.images.set(id, badge);
        map.addImage(id, badge, { pixelRatio: PIXEL_RATIO });
      }
    }
    source.setData({ type: "FeatureCollection", features: buses.map(bus => ({
      type: "Feature", id: bus.id,
      geometry: { type: "Point", coordinates: bus.position },
      properties: { device: bus.id, side: bus.side, line: bus.line, label: labels[bus.line] ?? String(bus.line), heading: bus.heading },
    })) });
    if (animating) refresh();
    else if (Number.isFinite(nextExpiry)) expiry = window.setTimeout(refresh, nextExpiry - now);
  }

  function attach() {
    readyStyle = map.style;
    if (!images || !readyStyle || disposed) return;
    source = installBusLayers(map, images.images);
    refresh();
  }

  async function load() {
    try {
      images = await loadBusImages();
      if (!disposed && (map.style === readyStyle || map.isStyleLoaded())) attach();
    } catch (error) {
      if (disposed) return;
      console.warn("Could not load bus icons", error);
      retry = window.setTimeout(load, 5000);
    }
  }

  map.on("style.load", attach);
  map.once("load", attach);
  map.once("idle", attach);
  void load();
  function dispose() {
    if (disposed) return;
    disposed = true;
    pause();
    window.clearTimeout(retry);
    map.off("style.load", attach);
    map.off("load", attach);
    map.off("idle", attach);
    removeBusLayers(map, images?.images);
  }

  function setLabels(next: Record<number, string>) {
    labels = next;
  }

  function setVisibleLines(lines: ReadonlySet<number> | null) {
    visibleLines = lines;
    refresh();
  }

  return { refresh, pause, setLabels, setVisibleLines, dispose };
}
