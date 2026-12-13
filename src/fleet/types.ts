export interface FleetWaypoint {
  x: number;
  y: number;
  lat: number;
  lng: number;
  name: string;
}

export interface FleetUnit {
  id: string;
  name: string;
  industry: 'forestal' | 'minera';
  type: 'truck' | 'drone' | 'machinery' | 'escort';
  status: 'en_ruta' | 'cargando' | 'retorno' | 'mantenimiento' | 'alerta_geocerca' | 'patrulla';
  x: number;
  y: number;
  lat: number;
  lng: number;
  speed: number; // km/h
  altitude: number; // meters
  heading: number; // 0-360 degrees
  fuel: number; // 0-100%
  battery: number; // 0-100%
  temperature: number; // °C
  humidity: number; // %
  vibration: number; // m/s2
  tirePressure: number; // PSI or dBm
  cargoTon?: number; // Tons of timber or ore
  driver: string;
  alert: string | null;
  route: FleetWaypoint[];
  currentWaypointIdx: number;
  progress: number;
  color?: string;
}

export type FleetUnitSnapshot = Omit<FleetUnit, 'route'>;

export interface GeolinkerSendResult {
  at: number;
  deviceId: string;
  httpStatus: number | null;
  ok: boolean;
  error?: string;
  latencyMs: number;
}

export interface FleetApiResponse {
  serverTime: number;
  units: FleetUnitSnapshot[];
  geolinker: {
    configured: boolean;
    last: GeolinkerSendResult | null;
    recent: GeolinkerSendResult[];
    sentToday: number;
    dailyCap: number;
    /** Dónde se coordina el límite de 10 s: Redis compartido o memoria de una sola instancia. */
    store: 'redis' | 'memory';
    /** Redis no respondió en esta consulta: posiciones sí, estado de envíos no. */
    storeError: boolean;
    /** false en producción sin Redis: los envíos se pausan para no romper el límite de 10 s. */
    sendingEnabled: boolean;
  };
}
