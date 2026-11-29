import { tripStops, type TripStation } from "../transport/bus-trip";
import type { StopDeparture, StopLineSchedule, StopSchedule, VehicleFix, VehicleSnapshot } from "./varna-traffic";

interface Device {
  device?: string;
  position?: { lat?: number; lon?: number };
  stationId?: number;
  nextStationId?: number;
  lastComm?: number;
  state?: number;
  arriveTime?: string;
}

interface Direction {
  vehicles: VehicleFix[];
  stations: TripStation[];
  arrivals: Map<string, string>;
}

async function fetchDirection(line: number, direction: number): Promise<Direction> {
  const url = new URL("https://www.varnatraffic.com/Ajax/GetLineState");
  url.searchParams.set("line", String(line));
  url.searchParams.set("direction", String(direction));
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Varna Traffic returned HTTP ${response.status}`);
  const receivedAt = Date.now();
  const date = Date.parse(response.headers.get("date") ?? "");
  const reportedAt = Number.isFinite(date) ? Math.min(date, receivedAt) : receivedAt;
  const data = await response.json();
  const arrivals = new Map<string, string>();
  // Varna Traffic returns {} for a direction with no service.
  if (data && typeof data === "object" && !Array.isArray(data) && !Object.keys(data).length) return { vehicles: [], stations: [], arrivals };
  if (!Array.isArray(data?.devices)) throw new Error("Missing Varna Traffic devices");

  const vehicles: VehicleFix[] = [];
  for (const device of data.devices as (Device | null)[]) {
    const lat = device?.position?.lat;
    const lon = device?.position?.lon;
    const age = device?.lastComm;
    if (typeof device?.device !== "string" || !device.device.trim()
      || typeof lat !== "number" || !Number.isFinite(lat) || Math.abs(lat) > 90
      || typeof lon !== "number" || !Number.isFinite(lon) || Math.abs(lon) > 180
      || typeof age !== "number" || !Number.isFinite(age) || age < 0) continue;

    if (typeof device.arriveTime === "string") arrivals.set(device.device, device.arriveTime);
    vehicles.push({
      id: device.device,
      line,
      side: direction,
      stationId: device.stationId ?? -1,
      nextStationId: device.nextStationId ?? -1,
      position: [lon, lat],
      observedAt: reportedAt - age * 1000,
      stopped: device.state === 1,
    });
  }
  const stations: TripStation[] = Array.isArray(data.stations)
    ? data.stations.filter((s: TripStation | null) => s && Number.isInteger(s.id) && typeof s.text === "string")
    : [];
  return { vehicles, stations, arrivals };
}

// Share an in-flight request and its result for less than one polling interval.
const requests = new Map<string, { promise: Promise<Direction>; expiresAt: number }>();

function getDirection(line: number, direction: number) {
  const key = `${line}:${direction}`;
  const existing = requests.get(key);
  if (existing && Date.now() < existing.expiresAt) return existing.promise;

  const request = { promise: fetchDirection(line, direction), expiresAt: Infinity };
  requests.set(key, request);
  request.promise.then(
    ({ vehicles }) => { request.expiresAt = Date.now() + (vehicles.length ? 4500 : 30_000); },
    () => { requests.delete(key); },
  );
  return request.promise;
}

export async function getBusTrip(line: number, direction: number, device: string) {
  const { stations, vehicles, arrivals } = await getDirection(line, direction);
  const fix = vehicles.find(vehicle => vehicle.id === device);
  if (!fix || Date.now() - fix.observedAt >= 120_000) return null;
  return tripStops(stations, fix, arrivals.get(device));
}

export async function getVehicleSnapshot(lines: readonly number[]): Promise<VehicleSnapshot> {
  const sides = lines.flatMap(line => [0, 1].map(direction => ({ line, direction })));
  const results: PromiseSettledResult<VehicleFix[]>[] = [];
  const queue = sides.entries();
  async function collect() {
    for (const [index, { line, direction }] of queue) {
      try {
        results[index] = { status: "fulfilled", value: (await getDirection(line, direction)).vehicles };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, sides.length) }, collect));
  const byDevice = new Map<string, VehicleFix>();
  const unavailable: VehicleSnapshot["unavailable"] = [];

  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      unavailable.push(sides[index]);
      continue;
    }
    for (const fix of result.value) {
      const previous = byDevice.get(fix.id);
      if (!previous || fix.observedAt > previous.observedAt) byDevice.set(fix.id, fix);
    }
  }
  return { serverTime: Date.now(), vehicles: [...byDevice.values()], unavailable };
}

interface LiveArrival {
  device?: string;
  arriveIn?: string;
  delay?: string;
  distanceLeft?: string;
}

interface ScheduledDeparture {
  text?: string;
  device?: string;
}

interface ScheduledLine {
  line?: number;
  data?: (ScheduledDeparture | null)[] | null;
}

function textOf(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export async function getStopSchedule(stationId: number): Promise<StopSchedule> {
  const url = new URL("https://www.varnatraffic.com/Ajax/FindStationDevices");
  url.searchParams.set("stationId", String(stationId));
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Varna Traffic returned HTTP ${response.status}`);

  const data = await response.json();
  if (!Array.isArray(data?.schedule)) throw new Error("Missing Varna Traffic schedule");

  const liveByDevice = new Map<string, LiveArrival>();
  if (Array.isArray(data.liveData)) {
    for (const item of data.liveData as (LiveArrival | null)[]) {
      const device = textOf(item?.device);
      if (device) liveByDevice.set(device, item ?? {});
    }
  }

  const lines: StopLineSchedule[] = [];
  for (const entry of data.schedule as (ScheduledLine | null)[]) {
    if (typeof entry?.line !== "number" || !Number.isInteger(entry.line) || entry.line <= 0 || !Array.isArray(entry.data)) continue;

    const departures: StopDeparture[] = [];
    for (const item of entry.data) {
      const time = textOf(item?.text);
      if (!time) continue;

      const departure: StopDeparture = { time };
      const device = textOf(item?.device);
      const live = device ? liveByDevice.get(device) : undefined;
      if (live) {
        const arriveIn = textOf(live.arriveIn);
        const delay = textOf(live.delay);
        const distance = textOf(live.distanceLeft);
        if (arriveIn) departure.arriveIn = arriveIn;
        if (delay) departure.delay = delay;
        if (distance) departure.distance = distance;
      }
      departures.push(departure);
    }
    lines.push({ line: entry.line, departures });
  }

  return { stationId, lines };
}
