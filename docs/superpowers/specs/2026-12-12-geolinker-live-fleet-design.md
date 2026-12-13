# Flota simulada en vivo con CircuitDigest GeoLinker — Diseño

Fecha: 2026-12-12 · Estado: borrador para aprobación

## Intención

El simulador "Flota GPS" del portafolio (`src/components/SignalScope.tsx`, modo `fleet_gps`) debe mostrar
posiciones **en vivo**: todos los visitantes ven la misma flota en el mismo lugar, y esas mismas posiciones
se envían de verdad a **CircuitDigest GeoLinker** (`https://www.circuitdigest.cloud/api/v1/geolinker`),
donde Rodrigo puede verlas en su panel de CircuitDigest Cloud.

Por qué: hoy la "integración Geolinker" es una fachada (no hay ninguna llamada de red, el panel muestra
`ONLINE - 200 OK` fijo y un token inventado). El portafolio busca clientes y empleo; una integración real
con backend es una prueba concreta de competencia full-stack + IoT, y una falsa es un riesgo de credibilidad.

## Hechos sobre la API de GeoLinker (verificados 2026-12-12)

- Único endpoint documentado: `POST https://www.circuitdigest.cloud/api/v1/geolinker`.
  Headers: `Authorization: <api_key>` (sin `Bearer`), `Content-Type: application/json`.
- Cuerpo: `{"device_id": str, "timestamp": ["YYYY-MM-DD HH:MM:SS"], "lat": [float], "long": [float],
  "battery": [int 0-100] (opcional), "payload": [{clave: float, ...}] (opcional)}`. Arrays de igual largo.
  Coordenadas `0,0` se consideran fix inválido. La librería oficial limita `payload` a 5 claves.
- Respuestas: 200/201 éxito; 400 payload inválido; 401 clave inválida; 500 error del servidor.
- Límite: **una llamada cada 10 s por clave**. Cuota: **10.000 puntos** de GPS (la documentación es ambigua
  entre "almacenamiento FIFO de 10.000" y "límite de uso, luego generar otra clave").
- **No existe lectura con API key**: `GET /api/v1/geolinker/devices` responde `401 Not authenticated`
  (usa la sesión del panel). Los datos solo se ven en el panel de CircuitDigest.
- **CORS bloqueado** para orígenes ajenos (`Disallowed CORS origin`): el navegador no puede llamar a la API.
  Toda llamada debe salir de un servidor.

## Metas

1. Posiciones de la flota calculadas por el **servidor** a partir de la hora: iguales para todos los visitantes.
2. Envío real a GeoLinker desde una función de Vercel, con la clave solo en el servidor.
3. El panel del simulador muestra el **estado real** del envío (último código HTTP, hora, dispositivo enviado,
   errores) en lugar del texto fijo.
4. Movimiento fluido en el mapa aunque el servidor responda cada pocos segundos.

## No-metas

- Leer posiciones desde GeoLinker (no hay API para eso).
- Mantener el control de velocidad de simulación (`simSpeed`): con tiempo compartido deja de tener sentido.
- Enviar a GeoLinker cuando nadie está mirando (sin cron externo). Posible extensión futura.
- Tocar los otros simuladores (osciloscopio, hidropónico, casco minero).

## Anti-metas (sería un fracaso aunque "funcione")

- La clave `GEOLINKER_API_KEY` aparece en el bundle del navegador, en el repo o en respuestas de la API.
- Un visitante (o un bot) puede hacer que se envíe más de 1 llamada cada 10 s o agotar la cuota.
- El panel vuelve a mostrar estados que no corresponden a una llamada real.
- Lo que ve el visitante en el mapa no coincide con lo que se envió a GeoLinker.

## Restricciones

- Stack actual: Vite 6 + React 19 + TypeScript, pnpm, despliegue en Vercel (plan Hobby: el cron de Vercel
  corre solo una vez al día, por eso no se usa).
- Funciones de Vercel en `api/` (runtime Node) dentro del mismo repo.
- La clave vive en la variable de entorno `GEOLINKER_API_KEY` (ya en `.env.local`, ignorado por git;
  hay que agregarla en Vercel). Nunca con prefijo `VITE_`.
- Varias instancias de la función pueden correr en paralelo: la coordinación del límite de 10 s debe ser
  compartida → **Upstash Redis** (gratuito, vía Vercel Marketplace; variables `UPSTASH_REDIS_REST_URL`,
  `UPSTASH_REDIS_REST_TOKEN`, cliente `@upstash/redis`).

## Enfoques considerados

