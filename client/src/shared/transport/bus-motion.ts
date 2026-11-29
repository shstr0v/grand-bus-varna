// Speeds are metres/second, progress is metres along one directed trip.
export interface Motion {
  progress: number;
  speed: number;
  time: number;
}
export interface Observation {
  progress: number;
  limit: number;
  speed: number;
  time: number;
}

export function advance(motion: Motion, fix: Observation, now: number): Motion {
  if (now <= motion.time) return motion;
  let { progress, speed, time } = motion;
  const limit = Math.max(progress, fix.limit);
  while (time < now && progress < limit) {
    const dt = Math.min(0.25, (now - time) / 1000);
    time = Math.min(now, time + dt * 1000);
    const target = Math.min(limit, fix.progress + fix.speed * Math.max(0, time - fix.time) / 1000);
    const remaining = limit - progress;
    const closingSpeed = fix.speed + (target - progress) / 5;
    const approachSpeed = Math.min(Math.sqrt(2 * 1.5 * remaining), remaining / 4);
    const desired = Math.max(0, Math.min(25, closingSpeed, approachSpeed));
    const nextSpeed = Math.max(speed - 2.5 * dt, Math.min(speed + 1.5 * dt, desired));
    progress = Math.min(limit, progress + (speed + nextSpeed) * 0.5 * dt);
    speed = nextSpeed;
    if (remaining < 0.1) progress = limit;
  }
  return { progress, speed: progress >= limit ? 0 : speed, time: now };
}
