import { describe, expect, it, vi } from 'vitest';
import { handleFleetRequest, type FleetHandlerDeps } from '../../server/fleetHandler';
import { createMemoryStore, type FleetStore } from '../../server/store';
import { createInstanceCache } from '../../server/instanceCache';
import { santiagoDateKey } from '../../server/geolinker';
import type { FleetApiResponse, GeolinkerSendResult } from '../../src/fleet/types';
import type { GeolinkerPayload } from '../../server/geolinker';

const T = Date.UTC(2026, 11, 12, 15, 0, 0);

function setup(overrides: Partial<FleetHandlerDeps> = {}) {
  let now = T;
  const clock = () => now;
  const send = vi.fn(async (payload: GeolinkerPayload): Promise<GeolinkerSendResult> => ({
    at: now, deviceId: payload.device_id, httpStatus: 201, ok: true, latencyMs: 120,
  }));
  const deps: FleetHandlerDeps = {
    store: createMemoryStore(clock),
    apiKey: 'SECRET-KEY',
    dailyCap: 2000,
    now: clock,
    send,
    ...overrides,
  };
  const call = async () => (await handleFleetRequest(deps).then(r => r.json())) as FleetApiResponse;
  return { deps, send, call, advance: (ms: number) => { now += ms; } };
}

