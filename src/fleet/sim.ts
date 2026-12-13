/**
 * Simulación determinista de la flota: el estado depende solo del instante `nowMs`.
 * Servidor y navegador llaman a la misma función, así que todos ven la misma flota.
 * Módulo puro: sin Math.random, sin Date.now, sin APIs del navegador ni de Node.
 */
import { BASE_FLEET } from './baseFleet';
import routesJson from './fleetRoutes.json';
import type { FleetUnit, FleetWaypoint } from './types';

const ROUTES = routesJson as Record<string, FleetWaypoint[]>;

const GEOFENCE = { xMin: 420, xMax: 610, yMin: 200, yMax: 300 };
const CRITICAL_LEVEL = 15;
/** Nivel mínimo de combustible/batería al final de cada ciclo (pasa bajo el umbral crítico poco antes de recargar). */
const MIN_LEVEL = 12;

interface LatLng {
  lat: number;
  lng: number;
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function bearingDeg(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return (Math.atan2(y, x) * (180 / Math.PI) + 360) % 360;
}

/** Hash estable de un texto a [0, 1): da a cada unidad su desfase y fases propias. */
function unitHash(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

/** Variación suave y determinista: suma de dos senos con fase propia de la unidad. */
function wobble(tSec: number, id: string, salt: number, amplitude: number): number {
  const p1 = unitHash(id, salt) * 2 * Math.PI;
  const p2 = unitHash(id, salt + 1) * 2 * Math.PI;
  return amplitude * (0.75 * Math.sin((2 * Math.PI * tSec) / 300 + p1) + 0.25 * Math.sin((2 * Math.PI * tSec) / 47 + p2));
}

interface PathGeometry {
  points: FleetWaypoint[];
  /** cumulative[i] = metros desde points[0] hasta points[i]. */
  cumulative: number[];
  length: number;
}

const geometryCache = new WeakMap<FleetWaypoint[], PathGeometry>();

function getGeometry(points: FleetWaypoint[]): PathGeometry {
  const cached = geometryCache.get(points);
  if (cached) return cached;
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) cumulative.push(cumulative[i - 1] + haversineMeters(points[i - 1], points[i]));
  const geometry = { points, cumulative, length: cumulative[cumulative.length - 1] };
  geometryCache.set(points, geometry);
  return geometry;
}

/** Punto a `s` metros del inicio de la polilínea: índice del tramo y fracción dentro de él. */
function locate(geometry: PathGeometry, s: number): { index: number; fraction: number } {
  const { cumulative } = geometry;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cumulative[mid] <= s) lo = mid;
    else hi = mid;
  }
  const segment = cumulative[hi] - cumulative[lo];
  return { index: lo, fraction: segment > 0 ? clamp((s - cumulative[lo]) / segment, 0, 1) : 0 };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Estado de una unidad en `nowMs`. Terrestres: ida y vuelta por la ruta. Drones: bucle cerrado.
 * Ruta de 1 punto: fija.
 */
export function computeUnitState(base: FleetUnit, route: FleetWaypoint[], nowMs: number): FleetUnit {
  const tSec = nowMs / 1000;
  const isDrone = base.type === 'drone';
  // Los drones cierran su polígono volviendo al primer punto.
  const path = isDrone && route.length > 1 ? closedLoop(route) : route;
  const geometry = getGeometry(path);
  const speedMs = base.speed / 3.6;

  let lat = route[0].lat;
  let lng = route[0].lng;
  let x = route[0].x;
  let y = route[0].y;
  let heading = base.heading;
  let currentWaypointIdx = 0;
  let progress = 0;
  let cycleFraction = 0;
  let returning = false;

  if (route.length > 1 && geometry.length > 0 && speedMs > 0) {
    const cycle = isDrone ? geometry.length : 2 * geometry.length;
    const offset = unitHash(base.id, 7) * cycle;
    const d = (((tSec * speedMs + offset) % cycle) + cycle) % cycle;
    cycleFraction = d / cycle;
    returning = !isDrone && d > geometry.length;
    const s = returning ? cycle - d : d;
    const { index, fraction } = locate(geometry, s);
    const a = path[index];
    const b = path[Math.min(index + 1, path.length - 1)];
    lat = lerp(a.lat, b.lat, fraction);
    lng = lerp(a.lng, b.lng, fraction);
    x = lerp(a.x, b.x, fraction);
    y = lerp(a.y, b.y, fraction);
    heading = Math.round(returning ? bearingDeg(b, a) : bearingDeg(a, b)) % 360;
    currentWaypointIdx = Math.min(index, route.length - 1);
    progress = fraction;
  }

  const level = 100 - (100 - MIN_LEVEL) * cycleFraction;
  const fuel = isDrone ? 100 : round1(level);
  const battery = isDrone ? round1(level) : 100;

  const temperature = round1(clamp(base.temperature + wobble(tSec, base.id, 11, 1.5), 20, 115));
  const humidity = round1(clamp(base.humidity + wobble(tSec, base.id, 23, 2), 10, 60));
  const vibration = round1(clamp(base.vibration + wobble(tSec, base.id, 37, 0.3), 0.1, 8));
  const altitude = Math.round(base.altitude + (isDrone ? wobble(tSec, base.id, 41, 8) : 0));

  let status: FleetUnit['status'] = isDrone ? base.status : returning ? 'retorno' : 'en_ruta';
  let alert: string | null = null;

  const inGeofence = x >= GEOFENCE.xMin && x <= GEOFENCE.xMax && y >= GEOFENCE.yMin && y <= GEOFENCE.yMax;
  if (inGeofence && (base.type === 'truck' || base.type === 'machinery')) {
    alert = '¡ALERTA GEOCERCA! Zona voladura restringida';
    status = 'alerta_geocerca';
  } else if (!isDrone && fuel < CRITICAL_LEVEL) {
    alert = 'COMBUSTIBLE CRÍTICO - RETORNO A BASE';
    status = 'retorno';
  } else if (isDrone && battery < CRITICAL_LEVEL) {
    alert = 'BATERÍA CRÍTICA (<15%) - AUTO-RETORNO';
    status = 'retorno';
  }

  return {
    ...base,
    route,
    lat,
    lng,
    x,
    y,
    heading,
    altitude,
    fuel,
    battery,
    temperature,
    humidity,
    vibration,
    status,
    alert,
    currentWaypointIdx,
    progress,
  };
}

const closedLoopCache = new WeakMap<FleetWaypoint[], FleetWaypoint[]>();

function closedLoop(route: FleetWaypoint[]): FleetWaypoint[] {
  let loop = closedLoopCache.get(route);
  if (!loop) {
    loop = [...route, route[0]];
    closedLoopCache.set(route, loop);
  }
  return loop;
}

/** Estado de las 8 unidades en `nowMs`, en el orden de BASE_FLEET. */
export function getFleetState(nowMs: number): FleetUnit[] {
  return BASE_FLEET.map(base => computeUnitState(base, ROUTES[base.id] ?? base.route, nowMs));
}
