# Flota simulada en vivo con CircuitDigest GeoLinker — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la flota GPS del portafolio se calcule en el servidor a partir de la hora (igual para todos los visitantes) y se envíe de verdad a CircuitDigest GeoLinker, mostrando el estado real del envío.

**Architecture:** Un módulo puro `src/fleet/sim.ts` calcula el estado de la flota para un instante dado, sobre rutas pre-calculadas en `src/fleet/fleetRoutes.json`. La función de Vercel `api/fleet.ts` (handler Web `GET(request): Response`) devuelve ese estado y, con un candado en Redis (Upstash, o memoria en local), envía como máximo una unidad cada 10 s a GeoLinker. El cliente consulta `/api/fleet` cada 5 s, sincroniza el reloj y anima localmente con la misma función pura.

**Tech Stack:** Vite 6, React 19, TypeScript 5.8, pnpm, Vercel Functions (runtime Node, handlers Web estándar), `@upstash/redis`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-geolinker-live-fleet-design.md`

## Global Constraints

- Endpoint: `POST https://www.circuitdigest.cloud/api/v1/geolinker`, headers `Authorization: <api_key>` (sin `Bearer`) y `Content-Type: application/json`.
- La clave se lee solo de `process.env.GEOLINKER_API_KEY` en el servidor. Nunca prefijo `VITE_`, nunca en respuestas, logs, bundle ni repo.
- Como máximo **1 llamada a GeoLinker cada 10 s** en total (candado compartido `geolinker:lock`, `NX EX 10`). Todo intento cuenta, aunque falle.
- Tope diario: `GEOLINKER_DAILY_CAP`, por defecto **2000**. Contador `geolinker:count:<YYYY-MM-DD>` (fecha de `America/Santiago`), expira en 48 h.
- Timestamp a GeoLinker: hora de `America/Santiago`, formato exacto `YYYY-MM-DD HH:MM:SS`.
- `payload` a GeoLinker con exactamente 5 claves: `speed_kmh`, `temp_c`, `humidity`, `vibration`, `altitude_m`. `battery` = batería (drones) o combustible (resto), entero 0–100.
- Turnos: `INCR geolinker:rr` mod 8 sobre las unidades en el orden de `fleetRoutes.json`. Se envían las 8 sin importar la industria que mira el visitante.
- Historial `geolinker:recent`: últimos **20** envíos. Timeout del POST: **8 s**.
- Variables Upstash: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Si faltan, se usa el store en memoria.
- `sim.ts` es puro: sin `Math.random`, sin `Date.now()` dentro, sin APIs del navegador ni de Node.
- Botones "Reabastecer ENERGÍA" / "Simular Alerta": solo vista local, duran **30 s**, etiqueta **"Solo en tu vista"**, nunca se envían.
- Texto del panel: **"Posiciones simuladas en el servidor · enviadas a CircuitDigest GeoLinker"**. Se eliminan `ONLINE - 200 OK` y `glk_live_…` fijos.
- Mapa: Leaflet por defecto; Google Maps solo si existe `VITE_GOOGLE_MAPS_API_KEY`.
- Gestor de paquetes: pnpm. Lenguaje de la UI: español.

## Review Focus

1. **Sin Redis en producción (variables faltantes)**: el sitio no debe caerse; usa el store en memoria y sigue respondiendo 200 con posiciones. Test en Task 5 (`createStore` sin variables devuelve store en memoria).
2. **GeoLinker caído o lento (timeout, 500, red)**: `/api/fleet` igual responde con posiciones en < 9 s y registra el error en `last`/`recent`. Tests en Task 4 (timeout, error de red) y Task 5 (handler responde aunque el envío falle).
3. **Clave ausente**: `geolinker.configured = false`, no se intenta ningún POST, no se consume candado ni cuota. Test en Task 5.
4. **Pestaña en segundo plano / reloj del visitante desfasado**: el cliente no consulta mientras la pestaña está oculta, y usa el desfase del servidor para que su flota coincida con la de los demás aunque su reloj esté minutos corrido. Test en Task 7 (`computeClockOffset`) .
5. **Cambio de día (medianoche de Chile)**: el contador diario se reinicia según la fecha de `America/Santiago`, no UTC. Test en Task 4 (`santiagoDateKey` con un instante UTC que en Chile aún es el día anterior).

