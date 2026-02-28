export interface Device {
  id: string;
  name: string;
  mac: string;
  ip: string;
  proxy?: string;  // "host:port" e.g. "192.168.105.11:1001", optional
}

export interface PingResult {
  online: boolean;
  latency_ms?: number;
}
