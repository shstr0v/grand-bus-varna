import type { VehicleFix, VehicleSnapshot } from "./vehicle";
import { advance, type Motion, type Observation } from "./bus-motion";
import { RoutePath } from "./route-path";

const EXPIRE_MS = 120_000;
const START_SPEED = 5;
interface Track {
  path: RoutePath;
  fix: VehicleFix;
  lastSeen: VehicleFix;
  misses: number;
  observation: Observation;
  motion: Motion;
}

export class BusFleet {
  private readonly tracks = new Map<string, Track>();

  private readonly gps = new Map<string, { fix: VehicleFix; expires: number; heading: number }>();

  constructor(private readonly pathFor: (line: number, side: number) => RoutePath | undefined) {}

  ingest(snapshot: VehicleSnapshot, now: number) {
    for (const fix of snapshot.vehicles) {
      const age = Math.max(0, snapshot.serverTime - fix.observedAt);
      if (age >= EXPIRE_MS) continue;
      const track = this.tracks.get(fix.id);
      if (track && now - track.observation.time >= EXPIRE_MS) this.tracks.delete(fix.id);
      this.update(fix, now - age, now);
    }
  }

  private update(fix: VehicleFix, measuredAt: number, now: number) {
    const track = this.tracks.get(fix.id);
    const previousGps = this.gps.get(fix.id);
    if (previousGps && fix.observedAt <= previousGps.fix.observedAt) return;
    if (track && fix.observedAt <= track.lastSeen.observedAt) return;
    const path = this.pathFor(fix.line, fix.side);
    if (!path || !path.hasLeg(fix)) {
      const prior = previousGps?.fix ?? track?.lastSeen;
      let heading = previousGps?.heading ?? 0;
      if (prior) {
        const east = (fix.position[0] - prior.position[0]) * 81050;
        const north = (fix.position[1] - prior.position[1]) * 111195;
        if (Math.hypot(east, north) > 3) heading = Math.atan2(east, north) * 180 / Math.PI;
      }
      this.tracks.delete(fix.id);
      this.gps.set(fix.id, { fix, expires: measuredAt + EXPIRE_MS, heading });
      return;
    }
    this.gps.delete(fix.id);
    if (track) {
      const prior = track.lastSeen;
      if (fix.observedAt - prior.observedAt <= 1000 && prior.stopped === fix.stopped &&
          prior.side === fix.side && prior.stationId === fix.stationId && prior.line === fix.line &&
          prior.position[0] === fix.position[0] && prior.position[1] === fix.position[1]) return;
      track.lastSeen = fix;
    }

    const continuous = track && track.path === path && track.misses < 3;
    const match = path.match(fix, continuous ? track.observation.progress : undefined);
    if (!match) {
      if (track) track.misses++;
      return;
    }
    if (track && path !== track.path && track.misses < 3 &&
        !(track.path.endsNear(track.observation.progress) && match.progress <= 100)) {
      track.misses++;
      return;
    }

    let speed = START_SPEED;
    if (continuous) {
      const seconds = (fix.observedAt - track.fix.observedAt) / 1000;
      const delta = match.progress - track.observation.progress;
      if (delta > seconds * 40 + 35) {
        track.misses++;
        return;
      }
      const measuredSpeed = Math.max(0, Math.min(25, delta / seconds));
      speed = Math.abs(delta) < 3 ? 0 : 0.7 * measuredSpeed + 0.3 * track.observation.speed;
    }
    if (fix.stopped) speed = 0;
    const observation = {
      progress: match.progress, limit: fix.stopped ? match.progress : match.limit,
      time: measuredAt, speed,
    };
    // A first fix has no measured velocity. Leave room to approach the next platform.
    const initialLead = Math.min(speed * (now - measuredAt) / 1000, (observation.limit - match.progress) / 2);
    const motion = continuous ? advance(track.motion, track.observation, now) : {
      progress: match.progress + initialLead,
      speed, time: now,
    };
    this.tracks.set(fix.id, { path, fix, lastSeen: fix, observation, motion, misses: 0 });
  }

  sample(now: number, visibleLines: ReadonlySet<number> | null = null) {
    const buses = [];
    let animating = false;
    let nextExpiry = Infinity;
    for (const [id, { fix, expires, heading }] of this.gps) {
      if (now >= expires) {
        this.gps.delete(id);
      } else if (!visibleLines || visibleLines.has(fix.line)) {
        buses.push({ id, line: fix.line, side: fix.side, position: fix.position, heading });
        nextExpiry = Math.min(nextExpiry, expires);
      }
    }
    for (const [id, track] of this.tracks) {
      const expires = track.observation.time + EXPIRE_MS;
      if (now >= expires) {
        this.tracks.delete(id);
        continue;
      }
      if (visibleLines && !visibleLines.has(track.fix.line)) continue;
      nextExpiry = Math.min(nextExpiry, expires);
      if (track.misses >= 3) continue;
      track.motion = advance(track.motion, track.observation, now);
      const { progress, speed } = track.motion;
      const fix = track.observation;
      animating ||= progress < fix.limit && (speed > 0 || fix.speed > 0 || fix.progress > progress + 0.1);
      buses.push({ id, line: track.fix.line, side: track.fix.side, ...track.path.pose(progress) });
    }
    return { buses, animating, nextExpiry };
  }
}
