import React, { Component, useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Waves, Volume2, VolumeX, Radio, Sliders, Play, Square, Activity, Cpu, Heart,
  Droplet, Thermometer, Zap, Wifi, Power, Sprout, HardHat, Battery, Wind,
  RefreshCw, ShieldCheck, AlertTriangle, Truck, Navigation, Compass, Crosshair,
  MapPin, Gauge, ShieldAlert, Plane, Layers, RotateCcw, Trees
} from 'lucide-react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { geolinkerApi, GeolinkerTelemetryPacket } from '../services/geolinkerApi';
import { LeafletFleetView } from './LeafletFleetView';
import { fetchRoadRoute } from '../services/roadRouting';

const GEOLINKER_MAPS_API_KEY =
  (typeof window !== 'undefined' && localStorage.getItem('GEOLINKER_API_KEY')) ||
  process.env.GEOLINKER_API_KEY ||
  process.env.GEOLINKER_MAP_API_KEY ||
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GEOLINKER_API_KEY ||
  (import.meta as any).env?.VITE_GEOLINKER_MAP_API_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GEOLINKER_API_KEY ||
  (globalThis as any).GEOLINKER_MAP_API_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidGoogleMapsKey = Boolean(GEOLINKER_MAPS_API_KEY) && GEOLINKER_MAPS_API_KEY !== 'YOUR_API_KEY';

declare const google: any;

function MapRecenter({ center, zoom }: { center: { lat: number; lng: number }; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo(center);
    if (zoom) map.setZoom(zoom);
  }, [map, center, zoom]);
  return null;
}

function PolylineOverlay({ path, color }: { path: { lat: number; lng: number }[]; color: string; key?: string }) {
  const map = useMap();
  useEffect(() => {
    if (!map || path.length < 2) return;
    const polyline = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: color,
      strokeOpacity: 0.85,
      strokeWeight: 3,
    });
    polyline.setMap(map);
    return () => polyline.setMap(null);
  }, [map, path, color]);
  return null;
}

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

export function getUnitColor(unit: FleetUnit): string {
  if (unit.color) return unit.color;
  if (unit.alert) return '#ef4444';
  const colorMap: Record<string, string> = {
    'TRK-F01': '#10b981', // Emerald
    'TRK-F02': '#06b6d4', // Cyan
    'DRN-F201': '#a855f7', // Purple
    'ESC-F05': '#f59e0b', // Amber
    'DRN-M301': '#ec4899', // Pink
    'DRN-M302': '#8b5cf6', // Violet
    'TRK-M101': '#f97316', // Orange
    'TRK-M102': '#eab308', // Gold
  };
  return colorMap[unit.id] || (unit.type === 'drone' ? '#a855f7' : '#10b981');
}

const INITIAL_FLEET_UNITS: FleetUnit[] = [
  // --- INDUSTRIA FORESTAL (Región del Biobío, Chile) ---
  {
    id: 'TRK-F01',
    name: 'Volvo FH16 Bimonstruo (62 Ton Pino)',
    industry: 'forestal',
    type: 'truck',
    status: 'en_ruta',
    color: '#10b981', // Emerald
    x: 180,
    y: 220,
    lat: -37.2120,
    lng: -72.5800,
    speed: 52,
    altitude: 180,
    heading: 45,
    fuel: 88.0,
    battery: 100,
    temperature: 84.2,
    humidity: 48.0,
    vibration: 1.4,
    tirePressure: 115,
    cargoTon: 62.5,
    driver: 'Marco Silva (Conductor Senior Forestal)',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.2,
    route: [
      { x: 90, y: 270, lat: -37.2120, lng: -72.5800, name: 'Acopio Santa Bárbara (Carretera Q-61)' },
      { x: 250, y: 180, lat: -37.2400, lng: -72.6100, name: 'Cruce Coihue (Carretera 180)' },
      { x: 420, y: 250, lat: -37.2850, lng: -72.6450, name: 'Aserradero Central Nacimiento' },
      { x: 500, y: 180, lat: -37.1780, lng: -72.9420, name: 'Tramo Santa Juana (Ruta 156 de la Madera)' },
      { x: 540, y: 70, lat: -37.0250, lng: -73.1400, name: 'Terminal Puerto Coronel' },
    ]
  },
  {
    id: 'TRK-F02',
    name: 'Scania R620 Trozero Autocargante',
    industry: 'forestal',
    type: 'truck',
    status: 'cargando',
    color: '#06b6d4', // Cyan
    x: 310,
    y: 160,
    lat: -37.2400,
    lng: -72.6100,
    speed: 24,
    altitude: 195,
    heading: 120,
    fuel: 68.5,
    battery: 100,
    temperature: 88.5,
    humidity: 52.0,
    vibration: 0.8,
    tirePressure: 110,
    cargoTon: 42.0,
    driver: 'Luis Morales (Operador Grúa Maderera)',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.7,
    route: [
      { x: 310, y: 160, lat: -37.2400, lng: -72.6100, name: 'Fundo El Peral (Camino Forestal Maderero)' },
      { x: 380, y: 200, lat: -37.2620, lng: -72.6280, name: 'Enlace Carretera Q-180' },
      { x: 420, y: 250, lat: -37.2850, lng: -72.6450, name: 'Aserradero Central Nacimiento' },
    ]
  },
  {
    id: 'DRN-F201',
    name: 'DJI Matrice 300 RTK (Dron Fuego Bosque)',
    industry: 'forestal',
    type: 'drone',
    status: 'patrulla',
    color: '#a855f7', // Purple
    x: 220,
    y: 90,
    lat: -37.2300,
    lng: -72.5900,
    speed: 45,
    altitude: 135,
    heading: 85,
    fuel: 100,
    battery: 91.0,
    temperature: 39.0,
    humidity: 45.0,
    vibration: 0.3,
    tirePressure: -65,
    driver: 'IA Vigilancia Térmica Incendios',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.4,
    route: [
      { x: 90, y: 270, lat: -37.2200, lng: -72.5850, name: 'Torre Vigilancia Fundo Peral' },
      { x: 220, y: 90, lat: -37.2500, lng: -72.6100, name: 'Patrullaje Aéreo Quebrada Sur' },
      { x: 500, y: 150, lat: -37.2700, lng: -72.5950, name: 'Vuelo Térmico Riesgo Incendio' },
    ]
  },
  {
    id: 'ESC-F05',
    name: 'Ford F-350 4x4 (Escolta Ruta Maderera)',
    industry: 'forestal',
    type: 'escort',
    status: 'en_ruta',
    color: '#f59e0b', // Amber
    x: 200,
    y: 200,
    lat: -37.2200,
    lng: -72.5950,
    speed: 64,
    altitude: 175,
    heading: 160,
    fuel: 79.0,
    battery: 100,
    temperature: 78.0,
    humidity: 50.0,
    vibration: 0.9,
    tirePressure: 45,
    driver: 'Rodrigo (Supervisión de Rutas)',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.3,
    route: [
      { x: 90, y: 270, lat: -37.2850, lng: -72.6450, name: 'Base Nacimiento (Carretera 180)' },
      { x: 180, y: 220, lat: -37.2400, lng: -72.6100, name: 'Tramo Cruce Coihue' },
      { x: 250, y: 180, lat: -37.2120, lng: -72.5800, name: 'Acopio Santa Bárbara' },
    ]
  },

  // --- INDUSTRIA MINERA (Rajo Chuquicamata / Atacama, Chile) ---
  {
    id: 'DRN-M301',
    name: 'WingtraOne VTOL (Topografía 3D)',
    industry: 'minera',
    type: 'drone',
    status: 'patrulla',
    color: '#ec4899', // Pink
    x: 450,
    y: 120,
    lat: -22.3080,
    lng: -68.8920,
    speed: 58,
    altitude: 95,
    heading: 210,
    fuel: 100,
    battery: 86.5,
    temperature: 38.0,
    humidity: 18.0,
    vibration: 0.3,
    tirePressure: -58,
    driver: 'Auto-Pilot Topográfico 3D',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.5,
    route: [
      { x: 90, y: 270, lat: -22.3080, lng: -68.8920, name: 'Helipuerto Base Rajo' },
      { x: 320, y: 30, lat: -22.3150, lng: -68.8980, name: 'Escaneo Talud Norte' },
      { x: 580, y: 180, lat: -22.3220, lng: -68.9080, name: 'Inspección Pila Lixiviación' },
      { x: 400, y: 220, lat: -22.3180, lng: -68.8850, name: 'Mapeo Botadero Este' },
    ]
  },
  {
    id: 'DRN-M302',
    name: 'DJI Matrice 30 RTK (Geotécnica & Fugas)',
    industry: 'minera',
    type: 'drone',
    status: 'en_ruta',
    color: '#8b5cf6', // Violet
    x: 220,
    y: 90,
    lat: -22.3200,
    lng: -68.9050,
    speed: 38,
    altitude: 45,
    heading: 85,
    fuel: 100,
    battery: 74.0,
    temperature: 41.5,
    humidity: 19.5,
    vibration: 0.4,
    tirePressure: -65,
    driver: 'Piloto Sensores Térmicos',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.6,
    route: [
      { x: 90, y: 270, lat: -22.3080, lng: -68.8920, name: 'Base Central Drones' },
      { x: 180, y: 60, lat: -22.3250, lng: -68.9120, name: 'Pila Lixiviación Cobre' },
      { x: 480, y: 50, lat: -22.3180, lng: -68.9000, name: 'Chancador Primario' },
    ]
  },
  {
    id: 'TRK-M101',
    name: 'CAT 797F Heavy Hauler (400 Ton Mineral)',
    industry: 'minera',
    type: 'truck',
    status: 'en_ruta',
    color: '#f97316', // Orange
    x: 180,
    y: 220,
    lat: -22.3130,
    lng: -68.8960,
    speed: 42,
    altitude: 2100,
    heading: 45,
    fuel: 82.0,
    battery: 100,
    temperature: 86.4,
    humidity: 21.0,
    vibration: 1.8,
    tirePressure: 110,
    cargoTon: 395,
    driver: 'Carlos Méndez (Operación 5G)',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.3,
    route: [
      { x: 90, y: 270, lat: -22.3130, lng: -68.8960, name: 'Frente Rajo Nivel -140m' },
      { x: 180, y: 230, lat: -22.3145, lng: -68.8975, name: 'Rampa Helicoidal Acarreo #1' },
      { x: 250, y: 180, lat: -22.3160, lng: -68.8990, name: 'Rampa Salida Rajo Acarreo' },
      { x: 380, y: 120, lat: -22.3170, lng: -68.9030, name: 'Vía de Acarreo Minero Principal' },
      { x: 540, y: 70, lat: -22.3180, lng: -68.9080, name: 'Chancador Primario 2000 TPH' },
    ]
  },
  {
    id: 'TRK-M102',
    name: 'Komatsu 930E Camión Extracción',
    industry: 'minera',
    type: 'truck',
    status: 'cargando',
    color: '#eab308', // Gold
    x: 310,
    y: 160,
    lat: -22.3120,
    lng: -68.8940,
    speed: 18,
    altitude: 2120,
    heading: 120,
    fuel: 61.5,
    battery: 100,
    temperature: 89.2,
    humidity: 20.0,
    vibration: 0.6,
    tirePressure: 108,
    cargoTon: 290,
    driver: 'IA Autónoma Minera v4.2',
    alert: null,
    currentWaypointIdx: 0,
    progress: 0.8,
    route: [
      { x: 90, y: 270, lat: -22.3120, lng: -68.8940, name: 'Frente Rajo Abierto #2' },
      { x: 200, y: 210, lat: -22.3090, lng: -68.8910, name: 'Camino Intermedio de Acarreo' },
      { x: 310, y: 160, lat: -22.3050, lng: -68.8880, name: 'Botadero Norte' },
    ]
  }
];

interface MapErrorBoundaryProps {
  children: React.ReactNode;
  onResetKey: () => void;
  selectedIndustry: 'forestal' | 'minera';
  units: FleetUnit[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
  apiKey: string;
}

interface MapErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class MapErrorBoundary extends React.Component<MapErrorBoundaryProps, MapErrorBoundaryState> {
  constructor(props: MapErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: any) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error al conectar con la API de Geolinker Maps'
    };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.warn("MapErrorBoundary caught Google Maps error, switching to Leaflet Satellite Engine:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <LeafletFleetView
          selectedIndustry={this.props.selectedIndustry}
          units={this.props.units}
          selectedUnitId={this.props.selectedUnitId}
          onSelectUnit={this.props.onSelectUnit}
          apiKey={this.props.apiKey}
          onResetKey={() => {
            this.setState({ hasError: false, errorMessage: '' });
            this.props.onResetKey();
          }}
        />
      );
    }

    return this.props.children;
  }
}