---

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `src/fleet/types.ts` | `FleetWaypoint`, `FleetUnit`, `FleetUnitSnapshot`, `GeolinkerSendResult`, `FleetApiResponse` |
| `src/fleet/baseFleet.ts` | Definición base de las 8 unidades (movida de `INITIAL_FLEET_UNITS`) |
| `scripts/build-fleet-routes.ts` | Genera `fleetRoutes.json` vía OSRM (lógica movida de `src/services/roadRouting.ts`) |
| `src/fleet/fleetRoutes.json` | Rutas finales commiteadas |
| `src/fleet/sim.ts` | `getFleetState(nowMs)` puro |
| `src/fleet/unitColors.ts` | `getUnitColor` (movido de `SignalScope.tsx`) |
| `server/geolinker.ts` | Payload, formato de fecha, POST con timeout |
| `server/store.ts` | Interfaz `FleetStore` + implementaciones memoria y Upstash |
| `server/fleetHandler.ts` | Lógica de `/api/fleet` con dependencias inyectadas |
| `api/fleet.ts` | Wrapper Vercel: `export async function GET(request: Request)` |
| `vite.config.ts` | Middleware de desarrollo que sirve `/api/fleet` |
| `src/fleet/useLiveFleet.ts` | Hook de consulta + animación + overrides locales |
| `src/fleet/overrides.ts` | `applyOverrides` puro |
| `src/components/SignalScope.tsx` | Integración UI (modificar) |
| `src/components/LeafletFleetView.tsx` | Quitar props de clave (modificar) |
| Eliminar | `src/services/geolinkerApi.ts`, `src/services/roadRouting.ts` |

Tests en `tests/` reflejando la ruta del archivo (`tests/fleet/sim.test.ts`, `tests/server/…`).

---

