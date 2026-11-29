import type { VehicleSnapshot } from "../transport/vehicle";
export type { VehicleFix, VehicleSnapshot } from "../transport/vehicle";

export interface StopDeparture {
  time: string;
  arriveIn?: string;
  delay?: string;
  distance?: string;
}

export interface StopLineSchedule {
  line: number;
  departures: StopDeparture[];
}

export interface StopSchedule {
  stationId: number;
  lines: StopLineSchedule[];
}

export class VarnaTrafficApi {
  async getVehicles(lineIds?: readonly number[], signal?: AbortSignal): Promise<VehicleSnapshot> {
    const query = lineIds ? "?" + new URLSearchParams({ lines: lineIds.join(",") }) : "";
    const response = await fetch(`/api/transport/vehicles${query}`, { cache: "no-store", signal });
    if (!response.ok) throw new Error(`Varna Traffic returned HTTP ${response.status}`);
    return response.json();
  }

  async getStopSchedule(stationId: number, signal?: AbortSignal): Promise<StopSchedule> {
    const response = await fetch(`/api/transport/stops/${stationId}`, { cache: "no-store", signal });
    if (!response.ok) throw new Error(`Varna Traffic returned HTTP ${response.status}`);
    return response.json();
  }
}