- **A. Simulación en el navegador + reenvío por función** — poco cambio, sin servicios extra. Descartado:
  cada visitante ve una flota distinta, lo enviado a GeoLinker no coincide con lo que ven otros, y varios
  visitantes chocan con el límite de 10 s.
- **B. Servidor manda en la simulación (elegido por Rodrigo)** — posición = función pura de la hora,
  compartida por servidor y cliente; la función de Vercel entrega posiciones y envía a GeoLinker con un
  candado en Redis. Costo: reescribir el movimiento y crear la cuenta de Upstash.

## Diseño

### 1. Rutas fijas (pre-calculadas)

Hoy las rutas terrestres se "pegan" a calles pidiendo OSRM en cada carga (`src/services/roadRouting.ts`).
Servidor y cliente deben usar **exactamente las mismas rutas**, así que:

- Un script `scripts/build-fleet-routes.ts` (ejecución manual, `pnpm fleet:routes`) toma las rutas base de
  las 8 unidades, pide OSRM una vez (con el mismo respaldo spline si falla) y escribe
  `src/fleet/fleetRoutes.json`, que se **commitea**.
- Se elimina la llamada a OSRM en tiempo de ejecución del componente.

### 2. Simulación determinista compartida — `src/fleet/sim.ts`

Módulo puro (sin React, sin `Math.random`, sin APIs del navegador), importable desde `api/` y desde `src/`:

- `getFleetState(nowMs: number): FleetUnit[]` — mismo tipo `FleetUnit` actual (moverlo a `src/fleet/types.ts`).
- Movimiento por **distancia recorrida**: largo de la ruta por haversine; `d = (nowMs/1000 · velocidad + desfase
  por unidad) mod ciclo`. Unidades terrestres van y vuelven por la ruta (ida y vuelta), para no saltar en
  línea recta del final al inicio. Drones recorren su polígono en bucle. Maquinaria con ruta de 1 punto: fija.
- `heading` = rumbo del tramo actual; `x/y` (vista esquemática en canvas) interpolados igual que lat/lng.
- Sensores: valores base actuales + variación suave determinista (p. ej. suma de senos con fase por unidad).
  Combustible/batería bajan a lo largo del ciclo y se recargan al pasar por la base.
- Alertas derivadas del estado: geocerca con la regla actual (caja x 420–610, y 200–300, camiones y
  maquinaria) y batería/combustible bajo umbral. Sin estado acumulado: todo se deduce de `nowMs`.

### 3. Función `GET /api/fleet` — `api/fleet.ts`

Respuesta JSON:

```ts
{
  serverTime: number;            // ms epoch, para sincronizar el reloj del cliente
  units: FleetUnit[];            // getFleetState(serverTime)
  geolinker: {
    configured: boolean;         // hay GEOLINKER_API_KEY
    last: null | { at: number; deviceId: string; httpStatus: number | null; ok: boolean; error?: string; latencyMs: number };
    recent: Array<<mismo tipo que last>>;   // últimos 20 envíos
    sentToday: number; dailyCap: number;
  }
}
```

Flujo por solicitud:
1. Calcula `units`.
2. Intenta el candado `SET geolinker:lock 1 NX EX 10` en Redis. Si no lo obtiene, no envía.
3. Si lo obtiene y `sentToday < dailyCap`: elige la siguiente unidad en turno (`INCR geolinker:rr` mod 8),
   arma el payload y hace el POST (timeout 8 s). Guarda el resultado en `geolinker:last`, lo agrega a la
   lista `geolinker:recent` (recorte a 20) e incrementa `geolinker:count:<YYYY-MM-DD>` (expira en 48 h).
4. Devuelve el JSON con `Cache-Control: no-store`. Nunca incluye la clave.

El envío se hace **antes** de responder (las funciones de Vercel pueden congelarse al responder); con el
timeout de 8 s el peor caso es una respuesta lenta cada 10 s, solo para el visitante que tomó el candado.

Payload a GeoLinker por unidad:
- `device_id`: id de la unidad (`TRK-F01`, …).
- `timestamp`: hora de Chile (`America/Santiago`) en formato `YYYY-MM-DD HH:MM:SS`.
- `lat`/`long`: posición de esa unidad en ese instante.
- `battery`: batería (drones) o combustible (resto), entero 0–100.
- `payload`: 5 claves — `speed_kmh`, `temp_c`, `humidity`, `vibration`, `altitude_m`.

Sin Redis configurado (desarrollo local): candado y contadores en memoria del proceso, con la misma interfaz.

