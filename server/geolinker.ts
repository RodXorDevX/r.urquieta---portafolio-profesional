/**
 * Cliente de servidor para CircuitDigest GeoLinker.
 * Solo se usa desde funciones del servidor: la API rechaza llamadas desde navegadores (CORS)
 * y la clave nunca debe llegar al cliente.
 */
import type { FleetUnit, GeolinkerSendResult } from '../src/fleet/types.js';

export const GEOLINKER_URL = 'https://www.circuitdigest.cloud/api/v1/geolinker';
const TIME_ZONE = 'America/Santiago';
const DEFAULT_TIMEOUT_MS = 8000;

export interface GeolinkerPayload {
  device_id: string;
  timestamp: [string];
  lat: [number];
  long: [number];
  battery: [number];
  payload: [{ speed_kmh: number; temp_c: number; humidity: number; vibration: number; altitude_m: number }];
}

const santiagoFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** `YYYY-MM-DD HH:MM:SS` en hora de Chile. */
export function formatSantiagoTimestamp(ms: number): string {
  return santiagoFormatter.format(new Date(ms));
}

/** `YYYY-MM-DD` en hora de Chile (para el contador diario). */
export function santiagoDateKey(ms: number): string {
  return formatSantiagoTimestamp(ms).slice(0, 10);
}

export function buildGeolinkerPayload(unit: FleetUnit, nowMs: number): GeolinkerPayload {
  const level = unit.type === 'drone' ? unit.battery : unit.fuel;
  return {
    device_id: unit.id,
    timestamp: [formatSantiagoTimestamp(nowMs)],
    lat: [unit.lat],
    long: [unit.lng],
    battery: [Math.round(Math.min(100, Math.max(0, level)))],
    payload: [
      {
        speed_kmh: unit.speed,
        temp_c: unit.temperature,
        humidity: unit.humidity,
        vibration: unit.vibration,
        altitude_m: unit.altitude,
      },
    ],
  };
}

interface SendOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: () => number;
}

/** Envía un punto a GeoLinker. Nunca lanza: los errores vuelven en el resultado, sin la clave. */
export async function sendToGeolinker(
  payload: GeolinkerPayload,
  apiKey: string,
  opts: SendOptions = {},
): Promise<GeolinkerSendResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const now = opts.now ?? Date.now;
  const started = now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const base = { at: started, deviceId: payload.device_id };

  try {
    const res = await fetchImpl(GEOLINKER_URL, {
      method: 'POST',
      headers: { Authorization: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const latencyMs = now() - started;
    const ok = res.status === 200 || res.status === 201;
    return {
      ...base,
      httpStatus: res.status,
      ok,
      latencyMs,
      ...(ok ? {} : { error: describeHttpError(res.status) }),
    };
  } catch (err) {
    const aborted = controller.signal.aborted || (err instanceof Error && err.name === 'AbortError');
    return {
      ...base,
      httpStatus: null,
      ok: false,
      latencyMs: now() - started,
      error: aborted ? 'Tiempo de espera agotado' : 'Error de red al contactar GeoLinker',
    };
  } finally {
    clearTimeout(timer);
  }
}

function describeHttpError(status: number): string {
  if (status === 400) return 'Payload rechazado (400)';
  if (status === 401) return 'Clave inválida o ausente (401)';
  if (status === 429) return 'Límite de frecuencia excedido (429)';
  if (status >= 500) return `Error del servidor GeoLinker (${status})`;
  return `Respuesta inesperada (${status})`;
}
