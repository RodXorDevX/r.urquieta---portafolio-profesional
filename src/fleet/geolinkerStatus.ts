/** Textos del panel de estado de GeoLinker (cliente). */
import type { GeolinkerSendResult } from './types';

/** Endpoint real al que el servidor envía las posiciones (se muestra en el panel). */
export const GEOLINKER_PUBLIC_ENDPOINT = 'https://www.circuitdigest.cloud/api/v1/geolinker';

export function describeSendResult(r: GeolinkerSendResult): string {
  if (r.ok) return `${r.deviceId} → HTTP ${r.httpStatus}`;
  return `${r.deviceId} → ${r.error ?? (r.httpStatus ? `HTTP ${r.httpStatus}` : 'Error')}`;
}

export function formatAgo(atMs: number, nowMs: number): string {
  const sec = Math.max(0, Math.round((nowMs - atMs) / 1000));
  return sec < 60 ? `hace ${sec} s` : `hace ${Math.floor(sec / 60)} min`;
}
