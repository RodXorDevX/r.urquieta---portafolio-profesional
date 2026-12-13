import { describe, expect, it } from 'vitest';
import { createMemoryStore, createStore } from '../../server/store';

describe('createMemoryStore', () => {
  it('tryLock respeta el TTL', async () => {
    let now = 1_000_000;
    const store = createMemoryStore(() => now);
    expect(await store.tryLock('l', 10)).toBe(true);
    expect(await store.tryLock('l', 10)).toBe(false);
    now += 10_000;
    expect(await store.tryLock('l', 10)).toBe(true);
  });

  it('incr cuenta y expira según TTL', async () => {
    let now = 0;
    const store = createMemoryStore(() => now);
    expect(await store.incr('c', 5)).toBe(1);
    expect(await store.incr('c', 5)).toBe(2);
    now += 5_000;
    expect(await store.get<number>('c')).toBeNull();
    expect(await store.incr('c', 5)).toBe(1);
  });

  it('set y get guardan valores', async () => {
    const store = createMemoryStore();
    await store.set('k', { a: 1 });
    expect(await store.get('k')).toEqual({ a: 1 });
    expect(await store.get('nada')).toBeNull();
  });

  it('pushRecent guarda el más reciente primero y recorta a max', async () => {
    const store = createMemoryStore();
    for (let i = 1; i <= 5; i++) await store.pushRecent('r', i, 3);
    expect(await store.getRecent<number>('r')).toEqual([5, 4, 3]);
  });
});

describe('createStore', () => {
  it('sin variables de Upstash usa un store en memoria compartido por el proceso', async () => {
    const a = createStore({});
    const b = createStore({ UPSTASH_REDIS_REST_URL: 'https://x.upstash.io' });
    expect(a).toBe(b);
    expect(await a.tryLock(`test-${Math.random()}`, 1)).toBe(true);
  });
});
