import { describe, expect, it, vi } from 'vitest';
import { handleFleetRequest, type FleetHandlerDeps } from '../../server/fleetHandler';
import { createMemoryStore } from '../../server/store';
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
    advance(10_000);
    const body = await call();
    expect(send.mock.calls.map(c => c[0].device_id)).toEqual(['TRK-F01', 'TRK-F02']);
    expect(body.geolinker.last?.deviceId).toBe('TRK-F02');
    expect(body.geolinker.sentToday).toBe(2);
  });

  it('respeta el tope diario', async () => {
    const { send, call, advance } = setup({ dailyCap: 1 });
    await call();
    advance(10_000);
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
    for (let i = 0; i < 25; i++) { body = await call(); advance(10_000); }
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
    now += 10_000; // 00:00:05 del día siguiente en Chile
    const body = (await (await handleFleetRequest(deps)).json()) as FleetApiResponse;
    expect(send).toHaveBeenCalledTimes(2);
    expect(body.geolinker.sentToday).toBe(1);
  });
});