### Task 1: Vitest, tipos y datos base de la flota

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`), `tsconfig.json` (`"types": ["vite/client", "node"]` si hace falta para `tests/` y `server/`)
- Create: `src/fleet/types.ts`, `src/fleet/baseFleet.ts`, `src/fleet/unitColors.ts`
- Modify: `src/components/SignalScope.tsx` (importar tipos, `INITIAL_FLEET_UNITS` y `getUnitColor` desde `src/fleet/`; borrar las definiciones locales), `src/components/LeafletFleetView.tsx` (importar desde `src/fleet/`)
- Test: `tests/fleet/baseFleet.test.ts`

**Interfaces:**
- Produces:
  - `FleetWaypoint`, `FleetUnit` (mismos campos que hoy en `SignalScope.tsx:47-81`).
  - `type FleetUnitSnapshot = Omit<FleetUnit, 'route'>`
  - `interface GeolinkerSendResult { at: number; deviceId: string; httpStatus: number | null; ok: boolean; error?: string; latencyMs: number }`
  - `interface FleetApiResponse { serverTime: number; units: FleetUnitSnapshot[]; geolinker: { configured: boolean; last: GeolinkerSendResult | null; recent: GeolinkerSendResult[]; sentToday: number; dailyCap: number } }`
  - `BASE_FLEET: FleetUnit[]` (las 8 unidades, mismo orden: TRK-F01, TRK-F02, DRN-F201, ESC-F05, DRN-M301, DRN-M302, TRK-M101, TRK-M102).
  - `getUnitColor(unit: FleetUnit | FleetUnitSnapshot): string`

- [ ] **Step 1:** `pnpm add -D vitest` y agregar el script `test`.
- [ ] **Step 2: Test que falla** — `tests/fleet/baseFleet.test.ts`:
  ```ts
  it('define las 8 unidades en orden fijo', () => {
    expect(BASE_FLEET.map(u => u.id)).toEqual(['TRK-F01','TRK-F02','DRN-F201','ESC-F05','DRN-M301','DRN-M302','TRK-M101','TRK-M102']);
  });
  it('ninguna coordenada base es 0,0', () => {
    for (const u of BASE_FLEET) for (const w of u.route) expect(w.lat === 0 && w.lng === 0).toBe(false);
  });
  ```
- [ ] **Step 3:** `pnpm test` → FAIL (módulo no existe).
- [ ] **Step 4:** Crear los tres archivos moviendo código existente sin cambiar valores; actualizar imports en `SignalScope.tsx` y `LeafletFleetView.tsx`.
- [ ] **Step 5:** `pnpm test` → PASS; `pnpm lint` → sin errores; `pnpm build` → OK.
- [ ] **Step 6:** Commit `refactor: mover modelo de flota a src/fleet y agregar vitest`.

### Task 2: Rutas pre-calculadas

**Files:**
- Create: `scripts/build-fleet-routes.ts`, `src/fleet/fleetRoutes.json`
- Modify: `package.json` (script `"fleet:routes": "tsx scripts/build-fleet-routes.ts"`, devDependency `tsx`)
- Delete: `src/services/roadRouting.ts` (su lógica OSRM + spline pasa al script)
- Modify: `src/components/SignalScope.tsx` (eliminar el `useEffect` `snapTrucksToRoads` de líneas ~664-692)
- Test: `tests/fleet/fleetRoutes.test.ts`

**Interfaces:**
- Consumes: `BASE_FLEET`, `FleetWaypoint`.
- Produces: `fleetRoutes.json` con forma `Record<string /*unit id*/, FleetWaypoint[]>`, con las 8 claves. Drones: sus waypoints base sin cambios. Unidades con ruta de 1 punto: ese punto.

- [ ] **Step 1: Test que falla**:
  ```ts
  import routes from '../../src/fleet/fleetRoutes.json';
  it('tiene ruta para las 8 unidades', () => expect(Object.keys(routes).sort()).toEqual(BASE_FLEET.map(u => u.id).sort()));
  it('camiones y escolta tienen ruta densa', () => {
    for (const u of BASE_FLEET.filter(u => u.type !== 'drone' && u.route.length > 1)) expect(routes[u.id].length).toBeGreaterThan(5);
  });
  it('sin puntos 0,0', () => { for (const pts of Object.values(routes)) for (const p of pts) expect(p.lat === 0 && p.lng === 0).toBe(false); });
  ```
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Escribir el script (reutiliza `fetchRoadRoute` y `generateRoadCurveSpline` tal como están en `roadRouting.ts`, con `fetch` de Node 20) y ejecutarlo: `pnpm fleet:routes`. Escribe el JSON con 2 espacios de indentación.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat: rutas de flota pre-calculadas con OSRM`.

### Task 3: Simulación determinista `getFleetState`

**Files:**
- Create: `src/fleet/sim.ts`
- Test: `tests/fleet/sim.test.ts`

**Interfaces:**
- Consumes: `BASE_FLEET`, `fleetRoutes.json`.
- Produces: `getFleetState(nowMs: number): FleetUnit[]` — 8 unidades en el orden de `BASE_FLEET`, con `route` = ruta de `fleetRoutes.json`, y `lat, lng, x, y, heading, speed, fuel, battery, temperature, humidity, vibration, status, alert, currentWaypointIdx, progress` calculados.

Reglas (del spec): distancia recorrida `d = nowMs/1000 · (speed km/h / 3.6) + desfase_por_unidad`; terrestres en ida y vuelta (ciclo = 2·largo); drones en bucle cerrado sobre su polígono; ruta de 1 punto = fija; largos por haversine. Sensores = valor base + suma de senos con fase por unidad (amplitudes acotadas a los rangos actuales: temp 20–115, humedad 10–60, vibración 0.1–8). Combustible/batería decrecen linealmente en el ciclo de 100 a ≥ 10 y vuelven a 100 al pasar por el inicio de la ruta. Alertas: geocerca (x 420–610, y 200–300, solo `truck`/`machinery`) → `alerta_geocerca` con texto `'¡ALERTA GEOCERCA! Zona voladura restringida'`; combustible < 15 → `'COMBUSTIBLE CRÍTICO - RETORNO A BASE'`; batería de dron < 15 → `'BATERÍA CRÍTICA (<15%) - AUTO-RETORNO'`.