describe('handleFleetRequest', () => {
  it('responde 200 JSON sin caché con 8 unidades sin route', async () => {
    const { deps } = setup();
    const res = await handleFleetRequest(deps);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const body = (await res.json()) as FleetApiResponse;
    expect(body.serverTime).toBe(T);
    expect(body.units).toHaveLength(8);
    for (const u of body.units) expect(u).not.toHaveProperty('route');
  });

  it('dos solicitudes en 10 s → 1 envío', async () => {
    const { send, call, advance } = setup();
    await call();
    advance(5_000);
    await call();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('pasados 10 s envía la siguiente unidad en turno', async () => {
    const { send, call, advance } = setup();
    await call();
    advance(11_000);
    const body = await call();
    expect(send.mock.calls.map(c => c[0].device_id)).toEqual(['TRK-F01', 'TRK-F02']);
    expect(body.geolinker.last?.deviceId).toBe('TRK-F02');
    expect(body.geolinker.sentToday).toBe(2);
  });

  it('respeta el tope diario', async () => {
    const { send, call, advance } = setup({ dailyCap: 1 });
    await call();
    advance(11_000);
    const body = await call();
    expect(send).toHaveBeenCalledTimes(1);
    expect(body.geolinker).toMatchObject({ sentToday: 1, dailyCap: 1 });
  });

  it('sin apiKey: configured false, no envía ni toma el candado', async () => {
    const { deps, send, call } = setup({ apiKey: undefined });
    const body = await call();
    expect(body.geolinker.configured).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(await deps.store.tryLock('geolinker:lock', 10)).toBe(true);
  });

  it('envío fallido igual responde 200 con posiciones y last.ok false', async () => {
    const send = vi.fn(async (p: GeolinkerPayload): Promise<GeolinkerSendResult> => ({
      at: T, deviceId: p.device_id, httpStatus: null, ok: false, error: 'Tiempo de espera agotado', latencyMs: 8000,
    }));
    const { deps } = setup({ send });
    const res = await handleFleetRequest(deps);
    expect(res.status).toBe(200);
    const body = (await res.json()) as FleetApiResponse;
    expect(body.units).toHaveLength(8);
    expect(body.geolinker.last).toMatchObject({ ok: false, error: 'Tiempo de espera agotado' });
    expect(body.geolinker.sentToday).toBe(1);
  });

  it('un send que lanza no rompe la respuesta', async () => {
    const send = vi.fn(async () => { throw new Error('boom SECRET-KEY'); });
    const { deps } = setup({ send });
    const res = await handleFleetRequest(deps);
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain('SECRET-KEY');
  });

  it('recent guarda máximo 20, el más reciente primero', async () => {
    const { call, advance } = setup();
    let body!: FleetApiResponse;
    for (let i = 0; i < 25; i++) { body = await call(); advance(11_000); }
    expect(body.geolinker.recent).toHaveLength(20);
    expect(body.geolinker.recent[0]).toEqual(body.geolinker.last);
  });

  it('la respuesta nunca contiene la clave', async () => {
    const { deps } = setup();
    expect(await (await handleFleetRequest(deps)).text()).not.toContain('SECRET-KEY');
  });

  it('el contador diario se reinicia con el día de Chile', async () => {
    const start = Date.UTC(2026, 11, 13, 2, 59, 55); // 23:59:55 en Chile
    let now = start;
    const send = vi.fn(async (p: GeolinkerPayload): Promise<GeolinkerSendResult> => ({ at: now, deviceId: p.device_id, httpStatus: 200, ok: true, latencyMs: 1 }));
    const deps: FleetHandlerDeps = { store: createMemoryStore(() => now), apiKey: 'K', dailyCap: 1, now: () => now, send };
    await handleFleetRequest(deps);
    now += 11_000; // 00:00:06 del día siguiente en Chile
    const body = (await (await handleFleetRequest(deps)).json()) as FleetApiResponse;
    expect(send).toHaveBeenCalledTimes(2);
    expect(body.geolinker.sentToday).toBe(1);
  });
});

function throwingStore(): FleetStore {
  const fail = async () => { throw new Error('Upstash caído'); };
  return { kind: 'redis', tryLock: fail, incr: fail, get: fail, set: fail, pushRecent: fail, getRecent: fail } as FleetStore;
}

function countingStore(clock: () => number) {
  const inner = createMemoryStore(clock);
  let calls = 0;
  const wrap = <K extends keyof FleetStore>(k: K) => (async (...args: unknown[]) => { calls++; return (inner[k] as (...a: unknown[]) => unknown)(...args); }) as FleetStore[K];
  const store: FleetStore = {
    kind: 'redis',
    tryLock: wrap('tryLock'), incr: wrap('incr'), get: wrap('get'), set: wrap('set'), pushRecent: wrap('pushRecent'), getRecent: wrap('getRecent'),
  };
  return { store, calls: () => calls };
}

describe('handleFleetRequest — resiliencia (revisión final)', () => {
  it('si Redis falla responde 200 con posiciones y storeError, sin enviar', async () => {
    const { deps, send } = setup({ store: throwingStore() });
    const res = await handleFleetRequest(deps);
    expect(res.status).toBe(200);
    const body = (await res.json()) as FleetApiResponse;
    expect(body.units).toHaveLength(8);
    expect(body.geolinker.storeError).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it('cuenta el envío antes de enviar: si guardar el resultado falla, la cuota igual se descuenta', async () => {
    const { deps, call } = setup();
    const inner = deps.store;
    deps.store = { ...inner, kind: inner.kind, set: async () => { throw new Error('set falló'); } } as FleetStore;
    await call();
    expect(await inner.get<number>(`geolinker:count:${santiagoDateKey(T)}`)).toBe(1);
  });

  it('el candado dura 11 s: a los 10,5 s no hay segundo envío', async () => {
    const { send, call, advance } = setup();
    await call();
    advance(10_500);
    await call();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('serverTime se marca al responder, después del envío', async () => {
    const { deps, advance } = setup();
    deps.send = vi.fn(async (p: GeolinkerPayload): Promise<GeolinkerSendResult> => {
      advance(4000);
      return { at: T, deviceId: p.device_id, httpStatus: 200, ok: true, latencyMs: 4000 };
    });
    const body = (await (await handleFleetRequest(deps)).json()) as FleetApiResponse;
    expect(body.serverTime).toBe(T + 4000);
  });

  it('con sendingEnabled false no envía y lo informa', async () => {
    const { deps, send } = setup({ sendingEnabled: false });
    const body = (await (await handleFleetRequest(deps)).json()) as FleetApiResponse;
    expect(send).not.toHaveBeenCalled();
    expect(body.geolinker.sendingEnabled).toBe(false);
  });

  it('informa el tipo de store', async () => {
    const { deps } = setup();
    const body = (await (await handleFleetRequest(deps)).json()) as FleetApiResponse;
    expect(body.geolinker.store).toBe('memory');
  });

  it('con caché de instancia, una segunda consulta a los 2 s no toca Redis', async () => {
    let now = T;
    const counting = countingStore(() => now);
    const { deps } = setup({ store: counting.store, cache: createInstanceCache(), now: () => now });
    await handleFleetRequest(deps);
    const before = counting.calls();
    now += 2000;
    await handleFleetRequest(deps);
    expect(counting.calls()).toBe(before);
  });

  it('con caché, tras un candado ocupado no reintenta tryLock durante 2 s', async () => {
    let now = T;
    const counting = countingStore(() => now);
    await counting.store.tryLock('geolinker:lock', 11); // otra instancia tiene el candado
    const { deps, send } = setup({ store: counting.store, cache: createInstanceCache(), now: () => now });
    await handleFleetRequest(deps);
    const before = counting.calls();
    now += 1000;
    await handleFleetRequest(deps);
    expect(counting.calls()).toBe(before);
    expect(send).not.toHaveBeenCalled();
  });
});
