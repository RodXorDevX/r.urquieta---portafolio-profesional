// Geolinker IoT & GPS Tracking API Client Simulation
// Provides REST & Realtime Stream endpoints for Forestry & Mining Fleets

export interface GeolinkerTelemetryPacket {
  device_id: string;
  industry: 'forestal' | 'minera';
  device_type: 'truck' | 'drone' | 'machinery' | 'escort';
  timestamp: string;
  location: {
    lat: number;
    lng: number;
    altitude_m: number;
    heading_deg: number;
    speed_kmh: number;
  };
  sensors: {
    fuel_pct?: number;
    battery_pct?: number;
    temp_celsius: number;
    humidity_pct: number;
    vibration_m_s2: number;
    cargo_tons?: number;
  };
  geofence_status: 'inside_zone' | 'in_transit' | 'geofence_violation';
  route_id: string;
  assigned_route_name: string;
  protocol: 'Geolinker_HTTPS_v1' | 'Geolinker_MQTT_TLS';
}

export interface GeolinkerApiConfig {
  endpoint: string;
  apiKey: string;
  autoSync: boolean;
  syncIntervalMs: number;
}

class GeolinkerApiService {
  private config: GeolinkerApiConfig = {
    endpoint: 'https://api.geolinker.net/v1/telemetry',
    apiKey: 'glk_live_8f94a29c71b04e82',
    autoSync: true,
    syncIntervalMs: 2000,
  };

  private listeners: ((packet: GeolinkerTelemetryPacket) => void)[] = [];
  private isConnected: boolean = true;
  private recentPackets: GeolinkerTelemetryPacket[] = [];

  constructor() {
    this.isConnected = true;
  }

  public getConfig(): GeolinkerApiConfig {
    return { ...this.config };
  }

  public setApiKey(apiKey: string) {
    this.config.apiKey = apiKey;
  }

  public isApiConnected(): boolean {
    return this.isConnected;
  }

  // Push telemetry payload through Geolinker API pipeline
  public sendTelemetry(packet: GeolinkerTelemetryPacket) {
    if (!this.isConnected) return;
    this.recentPackets = [packet, ...this.recentPackets.slice(0, 49)];
    this.listeners.forEach((cb) => cb(packet));
  }

  public subscribe(callback: (packet: GeolinkerTelemetryPacket) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  public getRecentPackets(): GeolinkerTelemetryPacket[] {
    return this.recentPackets;
  }
}

export const geolinkerApi = new GeolinkerApiService();