- [ ] **Step 1: Tests que fallan**:
  ```ts
  const T = Date.UTC(2026, 11, 12, 15, 0, 0);
  it('es determinista', () => expect(getFleetState(T)).toEqual(getFleetState(T)));
  it('se mueve', () => { const a = getFleetState(T)[0], b = getFleetState(T + 10_000)[0]; expect([a.lat,a.lng]).not.toEqual([b.lat,b.lng]); });
  it('es continua: en 1 s nadie salta más que su velocidad permite (+10%)', () => {
    for (let t = T; t < T + 3_600_000; t += 7_919) {
      const a = getFleetState(t), b = getFleetState(t + 1000);
      a.forEach((u, i) => expect(haversineMeters(u, b[i])).toBeLessThanOrEqual((u.speed / 3.6) * 1.1 + 0.01));
    }
  });
  it('nunca entrega 0,0 ni NaN', () => { for (const u of getFleetState(T)) { expect(Number.isFinite(u.lat) && Number.isFinite(u.lng)).toBe(true); expect(u.lat === 0 && u.lng === 0).toBe(false); } });
  it('sensores dentro de rango', () => { for (let t = T; t < T + 86_400_000; t += 600_000) for (const u of getFleetState(t)) {
    expect(u.temperature).toBeGreaterThanOrEqual(20); expect(u.temperature).toBeLessThanOrEqual(115);
    expect(u.fuel).toBeGreaterThanOrEqual(0); expect(u.fuel).toBeLessThanOrEqual(100); } });
  it('maquinaria de 1 punto queda fija', () => { /* para cada unidad con route.length === 1: lat/lng iguales en T y T+60s */ });
  ```
  `haversineMeters` se exporta desde `sim.ts`.
- [ ] **Step 2:** `pnpm test tests/fleet/sim.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `getFleetState` y `haversineMeters(a: {lat:number;lng:number}, b: {lat:number;lng:number}): number`.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat: simulación determinista de la flota`.

### Task 4: Cliente GeoLinker del servidor

**Files:**
- Create: `server/geolinker.ts`
- Test: `tests/server/geolinker.test.ts`

**Interfaces:**
- Consumes: `FleetUnit`, `GeolinkerSendResult`; en los tests, `getFleetState` (Task 3) y `T = Date.UTC(2026, 11, 12, 15, 0, 0)`.
- Produces:
  - `GEOLINKER_URL = 'https://www.circuitdigest.cloud/api/v1/geolinker'`
  - `formatSantiagoTimestamp(ms: number): string` → `YYYY-MM-DD HH:MM:SS` en `America/Santiago` (sugerencia: `Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', … })`).
  - `santiagoDateKey(ms: number): string` → `YYYY-MM-DD` en `America/Santiago`.
  - `buildGeolinkerPayload(unit: FleetUnit, nowMs: number): GeolinkerPayload` con `interface GeolinkerPayload { device_id: string; timestamp: [string]; lat: [number]; long: [number]; battery: [number]; payload: [{ speed_kmh: number; temp_c: number; humidity: number; vibration: number; altitude_m: number }] }`.
  - `sendToGeolinker(payload: GeolinkerPayload, apiKey: string, opts?: { fetchImpl?: typeof fetch; timeoutMs?: number; now?: () => number }): Promise<GeolinkerSendResult>` — nunca lanza; `ok` = status 200 o 201; timeout por defecto 8000 con `AbortController`; en error de red/timeout `httpStatus: null` y `error` legible en español; `error` nunca contiene la clave.

