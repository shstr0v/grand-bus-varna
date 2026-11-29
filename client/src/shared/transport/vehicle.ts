export interface VehicleFix {
  id: string;
  line: number;
  position: [longitude: number, latitude: number];
  side: number;
  stationId: number;
  nextStationId: number;
  observedAt: number;
  stopped: boolean;
}

export interface VehicleSnapshot {
  labels?: Record<number, string>;
  serverTime: number;
  vehicles: VehicleFix[];
  unavailable: { line: number; direction: number }[];
}
