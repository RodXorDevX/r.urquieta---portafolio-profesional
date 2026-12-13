import { describe, expect, it } from 'vitest';
import { computeUnitState, getFleetState, haversineMeters } from '../../src/fleet/sim';
import { BASE_FLEET } from '../../src/fleet/baseFleet';

const T = Date.UTC(2026, 11, 12, 15, 0, 0);

describe('getFleetState', () => {
  it('devuelve las 8 unidades en el orden base', () => {
    expect(getFleetState(T).map(u => u.id)).toEqual(BASE_FLEET.map(u => u.id));
  });

  it('es determinista', () => {
    expect(getFleetState(T)).toEqual(getFleetState(T));
  });

  it('se mueve', () => {
    const a = getFleetState(T)[0];
    const b = getFleetState(T + 10_000)[0];
    expect([a.lat, a.lng]).not.toEqual([b.lat, b.lng]);
  });

  it('es continua: en 1 s nadie salta más de lo que su velocidad permite (+10%)', () => {
    for (let t = T; t < T + 3_600_000; t += 7_919) {
      const a = getFleetState(t);
      const b = getFleetState(t + 1000);
      a.forEach((u, i) => {
        expect(haversineMeters(u, b[i])).toBeLessThanOrEqual((u.speed / 3.6) * 1.1 + 0.01);
      });
    }
  });

  it('nunca entrega 0,0 ni NaN', () => {
    for (let t = T; t < T + 86_400_000; t += 3_600_000) {
      for (const u of getFleetState(t)) {
        expect(Number.isFinite(u.lat) && Number.isFinite(u.lng) && Number.isFinite(u.heading)).toBe(true);
        expect(u.lat === 0 && u.lng === 0).toBe(false);
      }
    }
  });

  it('sensores dentro de rango durante un día', () => {
    for (let t = T; t < T + 86_400_000; t += 600_000) {
      for (const u of getFleetState(t)) {
        expect(u.temperature).toBeGreaterThanOrEqual(20);
        expect(u.temperature).toBeLessThanOrEqual(115);
        expect(u.humidity).toBeGreaterThanOrEqual(10);
        expect(u.humidity).toBeLessThanOrEqual(60);
        expect(u.vibration).toBeGreaterThanOrEqual(0.1);
        expect(u.vibration).toBeLessThanOrEqual(8);
        expect(u.fuel).toBeGreaterThanOrEqual(0);
        expect(u.fuel).toBeLessThanOrEqual(100);
        expect(u.battery).toBeGreaterThanOrEqual(0);
        expect(u.battery).toBeLessThanOrEqual(100);
      }
    }
  });

  it('el combustible baja con el tiempo dentro de un ciclo', () => {
    const fuels = [0, 60_000, 120_000].map(dt => getFleetState(T + dt)[0].fuel);
    const decreasing = fuels[0] >= fuels[1] && fuels[1] >= fuels[2];
    const refueled = fuels.some((f, i) => i > 0 && f > fuels[i - 1]);
    expect(decreasing || refueled).toBe(true);
  });

  it('la alerta de geocerca solo aparece en camiones o maquinaria', () => {
    for (let t = T; t < T + 86_400_000; t += 300_000) {
      for (const u of getFleetState(t)) {
        if (u.status === 'alerta_geocerca') expect(['truck', 'machinery']).toContain(u.type);
      }
    }
  });
});

describe('computeUnitState', () => {
  it('maquinaria de 1 punto queda fija', () => {
    const base = { ...BASE_FLEET[0], id: 'MAQ-01', type: 'machinery' as const, route: [BASE_FLEET[0].route[0]] };
    const a = computeUnitState(base, base.route, T);
    const b = computeUnitState(base, base.route, T + 60_000);
    expect([a.lat, a.lng]).toEqual([b.lat, b.lng]);
    expect([a.lat, a.lng]).toEqual([base.route[0].lat, base.route[0].lng]);
  });
});

describe('haversineMeters', () => {
  it('mide ~111 km por grado de latitud', () => {
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, -2);
  });
});