function GoogleMapsFleetView({
  selectedIndustry,
  units,
  selectedUnitId,
  onSelectUnit,
}: {
  selectedIndustry: 'forestal' | 'minera';
  units: FleetUnit[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
}) {
  const [keyInput, setKeyInput] = useState<string>('');
  const [activeApiKey, setActiveApiKey] = useState<string>(() => {
    return (
      (typeof window !== 'undefined' && localStorage.getItem('GEOLINKER_API_KEY')) ||
      GEOLINKER_MAPS_API_KEY ||
      ''
    );
  });

  const center = selectedIndustry === 'forestal'
    ? { lat: -37.2400, lng: -72.6100 }
    : { lat: -22.3150, lng: -68.9000 };

  const activeUnits = units.filter(u => u.industry === selectedIndustry);
  const selectedUnit = activeUnits.find(u => u.id === selectedUnitId) || activeUnits[0];

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = keyInput.trim();
    if (cleanKey) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('GEOLINKER_API_KEY', cleanKey);
        (globalThis as any).GEOLINKER_API_KEY = cleanKey;
      }
      setActiveApiKey(cleanKey);
    }
  };

  const handleResetKey = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('GEOLINKER_API_KEY');
    }
    setActiveApiKey('');
    setKeyInput('');
  };

  const isKeyValid = Boolean(activeApiKey) && activeApiKey !== 'YOUR_API_KEY';

  if (!isKeyValid) {
    return (
      <div className="w-full h-full flex flex-col justify-between p-3.5 bg-slate-950 text-slate-300 font-mono text-xs rounded-xl border border-slate-800 relative overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center pb-2 border-b border-slate-900 z-10">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-purple-400 animate-pulse" />
            <span className="font-bold text-white uppercase tracking-wider text-[11px]">GEOLINKER MAPS API — RASTREO SATELITAL DE FLOTAS</span>
          </div>
          <span className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded text-[10px] border border-purple-500/30 font-bold">
            {selectedIndustry === 'forestal' ? 'ZONA FORESTAL (CHILE SUR - BIOBÍO)' : 'ZONA MINERA (ATACAMA - CHUQUICAMATA)'}
          </span>
        </div>

        {/* Setup Form Card */}
        <div className="bg-slate-900/95 border border-purple-500/40 p-3 rounded-xl my-1.5 flex flex-col gap-2.5 shadow-2xl z-10 backdrop-blur-md">
          <div className="flex items-center justify-between text-purple-300 font-bold text-[11px]">
            <span className="flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-purple-400 animate-pulse" />
              CONFIGURACIÓN DE CLAVE / TOKEN GEOLINKER MAPS
            </span>
            <span className="text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
              ✓ Geolinker Token o Google API Key
            </span>
          </div>

          {/* Direct Key Entry Form */}
          <form onSubmit={handleSaveKey} className="flex flex-col gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
            <label className="text-[10px] text-slate-300 font-semibold block">
              Ingrese su Token de Geolinker (ej. cd_rod_310726_8r1Q0n) o API Key de Google Maps:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Pegue aquí su API Key o Token (ej. cd_rod_... / AIzaSy...)"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-700 focus:border-purple-500 text-white text-xs px-3 py-1.5 rounded-lg outline-none font-mono placeholder:text-slate-600"
              />
              <button
                type="submit"
                disabled={!keyInput.trim()}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:hover:bg-purple-600 text-white font-bold text-xs rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-[0_0_12px_rgba(168,85,247,0.3)] shrink-0"
              >
                <Zap className="w-3.5 h-3.5" /> Activar Mapa Satelital
              </button>
            </div>
            <span className="text-[8.5px] text-slate-400">
              Soporta Tokens Geolinker (ej. cd_rod_310726_8r1Q0n) y Claves de Google Maps.
            </span>
          </form>

          {/* Alternative instruction note */}
          <div className="text-[9px] text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-900 flex justify-between items-center">
            <span>
              💡 <strong>En AI Studio:</strong> Menú superior <strong>⚙️ Settings / Secrets</strong> → crear variable <code className="text-purple-300 font-bold">GEOLINKER_API_KEY</code>.
            </span>
          </div>
        </div>

        {/* Tactical Telemetry Feet Bar */}
        <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 flex justify-between items-center text-[10px] z-10">
          <div>
            <span className="text-slate-400 block text-[8.5px]">UNIDAD MONITOREADA GEOLINKER</span>
            <span className="text-white font-bold">{selectedUnit?.name || 'TRK-F01'}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[8.5px]">TELEMETRÍA GPS GEOLINKER</span>
            <span className="text-cyan-400 font-bold">
              {selectedUnit?.lat.toFixed(4)}°S, {Math.abs(selectedUnit?.lng || 0).toFixed(4)}°W ({selectedUnit?.speed} km/h)
            </span>
          </div>
        </div>
      </div>
    );
  }

  // If the key is a Geolinker token (does not start with AIza), render Leaflet Satellite View immediately!
  const isGoogleMapsKey = activeApiKey.trim().startsWith('AIza');

  if (!isGoogleMapsKey) {
    return (
      <LeafletFleetView
        selectedIndustry={selectedIndustry}
        units={units}
        selectedUnitId={selectedUnitId}
        onSelectUnit={onSelectUnit}
        apiKey={activeApiKey}
        onResetKey={handleResetKey}
      />
    );
  }

  return (
    <MapErrorBoundary
      onResetKey={handleResetKey}
      selectedIndustry={selectedIndustry}
      units={units}
      selectedUnitId={selectedUnitId}
      onSelectUnit={onSelectUnit}
      apiKey={activeApiKey}
    >
      <APIProvider apiKey={activeApiKey} version="weekly">
        <div className="w-full h-full relative rounded-xl overflow-hidden border border-slate-800">
          <Map
            defaultCenter={center}
            defaultZoom={13}
            mapTypeId="hybrid"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            gestureHandling="greedy"
            disableDefaultUI={false}
          >
            <MapRecenter center={center} />

            {/* Polyline Routes */}
            {activeUnits.map(unit => (
              <PolylineOverlay
                key={`route-${unit.id}`}
                path={unit.route.map(r => ({ lat: r.lat, lng: r.lng }))}
                color={getUnitColor(unit)}
              />
            ))}

            {/* Device Markers using Custom HTML elements to avoid Pin element errors */}
            {activeUnits.map(unit => {
              const isSelected = unit.id === selectedUnitId;
              const pinColor = getUnitColor(unit);

              return (
                <React.Fragment key={unit.id}>
                  <AdvancedMarker
                    position={{ lat: unit.lat, lng: unit.lng }}
                    onClick={() => onSelectUnit(unit.id)}
                    title={`${unit.name} (${unit.id})`}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold text-white shadow-lg border-2 border-slate-900 cursor-pointer transition-transform hover:scale-125 font-mono"
                      style={{ backgroundColor: pinColor }}
                    >
                      {unit.id.split('-')[1] || unit.id.slice(-2)}
                    </div>
                  </AdvancedMarker>

                  {isSelected && (
                    <InfoWindow
                      position={{ lat: unit.lat, lng: unit.lng }}
                      onCloseClick={() => { }}
                    >
                      <div className="p-1 font-sans text-slate-900 text-xs max-w-[180px]">
                        <strong className="block text-slate-900 font-bold">{unit.id} - {unit.name}</strong>
                        <span className="block text-[10px] text-slate-600 mt-0.5">Op: {unit.driver}</span>
                        <div className="mt-1 text-[10px] font-mono border-t pt-1 border-slate-200">
                          <div>Velocidad: <strong>{unit.speed} km/h</strong></div>
                          <div>Rumbo: <strong>{unit.heading}°</strong></div>
                          <div>
                            {unit.type === 'drone' ? 'Batería' : 'Combustible'}:{' '}
                            <strong className="text-emerald-700">
                              {unit.type === 'drone' ? `${unit.battery}%` : `${unit.fuel}%`}
                            </strong>
                          </div>
                          {unit.cargoTon && (
                            <div>Carga: <strong>{unit.cargoTon} Ton</strong></div>
                          )}
                          {unit.alert && (
                            <div className="text-red-600 font-bold mt-1 animate-pulse">
                              ⚠️ {unit.alert}
                            </div>
                          )}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </React.Fragment>
              );
            })}
          </Map>
        </div>
      </APIProvider>
    </MapErrorBoundary>
  );
}

export function SignalScope() {
  const [mode, setMode] = useState<'oscilloscope' | 'spectrum' | 'hydroponic' | 'mining_helmet' | 'fleet_gps'>('oscilloscope');

  // GPS Fleet & Drone IoT State (Geolinker API Integration)
  const [selectedIndustry, setSelectedIndustry] = useState<'forestal' | 'minera'>('forestal');
  const [fleetUnits, setFleetUnits] = useState<FleetUnit[]>(INITIAL_FLEET_UNITS);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('TRK-F01');
  const [fleetFilter, setFleetFilter] = useState<'all' | 'truck' | 'drone' | 'machinery' | 'alert'>('all');
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [geolinkerSubTab, setGeolinkerSubTab] = useState<'devices' | 'routes' | 'api_console'>('devices');
  const [geolinkerPackets, setGeolinkerPackets] = useState<GeolinkerTelemetryPacket[]>([]);

  // Subscribe to Geolinker Telemetry API stream
  useEffect(() => {
    const unsub = geolinkerApi.subscribe((packet) => {
      setGeolinkerPackets(prev => [packet, ...prev.slice(0, 19)]);
    });
    return () => unsub();
  }, []);

  // Snap ground vehicles (trucks, escort, machinery) to actual street/highway road paths
  useEffect(() => {
    let isMounted = true;

    async function snapTrucksToRoads() {
      const updatedUnits = await Promise.all(
        INITIAL_FLEET_UNITS.map(async (unit) => {
          if (unit.type === 'drone') {
            return unit; // Drones fly direct aerial flight paths
          }
          const roadWaypoints = await fetchRoadRoute(unit.route, unit.type);
          const startPt = roadWaypoints[0];
          return {
            ...unit,
            lat: startPt ? startPt.lat : unit.lat,
            lng: startPt ? startPt.lng : unit.lng,
            route: roadWaypoints,
          };
        })
      );

      if (isMounted) {
        setFleetUnits(updatedUnits);
      }
    }

    snapTrucksToRoads();

    return () => {
      isMounted = false;
    };
  }, []);

  // Mining Helmet IoT state
  const [miningFan, setMiningFan] = useState<boolean>(true);
  const [miningDrill, setMiningDrill] = useState<boolean>(false);
  const [workerStatus, setWorkerStatus] = useState<'rest' | 'work' | 'alert'>('rest');
  const [helmetHeartRate, setHelmetHeartRate] = useState<number>(72);
  const [helmetSpO2, setHelmetSpO2] = useState<number>(98);
  const [helmetCo2, setHelmetCo2] = useState<number>(410);
  const [exteriorPM25, setExteriorPM25] = useState<number>(12.0);
  const [exteriorAQI, setExteriorAQI] = useState<number>(25);
  const [interiorPM25, setInteriorPM25] = useState<number>(0.8);
  const [interiorAQI, setInteriorAQI] = useState<number>(2);
  const [helmetTemp, setHelmetTemp] = useState<number>(24.2);
  const [helmetHumidity, setHelmetHumidity] = useState<number>(55.0);
  const [helmetNoise, setHelmetNoise] = useState<number>(65);
  // Dual-filter cyclic self-cleaning state
  const [activeFilter, setActiveFilter] = useState<'A' | 'B'>('A');
  const [filterA, setFilterA] = useState<number>(12.5); // saturation % (0% clean, 100% clogged)
  const [filterB, setFilterB] = useState<number>(45.0); // saturation % (0% clean, 100% clogged)
  const [filterATime, setFilterATime] = useState<number>(325); // total seconds filter A has been used
  const [filterBTime, setFilterBTime] = useState<number>(248); // total seconds filter B has been used
  const [cycleTime, setCycleTime] = useState<number>(0); // 0 to 100% progress of the current self-cleaning cycle
  // Mask positive pressure in kPa (normal safe is ~0.15 - 0.30 kPa)
  const [maskPressure, setMaskPressure] = useState<number>(0.18);
  const [helmetBattery, setHelmetBattery] = useState<number>(100);
  // Toxic Gases: CO (ppm), H2S (ppm), CH4 (% LEL)
  const [helmetCO, setHelmetCO] = useState<number>(1.5);
  const [helmetH2S, setHelmetH2S] = useState<number>(0.0);
  const [helmetCH4, setHelmetCH4] = useState<number>(0.05);

  // Hydroponic IoT state
  const [hydroPump, setHydroPump] = useState<boolean>(true);
  const [hydroValve, setHydroValve] = useState<boolean>(false);
  const [hydroAir, setHydroAir] = useState<boolean>(true);
  const [targetPH, setTargetPH] = useState<number>(6.0);
  const [targetEC, setTargetEC] = useState<number>(1.8);
  const [ambientTemp, setAmbientTemp] = useState<number>(24.5);
  const [currentPH, setCurrentPH] = useState<number>(6.0);
  const [currentEC, setCurrentEC] = useState<number>(1.8);
  const [waterLevel, setWaterLevel] = useState<number>(85);

  const [waveType, setWaveType] = useState<'sine' | 'square' | 'triangle' | 'sawtooth' | 'ecg' | 'emg'>('sine');
  const [motorState, setMotorState] = useState<'normal' | 'unbalance' | 'misalignment' | 'bearing_fault'>('normal');
  const [frequency, setFrequency] = useState<number>(440);
  const [amplitude, setAmplitude] = useState<number>(0.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [noiseLevel, setNoiseLevel] = useState<number>(0.05);
  const [sampleRate, setSampleRate] = useState<number>(1000); // virtual samplerate
  const [audioSupported, setAudioSupported] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscNodeRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const offsetRef = useRef<number>(0);

  // Check Web Audio support safely
  useEffect(() => {
    if (typeof window !== 'undefined' && (window.AudioContext || (window as any).webkitAudioContext)) {
      setAudioSupported(true);
    }
  }, []);

  const [resizeTrigger, setResizeTrigger] = useState<number>(0);
  useEffect(() => {
    const handleResize = () => setResizeTrigger(prev => prev + 1);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Determine dynamic ranges based on wave type / mode
  const getFrequencyRange = () => {
    if (waveType === 'ecg') return { min: 40, max: 180, step: 5, label: 'Ritmo Cardíaco (BPM)', default: 75 };
    if (waveType === 'emg') return { min: 5, max: 50, step: 1, label: 'Frecuencia de Contracción (Hz)', default: 15 };
    return { min: 100, max: 1200, step: 10, label: 'Frecuencia Tonal (Hz)', default: 440 };
  };

  // Adjust frequency state when changing wave type to prevent out-of-bounds slider states
  useEffect(() => {
    const range = getFrequencyRange();
    if (frequency < range.min || frequency > range.max) {
      setFrequency(range.default);
    }
  }, [waveType]);

  // Hydroponic state simulation
  useEffect(() => {
    if (mode !== 'hydroponic') return;

    const interval = setInterval(() => {
      // Drift pH slightly
      setCurrentPH(prev => {
        const drift = (Math.random() - 0.5) * 0.04;
        let next = prev + drift;
        // If pump is active, it circulates nutrients, stabilizing it toward target setpoint
        if (hydroPump) {
          next += (targetPH - prev) * 0.12;
        }
        return Math.max(4.0, Math.min(9.0, next));
      });

      // Drift EC (plants absorb nutrients)
      setCurrentEC(prev => {
        let next = prev - 0.004;
        // If dosing valve is open, EC increases
        if (hydroValve) {
          next += 0.08;
        }
        // If pump is on and mixing, stabilize toward setpoint
        if (hydroPump && !hydroValve) {
          next += (targetEC - prev) * 0.08;
        }
        return Math.max(0.5, Math.min(3.5, next));
      });

      // Water level decreases slightly over time if pump is active (transpiration/evaporation)
      setWaterLevel(prev => {
        let next = prev;
        if (hydroPump) {
          next -= 0.05;
        }
        if (next < 30) {
          // Automatic fill-up!
          next = 92;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, hydroPump, hydroValve, targetPH, targetEC]);

  // Mining Helmet state simulation
  useEffect(() => {
    if (mode !== 'mining_helmet') return;

    const interval = setInterval(() => {
      // 1. Battery decay
      setHelmetBattery(prev => {
        if (prev <= 0) return 0;
        let decay = 0.05; // base decay per second
        if (miningFan) decay += 0.05;
        if (miningDrill) decay += 0.1;
        return Math.max(0, prev - decay);
      });

      // 2. Air quality outside vs inside (PM2.5 & AQI)
      let nextExteriorPM25 = 12.0;
      setExteriorPM25(prev => {
        const targetOutsidePM25 = miningDrill ? 280.0 : 12.0;
        const diff = targetOutsidePM25 - prev;
        const noise = (Math.random() - 0.5) * 3;
        nextExteriorPM25 = Number(Math.max(2.0, prev + diff * 0.18 + noise).toFixed(1));
        return nextExteriorPM25;
      });

      setExteriorAQI(prev => {
        const targetAQI = nextExteriorPM25 * 1.25;
        const diff = targetAQI - prev;
        return Math.round(Math.max(5, prev + diff * 0.25));
      });

      const currentClogging = activeFilter === 'A' ? filterA : filterB;
      const filterEfficiency = 0.995 - (currentClogging / 100) * 0.08; // 99.5% clean, degrading to ~91.5%
      const sealLeakageFraction = maskPressure >= 0.15 ? 0.0 : Math.max(0, 1 - (maskPressure / 0.15));

      let nextInteriorPM25 = 0.8;
      setInteriorPM25(prev => {
        const filteredPart = nextExteriorPM25 * (1 - filterEfficiency);
        const leakedPart = nextExteriorPM25 * sealLeakageFraction;
        const targetInterior = filteredPart + leakedPart;
        const diff = targetInterior - prev;
        const noise = (Math.random() - 0.5) * 0.15;
        nextInteriorPM25 = Number(Math.max(0.1, prev + diff * 0.25 + noise).toFixed(2));
        return nextInteriorPM25;
      });

      setInteriorAQI(prev => {
        const targetAQI = nextInteriorPM25 * 1.25;
        const diff = targetAQI - prev;
        return Math.round(Math.max(1, prev + diff * 0.25));
      });

      // 3. Dual Filters self-cleaning and automatic rotation based on pressure decay & high saturation
      const isFanRunning = miningFan && helmetBattery > 0;

      let nextActiveFilter = activeFilter;
      let nextFilterA = filterA;
      let nextFilterB = filterB;

      if (isFanRunning) {
        // Clogging rates: faster during drilling, moderate normally (realistic pace)
        const clogInc = miningDrill ? 0.75 : 0.18;
        const cleanDec = 1.25; // self-cleaning rate for the passive filter using clean interior air

        if (activeFilter === 'A') {
          nextFilterA = Number(Math.min(100, filterA + clogInc).toFixed(2));
          nextFilterB = Number(Math.max(5.0, filterB - cleanDec).toFixed(2));
        } else {
          nextFilterB = Number(Math.min(100, filterB + clogInc).toFixed(2));
          nextFilterA = Number(Math.max(5.0, filterA - cleanDec).toFixed(2));
        }
      }

      // 4. Calculate Mask Pressure (which decays as active filter clogging increases)
      let nextMaskPressure = maskPressure;
      if (isFanRunning) {
        const activeClogging = nextActiveFilter === 'A' ? nextFilterA : nextFilterB;

        // Base normal positive pressure
        let baseTargetPressure = 0.20 + (workerStatus === 'work' ? 0.04 : workerStatus === 'alert' ? 0.08 : 0.0);

        // Pressure decay penalty: If clogging exceeds 50%, pressure starts decaying
        if (activeClogging > 50) {
          const penaltyFactor = (activeClogging - 50) / 50; // 0 to 1
          // Can drop pressure target significantly (down to 0.05 kPa, which is below the safe limit of 0.15 kPa)
          baseTargetPressure = Math.max(0.04, baseTargetPressure - penaltyFactor * 0.15);
        }

        const diff = baseTargetPressure - maskPressure;
        const noise = (Math.random() - 0.5) * 0.005;
        nextMaskPressure = Number(Math.max(0, maskPressure + diff * 0.35 + noise).toFixed(3));
      } else {
        const diff = 0.0 - maskPressure;
        const noise = (Math.random() - 0.5) * 0.002;
        nextMaskPressure = Number(Math.max(0, maskPressure + diff * 0.35 + noise).toFixed(3));
      }

      // 5. Smart Automatic Filter Rotation & Self-Cleaning Trigger:
      // Initiates when positive pressure falls below safety threshold (< 0.15 kPa)
      // OR when interior air quality falls below safety threshold (interiorAQI > 35 or interiorPM25 > 8.0)
      // OR when active filter clogging reaches high saturation (>= 50%).
      const activeCloggingNow = nextActiveFilter === 'A' ? nextFilterA : nextFilterB;
      const isPressureUnsafe = nextMaskPressure < 0.15;
      const isAirQualityUnsafe = interiorAQI > 35 || interiorPM25 > 8.0 || helmetCO > 25.0;

      if (isFanRunning && (isPressureUnsafe || isAirQualityUnsafe || activeCloggingNow >= 50.0)) {
        // Swap active filter! The passive filter enters automatic back-flushing self-cleaning cycle
        nextActiveFilter = nextActiveFilter === 'A' ? 'B' : 'A';
        setActiveFilter(nextActiveFilter);
      }

      // Update states
      setFilterA(nextFilterA);
      setFilterB(nextFilterB);
      setMaskPressure(nextMaskPressure);

      // Increment total usage times of the filters when ventilation is running
      if (isFanRunning) {
        if (nextActiveFilter === 'A') {
          setFilterATime(prev => prev + 1);
        } else {
          setFilterBTime(prev => prev + 1);
        }
      }

      // Cycle time represents cleaning progress of the passive filter
      const passiveClogging = nextActiveFilter === 'A' ? nextFilterB : nextFilterA;
      // If fully cleaned (down to 5.0%), progress is 100%. If clogged, progress is lower.
      const cleaningProgress = Math.round(Math.max(0, Math.min(100, 100 - (passiveClogging - 5.0) * 1.05)));
      setCycleTime(cleaningProgress);

      // 5. Toxic gases outside vs inside the mask (CO, H2S, CH4 LEL%)
      // If drilling, gases outside are high
      const extCO = miningDrill ? 65.0 : 1.5;
      const extH2S = miningDrill ? 14.0 : 0.0;
      const extCH4 = miningDrill ? 4.5 : 0.05;

      // Leakage depends on positive pressure: Safe threshold is 0.15 kPa.
      const currentLeakage = maskPressure >= 0.15 ? 0.0 : Math.max(0, 100 * (1 - maskPressure / 0.15));

      setHelmetCO(prev => {
        // CO inside mask slowly approaches external level scaled by seal leakage
        const targetCO = 1.5 + (extCO * (currentLeakage / 100));
        const diff = targetCO - prev;
        return Number((prev + diff * 0.15 + (Math.random() - 0.5) * 0.1).toFixed(2));
      });

      setHelmetH2S(prev => {
        const targetH2S = extH2S * (currentLeakage / 100);
        const diff = targetH2S - prev;
        return Number((prev + diff * 0.15 + (Math.random() - 0.5) * 0.05).toFixed(2));
      });

      setHelmetCH4(prev => {
        const targetCH4 = 0.02 + (extCH4 * (currentLeakage / 100));
        const diff = targetCH4 - prev;
        return Number((prev + diff * 0.15 + (Math.random() - 0.5) * 0.01).toFixed(2));
      });

      // 6. Worker stats & Breathing impact on CO2
      let targetHR = 72;
      let targetTemp = 24.2;
      let targetHum = 55.0;
      let co2Increase = 12; // breathing CO2 output

      if (workerStatus === 'rest') {
        targetHR = 65 + Math.sin(Date.now() / 10000) * 3;
        targetTemp = 23.5;
        targetHum = 52.0;
        co2Increase = 10;
      } else if (workerStatus === 'work') {
        targetHR = 110 + Math.sin(Date.now() / 8000) * 5;
        targetTemp = 28.4;
        targetHum = 68.0;
        co2Increase = 22;
      } else if (workerStatus === 'alert') {
        targetHR = 152 + Math.sin(Date.now() / 5000) * 8;
        targetTemp = 32.7;
        targetHum = 84.0;
        co2Increase = 38;
      }

      setHelmetHeartRate(prev => {
        const diff = targetHR - prev;
        return Math.round(prev + diff * 0.1 + (Math.random() - 0.5) * 2);
      });

      setHelmetTemp(prev => {
        const diff = targetTemp - prev;
        return Number((prev + diff * 0.08 + (Math.random() - 0.5) * 0.1).toFixed(1));
      });

      setHelmetHumidity(prev => {
        const diff = targetHum - prev;
        return Number((prev + diff * 0.08 + (Math.random() - 0.5) * 0.5).toFixed(1));
      });

      // 7. CO2 Concentration inside the mask
      setHelmetCo2(prev => {
        let nextCo2 = prev;
        // Breathing increases CO2
        nextCo2 += co2Increase;

        // Positive pressure fan flushes out CO2 towards outdoor baseline (~400 ppm)
        if (isFanRunning) {
          const flushRate = 0.3; // high flush rate with positive pressure
          nextCo2 -= (nextCo2 - 400) * flushRate;
        } else {
          // Natural passive ventilation is very slow
          nextCo2 -= (nextCo2 - 400) * 0.02;
        }

        return Math.round(Math.max(380, Math.min(2500, nextCo2)));
      });

      // 8. Blood Oxygen Saturation (SpO2)
      setHelmetSpO2(prev => {
        let targetSpO2 = 98.5;
        // If CO2 is dangerously high, blood oxygen starts dropping!
        if (helmetCo2 > 1000) {
          targetSpO2 = Math.max(88.0, 98.5 - (helmetCo2 - 1000) * 0.008);
        }
        const diff = targetSpO2 - prev;
        const noise = (Math.random() - 0.5) * 0.2;
        return Number(Math.max(85, Math.min(100, prev + diff * 0.1 + noise)).toFixed(1));
      });

      // 9. Noise Level (dB)
      const targetNoise = miningDrill ? 104 : 62;
      setHelmetNoise(prev => {
        const diff = targetNoise - prev;
        const noise = (Math.random() - 0.5) * 3;
        return Math.round(Math.max(30, Math.min(120, prev + diff * 0.4 + noise)));
      });

    }, 1000);

    return () => clearInterval(interval);
  }, [mode, miningFan, miningDrill, workerStatus, helmetBattery, helmetCo2, activeFilter, maskPressure, filterA, filterB]);

  // GPS Fleet & Drone Tracking Simulation Loop
  useEffect(() => {
    if (mode !== 'fleet_gps') return;

    const interval = setInterval(() => {
      setFleetUnits(prevUnits => {
        return prevUnits.map(unit => {
          if (unit.route.length <= 1) {
            // Stationary machinery - slight parameter noise
            const tempNoise = (Math.random() - 0.5) * 0.2;
            const vibNoise = (Math.random() - 0.5) * 0.1;
            return {
              ...unit,
              temperature: Number(Math.max(20, Math.min(105, unit.temperature + tempNoise)).toFixed(1)),
              vibration: Number(Math.max(0.1, Math.min(6.0, unit.vibration + vibNoise)).toFixed(1)),
              fuel: Math.max(0, Number((unit.fuel - 0.01 * simSpeed).toFixed(1)))
            };
          }

          const currentWay = unit.route[unit.currentWaypointIdx];
          const nextIdx = (unit.currentWaypointIdx + 1) % unit.route.length;
          const nextWay = unit.route[nextIdx];

          const stepSpeed = (unit.speed / 100) * 0.05 * simSpeed;
          let newProgress = unit.progress + stepSpeed;
          let newWaypointIdx = unit.currentWaypointIdx;

          if (newProgress >= 1.0) {
            newProgress = 0;
            newWaypointIdx = nextIdx;
          }

          const pFrom = unit.route[newWaypointIdx];
          const pTo = unit.route[(newWaypointIdx + 1) % unit.route.length];

          // Interpolated canvas & GPS coordinates
          const newX = pFrom.x + (pTo.x - pFrom.x) * newProgress;
          const newY = pFrom.y + (pTo.y - pFrom.y) * newProgress;
          const newLat = pFrom.lat + (pTo.lat - pFrom.lat) * newProgress;
          const newLng = pFrom.lng + (pTo.lng - pFrom.lng) * newProgress;

          // Heading direction angle
          const headingRad = Math.atan2(pTo.y - pFrom.y, pTo.x - pFrom.x);
          let newHeading = Math.round((headingRad * (180 / Math.PI) + 360) % 360);

          // Fuel / Battery consumption
          let newFuel = unit.fuel;
          let newBattery = unit.battery;
          let newAlert = unit.alert;
          let newStatus = unit.status;

          if (unit.type === 'truck' || unit.type === 'machinery' || unit.type === 'escort') {
            newFuel = Math.max(0, unit.fuel - (unit.speed > 0 ? 0.04 : 0.01) * simSpeed);
            if (newFuel < 15.0 && !newAlert) {
              newAlert = 'COMBUSTIBLE CRÍTICO - RETORNO A BASE';
              newStatus = 'retorno';
            }
          } else {
            newBattery = Math.max(0, unit.battery - (unit.speed > 0 ? 0.06 : 0.02) * simSpeed);
            if (newBattery < 15.0 && !newAlert) {
              newAlert = 'BATERÍA CRÍTICA (<15%) - AUTO-RETORNO';
              newStatus = 'retorno';
            }
          }

          // Geofence check (x: 420-610, y: 200-300)
          if (newX >= 420 && newX <= 610 && newY >= 200 && newY <= 300) {
            if (unit.type === 'truck' || unit.type === 'machinery') {
              newAlert = '¡ALERTA GEOCERCA! Zona voladura restringida';
              newStatus = 'alerta_geocerca';
            }
          }

          // Refuel at base station (x: 90, y: 270)
          if (Math.hypot(newX - 90, newY - 270) < 35) {
            newFuel = 100.0;
            newBattery = 100.0;
            if (newAlert && (newAlert.includes('COMBUSTIBLE') || newAlert.includes('BATERÍA'))) {
              newAlert = null;
              newStatus = 'en_ruta';
            }
          }

          // Parameter Fluctuations
          const tempTarget = unit.type === 'truck' ? 88.0 : unit.type === 'machinery' ? 94.0 : 42.0;
          const tempNoise = (Math.random() - 0.5) * 0.4;
          const newTemp = Number(Math.max(20, Math.min(115, unit.temperature + tempNoise)).toFixed(1));

          const humNoise = (Math.random() - 0.5) * 0.3;
          const newHum = Number(Math.max(10, Math.min(60, unit.humidity + humNoise)).toFixed(1));

          const vibNoise = (Math.random() - 0.5) * 0.2;
          const baseVib = unit.speed > 0 ? 1.6 : 0.3;
          const newVib = Number(Math.max(0.1, Math.min(8.0, baseVib + vibNoise)).toFixed(1));

          const updatedUnit = {
            ...unit,
            x: newX,
            y: newY,
            lat: newLat,
            lng: newLng,
            heading: newHeading,
            currentWaypointIdx: newWaypointIdx,
            progress: newProgress,
            fuel: Number(newFuel.toFixed(1)),
            battery: Number(newBattery.toFixed(1)),
            temperature: newTemp,
            humidity: newHum,
            vibration: newVib,
            status: newStatus,
            alert: newAlert
          };

          // Dispatch telemetry packet via Geolinker API
          geolinkerApi.sendTelemetry({
            device_id: updatedUnit.id,
            industry: updatedUnit.industry,
            device_type: updatedUnit.type,
            timestamp: new Date().toISOString(),
            location: {
              lat: updatedUnit.lat,
              lng: updatedUnit.lng,
              altitude_m: updatedUnit.altitude,
              heading_deg: updatedUnit.heading,
              speed_kmh: updatedUnit.speed,
            },
            sensors: {
              fuel_pct: updatedUnit.type !== 'drone' ? updatedUnit.fuel : undefined,
              battery_pct: updatedUnit.type === 'drone' ? updatedUnit.battery : undefined,
              temp_celsius: updatedUnit.temperature,
              humidity_pct: updatedUnit.humidity,
              vibration_m_s2: updatedUnit.vibration,
              cargo_tons: updatedUnit.cargoTon,
            },
            geofence_status: updatedUnit.alert?.includes('GEOCERCA') ? 'geofence_violation' : 'in_transit',
            route_id: `RT-${updatedUnit.id}`,
            assigned_route_name: updatedUnit.route[updatedUnit.currentWaypointIdx]?.name || 'Ruta Principal GPS',
            protocol: 'Geolinker_HTTPS_v1',
          });

          return updatedUnit;
        });
      });
    }, 1000 / simSpeed);

    return () => clearInterval(interval);
  }, [mode, simSpeed]);

  // Handle start/stop Web Audio
  const togglePlay = () => {
    if (!audioSupported) return;

    if (isPlaying) {
      // Stop audio
      if (oscNodeRef.current) {
        try {
          oscNodeRef.current.stop();
        } catch (e) { }
        oscNodeRef.current.disconnect();
        oscNodeRef.current = null;
      }
      setIsPlaying(false);
    } else {
      // Start audio
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }

        // Resume context if suspended (browser security policy)
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }

        const osc = audioCtxRef.current.createOscillator();
        const gain = audioCtxRef.current.createGain();

        if (mode === 'spectrum') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(60, audioCtxRef.current.currentTime);
          gain.gain.setValueAtTime(amplitude * 0.08, audioCtxRef.current.currentTime);
        } else if (mode === 'hydroponic') {
          osc.type = (hydroPump || hydroAir) ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(70, audioCtxRef.current.currentTime);
          gain.gain.setValueAtTime(hydroPump ? amplitude * 0.09 : hydroAir ? amplitude * 0.05 : amplitude * 0.035, audioCtxRef.current.currentTime);
        } else if (waveType === 'ecg' || waveType === 'emg') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(80, audioCtxRef.current.currentTime);
          gain.gain.setValueAtTime(amplitude * 0.05, audioCtxRef.current.currentTime);
        } else {
          osc.type = waveType;
          osc.frequency.setValueAtTime(frequency, audioCtxRef.current.currentTime);
          gain.gain.setValueAtTime(amplitude * 0.1, audioCtxRef.current.currentTime); // keep volume low/safe
        }

        osc.connect(gain);
        gain.connect(audioCtxRef.current.destination);

        osc.start();

        oscNodeRef.current = osc;
        gainNodeRef.current = gain;
        setIsPlaying(true);
      } catch (err) {
        console.error("No se pudo iniciar el audio:", err);
      }
    }
  };

  // Keep oscillator parameters synchronized with controls
  useEffect(() => {
    if (oscNodeRef.current && audioCtxRef.current) {
      if (mode === 'spectrum') {
        oscNodeRef.current.type = 'sine';
        oscNodeRef.current.frequency.setValueAtTime(60, audioCtxRef.current.currentTime);
      } else if (mode === 'hydroponic') {
        oscNodeRef.current.type = (hydroPump || hydroAir) ? 'triangle' : 'sine';
        oscNodeRef.current.frequency.setValueAtTime(70, audioCtxRef.current.currentTime);
      } else if (waveType === 'ecg' || waveType === 'emg') {
        oscNodeRef.current.type = 'sine';
        oscNodeRef.current.frequency.setValueAtTime(85, audioCtxRef.current.currentTime);
      } else {
        oscNodeRef.current.type = waveType;
        oscNodeRef.current.frequency.setValueAtTime(frequency, audioCtxRef.current.currentTime);
      }
    }
  }, [waveType, frequency, mode, hydroPump, hydroAir]);

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      if (mode === 'spectrum') {
        gainNodeRef.current.gain.setValueAtTime(amplitude * 0.08, audioCtxRef.current.currentTime);
      } else if (mode === 'hydroponic') {
        gainNodeRef.current.gain.setValueAtTime(hydroPump ? amplitude * 0.09 : hydroAir ? amplitude * 0.05 : amplitude * 0.035, audioCtxRef.current.currentTime);
      } else if (waveType === 'ecg' || waveType === 'emg') {
        gainNodeRef.current.gain.setValueAtTime(amplitude * 0.05, audioCtxRef.current.currentTime);
      } else {
        gainNodeRef.current.gain.setValueAtTime(amplitude * 0.1, audioCtxRef.current.currentTime);
      }
    }
  }, [amplitude, mode, waveType, hydroPump, hydroAir]);

  // Clean up audio nodes on unmount
  useEffect(() => {
    return () => {
      if (oscNodeRef.current) {
        try {
          oscNodeRef.current.stop();
        } catch (e) { }
        oscNodeRef.current.disconnect();
      }
    };
  }, []);

  // Draw simulated waveforms on canvas (Scope or Spectrum Mode)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set high-DPI canvas dimensions
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 640 * dpr;
    canvas.height = 320 * dpr;

    let offset = offsetRef.current;

    const draw = () => {
      // Use logical coordinates (640x320) for all calculations
      const width = 640;
      const height = 320;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (mode === 'oscilloscope') {
        // --- OSCILLOSCOPE DRAWING ---
        // Draw background grid lines (oscilloscope coordinate system)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.lineWidth = 1;

        // Vertical grid lines
        for (let x = 0; x < width; x += 30) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }

        // Horizontal grid lines
        for (let y = 0; y < height; y += 30) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Draw horizontal center axis line (GND reference)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        // Plot signal trace path
        ctx.strokeStyle = waveType === 'ecg' ? '#f43f5e' : waveType === 'emg' ? '#3b82f6' : '#10b981';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = waveType === 'ecg' ? '#f43f5e' : waveType === 'emg' ? '#3b82f6' : '#10b981';
        ctx.shadowBlur = 10;
        ctx.beginPath();

        const centerY = height / 2;
        const maxAmp = centerY * 0.8 * amplitude;

        for (let x = 0; x < width; x++) {
          // Compute virtual mathematical representation of signal phase
          let phase = 0;
          if (waveType === 'ecg') {
            // draw about 3 heartbeat cycles
            phase = (x / width) * 3 * (2 * Math.PI) - offset;
          } else if (waveType === 'emg') {
            phase = (x / width) * 12 - offset;
          } else {
            phase = (x / width) * (frequency / 40) + offset;
          }

          let yVal = 0;

          switch (waveType) {
            case 'sine':
              yVal = Math.sin(phase);
              break;
            case 'square':
              yVal = Math.sin(phase) >= 0 ? 1 : -1;
              break;
            case 'sawtooth':
              yVal = 2 * (phase / (2 * Math.PI) - Math.floor(0.5 + phase / (2 * Math.PI)));
              break;
            case 'triangle':
              yVal = Math.abs(2 * (phase / (2 * Math.PI) - Math.floor(0.5 + phase / (2 * Math.PI)))) * 2 - 1;
              break;
            case 'ecg': {
              let posPhase = phase % (2 * Math.PI);
              if (posPhase < 0) posPhase += 2 * Math.PI;
              const t = posPhase / (2 * Math.PI);
              const p = 0.12 * Math.exp(-Math.pow((t - 0.15) / 0.025, 2));
              const q = -0.08 * Math.exp(-Math.pow((t - 0.28) / 0.01, 2));
              const r = 1.0 * Math.exp(-Math.pow((t - 0.3) / 0.012, 2));
              const s = -0.22 * Math.exp(-Math.pow((t - 0.32) / 0.012, 2));
              const tWave = 0.28 * Math.exp(-Math.pow((t - 0.5) / 0.06, 2));
              const u = 0.02 * Math.exp(-Math.pow((t - 0.65) / 0.03, 2));
              yVal = p + q + r + s + tWave + u;
              break;
            }
            case 'emg': {
              const env = 0.1 + 0.9 * Math.abs(Math.sin(phase * 0.15));
              const rand = (Math.random() - 0.5) * 2;
              yVal = rand * env;
              break;
            }
          }

          // Add electronic noise emulation
          const noise = (Math.random() - 0.5) * noiseLevel;
          // Invert yVal so positive amplitude peaks point upwards on standard display
          const finalY = centerY - (yVal + noise) * maxAmp;

          if (x === 0) {
            ctx.moveTo(x, finalY);
          } else {
            ctx.lineTo(x, finalY);
          }
        }

        ctx.stroke();
        ctx.shadowBlur = 0; // reset glow shadow

        // Animate offset trace phase over time
        if (waveType === 'ecg') {
          // frequency is BPM (e.g., 75)
          offset += (frequency / 60) * (2 * Math.PI) / 60;
        } else if (waveType === 'emg') {
          offset += 0.05 * (frequency / 15);
        } else {
          offset += 0.08 + (frequency / 2000);
        }

      } else if (mode === 'spectrum') {
        // --- SPECTRUM ANALYZER DRAWING ---
        // Draw grid
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
        ctx.lineWidth = 1;

        // Vertical frequency grid lines (every 50 Hz from 0 to 500 Hz)
        for (let f = 50; f <= 500; f += 50) {
          const x = (f / 500) * width;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height - 40);
          ctx.stroke();

          // Frequency labels
          ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.font = '9px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${f}Hz`, x, height - 25);
        }

        // Horizontal amplitude grid lines (dB reference)
        for (let db = -10; db >= -50; db -= 10) {
          const y = ((db / -50) * (height - 80)) + 30;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();

          ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
          ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${db}dB`, width - 8, y - 3);
        }

        // Floor border line
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height - 40);
        ctx.lineTo(width, height - 40);
        ctx.stroke();

        // Trace path for frequency spectrum
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();

        const points: { x: number, y: number }[] = [];

        for (let x = 0; x <= width; x += 2) {
          const f = (x / width) * 500; // Map x to [0, 500] Hz

          // Compute rolling baseline noise (grass)
          const baseNoise = 0.03 + 0.02 * Math.sin(offset + f * 0.05) + 0.015 * Math.sin(offset * 2.3 + f * 0.1);
          const grass = (Math.random() - 0.5) * 0.02 * (1 + noiseLevel * 4);
          let ampVal = baseNoise + grass;

          // Add motor vibrations peaks depending on state
          // 60 Hz peak (Fundamental 1x RPM)
          let p_60 = 0;
          let p_120 = 0;
          let p_180 = 0;
          let p_240 = 0;
          let p_bearing_cluster = 0;

          if (motorState === 'normal') {
            p_60 = 0.55 * Math.exp(-Math.pow((f - 60) / 4.5, 2));
            p_120 = 0.08 * Math.exp(-Math.pow((f - 120) / 4.5, 2));
            p_180 = 0.03 * Math.exp(-Math.pow((f - 180) / 4.5, 2));
          } else if (motorState === 'unbalance') {
            // Giant unbalance fundamental 1x peak
            p_60 = 0.88 * Math.exp(-Math.pow((f - 60) / 5.5, 2));
            p_120 = 0.06 * Math.exp(-Math.pow((f - 120) / 5.0, 2));
          } else if (motorState === 'misalignment') {
            // Misalignment has elevated 2x peak (120 Hz) often higher or comparable to 1x (60 Hz)
            p_60 = 0.42 * Math.exp(-Math.pow((f - 60) / 5.0, 2));
            p_120 = 0.78 * Math.exp(-Math.pow((f - 120) / 5.0, 2));
            p_180 = 0.22 * Math.exp(-Math.pow((f - 180) / 5.5, 2));
            p_240 = 0.12 * Math.exp(-Math.pow((f - 240) / 5.5, 2));
          } else if (motorState === 'bearing_fault') {
            // Bearing defect shows high frequency sidebands / clusters
            p_60 = 0.18 * Math.exp(-Math.pow((f - 60) / 5.0, 2));
            p_120 = 0.05 * Math.exp(-Math.pow((f - 120) / 5.0, 2));
            // Cage / defect frequency clusters around 300 - 450 Hz
            const p_320 = 0.38 * Math.exp(-Math.pow((f - 320) / 6.0, 2));
            const p_360 = 0.52 * Math.exp(-Math.pow((f - 360) / 5.0, 2));
            const p_400 = 0.44 * Math.exp(-Math.pow((f - 400) / 5.5, 2));
            const p_440 = 0.25 * Math.exp(-Math.pow((f - 440) / 7.0, 2));
            p_bearing_cluster = p_320 + p_360 + p_400 + p_440;
            ampVal += 0.06 * Math.random(); // extra grass for bearing failure
          }

          ampVal += p_60 + p_120 + p_180 + p_240 + p_bearing_cluster;

          // Cap amplitude to 1.0 safely
          if (ampVal > 1.0) ampVal = 1.0;

          // Add extra noise slider influence
          ampVal += (Math.random() - 0.5) * noiseLevel * 0.4;
          if (ampVal < 0.01) ampVal = 0.01;

          // Convert amplitude (0 to 1) to y position
          const plotHeight = height - 80;
          const y = height - 40 - (ampVal * plotHeight * amplitude);

          points.push({ x, y });
        }

        // Draw spectrum line
        if (points.length > 0) {
          ctx.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
          }
          ctx.stroke();

          // Create beautiful gradient fill underneath
          const grad = ctx.createLinearGradient(0, 0, 0, height);
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
          grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.05)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

          ctx.fillStyle = grad;
          ctx.shadowBlur = 0; // reset glow for filled path

          ctx.beginPath();
          ctx.moveTo(points[0].x, height - 40);
          for (let i = 0; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
          }
          ctx.lineTo(points[points.length - 1].x, height - 40);
          ctx.closePath();
          ctx.fill();
        }

        // Draw peak annotations / text labels directly on canvas for technical insight
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 8px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
        ctx.textAlign = 'center';

        if (motorState === 'normal') {
          const x_60 = (60 / 500) * width;
          ctx.fillText("1x (Rotación)", x_60, 45);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
          ctx.setLineDash([2, 3]);
          ctx.moveTo(x_60, 52);
          ctx.lineTo(x_60, height - 110);
          ctx.stroke();
          ctx.setLineDash([]); // restore
        } else if (motorState === 'unbalance') {
          const x_60 = (60 / 500) * width;
          ctx.fillStyle = '#f87171';
          ctx.fillText("¡Falla: Desbalance 1x!", x_60, 30);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.4)';
          ctx.setLineDash([2, 2]);
          ctx.moveTo(x_60, 35);
          ctx.lineTo(x_60, height - 220);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (motorState === 'misalignment') {
          const x_60 = (60 / 500) * width;
          const x_120 = (120 / 500) * width;
          ctx.fillStyle = '#fbbf24';
          ctx.fillText("1x RPM", x_60, 85);
          ctx.fillText("¡2x Desalineación!", x_120, 35);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
          ctx.setLineDash([2, 2]);
          ctx.moveTo(x_120, 40);
          ctx.lineTo(x_120, height - 180);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (motorState === 'bearing_fault') {
          const x_360 = (360 / 500) * width;
          ctx.fillStyle = '#f43f5e';
          ctx.fillText("¡Falla Rodamiento BPFI!", x_360, 35);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
          ctx.setLineDash([2, 2]);
          ctx.moveTo(x_360, 40);
          ctx.lineTo(x_360, height - 140);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Slowly advance time variable for noise phase
        offset += 0.1;
      } else if (mode === 'hydroponic') {
        // --- HYDROPONIC IoT MONITORING ---
        // Draw grid
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.03)';
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 30) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y < height; y += 30) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Draw dividing vertical line
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.beginPath();
        ctx.moveTo(370, 10);
        ctx.lineTo(370, height - 10);
        ctx.stroke();

        // --- DRAW SCHEMATIC (Left side: 0 to 360) ---
        // Reservoir tank outline
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 2;
        ctx.strokeRect(30, 200, 140, 90);

        // Water level inside reservoir tank
        const fillHeight = (waterLevel / 100) * 82; // max height inside rect is ~85
        const waterY = 288 - fillHeight;

        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.beginPath();
        ctx.moveTo(32, 288);
        ctx.lineTo(32, waterY);
        // Wave movement
        for (let x_pos = 32; x_pos <= 168; x_pos += 4) {
          const wave = Math.sin((x_pos / 15) + (offset * 1.5)) * 3;
          ctx.lineTo(x_pos, waterY + wave);
        }
        ctx.lineTo(168, 288);
        ctx.closePath();
        ctx.fill();

        // Rising oxygen bubbles if aerator is ON
        if (hydroAir) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          for (let i = 0; i < 8; i++) {
            const bx = 45 + ((i * 17 + offset * 10) % 110);
            const by = 285 - ((offset * 12 + i * 15) % (285 - waterY));
            if (by > waterY && by < 285) {
              ctx.beginPath();
              ctx.arc(bx, by, 1.2 + (i % 2) * 0.5, 0, 2 * Math.PI);
              ctx.fill();
            }
          }
        }

        // Reservoir Labels
        ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`AGUA: ${waterLevel.toFixed(1)}%`, 42, 220);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.fillText(`TEMP: ${ambientTemp.toFixed(1)}°C`, 42, 235);

        // Draw Hydroponic growing channels (PVC pipes)
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        // Channel 1
        ctx.beginPath();
        ctx.moveTo(60, 80);
        ctx.lineTo(320, 80);
        ctx.stroke();
        // Channel 2
        ctx.beginPath();
        ctx.moveTo(320, 140);
        ctx.lineTo(60, 140);
        ctx.stroke();

        // Connect channels with small links
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.beginPath();
        ctx.moveTo(315, 85);
        ctx.lineTo(315, 135);
        ctx.stroke();

        // Drain line back to tank
        ctx.beginPath();
        ctx.moveTo(65, 145);
        ctx.lineTo(65, 200);
        ctx.stroke();

        // Water pump schematic symbol and connection
        ctx.fillStyle = hydroPump ? '#10b981' : '#475569';
        ctx.beginPath();
        ctx.arc(150, 260, 14, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText("M", 150, 263);

        // Pipeline from pump to top channel
        ctx.strokeStyle = hydroPump ? 'rgba(56, 189, 248, 0.6)' : 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(150, 246);
        ctx.lineTo(150, 50);
        ctx.lineTo(60, 50);
        ctx.lineTo(60, 75);
        ctx.stroke();

        // Animated flow indicators (moving dots) inside pipes if pump is ON
        if (hydroPump) {
          ctx.fillStyle = '#38bdf8';
          const dotCount = 4;
          const speed = (offset * 3) % 40;

          // Pump vertical line dots
          for (let i = 0; i < dotCount; i++) {
            const y_dot = 246 - (((i * 50) + (speed * 1.5)) % 196);
            if (y_dot > 50 && y_dot < 246) {
              ctx.beginPath();
              ctx.arc(150, y_dot, 2.5, 0, 2 * Math.PI);
              ctx.fill();
            }
          }

          // Top channel flow dots
          ctx.fillStyle = '#67e8f9';
          for (let x_dot = 70; x_dot < 310; x_dot += 50) {
            const flowX = x_dot + ((offset * 10) % 50);
            ctx.beginPath();
            ctx.arc(flowX, 80, 2, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Bottom channel flow dots (moves left)
          for (let x_dot = 310; x_dot > 70; x_dot -= 50) {
            const flowX = x_dot - ((offset * 10) % 50);
            ctx.beginPath();
            ctx.arc(flowX, 140, 2, 0, 2 * Math.PI);
            ctx.fill();
          }
        }

        // Draw Plants (simple high-tech leafy icons on top of channels)
        const drawPlant = (px: number, py: number) => {
          ctx.save();
          ctx.translate(px, py);
          ctx.fillStyle = '#10b981';

          // Draw leaf 1 (left)
          ctx.beginPath();
          ctx.ellipse(-6, -8, 4, 8, -Math.PI / 4, 0, 2 * Math.PI);
          ctx.fill();
          // Draw leaf 2 (right)
          ctx.beginPath();
          ctx.ellipse(6, -8, 4, 8, Math.PI / 4, 0, 2 * Math.PI);
          ctx.fill();
          // Draw leaf 3 (center)
          ctx.beginPath();
          ctx.ellipse(0, -12, 3, 7, 0, 0, 2 * Math.PI);
          ctx.fill();

          // Crown
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.arc(0, -5, 2, 0, 2 * Math.PI);
          ctx.fill();

          ctx.restore();
        };

        // Plant positions on channel 1 (top)
        drawPlant(100, 75);
        drawPlant(180, 75);
        drawPlant(260, 75);

        // Plant positions on channel 2 (bottom)
        drawPlant(120, 135);
        drawPlant(200, 135);
        drawPlant(280, 135);

        // Actuators status tags next to reservoir
        ctx.textAlign = 'left';
        ctx.font = '8px ui-monospace, SFMono-Regular, monospace';

        // Pump state tag
        ctx.fillStyle = hydroPump ? '#10b981' : '#64748b';
        ctx.fillText(`● BOMBA DE AGUA: ${hydroPump ? 'ON (ACTIVA)' : 'OFF (PAUSA)'}`, 190, 220);

        // Air state tag
        ctx.fillStyle = hydroAir ? '#06b6d4' : '#64748b';
        ctx.fillText(`● OXIGENACIÓN: ${hydroAir ? 'ON (ACTIVO)' : 'OFF (PAUSA)'}`, 190, 235);

        // Valve state tag
        ctx.fillStyle = hydroValve ? '#3b82f6' : '#64748b';
        ctx.fillText(`● VÁLVULA NUTRIENTES: ${hydroValve ? 'ON (DOSIFICANDO)' : 'OFF (CERRADA)'}`, 190, 250);

        // --- DRAW TELEMETRY GAUGES (Right side: 380 to 640) ---
        // 1. pH telemetry gauge (Circular meter)
        const phX = 435;
        const phY = 95;
        const radius = 32;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(phX, phY, radius, 0.75 * Math.PI, 2.25 * Math.PI);
        ctx.stroke();

        // Colored optimal zone (5.5 - 6.5)
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startArc = 0.75 * Math.PI + ((5.5 - 4) / 4) * 1.5 * Math.PI;
        const endArc = 0.75 * Math.PI + ((6.5 - 4) / 4) * 1.5 * Math.PI;
        ctx.arc(phX, phY, radius, startArc, endArc);
        ctx.stroke();

        // Current pH Pointer
        ctx.strokeStyle = (currentPH < 5.5 || currentPH > 6.5) ? '#f43f5e' : '#10b981';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const phPercent = Math.max(0, Math.min(1, (currentPH - 4) / 4));
        const phAngle = 0.75 * Math.PI + phPercent * 1.5 * Math.PI;
        ctx.arc(phX, phY, radius, 0.75 * Math.PI, phAngle);
        ctx.stroke();

        // Text inside pH Gauge
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(currentPH.toFixed(2), phX, phY + 4);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("pH", phX, phY + 15);
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("S-Opt: 5.5-6.5", phX, phY + 44);

        // 2. EC (Electrical Conductivity) Gauge
        const ecX = 575;
        const ecY = 95;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ecX, ecY, radius, 0.75 * Math.PI, 2.25 * Math.PI);
        ctx.stroke();

        // Colored optimal zone (1.2 - 2.0 mS/cm)
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.4)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startArcEC = 0.75 * Math.PI + ((1.2 - 0.5) / 2.0) * 1.5 * Math.PI;
        const endArcEC = 0.75 * Math.PI + ((2.0 - 0.5) / 2.0) * 1.5 * Math.PI;
        ctx.arc(ecX, ecY, radius, startArcEC, endArcEC);
        ctx.stroke();

        // Current EC Pointer
        ctx.strokeStyle = (currentEC < 1.2 || currentEC > 2.0) ? '#f59e0b' : '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const ecPercent = Math.max(0, Math.min(1, (currentEC - 0.5) / 2.0));
        const ecAngle = 0.75 * Math.PI + ecPercent * 1.5 * Math.PI;
        ctx.arc(ecX, ecY, radius, 0.75 * Math.PI, ecAngle);
        ctx.stroke();

        // Text inside EC Gauge
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${currentEC.toFixed(2)}`, ecX, ecY + 4);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("EC (mS/cm)", ecX, ecY + 15);
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("S-Opt: 1.2-2.0", ecX, ecY + 44);

        // 3. Historical trend mini-graph
        const graphX = 390;
        const graphY = 200;
        const graphW = 230;
        const graphH = 70;

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.lineWidth = 1;
        ctx.strokeRect(graphX, graphY, graphW, graphH);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.beginPath();
        ctx.moveTo(graphX, graphY + graphH / 2);
        ctx.lineTo(graphX + graphW, graphY + graphH / 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let gx = 0; gx < graphW; gx += 2) {
          const t_val = offset + gx * 0.1;
          const val = 0.5 + 0.15 * Math.sin(t_val) + 0.05 * Math.cos(t_val * 2.3);
          const gy = graphY + graphH - (val * graphH);
          if (gx === 0) {
            ctx.moveTo(graphX + gx, gy);
          } else {
            ctx.lineTo(graphX + gx, gy);
          }
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let gx = 0; gx < graphW; gx += 2) {
          const t_val = offset + gx * 0.08 + 12.0;
          const val = 0.55 + 0.08 * Math.sin(t_val * 1.4) + 0.03 * Math.cos(t_val * 3.7);
          const gy = graphY + graphH - (val * graphH);
          if (gx === 0) {
            ctx.moveTo(graphX + gx, gy);
          } else {
            ctx.lineTo(graphX + gx, gy);
          }
        }
        ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '8px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';
        ctx.fillText("Tendencia pH/Nutrientes (IoT)", graphX, graphY - 6);

        offset += 0.05;
      } else if (mode === 'mining_helmet') {
        // --- MINING HELMET IoT MONITORING ---
        // Draw grid
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.03)';
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 30) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (let y = 0; y < height; y += 30) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }

        // Draw dividing vertical line
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.beginPath();
        ctx.moveTo(370, 10);
        ctx.lineTo(370, height - 10);
        ctx.stroke();

        // --- DRAW SMART HELMET SCHEMATIC (Left side: 0 to 360) ---
        const hx = 180;
        const hy = 115;

        // Base head outline inside
        ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
        ctx.beginPath();
        ctx.arc(hx, hy, 45, 0, 2 * Math.PI);
        ctx.fill();

        // Draw high-viz orange/yellow helmet dome shell
        ctx.strokeStyle = '#f59e0b'; // amber-500
        ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(hx, hy - 8, 48, Math.PI, 0);
        ctx.lineTo(hx + 56, hy - 8);
        ctx.lineTo(hx - 56, hy - 8);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();

        // Helmet brim
        ctx.strokeStyle = '#d97706'; // amber-600
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(hx - 62, hy - 8);
        ctx.lineTo(hx + 62, hy - 8);
        ctx.stroke();

        // Draw Headlamp body
        ctx.fillStyle = '#475569';
        ctx.fillRect(hx + 42, hy - 22, 12, 10);
        // Headlamp lens/beam
        const hasBattery = helmetBattery > 0;
        ctx.fillStyle = hasBattery ? '#fef08a' : '#334155';
        ctx.beginPath();
        ctx.arc(hx + 54, hy - 17, 5, -Math.PI / 2, Math.PI / 2);
        ctx.fill();

        // Glowing light cone
        if (hasBattery) {
          const beamGrad = ctx.createLinearGradient(hx + 54, hy - 17, hx + 140, hy - 17);
          beamGrad.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
          beamGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(hx + 54, hy - 17);
          ctx.lineTo(hx + 145, hy - 45);
          ctx.lineTo(hx + 145, hy + 10);
          ctx.closePath();
          ctx.fill();
        }

        // Draw breathing respirator mask overlay
        ctx.strokeStyle = '#0284c7'; // sky-600
        ctx.fillStyle = 'rgba(14, 165, 233, 0.1)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(hx + 10, hy + 5);
        ctx.lineTo(hx + 44, hy + 14);
        ctx.lineTo(hx + 38, hy + 42);
        ctx.lineTo(hx + 4, hy + 42);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();

        // Draw HEPA Filter A (Upper)
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = activeFilter === 'A' ? '#10b981' : `rgba(245, 158, 11, ${0.4 + 0.6 * Math.abs(Math.sin(offset * 3))})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hx + 28, hy + 16, 9, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Inner cartridge lines A
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx + 23, hy + 16); ctx.lineTo(hx + 33, hy + 16);
        ctx.moveTo(hx + 28, hy + 11); ctx.lineTo(hx + 28, hy + 21);
        ctx.stroke();

        // Label for Filter A state
        ctx.fillStyle = activeFilter === 'A' ? '#10b981' : '#fbbf24';
        ctx.font = 'bold 6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("F1", hx + 40, hy + 18);

        // Draw HEPA Filter B (Lower)
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = activeFilter === 'B' ? '#10b981' : `rgba(245, 158, 11, ${0.4 + 0.6 * Math.abs(Math.sin(offset * 3))})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hx + 28, hy + 34, 9, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Inner cartridge lines B
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx + 23, hy + 34); ctx.lineTo(hx + 33, hy + 34);
        ctx.moveTo(hx + 28, hy + 29); ctx.lineTo(hx + 28, hy + 39);
        ctx.stroke();

        // Label for Filter B state
        ctx.fillStyle = activeFilter === 'B' ? '#10b981' : '#fbbf24';
        ctx.font = 'bold 6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("F2", hx + 40, hy + 36);

        // Draw cooling positive pressure ventilation fan
        const isFanRunning = miningFan && hasBattery;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = isFanRunning ? '#0ea5e9' : '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx - 12, hy + 26, 11, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        if (isFanRunning) {
          ctx.save();
          ctx.translate(hx - 12, hy + 26);
          ctx.rotate(offset * 5);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          for (let b = 0; b < 3; b++) {
            ctx.rotate((2 * Math.PI) / 3);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); ctx.stroke();
          }
          ctx.restore();
        } else {
          // static fan blades
          ctx.strokeStyle = '#64748b';
          ctx.beginPath();
          ctx.moveTo(hx - 12, hy + 17); ctx.lineTo(hx - 12, hy + 35);
          ctx.moveTo(hx - 21, hy + 26); ctx.lineTo(hx - 3, hy + 26);
          ctx.stroke();
        }

        // Animated airflow particles flowing from fan into visor if active
        if (isFanRunning) {
          ctx.fillStyle = '#38bdf8';
          const particleOffset = (offset * 7) % 30;
          for (let i = 0; i < 3; i++) {
            const px = hx - 5 + ((i * 10 + particleOffset) % 30);
            const py = hy + 8 + i * 10;
            if (px < hx + 30) {
              ctx.beginPath();
              ctx.arc(px, py, 1.5, 0, 2 * Math.PI);
              ctx.fill();
            }
          }
        }

        // Heart rate blinking pulse sensor
        const beatIntensity = 0.4 + 0.6 * Math.sin(offset * (helmetHeartRate / 10));
        ctx.fillStyle = `rgba(244, 63, 94, ${helmetHeartRate > 120 ? 0.3 + beatIntensity * 0.7 : 0.1 + beatIntensity * 0.5})`;
        ctx.beginPath();
        ctx.arc(hx - 32, hy + 5, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hx - 32, hy + 5, 3, 0, 2 * Math.PI);
        ctx.stroke();

        // --- DRAW HARDWARE & STATUS GAUGES (Bottom Left) ---
        // Battery bar
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '8.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`BATERÍA CASCO: ${helmetBattery.toFixed(1)}%`, 30, 203);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(170, 196, 155, 7);
        ctx.fillStyle = helmetBattery > 20 ? '#10b981' : '#f43f5e';
        ctx.fillRect(170, 196, 155 * (helmetBattery / 100), 7);

        // Filter A bar
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText(`FILTRO 1: ${filterA.toFixed(1)}% ${activeFilter === 'A' ? '[INHALACIÓN]' : '[LIMPIEZA]'} (${Math.floor(filterATime / 60)}m ${filterATime % 60}s)`, 30, 215);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(170, 208, 155, 7);
        ctx.fillStyle = activeFilter === 'A' ? '#10b981' : '#f59e0b';
        ctx.fillRect(170, 208, 155 * (filterA / 100), 7);

        // Filter B bar
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText(`FILTRO 2: ${filterB.toFixed(1)}% ${activeFilter === 'B' ? '[INHALACIÓN]' : '[LIMPIEZA]'} (${Math.floor(filterBTime / 60)}m ${filterBTime % 60}s)`, 30, 227);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(170, 220, 155, 7);
        ctx.fillStyle = activeFilter === 'B' ? '#10b981' : '#f59e0b';
        ctx.fillRect(170, 220, 155 * (filterB / 100), 7);

        // Cycle bar
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.fillText(`ROTACIÓN FILTROS: ${cycleTime}%`, 30, 239);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(170, 232, 155, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(170, 232, 155 * (cycleTime / 100), 6);

        // Derived seal leakage percentage
        const sealLeakage = maskPressure >= 0.15 ? 0.0 : Math.max(0, 100 * (1 - maskPressure / 0.15));

        // Operational Status List
        ctx.font = '8px ui-monospace, SFMono-Regular, monospace';

        ctx.fillStyle = isFanRunning ? '#0ea5e9' : '#64748b';
        ctx.fillText(`● VENTILACIÓN: ${isFanRunning ? `PRESIÓN POSITIVA (${maskPressure.toFixed(3)} kPa)` : 'APAGADO / SIN ENERGÍA'}`, 30, 251);

        ctx.fillStyle = maskPressure >= 0.15 ? '#10b981' : '#f43f5e';
        ctx.fillText(`● SELLO DE JUNTAS: ${sealLeakage === 0 ? '100% HERMÉTICO (PREVENCIÓN TOTAL)' : `ALERTA FILTRACIÓN: ${sealLeakage.toFixed(1)}%`}`, 30, 263);

        ctx.fillStyle = helmetSpO2 > 94 ? '#10b981' : '#f43f5e';
        ctx.fillText(`● SpO2 SANGRE: ${helmetSpO2.toFixed(1)}% (Oxigenación)`, 30, 275);

        ctx.fillStyle = miningDrill ? '#fbbf24' : '#10b981';
        ctx.fillText(`● MAQUINARIA: ${miningDrill ? 'PERFORACIÓN ACTIVA (POLVILLO & GAS RELEASE)' : 'ESTABLE'}`, 30, 287);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.fillText("ESTACIÓN IoT CASCO MINERO INTELECTUAL v2.5", 30, 301);

        // --- DRAW TELEMETRY GAUGES (Right side: 380 to 640) ---
        // 1. ECG Real-time Waveform sweeping screen
        const ecgX = 380;
        const ecgY = 24;
        const ecgW = 240;
        const ecgH = 105;

        // Drawing a grid for ECG
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = ecgX; gx <= ecgX + ecgW; gx += 15) {
          ctx.beginPath(); ctx.moveTo(gx, ecgY); ctx.lineTo(gx, ecgY + ecgH); ctx.stroke();
        }
        for (let gy = ecgY; gy <= ecgY + ecgH; gy += 15) {
          ctx.beginPath(); ctx.moveTo(ecgX, gy); ctx.lineTo(ecgX + ecgW, gy); ctx.stroke();
        }

        // Live ECG trace line
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.6;
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 5;
        ctx.beginPath();

        const ecgCenterY = ecgY + ecgH / 2;
        for (let gx = 0; gx < ecgW; gx++) {
          // Sweep across screen synchronized with pulse rate
          const phase = (gx / ecgW) * 3 * (2 * Math.PI) - (offset * (helmetHeartRate / 60));
          let posPhase = phase % (2 * Math.PI);
          if (posPhase < 0) posPhase += 2 * Math.PI;
          const t = posPhase / (2 * Math.PI);

          // ECG signal formula (PQRST)
          const p = 0.12 * Math.exp(-Math.pow((t - 0.15) / 0.025, 2));
          const q = -0.08 * Math.exp(-Math.pow((t - 0.28) / 0.01, 2));
          const r = 1.0 * Math.exp(-Math.pow((t - 0.3) / 0.012, 2));
          const s = -0.22 * Math.exp(-Math.pow((t - 0.32) / 0.012, 2));
          const tWave = 0.28 * Math.exp(-Math.pow((t - 0.5) / 0.06, 2));
          const u = 0.02 * Math.exp(-Math.pow((t - 0.65) / 0.03, 2));
          const yVal = p + q + r + s + tWave + u;

          // Compute screen y position
          const gy = ecgCenterY - yVal * (ecgH * 0.35);
          if (gx === 0) {
            ctx.moveTo(ecgX + gx, gy);
          } else {
            ctx.lineTo(ecgX + gx, gy);
          }
        }
        ctx.stroke();
        ctx.shadowBlur = 0; // reset glow

        // Text metadata inside ECG box
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`ECG EN TIEMPO REAL: ${helmetHeartRate} lpm`, ecgX + 4, ecgY + 12);

        // 2. Bento Grid of 4 telemetries (SpO2, CO2, PM2.5 Interno, PM2.5 Externo)
        const spX = 380;
        const spY = 142;
        const bW = 55; // width of each card
        const bH = 65; // height of each card
        const bGap = 6; // gap between cards

        // Card 1: SpO2 Box
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.strokeStyle = helmetSpO2 > 94 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.5)';
        ctx.beginPath();
        ctx.roundRect(spX, spY, bW, bH, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '6.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText("SpO2 %", spX + bW / 2, spY + 14);
        ctx.fillStyle = helmetSpO2 > 94 ? '#10b981' : '#f87171';
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${helmetSpO2}%`, spX + bW / 2, spY + 36);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(helmetSpO2 > 94 ? "SEGURO" : "HIPOXIA", spX + bW / 2, spY + 52);

        // Card 2: CO2 Box
        const coX = spX + bW + bGap;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.strokeStyle = helmetCo2 < 1000 ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.5)';
        ctx.beginPath();
        ctx.roundRect(coX, spY, bW, bH, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '6.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("CO2 INTERNO", coX + bW / 2, spY + 14);
        ctx.fillStyle = helmetCo2 < 1000 ? '#38bdf8' : '#fbbf24';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${helmetCo2} ppm`, coX + bW / 2, spY + 36);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(helmetCo2 < 800 ? "BUENO" : helmetCo2 < 1200 ? "MODERADO" : "CRÍTICO", coX + bW / 2, spY + 52);

        // Card 3: PM2.5 Interior (Breathed Air)
        const pmInX = coX + bW + bGap;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.strokeStyle = interiorPM25 < 12 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.5)';
        ctx.beginPath();
        ctx.roundRect(pmInX, spY, bW, bH, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '6.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("PM2.5 INHAL.", pmInX + bW / 2, spY + 14);
        ctx.fillStyle = interiorPM25 < 12 ? '#10b981' : interiorPM25 < 35 ? '#fbbf24' : '#f87171';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${interiorPM25.toFixed(1)} ug`, pmInX + bW / 2, spY + 36);
        ctx.fillStyle = interiorAQI < 50 ? '#10b981' : interiorAQI < 150 ? '#fbbf24' : '#f87171';
        ctx.font = 'bold 6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`AQI INT: ${interiorAQI}`, pmInX + bW / 2, spY + 52);

        // Card 4: PM2.5 Exterior (Environment)
        const pmOutX = pmInX + bW + bGap;
        const bWLast = 620 - pmOutX; // make it match exact pixel boundary
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.strokeStyle = exteriorPM25 < 35 ? 'rgba(16, 185, 129, 0.3)' : exteriorPM25 < 150 ? 'rgba(245, 158, 11, 0.4)' : 'rgba(239, 68, 68, 0.5)';
        ctx.beginPath();
        ctx.roundRect(pmOutX, spY, bWLast, bH, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '6.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText("PM2.5 AMB.", pmOutX + bWLast / 2, spY + 14);
        ctx.fillStyle = exteriorPM25 < 35 ? '#10b981' : exteriorPM25 < 150 ? '#fbbf24' : '#f87171';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`${Math.round(exteriorPM25)} ug`, pmOutX + bWLast / 2, spY + 36);
        ctx.fillStyle = exteriorAQI < 50 ? '#10b981' : exteriorAQI < 150 ? '#fbbf24' : '#f87171';
        ctx.font = 'bold 6px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`AQI EXT: ${exteriorAQI}`, pmOutX + bWLast / 2, spY + 52);

        // 3. Noise, Temp, Humidity and Toxic Gases bottom panel
        ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.roundRect(380, 216, 240, 81, 6);
        ctx.fill(); ctx.stroke();

        ctx.font = '7.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';

        // LEFT COLUMN (Environment/Bio)
        ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.fillText("MEDIO AMBIENTE / BIO SENSOR", 388, 227);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("RUIDO GALERÍA:", 388, 239);
        ctx.fillStyle = helmetNoise > 85 ? '#f87171' : '#e2e8f0';
        ctx.fillText(`${helmetNoise} dBA`, 468, 239);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("TEMP. MÁSCARA:", 388, 251);
        ctx.fillStyle = helmetTemp > 31 ? '#f87171' : '#e2e8f0';
        ctx.fillText(`${helmetTemp.toFixed(1)} °C`, 468, 251);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("HUMEDAD MÁSC.:", 388, 263);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`${helmetHumidity.toFixed(1)}%`, 468, 263);

        // RIGHT COLUMN (Toxic Gases inside the mask)
        ctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
        ctx.fillText("GASES TÓXICOS INTERNOS", 508, 227);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("CO (Monóx.):", 508, 239);
        ctx.fillStyle = helmetCO > 35.0 ? '#f43f5e' : '#fbbf24';
        ctx.fillText(`${helmetCO.toFixed(1)} ppm`, 580, 239);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("H2S (Sulf.):", 508, 251);
        ctx.fillStyle = helmetH2S > 10.0 ? '#f43f5e' : '#fbbf24';
        ctx.fillText(`${helmetH2S.toFixed(2)} ppm`, 580, 251);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("CH4 (Metan.):", 508, 263);
        ctx.fillStyle = helmetCH4 > 2.0 ? '#f43f5e' : '#fbbf24';
        ctx.fillText(`${helmetCH4.toFixed(2)}% LEL`, 580, 263);

        // Divider
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(380, 271);
        ctx.lineTo(620, 271);
        ctx.stroke();

        // Diagnosis
        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.fillText("DIAG. SISTEMA:", 388, 283);
        const hasFilterTimeout = filterATime >= 7200 || filterBTime >= 7200;
        const hasAlerts = helmetSpO2 < 93 || helmetCo2 > 1200 || helmetNoise > 90 || helmetBattery < 10 || helmetCO > 35 || helmetH2S > 10 || sealLeakage > 0 || hasFilterTimeout;
        ctx.fillStyle = hasAlerts ? '#f43f5e' : '#10b981';
        ctx.font = 'bold 7.5px ui-monospace, SFMono-Regular, monospace';
        let diagText = "SISTEMA SEGURO Y HERMÉTICO NOMINAL";
        if (hasFilterTimeout) {
          diagText = "ALERTA: REEMPLAZAR FILTROS HEPA - FIN VIDA ÚTIL";
        } else if (hasAlerts) {
          diagText = "ALERTA SENSORIAL / RIESGO FILTRACIÓN";
        }
        ctx.fillText(diagText, 468, 283);

        offset += 0.05;
      } else if (mode === 'fleet_gps') {
        // --- GPS FLEET & DRONE TACTICAL MAP CANVAS ---
        const width = 640;
        const height = 320;

        // 1. Dark tactical grid background
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 32) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (let y = 0; y < height; y += 32) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }

        // Topographic Pit Elevation Contours (Center around Rajo at 320, 160)
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.12)';
        ctx.lineWidth = 1;
        for (let r = 25; r <= 120; r += 20) {
          ctx.beginPath();
          ctx.ellipse(320, 160, r * 1.6, r * 0.9, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }

        // 2. Draw Landmark Zones
        // Base Station & EV Charging Bay (x: 90, y: 270)
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(50, 240, 90, 55, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ESTACIÓN BASE & LORA', 95, 258);
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('CARGA EV & REPOSTAJE', 95, 272);

        // Chancador Primario (Crusher) (x: 540, y: 70)
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(480, 40, 110, 50, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('CHANCADOR 1500 TPH', 535, 58);
        ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('RECEPCIÓN MINERAL', 535, 72);

        // Geofence Restricted Area (x: 420 to 610, y: 200 to 300)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.06)';
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.roundRect(410, 195, 200, 105, 6);
        ctx.fill(); ctx.stroke();
        ctx.setLineDash([]); // reset dash

        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 7.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('GEOCERCA: VOLADURA RESTRINGIDA', 510, 210);

        // 3. Draw Unit Route Lines & Waypoint Nodes
        fleetUnits.forEach(unit => {
          if (unit.route.length > 1) {
            const uColor = getUnitColor(unit);
            const isSelected = unit.id === selectedUnitId;
            ctx.strokeStyle = uColor;
            ctx.lineWidth = isSelected ? 2.5 : 1.5;
            ctx.setLineDash(unit.type === 'drone' ? [3, 3] : []);
            ctx.beginPath();
            unit.route.forEach((wp, idx) => {
              if (idx === 0) ctx.moveTo(wp.x, wp.y);
              else ctx.lineTo(wp.x, wp.y);
            });
            ctx.closePath();
            ctx.stroke();
            ctx.setLineDash([]);

            // Waypoints
            unit.route.forEach(wp => {
              ctx.fillStyle = uColor;
              ctx.beginPath();
              ctx.arc(wp.x, wp.y, isSelected ? 3 : 2, 0, 2 * Math.PI);
              ctx.fill();
            });
          }
        });

        // 4. Rotating Radar Sweep Beam from Base Tower (95, 255)
        const radarAngle = (offset * 1.5) % (2 * Math.PI);
        const radarGrad = ctx.createRadialGradient(95, 255, 10, 95, 255, 300);
        radarGrad.addColorStop(0, 'rgba(16, 185, 129, 0.15)');
        radarGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');

        ctx.fillStyle = radarGrad;
        ctx.beginPath();
        ctx.moveTo(95, 255);
        ctx.arc(95, 255, 300, radarAngle - 0.25, radarAngle);
        ctx.closePath();
        ctx.fill();

        // 5. Draw Dynamic Fleet Units
        fleetUnits.forEach(unit => {
          const isSelected = unit.id === selectedUnitId;
          const ux = unit.x;
          const uy = unit.y;
          const uColor = getUnitColor(unit);

          // Unit marker glow if alert
          if (unit.alert) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.beginPath();
            ctx.arc(ux, uy, 16 + Math.sin(offset * 8) * 3, 0, 2 * Math.PI);
            ctx.fill();
          }

          // Selection Reticle Ring
          if (isSelected) {
            ctx.strokeStyle = uColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(ux, uy, 15, 0, 2 * Math.PI);
            ctx.stroke();

            // Corner reticle ticks
            ctx.beginPath();
            ctx.moveTo(ux - 18, uy); ctx.lineTo(ux - 12, uy);
            ctx.moveTo(ux + 12, uy); ctx.lineTo(ux + 18, uy);
            ctx.moveTo(ux, uy - 18); ctx.lineTo(ux, uy - 12);
            ctx.moveTo(ux, uy + 12); ctx.lineTo(ux, uy + 18);
            ctx.stroke();
          }

          // Render icon / body based on type
          if (unit.type === 'truck') {
            // Truck Body
            ctx.save();
            ctx.translate(ux, uy);
            ctx.rotate((unit.heading * Math.PI) / 180);

            ctx.fillStyle = unit.alert ? '#f87171' : uColor;
            ctx.strokeStyle = '#020617';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(-8, -5, 16, 10, 2);
            ctx.fill(); ctx.stroke();

            // Cabin front directional indicator
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(4, -3, 3, 6);
            ctx.restore();

            // ID & Speed Label
            ctx.fillStyle = isSelected ? '#ffffff' : uColor;
            ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(unit.id, ux, uy - 9);

            // Fuel bar above
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(ux - 10, uy + 8, 20, 3);
            ctx.fillStyle = unit.fuel > 20 ? uColor : '#f87171';
            ctx.fillRect(ux - 10, uy + 8, 20 * (unit.fuel / 100), 3);

          } else if (unit.type === 'drone') {
            // Drone Body
            ctx.strokeStyle = unit.alert ? '#f87171' : uColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(ux, uy, 5, 0, 2 * Math.PI);
            ctx.stroke();

            // Rotor blade blur lines
            ctx.save();
            ctx.translate(ux, uy);
            ctx.rotate(offset * 12);
            ctx.strokeStyle = uColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-10, -10); ctx.lineTo(10, 10);
            ctx.moveTo(-10, 10); ctx.lineTo(10, -10);
            ctx.stroke();
            ctx.restore();

            // ID & Alt Label
            ctx.fillStyle = isSelected ? '#ffffff' : uColor;
            ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${unit.id} [${unit.altitude}m]`, ux, uy - 9);

            // Battery bar above
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.fillRect(ux - 10, uy + 8, 20, 3);
            ctx.fillStyle = unit.battery > 20 ? uColor : '#f87171';
            ctx.fillRect(ux - 10, uy + 8, 20 * (unit.battery / 100), 3);

          } else {
            // Machinery / Rover
            ctx.fillStyle = unit.alert ? '#f87171' : uColor;
            ctx.beginPath();
            ctx.arc(ux, uy, 6, 0, 2 * Math.PI);
            ctx.fill();

            // Vibration wave rings
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ux, uy, 9 + Math.sin(offset * 4) * 2, 0, 2 * Math.PI);
            ctx.stroke();

            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(unit.id, ux, uy - 9);
          }

          // On-Canvas GPS Telemetry Callout for Selected Unit
          if (isSelected) {
            const cardX = Math.min(width - 150, Math.max(10, ux + 18));
            const cardY = Math.min(height - 60, Math.max(10, uy - 30));

            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, 140, 52, 4);
            ctx.fill(); ctx.stroke();

            ctx.textAlign = 'left';
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 8px ui-monospace, SFMono-Regular, monospace';
            ctx.fillText(`${unit.name}`, cardX + 6, cardY + 12);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '7px ui-monospace, SFMono-Regular, monospace';
            const simLat = (-23.6492 - (uy / height) * 0.02).toFixed(4);
            const simLng = (-70.3981 + (ux / width) * 0.03).toFixed(4);
            ctx.fillText(`GPS: ${simLat}°S, ${simLng}°W`, cardX + 6, cardY + 23);
            ctx.fillText(`VEL: ${unit.speed} km/h | RUMBO: ${unit.heading}°`, cardX + 6, cardY + 33);
            ctx.fillText(`TEMP: ${unit.temperature}°C | HUM: ${unit.humidity}%`, cardX + 6, cardY + 43);
          }
        });

        // Top-left Canvas HUD Overlay
        ctx.textAlign = 'left';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('RADAR RASTREO FLOTA GPS & DRONES v3.0', 10, 16);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.font = '7.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('RED LORA 915MHz MESH | SATELLITE SYNC ACTIVE', 10, 26);

        offset += 0.05;
      }

      // Sync Audio volume and parameters if playing
      if (gainNodeRef.current && audioCtxRef.current && isPlaying) {
        if (mode === 'spectrum') {
          if (motorState === 'normal') {
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.08, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(60, audioCtxRef.current.currentTime);
          } else if (motorState === 'unbalance') {
            const wobble = 0.5 + 0.5 * Math.sin(offset * 0.8);
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.15 * wobble, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(60 + 2 * Math.sin(offset * 0.8), audioCtxRef.current.currentTime);
          } else if (motorState === 'misalignment') {
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.12, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(60 + 10 * Math.sin(offset * 0.2), audioCtxRef.current.currentTime);
          } else if (motorState === 'bearing_fault') {
            const crackle = Math.random() > 0.88 ? 1.6 : 0.25;
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.06 * crackle, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(60 + Math.random() * 200, audioCtxRef.current.currentTime);
          }
        } else if (mode === 'hydroponic') {
          // Flowing/bubbling water sound
          let baseFreq = 70;
          let bubbleChance = 0.88; // 12% chance of bubble
          let flowVolume = 0.035;
          let bubbleVolume = 0.02;

          if (hydroPump) {
            baseFreq = 85;
            bubbleChance = 0.70; // 30% chance (more active bubbling)
            flowVolume = 0.08;
            bubbleVolume = 0.04;
          }
          if (hydroAir) {
            baseFreq = hydroPump ? 100 : 120;
            bubbleChance = hydroPump ? 0.60 : 0.75;
            flowVolume = hydroPump ? 0.095 : 0.05;
          }

          const wobble = Math.sin(offset * 12) * 15;
          const hasBubble = Math.random() > bubbleChance;
          const bubbleCrackle = hasBubble ? (180 + Math.random() * 280) : 0;

          if (oscNodeRef.current) {
            oscNodeRef.current.type = (hydroPump || hydroAir) ? 'triangle' : 'sine';
            oscNodeRef.current.frequency.setValueAtTime(baseFreq + wobble + bubbleCrackle, audioCtxRef.current.currentTime);
          }

          const currentFlow = flowVolume + 0.015 * Math.sin(offset * 5);
          const currentBubble = hasBubble ? bubbleVolume * (0.5 + Math.random()) : 0.005;
          gainNodeRef.current.gain.setValueAtTime(amplitude * (currentFlow + currentBubble), audioCtxRef.current.currentTime);
        } else if (mode === 'mining_helmet') {
          if (miningDrill && helmetBattery > 0) {
            // Drill roaring random rumble
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.09, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(45 + Math.random() * 70, audioCtxRef.current.currentTime);
          } else if (miningFan && helmetBattery > 0) {
            // High whirring fan tone
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.015, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(260 + Math.sin(offset * 2) * 4, audioCtxRef.current.currentTime);
          } else {
            gainNodeRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
          }
        } else {
          if (waveType === 'ecg') {
            const t = (offset % (2 * Math.PI)) / (2 * Math.PI);
            const beep = Math.exp(-Math.pow((t - 0.3) / 0.04, 2));
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.12 * beep, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(220 + 80 * beep, audioCtxRef.current.currentTime);
          } else if (waveType === 'emg') {
            const env = 0.2 + 0.8 * Math.abs(Math.sin(offset * 0.15));
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.05 * env, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(75 + Math.random() * 150, audioCtxRef.current.currentTime);
          } else {
            gainNodeRef.current.gain.setValueAtTime(amplitude * 0.08, audioCtxRef.current.currentTime);
            if (oscNodeRef.current) oscNodeRef.current.frequency.setValueAtTime(frequency, audioCtxRef.current.currentTime);
          }
        }
      }

      // Centralized wrap to prevent floating point drift & loss of accuracy
      offset = offset % (2000 * Math.PI);
      offsetRef.current = offset;

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [waveType, frequency, amplitude, noiseLevel, mode, motorState, isPlaying, hydroPump, hydroAir, hydroValve, ambientTemp, currentPH, currentEC, waterLevel, miningFan, miningDrill, workerStatus, helmetHeartRate, helmetSpO2, helmetCo2, exteriorPM25, exteriorAQI, interiorPM25, interiorAQI, helmetTemp, helmetHumidity, helmetNoise, filterA, filterB, activeFilter, cycleTime, helmetCO, helmetH2S, helmetCH4, maskPressure, helmetBattery, resizeTrigger]);

  const freqRange = getFrequencyRange();

  return (
    <div className="bg-[#0b1322] border border-slate-800 rounded-2xl p-6 relative overflow-hidden copper-traces">
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header Block with Main Controls */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Simulaciones: Electrónica, Sonido & IoT
          </span>
          <h3 className="text-xl font-display font-bold text-white mt-1">Instrumentación, Espectro & Monitoreo IoT</h3>
          <p className="text-xs text-slate-400 mt-1">
            Rodrigo es Técnico en Electrónica e Ingeniero en Sonido. Genera señales biomédicas, analiza espectros vibracionales y monitorea sistemas IoT en tiempo real.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 w-full lg:w-auto">
          {/* Mode Selector */}
          <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-900 lg:w-auto">
            <button
              onClick={() => setMode('oscilloscope')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${mode === 'oscilloscope'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
            >
              <Activity className="w-3.5 h-3.5" /> Osciloscopio
            </button>
            <button
              onClick={() => setMode('spectrum')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${mode === 'spectrum'
                ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Espectro (FFT)
            </button>
            <button
              onClick={() => setMode('hydroponic')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${mode === 'hydroponic'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
            >
              <Sprout className="w-3.5 h-3.5" /> Regadío Hidropónico
            </button>
            <button
              onClick={() => setMode('mining_helmet')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${mode === 'mining_helmet'
                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
            >
              <HardHat className="w-3.5 h-3.5" /> Casco Minero IoT
            </button>
            <button
              onClick={() => setMode('fleet_gps')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-all ${mode === 'fleet_gps'
                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
            >
              <Truck className="w-3.5 h-3.5" /> Flota GPS & Drones
            </button>
          </div>

          {/* Web Audio Toggle */}
          <div className="ml-auto lg:ml-0 w-full lg:w-auto flex justify-end lg:block">
            {audioSupported ? (
              <button
                onClick={togglePlay}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer w-full lg:w-auto ${isPlaying
                  ? 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]'
                  : mode === 'spectrum'
                    ? 'bg-sky-500/10 text-sky-400 border-sky-500/20 hover:bg-sky-500/20'
                    : mode === 'hydroponic'
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/20'
                      : mode === 'mining_helmet'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                  }`}
              >
                {isPlaying ? (
                  <>
                    <VolumeX className="w-4 h-4 text-red-400" /> Silenciar
                  </>
                ) : (
                  <>
                    <Volume2 className={`w-4 h-4 ${mode === 'spectrum' ? 'text-sky-400' : mode === 'hydroponic' ? 'text-cyan-400' : mode === 'mining_helmet' ? 'text-amber-400' : 'text-emerald-400'}`} /> {
                      mode === 'spectrum' ? 'Escuchar Motor' : mode === 'hydroponic' ? 'Escuchar Sistema' : mode === 'mining_helmet' ? 'Escuchar Casco' : 'Escuchar Tono'
                    }
                  </>
                )}
              </button>
            ) : (
              <span className="text-[10px] font-mono text-slate-500">Audio API no soportada</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Visual Canvas / Google Maps Satellite Container */}
        <div className="lg:col-span-7 bg-slate-950/80 rounded-xl p-4 border border-slate-900 flex flex-col justify-between gap-3 shadow-inner relative h-full w-full">
          <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
            {mode === 'oscilloscope' ? (
              <>
                <span>{waveType === 'ecg' ? 'CH1: ECG IN (BIO)' : waveType === 'emg' ? 'CH1: EMG IN (BIO)' : 'CH1: SINTETIZADOR'}</span>
                <span>V-DIV: {waveType === 'ecg' ? '1.0 mV' : waveType === 'emg' ? '200 uV' : '500 mV'}</span>
                <span>T-DIV: {waveType === 'ecg' ? '200 ms' : waveType === 'emg' ? '50 ms' : '10 ms'}</span>
                <span className="text-emerald-500 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  LIVE SCOPE
                </span>
              </>
            ) : mode === 'spectrum' ? (
              <>
                <span className="text-sky-400">CH1: ACELERÓMETRO (VIBRACIÓN)</span>
                <span>FFT RANGE: 0 - 500 Hz</span>
                <span>Y-AXIS: dB (RMS)</span>
                <span className="text-sky-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping"></span>
                  FFT SPECTRUM
                </span>
              </>
            ) : mode === 'hydroponic' ? (
              <>
                <span className="text-cyan-400">ESTACIÓN IoT: HIDROPONÍA ESP32</span>
                <span>RED: MQTT-BROKER (WIFI)</span>
                <span>MODO: CIRCULACIÓN ACTIVA</span>
                <span className="text-cyan-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                  TELEMETRÍA ONLINE
                </span>
              </>
            ) : mode === 'mining_helmet' ? (
              <>
                <span className="text-amber-400">MONITOREO CASCO MINERO SENSORIAL V2</span>
                <span>RED: LORAWAN MESH</span>
                <span>FILTRO: HEPA ACTIVO</span>
                <span className="text-amber-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                  TELEMETRÍA CASCO ON
                </span>
              </>
            ) : (
              <>
                <span className="text-purple-400 font-bold uppercase flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-purple-400" /> RASTREO SATELITAL DE FLOTAS Y DRONES (API GEOLINKER)
                </span>
                <span className="text-purple-300 font-bold">
                  {selectedIndustry === 'forestal' ? 'INDUSTRIA FORESTAL' : 'INDUSTRIA MINERA'}
                </span>
              </>
            )}
          </div>

          {mode === 'fleet_gps' ? (
            <div className="flex flex-col gap-2 flex-1 w-full h-full min-h-0 my-1">
              {/* Industry Selector Tabs */}
              <div className="flex justify-between items-center bg-slate-900/90 p-1.5 rounded-xl border border-slate-800 shrink-0">
                <span className="text-[10px] font-mono text-slate-400 font-semibold px-1">
                  SELECCIONAR INDUSTRIA:
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedIndustry('forestal');
                      const firstUnit = fleetUnits.find(u => u.industry === 'forestal');
                      if (firstUnit) setSelectedUnitId(firstUnit.id);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${selectedIndustry === 'forestal'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                  >
                    <Trees className="w-3.5 h-3.5 text-emerald-400" /> Industria Forestal (Camiones)
                  </button>

                  <button
                    onClick={() => {
                      setSelectedIndustry('minera');
                      const firstUnit = fleetUnits.find(u => u.industry === 'minera');
                      if (firstUnit) setSelectedUnitId(firstUnit.id);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${selectedIndustry === 'minera'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                      }`}
                  >
                    <Plane className="w-3.5 h-3.5 text-purple-400" /> Industria Minera (Drones)
                  </button>
                </div>
              </div>

              {/* Google Maps / Satellite Container */}
              <div className="w-full flex-1 h-full min-h-[360px] rounded-lg overflow-hidden border border-purple-500/20 bg-[#02050b] relative">
                <GoogleMapsFleetView
                  selectedIndustry={selectedIndustry}
                  units={fleetUnits}
                  selectedUnitId={selectedUnitId}
                  onSelectUnit={(id) => setSelectedUnitId(id)}
                />
              </div>
            </div>
          ) : (
            <div className={`relative aspect-[16/8] bg-[#02050b] rounded-lg overflow-hidden border ${mode === 'spectrum' ? 'border-sky-500/10' : mode === 'hydroponic' ? 'border-cyan-500/10' : 'border-emerald-500/10'} flex items-center justify-center`}>
              <canvas
                ref={canvasRef}
                width={640}
                height={320}
                className="w-full h-full block"
              />
            </div>
          )}

          <div className="flex justify-between items-center font-mono text-[10px] text-slate-500">
            {mode === 'oscilloscope' ? (
              <>
                <span>{waveType === 'ecg' ? 'FC Estimada' : waveType === 'emg' ? 'Contracciones' : 'Frecuencia Real'}: {frequency} {waveType === 'ecg' ? 'BPM' : 'Hz'}</span>
                <span>Muestreo: {waveType === 'ecg' ? '250 S/s' : '1000 S/s'}</span>
                <span>Filtro Notch: 60Hz ON</span>
              </>
            ) : mode === 'spectrum' ? (
              <>
                <span>Rango de FFT: 0 - 500 Hz</span>
                <span>Resolución: 1.25 Hz / bin</span>
                <span className="text-sky-400 font-bold">Diag: {
                  motorState === 'normal' ? 'SALUDABLE' :
                    motorState === 'unbalance' ? 'FALLA: DESBALANCE' :
                      motorState === 'misalignment' ? 'FALLA: DESALINEACIÓN' :
                        'FALLA: RODAMIENTOS'
                }</span>
              </>
            ) : mode === 'hydroponic' ? (
              <>
                <span>Caudal: {hydroPump ? '4.5 L/min' : '0.0 L/min'}</span>
                <span>Nivel de Agua: {waterLevel.toFixed(1)}%</span>
                <span className={`${(currentPH < 5.5 || currentPH > 6.5 || currentEC < 1.2 || currentEC > 2.0) ? 'text-amber-400 font-bold animate-pulse' : 'text-emerald-400 font-bold'}`}>
                  SISTEMA: {(currentPH < 5.5 || currentPH > 6.5) ? 'ALERTA pH' : (currentEC < 1.2 || currentEC > 2.0) ? 'ALERTA EC' : 'ESTABLE'}
                </span>
              </>
            ) : mode === 'mining_helmet' ? (
              <>
                <span>Ventilador: {miningFan ? 'ENCENDIDO' : 'APAGADO'}</span>
                <span>Batería: {helmetBattery.toFixed(1)}%</span>
                <span className={`${(helmetSpO2 < 93 || helmetCo2 > 1200 || helmetBattery < 15) ? 'text-rose-400 font-bold animate-pulse' : 'text-emerald-400 font-bold'}`}>
                  ESTADO: {(helmetSpO2 < 93 || helmetCo2 > 1200) ? '¡ALERTA GAS/O2!' : helmetBattery < 15 ? '¡BATERÍA CRÍTICA!' : 'SANO & SEGURO'}
                </span>
              </>
            ) : (
              <>
                <span className="text-purple-400">MONITOREO EN VIVO GPS: {selectedIndustry.toUpperCase()}</span>
                <span>UNIDADES EN RUTA: {fleetUnits.filter(u => u.industry === selectedIndustry).length}</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  TELEMETRÍA ONLINE
                </span>
              </>
            )}
          </div>
        </div>

        {/* Signal Parameter Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4 h-full w-full">
          <div className="bg-slate-900/30 border border-slate-850 p-4 rounded-xl flex flex-col justify-between gap-4 h-full">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block border-b border-slate-800 pb-2">
              {mode === 'oscilloscope'
                ? 'Generador de Funciones & Bio-Señales'
                : mode === 'spectrum'
                  ? 'Mantenimiento Predictivo Motor'
                  : mode === 'hydroponic'
                    ? 'Panel de Control Hidropónico IoT'
                    : mode === 'mining_helmet'
                      ? 'Controles de Casco Minero IoT'
                      : 'API Geolinker Telemetría & Flotas IoT'}
            </span>

            {mode === 'oscilloscope' ? (
              /* Waveform & Biomedical Select */
              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-slate-300">Tipo de Onda / Señal</span>

                <div className="flex flex-col gap-3 bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5">Señales Sintéticas</span>
                    <div className="grid grid-cols-4 gap-1">
                      {(['sine', 'square', 'triangle', 'sawtooth'] as const).map((type) => (
                        <button
                          key={type}
                          onClick={() => setWaveType(type)}
                          className={`text-[10px] font-mono py-1.5 rounded capitalize cursor-pointer transition-all ${waveType === type
                            ? 'bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                            }`}
                        >
                          {type === 'sine' ? 'Seno' : type === 'square' ? 'Cuadrada' : type === 'triangle' ? 'Triang' : 'Sierra'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-900/60 pt-2.5">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1.5">Señales Biomédicas</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setWaveType('ecg')}
                        className={`flex items-center justify-center gap-1.5 text-[10px] font-mono py-2 rounded cursor-pointer transition-all ${waveType === 'ecg'
                          ? 'bg-rose-500/10 text-rose-400 font-semibold border border-rose-500/20 shadow-[0_0_8px_rgba(244,63,94,0.1)]'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent bg-slate-900/20'
                          }`}
                      >
                        <Heart className="w-3.5 h-3.5 animate-pulse text-rose-500" /> ECG (Electrocardiograma)
                      </button>
                      <button
                        onClick={() => setWaveType('emg')}
                        className={`flex items-center justify-center gap-1.5 text-[10px] font-mono py-2 rounded cursor-pointer transition-all ${waveType === 'emg'
                          ? 'bg-blue-500/10 text-blue-400 font-semibold border border-blue-500/20 shadow-[0_0_8px_rgba(59,130,246,0.1)]'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent bg-slate-900/20'
                          }`}
                      >
                        <Activity className="w-3.5 h-3.5 text-blue-500" /> EMG (Electromiografía)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : mode === 'spectrum' ? (
              /* Motor Diagnosis Select */
              <div className="flex flex-col gap-2">
                <span className="text-xs font-mono text-slate-300">Estados de Falla de Motor Eléctrico</span>
                <div className="flex flex-col gap-1.5 bg-slate-950 p-2 rounded-xl border border-slate-900">
                  {[
                    { id: 'normal', name: 'Estado Saludable (Normal)', desc: 'Fundamental de giro limpia a 60 Hz sin picos de falla.', color: 'bg-emerald-400', labelColor: 'text-emerald-400' },
                    { id: 'unbalance', name: 'Desbalance de Rotor', desc: 'Amplitud 1x RPM excesiva por asimetría de masa.', color: 'bg-red-400', labelColor: 'text-red-400' },
                    { id: 'misalignment', name: 'Desalineación de Eje', desc: 'Fuerte pico en 2x (120 Hz) en acople de transmisión.', color: 'bg-amber-400', labelColor: 'text-amber-400' },
                    { id: 'bearing_fault', name: 'Fallas en Rodamientos (BPFI)', desc: 'Clústeres de alta frecuencia y ruido de desgaste severo.', color: 'bg-rose-400', labelColor: 'text-rose-400' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMotorState(m.id as any)}
                      className={`flex flex-col items-start text-left p-2.5 rounded-lg border transition-all cursor-pointer ${motorState === m.id
                        ? 'bg-sky-500/10 border-sky-500/30 text-white'
                        : 'border-transparent text-slate-400 hover:bg-slate-900/40 hover:text-slate-200'
                        }`}
                    >
                      <span className={`text-[11px] font-mono font-bold flex items-center gap-1.5 ${motorState === m.id ? 'text-sky-400' : 'text-slate-300'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${m.color}`} />
                        {m.name}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-0.5 leading-tight">{m.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : mode === 'hydroponic' ? (
              /* Hydroponic IoT Select & Overrides */
              <div className="flex flex-col gap-3">
                <span className="text-xs font-mono text-slate-300">Actuadores IoT (Control Remoto Manual)</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => setHydroPump(prev => !prev)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border font-mono transition-all cursor-pointer ${hydroPump
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}
                  >
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Bomba</span>
                      <span className="text-[9px] text-slate-500">{hydroPump ? 'Activa' : 'Pausa'}</span>
                    </div>
                    <Power className={`w-4 h-4 ${hydroPump ? 'text-emerald-400 animate-pulse' : 'text-slate-600'}`} />
                  </button>

                  <button
                    onClick={() => setHydroValve(prev => !prev)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border font-mono transition-all cursor-pointer ${hydroValve
                      ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                      : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}
                  >
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Válvula N.</span>
                      <span className="text-[9px] text-slate-500">{hydroValve ? 'Inyectando' : 'Cerrada'}</span>
                    </div>
                    <Droplet className={`w-4 h-4 ${hydroValve ? 'text-blue-400 animate-bounce' : 'text-slate-600'}`} />
                  </button>

                  <button
                    onClick={() => setHydroAir(prev => !prev)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border font-mono transition-all cursor-pointer ${hydroAir
                      ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                      : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}
                  >
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Aireador</span>
                      <span className="text-[9px] text-slate-500">{hydroAir ? 'Activo' : 'Apagado'}</span>
                    </div>
                    <Waves className={`w-4 h-4 ${hydroAir ? 'text-cyan-400 animate-pulse' : 'text-slate-600'}`} />
                  </button>
                </div>

                <div className="border-t border-slate-800/60 my-1"></div>

                {/* Hydroponic setpoints */}
                <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Setpoints de Control Autónomo</span>

                  {/* Desired pH */}
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center text-[11px] font-mono">
                      <span className="text-slate-400">pH Objetivo</span>
                      <span className="text-emerald-400 font-bold">{targetPH.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="5.0"
                      max="7.0"
                      step="0.1"
                      value={targetPH}
                      onChange={(e) => setTargetPH(Number(e.target.value))}
                      className="w-full h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                  </div>

                  {/* Desired EC */}
                  <div className="flex flex-col gap-1 mt-1">
                    <div className="flex justify-between items-center text-[11px] font-mono">
                      <span className="text-slate-400">EC Objetivo (mS/cm)</span>
                      <span className="text-cyan-400 font-bold">{targetEC.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="2.5"
                      step="0.1"
                      value={targetEC}
                      onChange={(e) => setTargetEC(Number(e.target.value))}
                      className="w-full h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                </div>
              </div>
            ) : mode === 'mining_helmet' ? (
              /* Mining Helmet Controls & Overrides */
              <div className="flex flex-col gap-3">
                <span className="text-xs font-mono text-slate-300">Actuadores de Casco (Control IoT Bidireccional)</span>

                <div className="grid grid-cols-2 gap-2">
                  {/* Positive Pressure Fan button */}
                  <button
                    onClick={() => {
                      if (helmetBattery > 0) {
                        setMiningFan(prev => !prev);
                      }
                    }}
                    disabled={helmetBattery <= 0}
                    className={`flex items-center justify-between p-2.5 rounded-xl border font-mono transition-all cursor-pointer ${helmetBattery <= 0
                      ? 'opacity-40 cursor-not-allowed bg-slate-950 border-slate-900 text-slate-600'
                      : miningFan
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}
                  >
                    <div className="flex flex-col items-start text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Extractor de Aire</span>
                      <span className="text-[9px] text-slate-500">
                        {helmetBattery <= 0 ? 'Sin Energía' : miningFan ? 'Presión Activa' : 'Presión Detenida'}
                      </span>
                    </div>
                    <Wind className={`w-4 h-4 ${miningFan && helmetBattery > 0 ? 'text-amber-400 animate-spin' : 'text-slate-600'}`} />
                  </button>

                  {/* Drilling Machinery button */}
                  <button
                    onClick={() => setMiningDrill(prev => !prev)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border font-mono transition-all cursor-pointer ${miningDrill
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold border-rose-500/40'
                      : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}
                  >
                    <div className="flex flex-col items-start text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-300">Perforadora</span>
                      <span className="text-[9px] text-slate-500">{miningDrill ? 'Activa (Polvillo)' : 'Apagado'}</span>
                    </div>
                    <Cpu className={`w-4 h-4 ${miningDrill ? 'text-rose-400 animate-pulse' : 'text-slate-600'}`} />
                  </button>
                </div>

                <div className="border-t border-slate-800/60 my-1"></div>

                {/* Worker Status Toggle */}
                <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Estado de Actividad del Minero</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['rest', 'work', 'alert'] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() => setWorkerStatus(status)}
                        className={`text-[10px] font-mono py-1.5 rounded cursor-pointer transition-all uppercase ${workerStatus === status
                          ? status === 'rest'
                            ? 'bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/25'
                            : status === 'work'
                              ? 'bg-amber-500/15 text-amber-400 font-semibold border border-amber-500/25'
                              : 'bg-rose-500/15 text-rose-400 font-semibold border border-rose-500/25 animate-pulse'
                          : 'text-slate-400 hover:text-slate-200 border border-transparent'
                          }`}
                      >
                        {status === 'rest' ? 'Reposo' : status === 'work' ? 'Trabajo' : 'Peligro'}
                      </button>
                    ))}
                  </div>
                  <span className="text-[9.5px] leading-tight text-slate-500 font-mono mt-1">
                    {workerStatus === 'rest' && '● Reposo: FC ~65-75 lpm, exhalación CO2 mínima.'}
                    {workerStatus === 'work' && '● Trabajo: FC ~105-115 lpm, exhalación de CO2 media.'}
                    {workerStatus === 'alert' && '● Peligro: FC ~144-160 lpm, pánico/hipoxia detectada.'}
                  </span>
                </div>

                {/* Filter Lifetime / Useful Life stats */}
                <div className="flex flex-col gap-3 bg-slate-950 p-3 rounded-xl border border-slate-900 mt-1">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Vida Útil de los Filtros HEPA</span>

                  <p className="text-[9.5px] leading-snug text-slate-400 font-mono">
                    <span className="text-emerald-400 font-semibold">Regeneración por Flujo Inverso:</span> El sistema utiliza el aire purificado interno a contrapresión para desaturar los micro-poros HEPA. Esto extiende la vida de filtración segura de 20 min a <span className="text-emerald-400 font-bold">120 min</span> de uso real.
                  </p>

                  {(filterATime >= 7200 || filterBTime >= 7200) ? (
                    <div className="bg-red-950/40 border border-red-500/30 p-2.5 rounded-lg flex flex-col gap-1 text-red-400 animate-pulse font-mono">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <AlertTriangle className="w-4 h-4 text-red-500" />
                        <span>¡SISTEMA NO SEGURO!</span>
                      </div>
                      <span className="text-[9.5px] leading-tight text-red-300">
                        Límite de autolimpieza alcanzado. El material HEPA está colmatado permanentemente. REEMPLACE LOS FILTROS DE INMEDIATO para evitar fuga de micropartículas.
                      </span>
                    </div>
                  ) : (
                    <div className="bg-emerald-950/15 border border-emerald-500/10 p-2.5 rounded-lg flex flex-col gap-1 text-emerald-400 font-mono">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>ESTADO NOMINAL SEGURO</span>
                      </div>
                      <span className="text-[9.5px] leading-tight text-slate-400">
                        Auto-desaturación activa y efectiva. Fibra HEPA protegida por flujo de aire limpio.
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col gap-2.5 font-mono">
                    <div>
                      <div className="flex justify-between items-center text-[11px] mb-1">
                        <span className="text-slate-400">Filtro HEPA F1:</span>
                        <span className="text-slate-200 font-bold">{Math.floor(filterATime / 60)}m {filterATime % 60}s usado</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${Math.max(0, 100 - (filterATime / 7200) * 100) > 40 ? 'bg-emerald-500' : Math.max(0, 100 - (filterATime / 7200) * 100) > 15 ? 'bg-amber-500' : 'bg-red-500 animate-pulse'}`}
                          style={{ width: `${Math.max(0, Math.min(100, 100 - (filterATime / 7200) * 100))}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500 mt-0.5">
                        <span>Restante: {Math.max(0, 100 - (filterATime / 7200) * 100).toFixed(1)}%</span>
                        <span>Límite: 120m (Ext.)</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-900/80 my-0.5"></div>

                    <div>
                      <div className="flex justify-between items-center text-[11px] mb-1">
                        <span className="text-slate-400">Filtro HEPA F2:</span>
                        <span className="text-slate-200 font-bold">{Math.floor(filterBTime / 60)}m {filterBTime % 60}s usado</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${Math.max(0, 100 - (filterBTime / 7200) * 100) > 40 ? 'bg-emerald-500' : Math.max(0, 100 - (filterBTime / 7200) * 100) > 15 ? 'bg-amber-500' : 'bg-red-500 animate-pulse'}`}
                          style={{ width: `${Math.max(0, Math.min(100, 100 - (filterBTime / 7200) * 100))}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-slate-500 mt-0.5">
                        <span>Restante: {Math.max(0, 100 - (filterBTime / 7200) * 100).toFixed(1)}%</span>
                        <span>Límite: 120m (Ext.)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recharge Button */}
                {(helmetBattery < 40 || filterA > 60 || filterB > 60 || filterATime > 60 || filterBTime > 60) && (
                  <button
                    onClick={() => {
                      setHelmetBattery(100);
                      setFilterA(5.0);
                      setFilterB(5.0);
                      setFilterATime(0);
                      setFilterBTime(0);
                      setCycleTime(0);
                    }}
                    className="flex items-center justify-center gap-1.5 text-[10px] py-2 bg-emerald-500/20 text-emerald-400 font-mono font-bold border border-emerald-500/30 rounded-xl cursor-pointer hover:bg-emerald-500/30 transition-all shadow-[0_0_10px_rgba(16,185,129,0.1)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reemplazar Filtros HEPA & Batería (IoT)
                  </button>
                )}
              </div>
            ) : (
              /* Geolinker API & Fleet GPS Controls */
              <div className="flex flex-col gap-3">
                {/* Geolinker API Header Info Box */}
                <div className="bg-slate-950 p-2.5 rounded-xl border border-purple-500/30 flex flex-col gap-1.5 font-mono">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-purple-300 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                      API Geolinker IoT v1.4
                    </span>
                    <span className="text-[8.5px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                      ONLINE - 200 OK
                    </span>
                  </div>
                  <div className="text-[8.5px] text-slate-400 flex flex-col gap-0.5 bg-slate-900/60 p-1.5 rounded border border-slate-900">
                    <div><span className="text-slate-500">Endpoint:</span> <code className="text-purple-300">https://api.geolinker.net/v1/telemetry</code></div>
                    <div><span className="text-slate-500">Token:</span> <code className="text-slate-300">glk_live_8f94a29c...</code></div>
                  </div>
                </div>

                {/* Geolinker Navigation Subtabs */}
                <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900">
                  <button
                    onClick={() => setGeolinkerSubTab('devices')}
                    className={`text-[9.5px] font-mono py-1.5 rounded-lg cursor-pointer transition-all ${geolinkerSubTab === 'devices'
                      ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                      }`}
                  >
                    🚚 Unidades
                  </button>
                  <button
                    onClick={() => setGeolinkerSubTab('routes')}
                    className={`text-[9.5px] font-mono py-1.5 rounded-lg cursor-pointer transition-all ${geolinkerSubTab === 'routes'
                      ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                      }`}
                  >
                    🗺️ Rutas GPS
                  </button>
                  <button
                    onClick={() => setGeolinkerSubTab('api_console')}
                    className={`text-[9.5px] font-mono py-1.5 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1 ${geolinkerSubTab === 'api_console'
                      ? 'bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                      }`}
                  >
                    <Radio className="w-3 h-3 text-purple-400 animate-pulse" /> Live API JSON
                  </button>
                </div>

                {geolinkerSubTab === 'devices' && (
                  <>
                    {/* Fleet Category Filter Tabs */}
                    <div className="flex flex-wrap gap-1 bg-slate-950 p-1 rounded-xl border border-slate-900">
                      {[
                        { id: 'all', label: 'Todas', icon: Layers },
                        { id: 'truck', label: 'Camiones', icon: Truck },
                        { id: 'drone', label: 'Drones', icon: Plane },
                        { id: 'machinery', label: 'Equipos', icon: Gauge },
                        { id: 'alert', label: 'Alertas', icon: ShieldAlert },
                      ].map(tab => {
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => setFleetFilter(tab.id as any)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-mono cursor-pointer transition-all ${fleetFilter === tab.id
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'text-slate-400 hover:text-slate-200 border border-transparent'
                              }`}
                          >
                            <Icon className="w-3 h-3" /> {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Fleet Units List (Scrollable cards) */}
                    <div className="flex flex-col gap-2 max-h-44 overflow-y-auto pr-1">
                      {fleetUnits
                        .filter(u => {
                          if (u.industry !== selectedIndustry) return false;
                          if (fleetFilter === 'truck') return u.type === 'truck' || u.type === 'escort';
                          if (fleetFilter === 'drone') return u.type === 'drone';
                          if (fleetFilter === 'machinery') return u.type === 'machinery';
                          if (fleetFilter === 'alert') return !!u.alert;
                          return true;
                        })
                        .map(unit => {
                          const isSelected = unit.id === selectedUnitId;
                          const uColor = getUnitColor(unit);
                          return (
                            <div
                              key={unit.id}
                              onClick={() => setSelectedUnitId(unit.id)}
                              className={`p-2.5 rounded-xl border cursor-pointer transition-all ${isSelected
                                ? 'bg-purple-950/30 border-purple-500/50 shadow-[0_0_12px_rgba(168,85,247,0.15)]'
                                : 'bg-slate-950/60 border-slate-900 hover:border-slate-800'
                                }`}
                            >
                              <div className="flex justify-between items-center mb-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: uColor, boxShadow: `0 0 8px ${uColor}` }}
                                    title={`Color de ruta: ${uColor}`}
                                  />
                                  {unit.type === 'truck' ? (
                                    <Truck className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : unit.type === 'drone' ? (
                                    <Plane className="w-3.5 h-3.5 text-purple-400" />
                                  ) : (
                                    <Gauge className="w-3.5 h-3.5 text-amber-400" />
                                  )}
                                  <span className="text-xs font-mono font-bold text-white">{unit.id}</span>
                                  <span className="text-[9px] font-mono text-slate-400 font-normal truncate max-w-[110px]">({unit.name})</span>
                                </div>
                                <span className={`text-[8.5px] font-mono px-1.5 py-0.5 rounded ${unit.alert
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  }`}>
                                  {unit.alert ? 'ALERTA' : unit.status.toUpperCase().replace('_', ' ')}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-1 text-[9px] font-mono text-slate-400 mt-1.5">
                                <div>
                                  <span>Vel: </span>
                                  <strong className="text-slate-200">{unit.speed} km/h</strong>
                                </div>
                                <div>
                                  <span>Comb/Bat: </span>
                                  <strong className={unit.fuel < 20 || unit.battery < 20 ? 'text-red-400' : 'text-emerald-400'}>
                                    {unit.type === 'drone' ? `${unit.battery}%` : `${unit.fuel}%`}
                                  </strong>
                                </div>
                                <div>
                                  <span>Temp: </span>
                                  <strong className="text-amber-300">{unit.temperature}°C</strong>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {/* Selected Unit Deep Telemetry Box */}
                    {(() => {
                      const unit = fleetUnits.find(u => u.id === selectedUnitId) || fleetUnits[0];
                      return (
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 flex flex-col gap-2 font-mono">
                          <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                            <div className="flex items-center gap-2">
                              <Crosshair className="w-4 h-4 text-purple-400 animate-spin" />
                              <div>
                                <span className="text-xs font-bold text-white block">{unit.name} ({unit.id})</span>
                                <span className="text-[9px] text-slate-400">Op: {unit.driver}</span>
                              </div>
                            </div>
                            <span className="text-[9px] bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded border border-purple-500/20">
                              {unit.type.toUpperCase()}
                            </span>
                          </div>

                          {unit.alert && (
                            <div className="bg-red-950/40 border border-red-500/30 p-2 rounded-lg text-red-400 text-[9.5px] flex items-center gap-2 animate-pulse">
                              <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                              <span>{unit.alert}</span>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                              <span className="text-slate-400 block text-[8.5px]">NIVEL ENERGÍA / FUEL</span>
                              <div className="flex justify-between items-center mt-0.5">
                                <span className="text-emerald-400 font-bold">
                                  {unit.type === 'drone' ? `${unit.battery}% Batería` : `${unit.fuel}% Diesel`}
                                </span>
                              </div>
                              <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden mt-1">
                                <div
                                  className={`h-full ${unit.fuel > 20 && unit.battery > 20 ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`}
                                  style={{ width: `${unit.type === 'drone' ? unit.battery : unit.fuel}%` }}
                                />
                              </div>
                            </div>

                            <div className="bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                              <span className="text-slate-400 block text-[8.5px]">TELEMETRÍA CLIMA / MOTOR</span>
                              <span className="text-amber-300 font-bold block mt-0.5">{unit.temperature}°C | {unit.humidity}% Hum</span>
                              <span className="text-[8px] text-slate-500 block">Vibración: {unit.vibration} m/s²</span>
                            </div>
                          </div>

                          <div className="flex gap-2 mt-1">
                            <button
                              onClick={() => {
                                setFleetUnits(prev => prev.map(u => u.id === selectedUnitId ? { ...u, fuel: 100, battery: 100, alert: null, status: 'en_ruta' } : u));
                              }}
                              className="flex-1 py-1.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-lg border border-emerald-500/30 cursor-pointer hover:bg-emerald-500/30 transition-all flex items-center justify-center gap-1"
                            >
                              <Zap className="w-3 h-3" /> Reabastecer ENERGÍA
                            </button>
                            <button
                              onClick={() => {
                                setFleetUnits(prev => prev.map(u => u.id === selectedUnitId ? { ...u, temperature: 108.5, alert: 'SOBRECALENTAMIENTO MOTOR CRÍTICO', status: 'mantenimiento' } : u));
                              }}
                              className="flex-1 py-1.5 bg-red-500/20 text-red-400 text-[10px] font-bold rounded-lg border border-red-500/30 cursor-pointer hover:bg-red-500/30 transition-all flex items-center justify-center gap-1"
                            >
                              <AlertTriangle className="w-3 h-3" /> Simular Alerta
                            </button>
                          </div>

                          <div className="flex justify-between items-center text-[9.5px] text-slate-400 mt-1">
                            <span>Velocidad Simulación:</span>
                            <div className="flex gap-1">
                              {[1, 2, 5].map(spd => (
                                <button
                                  key={spd}
                                  onClick={() => setSimSpeed(spd)}
                                  className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer ${simSpeed === spd ? 'bg-purple-500 text-white' : 'bg-slate-900 text-slate-400'
                                    }`}
                                >
                                  {spd}x
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}

                {geolinkerSubTab === 'routes' && (
                  <div className="flex flex-col gap-2 font-mono text-[10px]">
                    {(() => {
                      const unit = fleetUnits.find(u => u.id === selectedUnitId) || fleetUnits[0];
                      return (
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 flex flex-col gap-2">
                          <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                            <span className="text-white font-bold text-xs flex items-center gap-1.5">
                              <Navigation className="w-3.5 h-3.5 text-purple-400" />
                              Ruta Asignada: {unit.id}
                            </span>
                            <span className="text-[9px] text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                              {unit.route.length} Waypoints
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                            {unit.route.map((wp, idx) => {
                              const isCurrent = idx === unit.currentWaypointIdx;
                              return (
                                <div
                                  key={idx}
                                  className={`p-2 rounded-lg border text-[9.5px] flex justify-between items-center ${isCurrent
                                    ? 'bg-purple-500/15 border-purple-500/40 text-purple-200'
                                    : 'bg-slate-900/50 border-slate-900 text-slate-400'
                                    }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8.5px] font-bold ${isCurrent ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-400'
                                      }`}>
                                      {idx + 1}
                                    </span>
                                    <div>
                                      <span className="font-bold block text-white">{wp.name}</span>
                                      <span className="text-[8.5px] text-slate-400">
                                        Lat: {wp.lat.toFixed(4)} | Lng: {wp.lng.toFixed(4)}
                                      </span>
                                    </div>
                                  </div>
                                  {isCurrent && (
                                    <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-bold animate-pulse">
                                      EN WAYPOINT
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {geolinkerSubTab === 'api_console' && (
                  <div className="flex flex-col gap-2 font-mono">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-1">
                      <span className="flex items-center gap-1 text-purple-300 font-bold">
                        <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                        Stream Telemetría Geolinker API
                      </span>
                      <button
                        onClick={() => setGeolinkerPackets([])}
                        className="text-[9px] text-slate-500 hover:text-slate-300 cursor-pointer"
                      >
                        Limpiar Log
                      </button>
                    </div>

                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-900 font-mono text-[9px] max-h-60 overflow-y-auto flex flex-col gap-2">
                      {geolinkerPackets.length === 0 ? (
                        <div className="text-slate-500 py-6 text-center">Esperando paquetes de telemetría Geolinker API...</div>
                      ) : (
                        geolinkerPackets.map((pkt, i) => (
                          <div key={i} className="bg-slate-900/60 p-2 rounded-lg border border-slate-850 flex flex-col gap-1">
                            <div className="flex justify-between items-center text-[8.5px]">
                              <span className="text-purple-400 font-bold">POST /v1/telemetry [{pkt.protocol}]</span>
                              <span className="text-slate-500">{pkt.timestamp.split('T')[1].slice(0, 8)}</span>
                            </div>
                            <div className="text-slate-300">
                              <span className="text-emerald-400 font-bold">{pkt.device_id}</span> ({pkt.industry.toUpperCase()}) | <span className="text-amber-300">{pkt.location.speed_kmh} km/h</span> | Temp: {pkt.sensors.temp_celsius}°C
                            </div>
                            <div className="text-[8px] text-slate-500 flex justify-between">
                              <span>Lat: {pkt.location.lat.toFixed(5)}, Lng: {pkt.location.lng.toFixed(5)}</span>
                              <span className="text-purple-300">{pkt.assigned_route_name}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Dynamic Slider for Frequency in Oscilloscope Mode */}
            {mode === 'oscilloscope' && (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-300">{freqRange.label}</span>
                  <span className={`font-bold ${waveType === 'ecg' ? 'text-rose-400' : waveType === 'emg' ? 'text-blue-400' : 'text-emerald-400'}`}>
                    {frequency} {waveType === 'ecg' ? 'BPM' : 'Hz'}
                  </span>
                </div>
                <input
                  type="range"
                  min={freqRange.min}
                  max={freqRange.max}
                  step={freqRange.step}
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
                <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                  {waveType === 'ecg' ? (
                    <>
                      <span>40 BPM (Bajo)</span>
                      <span>75 BPM (Normal)</span>
                      <span>180 BPM (Alto)</span>
                    </>
                  ) : waveType === 'emg' ? (
                    <>
                      <span>5 Hz (Espasmo)</span>
                      <span>15 Hz (Tono)</span>
                      <span>50 Hz (Fatiga)</span>
                    </>
                  ) : (
                    <>
                      <span>100 Hz (Graves)</span>
                      <span>A440 Standard</span>
                      <span>1.2 kHz (Medio-Agudo)</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Amplitude Slider / Ambient Temp Slider */}
            {mode !== 'hydroponic' ? (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-300">{mode === 'oscilloscope' ? 'Amplitud de Entrada' : 'Escala de FFT'}</span>
                  <span className="text-emerald-400 font-bold">{(amplitude * 5).toFixed(1)} {mode === 'oscilloscope' ? 'Vpp' : 'g (RMS)'}</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={amplitude}
                  onChange={(e) => setAmplitude(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-300">Temperatura del Agua / Entorno</span>
                  <span className="text-amber-400 font-bold">{ambientTemp.toFixed(1)} °C</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="38"
                  step="0.5"
                  value={ambientTemp}
                  onChange={(e) => setAmbientTemp(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>
            )}

            {/* Noise Emulation Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-slate-300">
                  {mode === 'oscilloscope' ? 'Interferencia de Línea (EMC)' : mode === 'spectrum' ? 'Ruido Blanco de Fondo' : mode === 'hydroponic' ? 'Inestabilidad Lectura Sensor (WiFi)' : 'Interferencia Electromagnética Minera'}
                </span>
                <span className="text-emerald-400 font-bold">{(noiseLevel * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="0.4"
                step="0.02"
                value={noiseLevel}
                onChange={(e) => setNoiseLevel(Number(e.target.value))}
                className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

          </div>
        </div>

        {/* Div Inferior de las Simulaciones - Ocupa todo el ancho disponible */}
        <div className="col-span-full lg:col-span-12 w-full mt-2">
          <div className={`bg-slate-900/40 p-4 sm:p-5 rounded-xl flex flex-col sm:flex-row items-start gap-3.5 border ${mode === 'oscilloscope'
            ? 'border-emerald-900/30'
            : mode === 'spectrum'
              ? 'border-sky-900/30'
              : mode === 'hydroponic'
                ? 'border-cyan-900/30'
                : mode === 'mining_helmet'
                  ? 'border-amber-900/30'
                  : 'border-purple-900/30'
            }`}>
            <Cpu className={`w-5 h-5 shrink-0 mt-0.5 ${mode === 'oscilloscope'
              ? 'text-emerald-400'
              : mode === 'spectrum'
                ? 'text-sky-400'
                : mode === 'hydroponic'
                  ? 'text-cyan-400'
                  : mode === 'mining_helmet'
                    ? 'text-amber-400'
                    : 'text-purple-400'
              }`} />
            <div className="text-xs sm:text-sm leading-relaxed text-slate-300 flex-1">
              {mode === 'oscilloscope' ? (
                waveType === 'ecg' || waveType === 'emg' ? (
                  <>
                    <strong className="text-rose-400 block font-display mb-0.5">Acondicionamiento de Señal Biomédica</strong>
                    Las señales de ECG y EMG tienen amplitudes ínfimas (microvoltios) y alta susceptibilidad a interferencias de 50/60Hz de la red eléctrica. Rodrigo domina el diseño de amplificadores de instrumentación y filtros pasa-banda analógicos/digitales para extraer datos biométricos limpios de forma segura.
                  </>
                ) : (
                  <>
                    <strong className="text-emerald-400 block font-display mb-0.5">Control de Ruido por Software</strong>
                    Este osciloscopio simula el ruido electromagnético que se experimenta en minería o industria. En firmware C++, Rodrigo implementa algoritmos de filtrado Butterworth e inductores shunt de precisión para estabilizar estas señales físicas.
                  </>
                )
              ) : mode === 'spectrum' ? (
                <>
                  <strong className="text-sky-400 block font-display mb-0.5">Análisis Vibracional & Mantenimiento Predictivo</strong>
                  La detección temprana de fallas en motores mediante firmas de frecuencia (FFT) es vital en la industria pesada. Al capturar vibraciones con acelerómetros industriales, Rodrigo procesa los espectros armónicos para diagnosticar problemas mecánicos antes de que ocurra una parada catastrófica.
                </>
              ) : mode === 'hydroponic' ? (
                <>
                  <strong className="text-cyan-400 block font-display mb-0.5">Automatización de Cultivo Hidropónico IoT</strong>
                  El control en lazo cerrado de sistemas hidropónicos requiere precisión crítica en el pH (absorción de nutrientes) y la conductividad eléctrica (EC). Rodrigo integra microcontroladores ESP32 con protocolos MQTT/HTTP y relés de conmutación para monitoreo inalámbrico de variables y dosificación química autónoma.
                </>
              ) : mode === 'mining_helmet' ? (
                <>
                  <strong className="text-amber-400 block font-display mb-0.5">Sistemas Vestibles de Seguridad Industrial & Minería IoT</strong>
                  El monitoreo integral en cascos mineros herméticos requiere fusionar datos biológicos (ECG, SpO2) y ambientales (gases CO2, ruido, humedad, temperatura, presión diferencial). Rodrigo programa algoritmos de estimación de estado, control predictivo para el extractor HEPA de presión positiva, y transmisiones de datos de baja potencia (LoRaWAN) para salvaguardar vidas en entornos subterráneos hostiles.
                </>
              ) : (
                <>
                  <strong className="text-purple-400 block font-display mb-0.5">Rastreos GPS Telemetría de Flota & Drones Autónomos IoT</strong>
                  Gestión integral en tiempo real de flotas de camiones de acarreo pesados, palas de extracción y drones de inspección térmica/topográfica. Monitorea ubicación en coordenadas GPS, consumo de combustible, nivel de batería, temperatura de motor, humedad ambiental, vibración de chasis y geocercas activas mediante comunicación inalámbrica LoRaWAN Mesh / Satelital.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
