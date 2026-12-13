/**
 * Flota en vivo para el navegador: consulta /api/fleet cada 5 s (estado de GeoLinker y hora del
 * servidor) y anima cada 1 s con la misma simulación del servidor, corregida por el desfase de reloj.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { OVERRIDE_TTL_MS, applyOverrides, type LocalOverride } from './overrides';
import { getFleetState } from './sim';
import type { FleetApiResponse, FleetUnit } from './types';

const POLL_MS = 5000;
const TICK_MS = 1000;

/** Desfase servidor − cliente, suponiendo que el servidor marcó la hora a mitad del viaje. */
export function computeClockOffset(serverTime: number, requestStart: number, responseEnd: number): number {
  return serverTime - (requestStart + responseEnd) / 2;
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
  addOverride(unitId: string, patch: Partial<FleetUnit>): void;
  isOverridden(unitId: string): boolean;
}

export function useLiveFleet(active: boolean): LiveFleet {
  const visible = usePageVisible();
  const running = active && visible;
  const offsetRef = useRef(0);
  const [now, setNow] = useState(() => Date.now());
  const [geolinker, setGeolinker] = useState<FleetApiResponse['geolinker'] | null>(null);
  const [connected, setConnected] = useState(true);
  const [overrides, setOverrides] = useState<LocalOverride[]>([]);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    const poll = async () => {
      const requestStart = Date.now();
      try {
        const res = await fetch('/api/fleet', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = (await res.json()) as FleetApiResponse;
        if (cancelled) return;
        offsetRef.current = computeClockOffset(body.serverTime, requestStart, Date.now());
        setGeolinker(body.geolinker);
        setConnected(true);
      } catch {
        if (!cancelled) setConnected(false);
      }
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [running]);

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  const simTime = now + offsetRef.current;
  const units = applyOverrides(getFleetState(simTime), overrides, now);

  const addOverride = useCallback((unitId: string, patch: Partial<FleetUnit>) => {
    const expiresAt = Date.now() + OVERRIDE_TTL_MS;
    setOverrides(prev => [...prev.filter(o => o.expiresAt > Date.now()), { unitId, patch, expiresAt }]);
  }, []);

  const isOverridden = useCallback(
    (unitId: string) => overrides.some(o => o.unitId === unitId && o.expiresAt > now),
    [overrides, now],
  );

  return { units, geolinker, connected, addOverride, isOverridden };
}
