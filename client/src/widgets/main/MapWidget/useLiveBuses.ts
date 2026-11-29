"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapboxMap } from "mapbox-gl";
import { pollVehicles, type TransportStatus } from "@/shared/api/poll-vehicles";
import { BusFleet } from "@/shared/transport/bus-fleet";
import { findRoute } from "@/shared/transport/routes";
import { renderBuses } from "./bus-renderer";

export function useLiveBuses(map: MapboxMap | null, visibleLines: ReadonlySet<number> | null) {
  const [status, setStatus] = useState<TransportStatus>("available");
  const activeRenderer = useRef<ReturnType<typeof renderBuses> | null>(null);
  useEffect(() => {
    if (!map) return;
    const fleet = new BusFleet(findRoute);
    const renderer = renderBuses(map, fleet);
    activeRenderer.current = renderer;
    let stopPolling: (() => void) | undefined;

    function visibilityChanged() {
      stopPolling?.();
      renderer.pause();
      if (document.hidden) return;
      renderer.refresh();
      stopPolling = pollVehicles(snapshot => {
        renderer.setLabels(snapshot.labels ?? {});
        fleet.ingest(snapshot, performance.now());
        renderer.refresh();
      }, setStatus);
    }

    function dispose() {
      stopPolling?.();
      document.removeEventListener("visibilitychange", visibilityChanged);
      map?.off("remove", dispose);
      activeRenderer.current = null;
      renderer.dispose();
    }
    map.on("remove", dispose);
    document.addEventListener("visibilitychange", visibilityChanged);
    visibilityChanged();
    return dispose;
  }, [map]);

  useEffect(() => {
    activeRenderer.current?.setVisibleLines(visibleLines);
  }, [map, visibleLines]);
  return status;
}
