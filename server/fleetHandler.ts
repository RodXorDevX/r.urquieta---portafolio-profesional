/**
 * Lógica de GET /api/fleet: posiciones de la flota en este instante y, como máximo una vez
 * cada 11 s (candado compartido), el envío de una unidad a GeoLinker por turnos.
 * Si Redis falla, la respuesta sigue siendo 200 con posiciones (y storeError: true).
 */
import { getFleetState } from '../src/fleet/sim.js';
import type { FleetApiResponse, FleetUnitSnapshot, GeolinkerSendResult } from '../src/fleet/types.js';
import { buildGeolinkerPayload, santiagoDateKey, sendToGeolinker } from './geolinker.js';
import type { GeolinkerStatusSnapshot, InstanceCache } from './instanceCache.js';
import type { FleetStore } from './store.js';

const LOCK_KEY = 'geolinker:lock';
const ROUND_ROBIN_KEY = 'geolinker:rr';
const LAST_KEY = 'geolinker:last';
const RECENT_KEY = 'geolinker:recent';
/** 11 s y no 10: el POST sale unos cientos de ms después de tomar el candado. */
const LOCK_TTL_SEC = 11;
/** Tras encontrar el candado ocupado, esta instancia no lo reintenta durante este tiempo. */
const LOCK_RETRY_AFTER_MS = 2000;
const COUNT_TTL_SEC = 48 * 60 * 60;
const RECENT_MAX = 20;

export interface FleetHandlerDeps {
  store: FleetStore;
  apiKey?: string;
  dailyCap: number;
  now: () => number;
  send?: typeof sendToGeolinker;
  /** false: no se envía a GeoLinker (p. ej. producción sin Redis). Por defecto true. */
  sendingEnabled?: boolean;
  /** Caché del proceso para ahorrar comandos a Redis. Opcional. */
  cache?: InstanceCache;
}

const countKey = (dayKey: string) => `geolinker:count:${dayKey}`;

async function readStatus(store: FleetStore, dayKey: string): Promise<GeolinkerStatusSnapshot> {
  const [sentToday, last, recent] = await Promise.all([
    store.get<number>(countKey(dayKey)),
    store.get<GeolinkerSendResult>(LAST_KEY),
    store.getRecent<GeolinkerSendResult>(RECENT_KEY),
  ]);
  return { sentToday: sentToday ?? 0, last, recent, dayKey };
}

export async function handleFleetRequest(deps: FleetHandlerDeps): Promise<Response> {
  const { store, apiKey, dailyCap, now, cache } = deps;
  const send = deps.send ?? sendToGeolinker;
  const sendingEnabled = deps.sendingEnabled ?? true;
  const started = now();
  const dayKey = santiagoDateKey(started);

  let storeError = false;
  let status: GeolinkerStatusSnapshot = { sentToday: 0, last: null, recent: [], dayKey };

  try {
    const cached = cache?.getStatus(started, dayKey);
    status = cached ?? (await readStatus(store, dayKey));
    if (!cached) cache?.setStatus(started, status);

    const eligible = Boolean(apiKey) && sendingEnabled && status.sentToday < dailyCap && !cache?.lockBusy(started);
    if (eligible) {
      if (await store.tryLock(LOCK_KEY, LOCK_TTL_SEC)) {
        cache?.markLockBusyUntil(started + LOCK_TTL_SEC * 1000);
        // Se cuenta antes de enviar: aunque algo falle después, el intento ya consumió cuota.
        const sentToday = await store.incr(countKey(dayKey), COUNT_TTL_SEC);
        const turn = (await store.incr(ROUND_ROBIN_KEY)) - 1;
        const sendTime = now();
        const units = getFleetState(sendTime);
        const unit = units[turn % units.length];
        let result: GeolinkerSendResult;
        try {
          result = await send(buildGeolinkerPayload(unit, sendTime), apiKey!);
        } catch {
          result = { at: sendTime, deviceId: unit.id, httpStatus: null, ok: false, error: 'Error interno al enviar', latencyMs: now() - sendTime };
        }
        status = { sentToday, last: result, recent: [result, ...status.recent].slice(0, RECENT_MAX), dayKey };
        cache?.setStatus(now(), status);
        await store.set(LAST_KEY, result);
        await store.pushRecent(RECENT_KEY, result, RECENT_MAX);
      } else {
        cache?.markLockBusyUntil(started + LOCK_RETRY_AFTER_MS);
      }
    }
  } catch {
    storeError = true;
  }

  // La hora se marca al responder (después del envío) para que el desfase de reloj del cliente sea exacto.
  const serverTime = now();
  const body: FleetApiResponse = {
    serverTime,
    units: getFleetState(serverTime).map(toSnapshot),
    geolinker: {
      configured: Boolean(apiKey),
      last: status.last,
      recent: status.recent,
      sentToday: status.sentToday,
      dailyCap,
      store: store.kind,
      storeError,
      sendingEnabled,
    },
  };

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function toSnapshot({ route: _route, ...snapshot }: ReturnType<typeof getFleetState>[number]): FleetUnitSnapshot {
  return snapshot;
}
