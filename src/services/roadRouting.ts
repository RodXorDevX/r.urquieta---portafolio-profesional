import { FleetWaypoint } from '../components/SignalScope';

/**
 * Service to generate or fetch real road-following route waypoints for ground vehicles.
 * Uses Open Source Routing Machine (OSRM) API for real street/highway routing.
 * Falls back to high-resolution road curve splines if offline.
 */

// Cache fetched routes to avoid repeated OSRM API calls
const routeCache = new Map<string, FleetWaypoint[]>();

export async function fetchRoadRoute(
  waypoints: FleetWaypoint[],
  unitType: 'truck' | 'drone' | 'machinery' | 'escort'
): Promise<FleetWaypoint[]> {
  // Drones fly aerial paths; they don't need road snapping
  if (unitType === 'drone' || waypoints.length < 2) {
    return waypoints;
  }

  const cacheKey = waypoints.map(w => `${w.lat.toFixed(4)},${w.lng.toFixed(4)}`).join(';');
  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!;
  }

  try {
    // Format coordinates as lng1,lat1;lng2,lat2... for OSRM
    const coordStr = waypoints.map(w => `${w.lng},${w.lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

    const response = await fetch(url);
    if (!response.ok) throw new Error(`OSRM HTTP error ${response.status}`);

    const data = await response.json();
    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const coords: [number, number][] = data.routes[0].geometry.coordinates; // [lng, lat]

      if (coords && coords.length > 5) {
        // Map raw OSRM coordinates back to FleetWaypoint
        const roadWaypoints: FleetWaypoint[] = coords.map((c, idx) => {
          const lng = c[0];
          const lat = c[1];

          // Interpolate canvas x, y based on start/end bounding box
          const startWp = waypoints[0];
          const endWp = waypoints[waypoints.length - 1];
          const t = idx / (coords.length - 1);
          const x = startWp.x + (endWp.x - startWp.x) * t;
          const y = startWp.y + (endWp.y - startWp.y) * t;

          // Find closest key waypoint name if nearby
          let name = `Ruta Terrestre - Tramo ${idx + 1}`;
          for (const kw of waypoints) {
            const dist = Math.hypot(kw.lat - lat, kw.lng - lng);
            if (dist < 0.008) {
              name = kw.name;
              break;
            }
          }

          return { x, y, lat, lng, name };
        });

        routeCache.set(cacheKey, roadWaypoints);
        return roadWaypoints;
      }
    }
  } catch (err) {
    console.warn('OSRM Road Routing fetch fallback to spline curves:', err);
  }

  // Fallback: Generate dense road curves using spline interpolation
  const curveWaypoints = generateRoadCurveSpline(waypoints);
  routeCache.set(cacheKey, curveWaypoints);
  return curveWaypoints;
}

/**
 * Fallback generator: creates smooth, high-density road curve waypoints following terrain curves
 */
function generateRoadCurveSpline(waypoints: FleetWaypoint[]): FleetWaypoint[] {
  const result: FleetWaypoint[] = [];
  const SUBDIVISIONS = 20; // 20 sub-points per road segment

  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, i + 2)];

    for (let step = 0; step < SUBDIVISIONS; step++) {
      const t = step / SUBDIVISIONS;
      const t2 = t * t;
      const t3 = t2 * t;

      // Catmull-Rom spline formula for smooth road bends
      const lat = 0.5 * (
        (2 * p1.lat) +
        (-p0.lat + p2.lat) * t +
        (2 * p0.lat - 5 * p1.lat + 4 * p2.lat - p3.lat) * t2 +
        (-p0.lat + 3 * p1.lat - 3 * p2.lat + p3.lat) * t3
      );

      const lng = 0.5 * (
        (2 * p1.lng) +
        (-p0.lng + p2.lng) * t +
        (2 * p0.lng - 5 * p1.lng + 4 * p2.lng - p3.lng) * t2 +
        (-p0.lng + 3 * p1.lng - 3 * p2.lng + p3.lng) * t3
      );

      const x = p1.x + (p2.x - p1.x) * t;
      const y = p1.y + (p2.y - p1.y) * t;

      const name = step === 0 ? p1.name : `Curva de Camino #${i + 1}.${step}`;
      result.push({ x, y, lat, lng, name });
    }
  }

  // Add final destination
  result.push(waypoints[waypoints.length - 1]);
  return result;
}
