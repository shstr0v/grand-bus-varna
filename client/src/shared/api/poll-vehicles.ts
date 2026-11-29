import { VarnaTrafficApi, type VehicleSnapshot } from "./varna-traffic";

const api = new VarnaTrafficApi();

export type TransportStatus = "available" | "partial" | "unavailable";

export function pollVehicles(
  receive: (snapshot: VehicleSnapshot) => void,
  onStatus: (status: TransportStatus) => void,
) {
  let disposed = false;
  let active: AbortController | undefined;
  let reported = false;
  async function poll() {
    if (active) return;
    const controller = new AbortController();
    active = controller;
    const timeout = window.setTimeout(() => controller.abort(), 25_000);
    try {
      const snapshot = await api.getVehicles(undefined, controller.signal);
      if (disposed) return;
      receive(snapshot);
      onStatus(snapshot.unavailable.length ? "partial" : "available");
      reported = false;
    } catch (error) {
      if (disposed) return;
      onStatus("unavailable");
      if (!reported) console.warn("Could not refresh buses", error);
      reported = true;
    } finally {
      window.clearTimeout(timeout);
      active = undefined;
    }
  }
  void poll();
  const interval = window.setInterval(poll, 5000);
  return () => {
    disposed = true;
    window.clearInterval(interval);
    active?.abort();
  };
}
