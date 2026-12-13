/**
 * Cambios que un visitante aplica a una unidad desde los botones del panel.
 * Son solo de su vista: se superponen al estado del servidor durante 30 s y nunca se envían.
 */
import type { FleetUnit } from './types';

export const OVERRIDE_TTL_MS = 30_000;

export interface LocalOverride {
  unitId: string;
  patch: Partial<FleetUnit>;
  expiresAt: number;
}

export function applyOverrides(units: FleetUnit[], overrides: LocalOverride[], nowMs: number): FleetUnit[] {
  const active = overrides.filter(o => o.expiresAt > nowMs);
  if (active.length === 0) return units;
  return units.map(unit => {
    const own = active.filter(o => o.unitId === unit.id);
    if (own.length === 0) return unit;
    return own.reduce<FleetUnit>((acc, o) => ({ ...acc, ...o.patch, lat: acc.lat, lng: acc.lng, x: acc.x, y: acc.y }), unit);
  });
}