- [ ] **Step 1: Tests que fallan**:
  ```ts
  it('formatea hora de Chile', () => expect(formatSantiagoTimestamp(Date.UTC(2026, 11, 12, 15, 4, 5))).toBe('2026-12-12 12:04:05')); // UTC-3 en verano
  it('día de Chile antes de medianoche local', () => expect(santiagoDateKey(Date.UTC(2026, 11, 13, 2, 0, 0))).toBe('2026-12-12'));
  it('payload con forma exacta', () => {
    const u = getFleetState(T)[0]; const p = buildGeolinkerPayload(u, T);
    expect(p.device_id).toBe('TRK-F01'); expect(p.lat).toEqual([u.lat]); expect(p.long).toEqual([u.lng]);
    expect(Object.keys(p.payload[0]).sort()).toEqual(['altitude_m','humidity','speed_kmh','temp_c','vibration']);
    expect(Number.isInteger(p.battery[0])).toBe(true);
  });
  it('POST con headers exactos', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"message":"Data saved successfully"}', { status: 200 }));
    const r = await sendToGeolinker(p, 'KEY123', { fetchImpl });
    expect(fetchImpl).toHaveBeenCalledWith(GEOLINKER_URL, expect.objectContaining({ method: 'POST', headers: { Authorization: 'KEY123', 'Content-Type': 'application/json' } }));
    expect(r.ok).toBe(true); expect(r.httpStatus).toBe(200);
  });
  it('401 → ok false', …);   it('500 → ok false', …);
  it('timeout → httpStatus null, no lanza', async () => { /* fetchImpl que respeta signal y nunca resuelve; timeoutMs: 50 */ });
  it('error de red → no filtra la clave', async () => { /* fetchImpl rechaza con Error('fail KEY123') → r.error no contiene 'KEY123' */ });
  ```
- [ ] **Step 2:** `pnpm test tests/server` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat: cliente de servidor para CircuitDigest GeoLinker`.

### Task 5: Store y handler de `/api/fleet`

**Files:**
- Create: `server/store.ts`, `server/fleetHandler.ts`
- Modify: `package.json` (`@upstash/redis`)
- Test: `tests/server/store.test.ts`, `tests/server/fleetHandler.test.ts`

**Interfaces:**
- Consumes: `getFleetState`, `buildGeolinkerPayload`, `sendToGeolinker`, `santiagoDateKey`, `FleetApiResponse`.
- Produces:
  ```ts
  interface FleetStore {
    tryLock(key: string, ttlSec: number): Promise<boolean>;
    incr(key: string, ttlSec?: number): Promise<number>;
    get<T>(key: string): Promise<T | null>;
    set<T>(key: string, value: T): Promise<void>;
    pushRecent<T>(key: string, value: T, max: number): Promise<void>;
    getRecent<T>(key: string): Promise<T[]>;   // más reciente primero
  }
  createMemoryStore(now?: () => number): FleetStore
  createStore(env: Record<string, string | undefined>): FleetStore   // Upstash si hay URL y TOKEN, si no memoria (singleton por proceso)
  interface FleetHandlerDeps { store: FleetStore; apiKey?: string; dailyCap: number; now: () => number; send?: typeof sendToGeolinker }
  handleFleetRequest(deps: FleetHandlerDeps): Promise<Response>
  ```
  Flujo exacto en el spec §3. `sentToday` = valor del contador tras el envío (o lectura si no se envió). Respuesta `200`, `Content-Type: application/json`, `Cache-Control: no-store`; `units` sin el campo `route`.

- [ ] **Step 1: Tests que fallan** (`fetchImpl`/`send` simulado, `createMemoryStore` con reloj controlado):
  ```ts
  it('memoria: tryLock respeta TTL', …);              // true, false, avanzar 10 s, true
  it('createStore sin variables usa memoria', …);
  it('dos solicitudes en 10 s → 1 envío', async () => { await h(); await h(); expect(send).toHaveBeenCalledTimes(1); });
  it('pasados 10 s envía la siguiente unidad en turno', …);  // deviceId 'TRK-F01' luego 'TRK-F02'
  it('respeta el tope diario', …);                    // dailyCap 1 → segundo intento tras 10 s no envía
  it('sin apiKey: configured false y no envía ni toma candado', …);
  it('envío fallido igual responde 200 con units y last.ok false', …);
  it('recent guarda máximo 20', …);
  it('la respuesta nunca contiene la clave', async () => { expect(await (await h()).text()).not.toContain('SECRET-KEY'); });
  it('units no incluye route y son 8', …);
  ```
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** `pnpm add @upstash/redis`; implementar `store.ts` (Upstash: `set(key, 1, { nx: true, ex })`, `incr` + `expire`, `lpush` + `ltrim(0, max-1)`, `lrange`) y `fleetHandler.ts`.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat: handler de /api/fleet con candado y tope diario`.

