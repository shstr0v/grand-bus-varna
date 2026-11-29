import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { VarnaTrafficApi } from "../src/shared/api/varna-traffic";
import { getVehicleSnapshot } from "../src/shared/api/varna-traffic.server";
import { BusFleet } from "../src/shared/transport/bus-fleet";
import { RoutePath } from "../src/shared/transport/route-path";
import { findRoute } from "../src/shared/transport/routes";

const epoch = Date.UTC(2025, 0, 1);
const origin = [27.91, 43.21];
const fix = (time, position, stopped = false) => ({
  id: "bus_1", line: 12, side: 0, stationId: 1, nextStationId: 2,
  position, observedAt: epoch + time, stopped,
});
afterEach(() => mock.restore());

const corner = [origin[0] + 0.003, origin[1]];
const end = [corner[0], corner[1] + 0.004];
const road = new RoutePath({ coordinates: [origin, corner, end], stops: [[1, 0], [2, 2]] });
const deliver = (fleet, now, vehicle) =>
  fleet.ingest({ serverTime: epoch + now, vehicles: [vehicle], unavailable: [] }, now);

test("a minute without GPS follows the bend, turns north and stays inside the current leg", () => {
  const fleet = new BusFleet(() => road);
  deliver(fleet, 0, fix(0, origin));
  let previous = origin;
  for (let t = 100; t <= 60_000; t += 100) {
    const {position, heading} = fleet.sample(t).buses[0];
    expect(position[0]).toBeGreaterThanOrEqual(previous[0]);
    expect(position[1]).toBeGreaterThanOrEqual(previous[1]);
    expect(position[1] === origin[1] || position[0] === corner[0]).toBe(true);
    if (t === 60_000) expect(heading).toBeCloseTo(0);
    previous = position;
  }
  expect(previous[1]).toBeGreaterThan(corner[1]);
  expect(fleet.sample(120_000).buses).toHaveLength(0);
});

test("a late correction slows the pin without reversing and a confirmed stop holds it", () => {
  const fleet = new BusFleet(() => road);
  deliver(fleet, 0, fix(0, origin));
  const before = fleet.sample(20_000).buses[0].position;
  deliver(fleet, 20_000, fix(18_000, [origin[0]+0.0003,origin[1]]));
  expect(fleet.sample(20_000).buses[0].position).toEqual(before);
  const corrected = fleet.sample(25_000).buses[0].position;
  expect(corrected[0]).toBeGreaterThanOrEqual(before[0]);
  expect(corrected[0] - before[0]).toBeLessThan(25 / 81_050);
  deliver(fleet, 25_000, fix(25_000, corrected, true));
  expect(fleet.sample(50_000).buses[0].position).toEqual(corrected);
});

test("a delayed first GPS fix can still move and never crosses an unconfirmed stop", () => {
  const fleet = new BusFleet(() => road);
  const nearStop = [end[0], end[1] - 0.00015];
  deliver(fleet, 55_000, fix(0, nearStop));
  const first = fleet.sample(55_000).buses[0].position;
  const next = fleet.sample(56_000).buses[0].position;
  expect(next[1]).toBeGreaterThan(first[1]);
  expect(fleet.sample(119_999).buses[0].position[1]).toBeLessThanOrEqual(end[1]);
  expect(fleet.sample(120_000).buses).toHaveLength(0);
});

test("three distinct off-route fixes hide the bus, a good one restores it", () => {
  const fleet = new BusFleet(() => road);
  deliver(fleet, 0, fix(0, origin));
  const stray = [27.8,43.1];
  for (const t of [5000, 5000, 10000]) deliver(fleet,t,fix(t,stray));
  expect(fleet.sample(11000).buses).toHaveLength(1);
  deliver(fleet,15000,fix(15000,stray));
  expect(fleet.sample(15000).buses).toHaveLength(0);
  deliver(fleet,20000,fix(20000,corner));
  expect(fleet.sample(20000).buses[0].position).toEqual(corner);
});

test("recorded 409 fixes follow the active outbound diversion and the opposite side has its own stop order", () => {
  const path = findRoute(409,0);
  const observations = [
    [268,39,[28.0151062,43.2414169]],
    [39,270,[28.0155468,43.2483673]],
    [39,270,[28.0154572,43.2485847]],
    [270,817,[28.01547,43.2541161]],
  ];
  let last = 0;
  for (const [stationId,nextStationId,position] of observations) {
    const f = {...fix(0,position),line:409,stationId,nextStationId};
    const match = path.match(f,last);
    expect(match.progress).toBeGreaterThan(last);
    expect(findRoute(409,1).match(f)).toBeUndefined();
    last = match.progress;
  }
});

test("stop order isolates parallel carriageways, and a new terminal departure starts on its own shape", () => {
  const returnRoad = new RoutePath({ coordinates: [end,[origin[0],end[1]],origin], stops:[[2,0],[1,2]] });
  const fleet = new BusFleet((_,side) => side === 0 ? road : returnRoad);
  deliver(fleet,0,fix(0,end,true));
  deliver(fleet,5000,{...fix(5000,end),side:1,stationId:2,nextStationId:1});
  const bus=fleet.sample(6000).buses[0];
  expect(bus.heading).toBeCloseTo(270);
  expect(bus.position[0]).toBeLessThan(end[0]);
  expect(bus.position[1]).toBe(end[1]);
});

