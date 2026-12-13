import { describe, expect, it } from 'vitest';
import { GEOLINKER_PUBLIC_ENDPOINT, describeSendResult, formatAgo } from '../../src/fleet/geolinkerStatus';
import { GEOLINKER_URL } from '../../server/geolinker';

describe('geolinkerStatus', () => {
  it('muestra el mismo endpoint que usa el servidor', () => expect(GEOLINKER_PUBLIC_ENDPOINT).toBe(GEOLINKER_URL));

  it('describe un envío exitoso con dispositivo y código', () => {
    expect(describeSendResult({ at: 0, deviceId: 'TRK-F02', httpStatus: 201, ok: true, latencyMs: 10 })).toBe('TRK-F02 → HTTP 201');
  });

  it('describe un error con su mensaje', () => {
    expect(describeSendResult({ at: 0, deviceId: 'DRN-M301', httpStatus: null, ok: false, error: 'Tiempo de espera agotado', latencyMs: 8000 }))
      .toBe('DRN-M301 → Tiempo de espera agotado');
  });

  it('formatea antigüedad en segundos y minutos', () => {
    expect(formatAgo(1000, 5000)).toBe('hace 4 s');
    expect(formatAgo(0, 125_000)).toBe('hace 2 min');
    expect(formatAgo(5000, 1000)).toBe('hace 0 s');
  });
});
