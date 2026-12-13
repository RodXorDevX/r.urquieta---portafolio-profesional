/**
 * GET /api/fleet — Función de Vercel (runtime Node, handler Web estándar).
 * Devuelve la flota simulada en este instante y reenvía, como máximo cada 11 s,
 * una unidad a CircuitDigest GeoLinker. La clave vive solo en GEOLINKER_API_KEY.
 */
import { depsFromEnv } from '../server/config.js';
import { handleFleetRequest } from '../server/fleetHandler.js';

export async function GET(_request: Request): Promise<Response> {
  return handleFleetRequest(depsFromEnv(process.env));
}
