/**
 * GET /api/fleet — Función de Vercel (runtime Node, handler Web estándar).
 * Devuelve la flota simulada en este instante y reenvía, como máximo cada 10 s,
 * una unidad a CircuitDigest GeoLinker. La clave vive solo en GEOLINKER_API_KEY.
 */
import { handleFleetRequest } from '../server/fleetHandler.js';
import { createStore } from '../server/store.js';

const DEFAULT_DAILY_CAP = 2000;

function parseDailyCap(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DAILY_CAP;
}

export async function GET(_request: Request): Promise<Response> {
  return handleFleetRequest({
    store: createStore(process.env),
    apiKey: process.env.GEOLINKER_API_KEY || undefined,
    dailyCap: parseDailyCap(process.env.GEOLINKER_DAILY_CAP),
    now: Date.now,
  });
}
