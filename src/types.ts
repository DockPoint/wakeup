export interface Device {
  id: string;
  name: string;
  mac: string;
  ip: string;
}

export interface PingResult {
  online: boolean;
  latency_ms?: number;
}
