import { describe, expect, it, vi } from 'vitest';
import {
  GEOLINKER_URL,
  buildGeolinkerPayload,
  formatSantiagoTimestamp,
  santiagoDateKey,
  sendToGeolinker,
} from '../../server/geolinker';
import { getFleetState } from '../../src/fleet/sim';

const T = Date.UTC(2026, 11, 12, 15, 0, 0);
const unit = getFleetState(T)[0];
const payload = buildGeolinkerPayload(unit, T);

describe('fechas de Chile', () => {
  it('formatea hora de Chile (UTC-3 en verano)', () => {
    expect(formatSantiagoTimestamp(Date.UTC(2026, 11, 12, 15, 4, 5))).toBe('2026-12-12 12:04:05');
  });

  it('formatea hora de Chile en invierno (UTC-4)', () => {
    expect(formatSantiagoTimestamp(Date.UTC(2026, 6, 1, 15, 0, 0))).toBe('2026-07-01 11:00:00');
  });

  it('usa el día de Chile antes de la medianoche local', () => {
    expect(santiagoDateKey(Date.UTC(2026, 11, 13, 2, 0, 0))).toBe('2026-12-12');
  });
});

describe('buildGeolinkerPayload', () => {
  it('arma el payload con la forma exacta de GeoLinker', () => {
    expect(payload.device_id).toBe('TRK-F01');
    expect(payload.timestamp).toEqual(['2026-12-12 12:00:00']);
    expect(payload.lat).toEqual([unit.lat]);
    expect(payload.long).toEqual([unit.lng]);
    expect(Object.keys(payload.payload[0]).sort()).toEqual(['altitude_m', 'humidity', 'speed_kmh', 'temp_c', 'vibration']);
    expect(payload.payload[0].temp_c).toBe(unit.temperature);
  });

  it('battery es entero 0-100: combustible en camiones, batería en drones', () => {
    expect(payload.battery).toEqual([Math.round(unit.fuel)]);
    const drone = getFleetState(T).find(u => u.type === 'drone')!;
    expect(buildGeolinkerPayload(drone, T).battery).toEqual([Math.round(drone.battery)]);
  });
});

describe('sendToGeolinker', () => {
  it('hace POST con los headers exactos', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"message":"Data saved successfully"}', { status: 200 }));
    const r = await sendToGeolinker(payload, 'KEY123', { fetchImpl, now: () => T });
    expect(fetchImpl).toHaveBeenCalledWith(
      GEOLINKER_URL,
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'KEY123', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    );
    expect(r).toMatchObject({ ok: true, httpStatus: 200, deviceId: 'TRK-F01', at: T });
  });

  it('201 también es éxito', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    expect((await sendToGeolinker(payload, 'K', { fetchImpl })).ok).toBe(true);
  });

  it('401 → ok false con mensaje', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"detail":"bad key"}', { status: 401 }));
    const r = await sendToGeolinker(payload, 'K', { fetchImpl });
    expect(r.ok).toBe(false);
    expect(r.httpStatus).toBe(401);
    expect(r.error).toBeTruthy();
  });

  it('500 → ok false', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('boom', { status: 500 }));
    const r = await sendToGeolinker(payload, 'K', { fetchImpl });
    expect(r).toMatchObject({ ok: false, httpStatus: 500 });
  });

  it('timeout → httpStatus null y no lanza', async () => {
    const fetchImpl = vi.fn((_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      }),
    );
    const r = await sendToGeolinker(payload, 'K', { fetchImpl: fetchImpl as unknown as typeof fetch, timeoutMs: 50 });
    expect(r.ok).toBe(false);
    expect(r.httpStatus).toBeNull();
    expect(r.error).toMatch(/tiempo/i);
  });

  it('error de red → no filtra la clave', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('fail KEY123'));
    const r = await sendToGeolinker(payload, 'KEY123', { fetchImpl });
    expect(r.ok).toBe(false);
    expect(r.httpStatus).toBeNull();
    expect(r.error).not.toContain('KEY123');
  });
});