test("concurrent snapshots share upstream requests, retain healthy sides and use the freshest device fix", async () => {
  const device = age => ({
    device: "bus_1", position: { lat: origin[1], lon: origin[0] },
    stationId: 1, nextStationId: 2, direction: 1, state: 1, lastComm: age,
  });
  const upstream = spyOn(globalThis, "fetch").mockImplementation(async url => {
    const line = url.searchParams.get("line");
    const side = url.searchParams.get("direction");
    if (line === "409" && side === "0") return new Response(null, { status: 503 });
    const devices = line === "409" ? [] : [device(side === "0" ? 13 : 2), null,
      { ...device(0), position: { lat: 95, lon: 22 } }, { ...device(0), lastComm: null }];
    return Response.json({ devices }, { headers: { date: new Date(epoch).toUTCString() } });
  });
  const [snapshot, concurrent] = await Promise.all([getVehicleSnapshot([12, 409]), getVehicleSnapshot([12, 409])]);
  expect(upstream).toHaveBeenCalledTimes(4);
  expect(snapshot.unavailable).toEqual([{ line: 409, direction: 0 }]);
  expect(snapshot.vehicles).toEqual([{...fix(-2_000, origin, true), side: 1}]);
  expect(concurrent.vehicles).toEqual(snapshot.vehicles);
});

test("the API client sends the selected lines and caller's abort signal to the same-origin route", async () => {
  const controller = new AbortController();
  const fetched = spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ vehicles: [] }));
  await new VarnaTrafficApi().getVehicles([409, 12], controller.signal);
  const [[url, options]] = fetched.mock.calls;
  expect(url.startsWith("/api/transport/vehicles?")).toBe(true);
  expect(new URL(url, "https://example.test").searchParams.get("lines")).toBe("409,12");
  expect(options.signal).toBe(controller.signal);
  expect(options.cache).toBe("no-store");
});

test("lines without a local shape display fresh GPS positions and expire on schedule", () => {
  const fleet = new BusFleet(findRoute);
  const first = { ...fix(0, origin), line: 9999 };
  deliver(fleet, 0, first);
  expect(fleet.sample(0).buses[0]).toMatchObject({ line: 9999, position: origin });
  deliver(fleet, 5000, { ...first, position: corner, observedAt: epoch + 5000 });
  deliver(fleet, 6000, first);
  expect(fleet.sample(6000).buses[0]).toMatchObject({ position: corner, heading: 90 });
  expect(fleet.sample(125000).buses).toHaveLength(0);
});

test("vehicle timeline separates the selected trip from other buses on the same line", async () => {
  const { tripStops } = await import("../src/shared/transport/bus-trip");
  const stations = [1, 2, 3, 4].map(id => ({ id, text: String(id), time: { device: id === 4 ? "bus_1" : "other", schedule: "18:12" } }));
  const moving = { ...fix(0, origin), stationId: 2, nextStationId: 3 };
  const timeline = tripStops(stations, moving, "18:10");
  expect(timeline.map(s => s.status)).toEqual(["passed", "passed", "next", "upcoming"]);
  expect(timeline.map(s => s.time)).toEqual([null, null, "18:10", "18:12"]);
  expect(tripStops(stations, { ...moving, stopped: true })[1].status).toBe("current");
  expect(tripStops(stations, { ...moving, stationId: -1, nextStationId: -1 }).every(s => s.status === "unknown")).toBe(true);
});

test("the catalogue has road geometry for each published direction", () => {
  const lines = [7, 9, 10, 12, 13, 14, 17, 18, 20, 22, 23, 29, 30, 31, 32, 36,
    37, 39, 40, 41, 46, 55, 60, 82, 83, 88, 109, 117, 118, 131, 148, 209, 409, 1018, 1118];
  for (const line of lines) {
    expect(findRoute(line, 0)).toBeDefined();
    if (line !== 32 && line !== 40) expect(findRoute(line, 1)).toBeDefined();
  }
});

test("line 148 moves along its mapped leg between real GPS updates", () => {
  const fleet = new BusFleet(findRoute);
  const observation = { ...fix(0, [27.9569588, 43.2184143]), line: 148, stationId: 24, nextStationId: 524 };
  deliver(fleet, 0, observation);
  const initial = fleet.sample(0);
  expect(initial.animating).toBe(true);
  expect(fleet.sample(1000).buses[0].position).not.toEqual(initial.buses[0].position);
});

test("a vehicle beyond its published terminal remains visible by GPS", () => {
  const fleet = new BusFleet(findRoute);
  const observation = { ...fix(0, [27.9102821, 43.1990852]), line: 46, stationId: 501, nextStationId: 38 };
  deliver(fleet, 0, observation);
  expect(fleet.sample(0).buses[0].position).toEqual(observation.position);
});
