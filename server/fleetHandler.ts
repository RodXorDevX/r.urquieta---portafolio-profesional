/**
 * Lógica de GET /api/fleet: posiciones de la flota en este instante y, como máximo una vez
 * cada 10 s (candado compartido), el envío de una unidad a GeoLinker por turnos.
 */
import { getFleetState } from '../src/fleet/sim.js';
import type { FleetApiResponse, FleetUnitSnapshot, GeolinkerSendResult } from '../src/fleet/types.js';
import { buildGeolinkerPayload, santiagoDateKey, sendToGeolinker } from './geolinker.js';
import type { FleetStore } from './store.js';

const LOCK_KEY = 'geolinker:lock';
const ROUND_ROBIN_KEY = 'geolinker:rr';
const LAST_KEY = 'geolinker:last';
const RECENT_KEY = 'geolinker:recent';
const LOCK_TTL_SEC = 10;
const COUNT_TTL_SEC = 48 * 60 * 60;
const RECENT_MAX = 20;

export interface FleetHandlerDeps {
  store: FleetStore;
  apiKey?: string;
  dailyCap: number;
  now: () => number;
  send?: typeof sendToGeolinker;
}

const countKey = (ms: number) => `geolinker:count:${santiagoDateKey(ms)}`;

export async function handleFleetRequest(deps: FleetHandlerDeps): Promise<Response> {
  const { store, apiKey, dailyCap, now } = deps;
  const send = deps.send ?? sendToGeolinker;
  const serverTime = now();
  const units = getFleetState(serverTime);
  const configured = Boolean(apiKey);
  const todayKey = countKey(serverTime);

  let sentToday = (await store.get<number>(todayKey)) ?? 0;

  if (apiKey && sentToday < dailyCap && (await store.tryLock(LOCK_KEY, LOCK_TTL_SEC))) {
    const turn = (await store.incr(ROUND_ROBIN_KEY)) - 1;
    const unit = units[turn % units.length];
    let result: GeolinkerSendResult;
    try {
      result = await send(buildGeolinkerPayload(unit, serverTime), apiKey);
    } catch {
      result = { at: serverTime, deviceId: unit.id, httpStatus: null, ok: false, error: 'Error interno al enviar', latencyMs: now() - serverTime };
    }
    await store.set(LAST_KEY, result);
    await store.pushRecent(RECENT_KEY, result, RECENT_MAX);
    sentToday = await store.incr(todayKey, COUNT_TTL_SEC);
  }

  const body: FleetApiResponse = {
    serverTime,
    units: units.map(toSnapshot),
    geolinker: {
      configured,
      last: await store.get<GeolinkerSendResult>(LAST_KEY),
      recent: await store.getRecent<GeolinkerSendResult>(RECENT_KEY),
      sentToday,
      dailyCap,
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
