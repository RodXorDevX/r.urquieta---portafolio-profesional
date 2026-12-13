/**
 * Memoria de la instancia (proceso) de la función. Ahorra comandos a Redis cuando llegan
 * muchas consultas seguidas: el estado de GeoLinker se reutiliza unos segundos y no se
 * reintenta el candado mientras se sabe que está tomado.
 */
import type { GeolinkerSendResult } from '../src/fleet/types.js';

export interface GeolinkerStatusSnapshot {
  last: GeolinkerSendResult | null;
  recent: GeolinkerSendResult[];
  sentToday: number;
  dayKey: string;
}

export interface InstanceCache {
  getStatus(nowMs: number, dayKey: string): GeolinkerStatusSnapshot | null;
  setStatus(nowMs: number, status: GeolinkerStatusSnapshot): void;
  /** true si esta instancia sabe que el candado sigue tomado. */
  lockBusy(nowMs: number): boolean;
  markLockBusyUntil(untilMs: number): void;
}

export const STATUS_TTL_MS = 4000;

export function createInstanceCache(): InstanceCache {
  let status: { value: GeolinkerStatusSnapshot; at: number } | null = null;
  let lockBusyUntil = 0;
  return {
    getStatus(nowMs, dayKey) {
      if (!status || nowMs - status.at >= STATUS_TTL_MS || status.value.dayKey !== dayKey) return null;
      return status.value;
    },
    setStatus(nowMs, value) {
      status = { value, at: nowMs };
    },
    lockBusy(nowMs) {
      return nowMs < lockBusyUntil;
    },
    markLockBusyUntil(untilMs) {
      lockBusyUntil = Math.max(lockBusyUntil, untilMs);
    },
  };
}
