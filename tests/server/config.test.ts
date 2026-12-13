import { describe, expect, it } from 'vitest';
import { depsFromEnv } from '../../server/config';

describe('depsFromEnv', () => {
  it('recorta espacios y saltos de línea de la clave', () => {
    expect(depsFromEnv({ GEOLINKER_API_KEY: '  abc123\n' }).apiKey).toBe('abc123');
  });

  it('clave vacía o solo espacios = sin clave', () => {
    expect(depsFromEnv({ GEOLINKER_API_KEY: '  ' }).apiKey).toBeUndefined();
  });

  it('acepta las variables KV_* de la integración Upstash de Vercel', () => {
    const deps = depsFromEnv({ KV_REST_API_URL: 'https://kv-test.upstash.io', KV_REST_API_TOKEN: 't' });
    expect(deps.store.kind).toBe('redis');
  });

  it('en producción sin Redis no envía (el candado en memoria no coordina instancias)', () => {
    expect(depsFromEnv({ VERCEL_ENV: 'production', GEOLINKER_API_KEY: 'k' }).sendingEnabled).toBe(false);
  });

  it('en desarrollo sin Redis sí envía', () => {
    expect(depsFromEnv({ GEOLINKER_API_KEY: 'k' }).sendingEnabled).toBe(true);
  });

  it('tope diario: default 2000 y valores inválidos vuelven al default', () => {
    expect(depsFromEnv({}).dailyCap).toBe(2000);
    expect(depsFromEnv({ GEOLINKER_DAILY_CAP: '50' }).dailyCap).toBe(50);
    expect(depsFromEnv({ GEOLINKER_DAILY_CAP: 'abc' }).dailyCap).toBe(2000);
  });
});
