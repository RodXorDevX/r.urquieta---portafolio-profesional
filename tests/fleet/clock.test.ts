import { describe, expect, it } from 'vitest';
import { computeClockOffset } from '../../src/fleet/useLiveFleet';

describe('computeClockOffset', () => {
  // cliente 5 min atrasado: pidió en t=1000, recibió en t=1200 (reloj local); el servidor marcó 1100 + 300000
  it('offset con reloj local 5 min atrasado', () => expect(computeClockOffset(301_100, 1000, 1200)).toBe(300_000));

  it('relojes iguales → 0', () => expect(computeClockOffset(1100, 1000, 1200)).toBe(0));
});
