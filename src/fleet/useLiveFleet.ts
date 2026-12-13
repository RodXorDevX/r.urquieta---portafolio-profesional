/**
 * Flota en vivo para el navegador: consulta /api/fleet cada 5 s (estado de GeoLinker y hora del
 * servidor) y anima cada 1 s con la misma simulación del servidor, corregida por el desfase de reloj.
 */
import { useCallback, useEffect, useState } from 'react';
import { OVERRIDE_TTL_MS, applyOverrides, type LocalOverride } from './overrides';
import { getFleetState } from './sim';
import type { FleetApiResponse, FleetUnit } from './types';

const POLL_MS = 5000;
const TICK_MS = 1000;
/** Una consulta que tarda más que esto se aborta (el servidor responde en < 9 s en el peor caso). */
const POLL_TIMEOUT_MS = 10_000;

/** Desfase servidor − cliente, suponiendo que el servidor marcó la hora a mitad del viaje. */
export function computeClockOffset(serverTime: number, requestStart: number, responseEnd: number): number {
  return serverTime - (requestStart + responseEnd) / 2;
}

/** Permite una sola consulta en curso: una respuesta lenta nunca se superpone con la siguiente. */
export function createPollGate() {
  let inFlight = false;
  return {
    begin(): boolean {
      if (inFlight) return false;
      inFlight = true;
      return true;
    },
    end(): void {
      inFlight = false;
    },
  };
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export interface LiveFleet {
  units: FleetUnit[];
  geolinker: FleetApiResponse['geolinker'] | null;
  connected: boolean;
  /** Hora actual según el servidor (reloj local corregido por el desfase). */
  serverNow: number;
  addOverride(unitId: string, patch: Partial<FleetUnit>): void;
  isOverridden(unitId: string): boolean;
}

export function useLiveFleet(active: boolean): LiveFleet {
  const visible = usePageVisible();
  const running = active && visible;
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [geolinker, setGeolinker] = useState<FleetApiResponse['geolinker'] | null>(null);
  const [connected, setConnected] = useState(true);
  const [overrides, setOverrides] = useState<LocalOverride[]>([]);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    const gate = createPollGate();
    let controller: AbortController | null = null;
    const poll = async () => {
      if (!gate.begin()) return;
      const requestStart = Date.now();
      // Un AbortController por consulta (sin AbortSignal.any, que Safari < 17.4 no tiene).
      const current = new AbortController();
      controller = current;
      const timeout = setTimeout(() => current.abort(), POLL_TIMEOUT_MS);
      try {
        const res = await fetch('/api/fleet', { cache: 'no-store', signal: current.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as FleetApiResponse;
        if (cancelled) return;
        setOffset(computeClockOffset(body.serverTime, requestStart, Date.now()));
        setGeolinker(body.geolinker);
        setConnected(true);
      } catch {
        if (!cancelled) setConnected(false);
      } finally {
        clearTimeout(timeout);
        gate.end();
      }
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      controller?.abort();
      clearInterval(id);
    };
  }, [running]);

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  const serverNow = now + offset;
  const units = applyOverrides(getFleetState(serverNow), overrides, now);

  const addOverride = useCallback((unitId: string, patch: Partial<FleetUnit>) => {
    const expiresAt = Date.now() + OVERRIDE_TTL_MS;
    setOverrides(prev => [...prev.filter(o => o.expiresAt > Date.now()), { unitId, patch, expiresAt }]);
  }, []);

  const isOverridden = useCallback(
    (unitId: string) => overrides.some(o => o.unitId === unitId && o.expiresAt > now),
    [overrides, now],
  );

  return { units, geolinker, connected, serverNow, addOverride, isOverridden };
}
