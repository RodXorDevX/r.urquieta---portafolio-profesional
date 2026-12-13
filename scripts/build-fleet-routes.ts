/**
 * Genera src/fleet/fleetRoutes.ts: las rutas finales de cada unidad de la flota.
 * Las rutas terrestres se ajustan a calles reales con OSRM (con respaldo spline si falla).
 * Se ejecuta a mano (`pnpm fleet:routes`) y el archivo resultante se commitea, para que
 * servidor y navegador usen exactamente las mismas rutas.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BASE_FLEET } from '../src/fleet/baseFleet';
import type { FleetWaypoint } from '../src/fleet/types';
import { fetchRoadRoute } from './roadRouting';

const OUTPUT = fileURLToPath(new URL('../src/fleet/fleetRoutes.ts', import.meta.url));

const round = (n: number, decimals: number) => Number(n.toFixed(decimals));

/** Distancia mínima entre puntos consecutivos: mantiene el JSON liviano para el bundle del navegador. */
const MIN_SPACING_M = 100;

function metersBetween(a: FleetWaypoint, b: FleetWaypoint): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Descarta puntos a menos de MIN_SPACING_M del último conservado; siempre conserva el primero y el último. */
function thin(route: FleetWaypoint[]): FleetWaypoint[] {
  if (route.length <= 2) return route;
  const kept = [route[0]];
  for (let i = 1; i < route.length - 1; i++) {
    if (metersBetween(kept[kept.length - 1], route[i]) >= MIN_SPACING_M) kept.push(route[i]);
  }
  kept.push(route[route.length - 1]);
  return kept;
}

async function main() {
  const routes: Record<string, FleetWaypoint[]> = {};
  for (const unit of BASE_FLEET) {
    const route = unit.type === 'drone' ? unit.route : thin(await fetchRoadRoute(unit.route, unit.type));
    routes[unit.id] = route.map(w => ({ ...w, x: round(w.x, 2), y: round(w.y, 2), lat: round(w.lat, 6), lng: round(w.lng, 6) }));
    console.log(`${unit.id}: ${unit.route.length} → ${route.length} puntos`);
  }
  const header =
    '// Archivo generado por scripts/build-fleet-routes.ts (pnpm fleet:routes). No editar a mano.\n' +
    "import type { FleetWaypoint } from './types.js';\n\n" +
    'export const FLEET_ROUTES: Record<string, FleetWaypoint[]> = ';
  writeFileSync(OUTPUT, header + JSON.stringify(routes) + ';\n');
  console.log(`Escrito ${OUTPUT}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
