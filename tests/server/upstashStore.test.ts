import { describe, expect, it } from 'vitest';
import type { Redis } from '@upstash/redis';
import { createUpstashStore } from '../../server/store';

/** Redis falso que registra los comandos enviados en transacciones (multi/exec). */
function fakeRedis() {
  const commands: unknown[][] = [];
  let counter = 0;
  const tx = {
    queued: [] as unknown[][],
    incr(key: string) { this.queued.push(['incr', key]); return this; },
    expire(...args: unknown[]) { this.queued.push(['expire', ...args]); return this; },
    async exec() {
      commands.push(...this.queued);
      const out = this.queued.map(c => (c[0] === 'incr' ? ++counter : 1));
      this.queued = [];
      return out;
    },
  };
  const redis = {
    multi: () => tx,
    incr: async (key: string) => { commands.push(['incr', key]); return ++counter; },
    expire: async (...args: unknown[]) => { commands.push(['expire', ...args]); return 1; },
  };
  return { redis: redis as unknown as Redis, commands };
}

describe('createUpstashStore.incr', () => {
  it('con TTL: INCR y EXPIRE NX en una sola transacción, en cada llamada', async () => {
    const { redis, commands } = fakeRedis();
    const store = createUpstashStore(redis);
    expect(await store.incr('c', 100)).toBe(1);
    expect(await store.incr('c', 100)).toBe(2);
    // EXPIRE NX en cada incremento: si un EXPIRE anterior falló, el siguiente lo repara.
    expect(commands).toEqual([['incr', 'c'], ['expire', 'c', 100, 'NX'], ['incr', 'c'], ['expire', 'c', 100, 'NX']]);
  });

  it('sin TTL: solo INCR', async () => {
    const { redis, commands } = fakeRedis();
    await createUpstashStore(redis).incr('rr');
    expect(commands).toEqual([['incr', 'rr']]);
  });
});
