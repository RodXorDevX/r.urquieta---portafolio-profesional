import { describe, expect, it } from 'vitest';
import { BASE_FLEET } from '../../src/fleet/baseFleet';
import { getUnitColor } from '../../src/fleet/unitColors';

describe('BASE_FLEET', () => {
  it('define las 8 unidades en orden fijo', () => {
    expect(BASE_FLEET.map(u => u.id)).toEqual([
      'TRK-F01', 'TRK-F02', 'DRN-F201', 'ESC-F05', 'DRN-M301', 'DRN-M302', 'TRK-M101', 'TRK-M102',
    ]);
  });

  it('ninguna coordenada base es 0,0', () => {
    for (const u of BASE_FLEET) for (const w of u.route) expect(w.lat === 0 && w.lng === 0).toBe(false);
  });

  it('getUnitColor usa el color propio de la unidad', () => {
    expect(getUnitColor(BASE_FLEET[0])).toBe('#10b981');
  });
});
