import type { VehicleFix } from "./vehicle";

export interface TripStation {
  id: number;
  text: string;
  time?: { device?: string; schedule?: string };
}

export interface TripStop {
  id: number;
  name: string;
  time: string | null;
  status: "passed" | "current" | "next" | "upcoming" | "unknown";
}

export interface SelectedBus {
  device: string;
  label: string;
  line: number;
  side: number;
}

export function tripStops(stations: TripStation[], fix: VehicleFix, arrival?: string): TripStop[] {
  const indices = stations.map((_, index) => index);
  const pair = indices.filter(i => stations[i].id === fix.stationId && stations[i + 1]?.id === fix.nextStationId);
  const unique = (matches: number[]) => matches.length === 1 ? matches[0] : -1;
  const current = pair.length ? unique(pair) : unique(indices.filter(i => stations[i].id === fix.stationId));
  const next = pair.length === 1 ? current + 1 : unique(indices.filter(i => stations[i].id === fix.nextStationId));
  const at = fix.stopped ? current : -1;
  return stations.map((station, i) => {
    let status: TripStop["status"] = "unknown";
    if (i === at) status = "current";
    else if (i === next) status = "next";
    else if (at >= 0) status = i < at ? "passed" : "upcoming";
    else if (next >= 0) status = i < next ? "passed" : "upcoming";
    else if (current >= 0) status = i <= current ? "passed" : "upcoming";

    // Each station reports the next vehicle serving it, which can be a different bus.
    const scheduled = station.time?.device === fix.id ? station.time.schedule : undefined;
    return { id: station.id, name: station.text, status, time: scheduled || (status === "next" ? arrival : null) || null };
  });
}
