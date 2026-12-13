import { describe, expect, it } from 'vitest';
import { FLEET_ROUTES } from '../../src/fleet/fleetRoutes';
import { BASE_FLEET } from '../../src/fleet/baseFleet';
import type { FleetWaypoint } from '../../src/fleet/types';

const byId: Record<string, FleetWaypoint[]> = FLEET_ROUTES;

describe('FLEET_ROUTES', () => {
  it('tiene ruta para las 8 unidades', () => {
    expect(Object.keys(byId).sort()).toEqual(BASE_FLEET.map(u => u.id).sort());
  });

  it('camiones, escolta y maquinaria con ruta tienen ruta densa', () => {
    for (const u of BASE_FLEET.filter(u => u.type !== 'drone' && u.route.length > 1)) {
      expect(byId[u.id].length).toBeGreaterThan(5);
    }
  });

  it('los drones conservan sus waypoints base', () => {
    for (const u of BASE_FLEET.filter(u => u.type === 'drone')) expect(byId[u.id]).toEqual(u.route);
  });

  it('sin puntos 0,0 ni NaN', () => {
    for (const pts of Object.values(byId)) for (const p of pts) {
      expect(Number.isFinite(p.lat) && Number.isFinite(p.lng)).toBe(true);
      expect(p.lat === 0 && p.lng === 0).toBe(false);
    }
  });
});