### Task 6: Función Vercel y servidor de desarrollo

**Files:**
- Create: `api/fleet.ts`
- Modify: `vite.config.ts`, `.env.example`, `README.md` (sección de variables y despliegue)

**Interfaces:**
- Consumes: `handleFleetRequest`, `createStore`.
- Produces: `GET /api/fleet` en Vercel y en `pnpm dev`.

`api/fleet.ts`: `export async function GET(_req: Request): Promise<Response>` que arma las deps desde `process.env` (`GEOLINKER_DAILY_CAP` parseado con default 2000, `now: Date.now`). En `vite.config.ts`: plugin `configureServer` que para `GET /api/fleet` hace `server.ssrLoadModule('/api/fleet.ts')`, llama `GET(new Request(...))` y copia status, headers y cuerpo a la respuesta Node; carga `.env.local` en `process.env` con `loadEnv(mode, process.cwd(), '')` sin exponerlo al cliente.

`.env.example`: `GEOLINKER_API_KEY=""`, `GEOLINKER_DAILY_CAP="2000"`, `UPSTASH_REDIS_REST_URL=""`, `UPSTASH_REDIS_REST_TOKEN=""`, `VITE_GOOGLE_MAPS_API_KEY=""`, cada una con un comentario de una línea. Quitar `VITE_GEOLINKER_API_KEY`.

- [ ] **Step 1:** Implementar los tres cambios.
- [ ] **Step 2: Verificar en local** — `pnpm dev`, luego `curl -s localhost:3000/api/fleet`.
  Expected: JSON con `serverTime`, 8 `units`, `geolinker.configured: true` y, en la primera llamada, `last.httpStatus` 200 o 201. Confirmar en el panel de CircuitDigest (Track) que aparece el dispositivo `TRK-F01`.
- [ ] **Step 3:** Segunda llamada inmediata → `last.deviceId` sigue siendo `TRK-F01` (candado activo).
- [ ] **Step 4:** `pnpm build` y `grep -r "$(sed -n 's/^GEOLINKER_API_KEY=\"\(.*\)\"/\1/p' .env.local)" dist/` → sin resultados.
- [ ] **Step 5:** Commit `feat: función /api/fleet en Vercel y en desarrollo`.

### Task 7: Hook del cliente y overrides locales

**Files:**
- Create: `src/fleet/overrides.ts`, `src/fleet/useLiveFleet.ts`
- Test: `tests/fleet/overrides.test.ts`, `tests/fleet/clock.test.ts`

**Interfaces:**
- Consumes: `getFleetState`, `FleetApiResponse`, `FleetUnit`.
- Produces:
  ```ts
  interface LocalOverride { unitId: string; patch: Partial<FleetUnit>; expiresAt: number }
  OVERRIDE_TTL_MS = 30_000
  applyOverrides(units: FleetUnit[], overrides: LocalOverride[], nowMs: number): FleetUnit[]   // ignora vencidos
  computeClockOffset(serverTime: number, requestStart: number, responseEnd: number): number   // serverTime - (requestStart+responseEnd)/2
  useLiveFleet(active: boolean): {
    units: FleetUnit[];                       // con overrides aplicados
    geolinker: FleetApiResponse['geolinker'] | null;
    connected: boolean;                       // false si la última consulta falló
    addOverride(unitId: string, patch: Partial<FleetUnit>): void;
    isOverridden(unitId: string): boolean;
  }
  ```
  `useLiveFleet`: con `active` y pestaña visible, consulta `/api/fleet` al montar y cada 5000 ms; recalcula `units = getFleetState(Date.now() + offset)` cada 1000 ms; pausa ambos con `document.hidden`; si la consulta falla mantiene el último offset y `connected = false`.

