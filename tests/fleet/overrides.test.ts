import { describe, expect, it } from 'vitest';
import { OVERRIDE_TTL_MS, applyOverrides, type LocalOverride } from '../../src/fleet/overrides';
import { getFleetState } from '../../src/fleet/sim';

const T = Date.UTC(2026, 11, 12, 15, 0, 0);
const units = getFleetState(T);
const alert: LocalOverride = {
  unitId: 'TRK-F02',
  patch: { temperature: 108.5, alert: 'SOBRECALENTAMIENTO MOTOR CRÍTICO', status: 'mantenimiento' },
  expiresAt: T + OVERRIDE_TTL_MS,
};

describe('applyOverrides', () => {
  it('dura 30 s', () => expect(OVERRIDE_TTL_MS).toBe(30_000));

  it('aplica un override vigente', () => {
    const out = applyOverrides(units, [alert], T + 1000);
    expect(out[1]).toMatchObject({ id: 'TRK-F02', temperature: 108.5, status: 'mantenimiento' });
  });

  it('ignora un override vencido', () => {
    const out = applyOverrides(units, [alert], T + OVERRIDE_TTL_MS);
    expect(out[1]).toEqual(units[1]);
  });

  it('no toca las demás unidades', () => {
    const out = applyOverrides(units, [alert], T);
    out.forEach((u, i) => { if (i !== 1) expect(u).toBe(units[i]); });
  });

  it('conserva la posición calculada (el override no congela el movimiento)', () => {
    const out = applyOverrides(units, [{ unitId: 'TRK-F02', patch: { fuel: 100 }, expiresAt: T + 5000 }], T);
    expect([out[1].lat, out[1].lng]).toEqual([units[1].lat, units[1].lng]);
  });
});
