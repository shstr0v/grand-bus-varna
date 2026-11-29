import type { VehicleFix } from "./vehicle";

type Position = VehicleFix["position"];
interface RouteDefinition {
  line: number;
  side: number;
  coordinates: number[][];
  stops: number[][];
}

// Local tangent plane centred on Varna. All along-route distances are in metres.
const EAST = 81_050;
const NORTH = 111_195;
const distance = (a: number[], b: number[]) =>
  Math.hypot((b[0] - a[0]) * EAST, (b[1] - a[1]) * NORTH);

export class RoutePath {
  private readonly metres: number[] = [0];
  private readonly stopIndex = new Map<number, number>();

  constructor(private readonly route: RouteDefinition) {
    const { coordinates, stops } = route;
    for (let i = 1; i < coordinates.length; i++) {
      this.metres.push(this.metres[i - 1] + distance(coordinates[i - 1], coordinates[i]));
    }
    stops.forEach(([id], index) => this.stopIndex.set(id, index));
  }

  endsNear(progress: number) {
    return this.metres[this.metres.length - 1] - progress <= 100;
  }

  hasLeg(fix: VehicleFix) {
    const index = this.stopIndex.get(fix.stationId);
    if (index === undefined) return false;
    const next = this.route.stops[index + 1];
    return next ? next[0] === fix.nextStationId : fix.stopped;
  }

  match(fix: VehicleFix, previousMetres?: number) {
    const index = this.stopIndex.get(fix.stationId);
    if (index === undefined) return;
    const stops = this.route.stops;
    const start = stops[index][1];
    const next = stops[index + 1];
    const terminal = !next && fix.stopped;
    if (!terminal && (!next || next[0] !== fix.nextStationId)) return;
    const end = terminal ? start : next[1];
    const points = this.route.coordinates;
    let bestError = Infinity;
    let progress = this.metres[start];
    // Include the approach to the platform for GPS fixes just before the stop.
    for (let i = Math.max(0, start - 1); i < end; i++) {
      const a = points[i], b = points[i + 1];
      const dx = (b[0] - a[0]) * EAST, dy = (b[1] - a[1]) * NORTH;
      const x = (fix.position[0] - a[0]) * EAST, y = (fix.position[1] - a[1]) * NORTH;
      const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const s = this.metres[i] + t * (this.metres[i + 1] - this.metres[i]);
      if (previousMetres !== undefined && s < previousMetres - 45) continue;
      const error = Math.hypot(x - dx * t, y - dy * t);
      if (error < bestError) {
        bestError = error;
        progress = s;
      }
    }
    if (bestError > 65) return;
    return { progress, limit: this.metres[end] };
  }

  private pointAt(metres: number): Position {
    const last = this.metres.length - 1;
    const s = Math.max(0, Math.min(this.metres[last], metres));
    let lo = 0, hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (this.metres[mid] <= s) lo = mid;
      else hi = mid;
    }
    const t = (s - this.metres[lo]) / (this.metres[hi] - this.metres[lo] || 1);
    const a = this.route.coordinates[lo], b = this.route.coordinates[hi];
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  }

  pose(s: number) {
    const a = this.pointAt(s - 6), b = this.pointAt(s + 6);
    const angle = Math.atan2((b[0] - a[0]) * EAST, (b[1] - a[1]) * NORTH);
    return { position: this.pointAt(s), heading: (angle * 180 / Math.PI + 360) % 360 };
  }
}
