/** Arma las dependencias de /api/fleet desde las variables de entorno. */
import type { FleetHandlerDeps } from './fleetHandler.js';
import { createInstanceCache, type InstanceCache } from './instanceCache.js';
import { createStore } from './store.js';

const DEFAULT_DAILY_CAP = 2000;
let processCache: InstanceCache | null = null;

function parseDailyCap(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DAILY_CAP;
}

export function depsFromEnv(env: Record<string, string | undefined>, now: () => number = Date.now): FleetHandlerDeps {
  const store = createStore(env);
  processCache ??= createInstanceCache();
  return {
    store,
    apiKey: env.GEOLINKER_API_KEY?.trim() || undefined,
    dailyCap: parseDailyCap(env.GEOLINKER_DAILY_CAP),
    now,
    // En producción, sin Redis cada instancia tendría su propio candado: se pausan los envíos.
    sendingEnabled: store.kind === 'redis' || env.VERCEL_ENV !== 'production',
    cache: processCache,
  };
}
