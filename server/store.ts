/**
 * Almacenamiento compartido entre instancias de la función: candado de 10 s, turnos,
 * contador diario e historial de envíos. Upstash Redis en producción; memoria en local.
 */
import { Redis } from '@upstash/redis';

export interface FleetStore {
  readonly kind: 'redis' | 'memory';
  /** Toma el candado si está libre; expira solo a los `ttlSec` segundos. */
  tryLock(key: string, ttlSec: number): Promise<boolean>;
  /** Incrementa y devuelve el contador; si `ttlSec` viene, el contador expira tras ese tiempo. */
  incr(key: string, ttlSec?: number): Promise<number>;
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  /** Agrega al inicio de la lista y la recorta a `max` elementos. */
  pushRecent<T>(key: string, value: T, max: number): Promise<void>;
  /** Lista completa, el más reciente primero. */
  getRecent<T>(key: string): Promise<T[]>;
}

interface MemoryEntry {
  value: unknown;
  expiresAt: number | null;
}

export function createMemoryStore(now: () => number = Date.now): FleetStore {
  const data = new Map<string, MemoryEntry>();

  const read = (key: string): MemoryEntry | undefined => {
    const entry = data.get(key);
    if (entry && entry.expiresAt !== null && entry.expiresAt <= now()) {
      data.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    kind: 'memory',
    async tryLock(key, ttlSec) {
      if (read(key)) return false;
      data.set(key, { value: 1, expiresAt: now() + ttlSec * 1000 });
      return true;
    },
    async incr(key, ttlSec) {
      const entry = read(key);
      const value = ((entry?.value as number) ?? 0) + 1;
      const expiresAt = entry ? entry.expiresAt : ttlSec !== undefined ? now() + ttlSec * 1000 : null;
      data.set(key, { value, expiresAt });
      return value;
    },
    async get<T>(key: string) {
      return (read(key)?.value as T) ?? null;
    },
    async set<T>(key: string, value: T) {
      data.set(key, { value, expiresAt: null });
    },
    async pushRecent<T>(key: string, value: T, max: number) {
      const list = (read(key)?.value as T[]) ?? [];
      data.set(key, { value: [value, ...list].slice(0, max), expiresAt: null });
    },
    async getRecent<T>(key: string) {
      return [...((read(key)?.value as T[]) ?? [])];
    },
  };
}

export function createUpstashStore(redis: Redis): FleetStore {
  return {
    kind: 'redis',
    async tryLock(key, ttlSec) {
      return (await redis.set(key, 1, { nx: true, ex: ttlSec })) === 'OK';
    },
    async incr(key, ttlSec) {
      if (ttlSec === undefined) return redis.incr(key);
      // Transacción: el EXPIRE NX va en cada incremento, así un contador nunca queda sin vencimiento.
      const [value] = await redis.multi().incr(key).expire(key, ttlSec, 'NX').exec<[number, number]>();
      return value;
    },
    async get<T>(key: string) {
      return (await redis.get<T>(key)) ?? null;
    },
    async set<T>(key: string, value: T) {
      await redis.set(key, value);
    },
    async pushRecent<T>(key: string, value: T, max: number) {
      await redis.lpush(key, value);
      await redis.ltrim(key, 0, max - 1);
    },
    async getRecent<T>(key: string) {
      return await redis.lrange<T>(key, 0, -1);
    },
  };
}

let memorySingleton: FleetStore | null = null;
let upstashSingleton: { url: string; store: FleetStore } | null = null;

/** Tiempo máximo por comando a Redis: si Upstash no responde, la consulta sigue sin él. */
const REDIS_TIMEOUT_MS = 3000;

/**
 * Upstash si hay URL y TOKEN (nombres UPSTASH_REDIS_REST_* o KV_REST_API_* de la integración de
 * Vercel); si no, un store en memoria compartido por el proceso.
 */
export function createStore(env: Record<string, string | undefined>): FleetStore {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (url && token) {
    if (!upstashSingleton || upstashSingleton.url !== url) {
      const redis = new Redis({
        url,
        token,
        retry: { retries: 0 },
        signal: () => AbortSignal.timeout(REDIS_TIMEOUT_MS),
      });
      upstashSingleton = { url, store: createUpstashStore(redis) };
    }
    return upstashSingleton.store;
  }
  memorySingleton ??= createMemoryStore();
  return memorySingleton;
}