**Tope diario**: `GEOLINKER_DAILY_CAP` (por defecto 2.000 envíos/día ≈ 5,5 h de mirada continua) para
proteger la cuota de 10.000 puntos mientras se aclara si es límite duro o FIFO.

### 4. Cliente

- Nuevo hook `useLiveFleet()` (en `src/fleet/`): mientras el modo `fleet_gps` está visible, consulta
  `/api/fleet` cada 5 s; calcula el desfase de reloj con `serverTime`; entre consultas anima llamando a
  `getFleetState(Date.now() + desfase)` con `requestAnimationFrame` o un intervalo de ~1 s (a elección del
  constructor). Pausa al ocultar la pestaña (`visibilitychange`).
- Si `/api/fleet` falla: sigue animando con el reloj local y muestra "Sin conexión con el servidor".
- `SignalScope` deja de mantener `fleetUnits` con `setInterval` + `Math.random`, deja de usar `geolinkerApi`
  (el servicio simulado se elimina) y quita el selector de velocidad.
- Botones "Reabastecer ENERGÍA" y "Simular Alerta": **solo afectan la vista de ese visitante**. Se guardan como
  una capa local `{unitId, cambios, expiraEn}` que se aplica sobre el estado del servidor durante 30 s y luego
  desaparece. Nunca se envían a `/api/fleet` ni a GeoLinker. Mientras está activa, el panel de la unidad muestra
  la etiqueta "Solo en tu vista".
- Panel "API Geolinker": endpoint real, estado real (`last`), contador `sentToday/dailyCap`, y la consola
  muestra `recent` (envíos reales) en lugar de paquetes inventados. Texto explícito: "Posiciones simuladas en
  el servidor · enviadas a CircuitDigest GeoLinker". Se eliminan `ONLINE - 200 OK` y `glk_live_…` fijos.

### 5. Mapas

La clave de GeoLinker ya no decide qué mapa se muestra. Mapa por defecto: Leaflet (sin clave). Google Maps
solo si existe `VITE_GOOGLE_MAPS_API_KEY`. Se eliminan el formulario para pegar claves, el `localStorage` de
claves y `resolveGeolinkerApiKey`.

### 6. Desarrollo local

`pnpm dev` debe servir también `/api/fleet` (p. ej. middleware de Vite que monta el handler, o
`vercel dev`; a elección del constructor, documentado en el README).

### 7. Pruebas

- Unitarias (Vitest) de `sim.ts`: determinismo (misma hora → mismo estado), continuidad (dos instantes a 1 s
  no saltan más de lo que permite la velocidad), ida y vuelta sin saltos, coordenadas nunca `0,0`.
- Unitarias del handler con `fetch` y Redis simulados: candado respetado (2 solicitudes en 10 s → 1 POST),
  tope diario, formato exacto del payload y headers, manejo de 401/500/timeout, la clave nunca en la respuesta.
- Verificación final: `pnpm build` y búsqueda de la clave en `dist/` (debe no aparecer); un envío real a
  GeoLinker desde local con la clave de `.env.local` y confirmación en el panel de CircuitDigest.

## Decidido por Rodrigo

- Enfoque B. Los vehículos simulados del portafolio son la fuente de las posiciones.
- Usar la API de CircuitDigest GeoLinker con su clave (`GEOLINKER_API_KEY`, nueva; la anterior debe darse por expuesta).
- Los botones de acción de la flota solo afectan la vista del visitante (30 s), sin envío a GeoLinker.

## Tareas de Rodrigo (fuera del código)

- Crear Upstash Redis desde Vercel (Storage → Marketplace → Upstash) y conectarlo al proyecto.
- Agregar `GEOLINKER_API_KEY` en Vercel → Environment Variables.

## Decisiones mías (corregibles)

- Rutas pre-calculadas y commiteadas en vez de OSRM en tiempo de ejecución.
- Unidades terrestres en ida y vuelta; envío por turnos (una unidad por llamada → cada unidad se actualiza en
  GeoLinker cada ~80 s).
- Tope diario por defecto de 2.000 envíos.
- Consulta del cliente cada 5 s; reemplazo del mapa por clave por `VITE_GOOGLE_MAPS_API_KEY`.
- Toda llamada a GeoLinker cuenta para el límite de 10 s y el tope diario, aunque falle (401/500/timeout).
- Se envían las 8 unidades por turnos sin importar qué industria esté mirando el visitante.

## A criterio del constructor

- Forma exacta de la variación de sensores y desfases por unidad.
- Animación (rAF vs intervalo) y mecanismo de desarrollo local de `/api`.
- Organización interna de archivos dentro de `src/fleet/` y `api/`.