- [ ] **Step 1: Tests que fallan**:
  ```ts
  it('aplica override vigente', …);    it('ignora override vencido (> 30 s)', …);
  it('override de una unidad no toca las demás', …);
  // cliente 5 min atrasado: pidió en t=1000, recibió en t=1200 (reloj local); el servidor marcó 1100 + 300000
  it('offset con reloj local 5 min atrasado', () => expect(computeClockOffset(301_100, 1000, 1200)).toBe(300_000));
  ```
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat: hook useLiveFleet con reloj sincronizado y overrides locales`.

### Task 8: Integración en `SignalScope`, mapas y limpieza

**Files:**
- Modify: `src/components/SignalScope.tsx`, `src/components/LeafletFleetView.tsx`, `src/vite-env.d.ts`
- Delete: `src/services/geolinkerApi.ts`

Cambios:
- Reemplazar `useState(fleetUnits)` + el `useEffect` del intervalo (líneas ~1066-1212) por `const live = useLiveFleet(mode === 'fleet_gps')`; `fleetUnits = live.units`.
- Eliminar `simSpeed` y su selector "Velocidad Simulación".
- Botones "Reabastecer ENERGÍA" → `live.addOverride(id, { fuel: 100, battery: 100, alert: null, status: 'en_ruta' })`; "Simular Alerta" → `live.addOverride(id, { temperature: 108.5, alert: 'SOBRECALENTAMIENTO MOTOR CRÍTICO', status: 'mantenimiento' })`. Si `live.isOverridden(id)`, mostrar la etiqueta "Solo en tu vista".
- Panel API (líneas ~3270-3290): endpoint `https://www.circuitdigest.cloud/api/v1/geolinker`; estado según `live.geolinker.last` (`HTTP 201 · hace 4 s · TRK-F02`, o el error); `Enviados hoy: sentToday / dailyCap`; si `!configured`: "GeoLinker no configurado"; si `!live.connected`: "Sin conexión con el servidor". Texto fijo: "Posiciones simuladas en el servidor · enviadas a CircuitDigest GeoLinker". Quitar `ONLINE - 200 OK`, `glk_live_8f94a29c...`.
- Consola (líneas ~3560-3595): listar `live.geolinker.recent` (método `POST /api/v1/geolinker`, deviceId, httpStatus, latencia, hora). Quitar "Limpiar Log" y `geolinkerPackets`.
- Mapas: `GoogleMapsFleetView` solo si `import.meta.env.VITE_GOOGLE_MAPS_API_KEY` empieza con `AIza`; si no, `LeafletFleetView` directo. Eliminar el formulario de clave, `handleSaveKey`, `handleResetKey`, `localStorage`, `MapErrorBoundary.onResetKey` (el boundary cae a Leaflet), y en `LeafletFleetView` las props `apiKey`/`onResetKey` y el texto `TOKEN:`. En `vite-env.d.ts` reemplazar `VITE_GEOLINKER_API_KEY` por `VITE_GOOGLE_MAPS_API_KEY`.

- [ ] **Step 1:** Aplicar los cambios.
- [ ] **Step 2:** `pnpm lint` → sin errores; `pnpm test` → PASS; `grep -rn "geolinkerApi\|glk_live\|ONLINE - 200 OK\|simSpeed\|roadRouting" src` → sin resultados.
- [ ] **Step 3: Verificar en el navegador** (`pnpm dev`, skill browser-automation o manual): abrir modo Flota GPS; los vehículos se mueven; dos pestañas muestran la misma posición para `TRK-F01` (diferencia < 50 m); el panel muestra un código HTTP real; "Simular Alerta" muestra la alerta y "Solo en tu vista", y a los 30 s vuelve al estado normal; sin errores en consola.
- [ ] **Step 4:** Commit `feat: flota GPS en vivo conectada a GeoLinker`.

### Task 9: Documentación y verificación final

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** README: sección "Flota en vivo con GeoLinker" (cómo funciona en 4 líneas, variables de entorno, `pnpm fleet:routes`, límites 10 s / tope diario) y pasos de Vercel: conectar Upstash, agregar `GEOLINKER_API_KEY`.
- [ ] **Step 2:** `pnpm lint && pnpm test && pnpm build` → todo OK; búsqueda de la clave en `dist/` → sin resultados; búsqueda de la clave de `.env.local` con `git grep` → sin resultados.
- [ ] **Step 3:** Commit `docs: flota en vivo con GeoLinker`.
