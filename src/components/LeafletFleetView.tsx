import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { FleetUnit } from '../fleet/types';
import { getUnitColor } from '../fleet/unitColors';
import { Radio, RotateCcw, Key } from 'lucide-react';

interface LeafletFleetViewProps {
  selectedIndustry: 'forestal' | 'minera';
  units: FleetUnit[];
  selectedUnitId: string;
  onSelectUnit: (id: string) => void;
  apiKey: string;
  onResetKey: () => void;
}

export function LeafletFleetView({
  selectedIndustry,
  units,
  selectedUnitId,
  onSelectUnit,
  apiKey,
  onResetKey,
}: LeafletFleetViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const polylinesRef = useRef<{ [key: string]: L.Polyline }>({});

  const center: [number, number] = selectedIndustry === 'forestal'
    ? [-37.2400, -72.6100]
    : [-22.3150, -68.9000];

  const activeUnits = units.filter(u => u.industry === selectedIndustry);
  const selectedUnit = activeUnits.find(u => u.id === selectedUnitId) || activeUnits[0];

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center,
        zoom: 13,
        zoomControl: true,
        attributionControl: false,
      });

      // Esri World Imagery Satellite Tiles
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18,
      }).addTo(map);

      // CartoDB Labels Overlay
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 18,
      }).addTo(map);

      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    } else {
      mapRef.current.setView(center, 13);
      setTimeout(() => mapRef.current?.invalidateSize(), 100);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [selectedIndustry]);

  // Sync Markers and All Route Lines with Unit Specific Colors
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set(activeUnits.map(u => u.id));

    // Remove markers for units no longer active
    Object.keys(markersRef.current).forEach(id => {
      if (!activeIds.has(id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    });

    // Remove polylines for units no longer active
    Object.keys(polylinesRef.current).forEach(id => {
      if (!activeIds.has(id)) {
        polylinesRef.current[id].remove();
        delete polylinesRef.current[id];
      }
    });

    // Render / Update Markers and Polylines for each active unit
    activeUnits.forEach(unit => {
      const isSelected = unit.id === selectedUnitId;
      const unitColor = getUnitColor(unit);

      // 1. Render Marker
      const iconHtml = `
        <div style="
          background-color: ${unitColor};
          width: ${isSelected ? '32px' : '26px'};
          height: ${isSelected ? '32px' : '26px'};
          border-radius: 50%;
          border: ${isSelected ? '3px solid #ffffff' : '2px solid #0f172a'};
          box-shadow: 0 0 ${isSelected ? '16px' : '8px'} ${unitColor};
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-family: monospace;
          font-size: ${isSelected ? '11px' : '9px'};
          cursor: pointer;
          transition: all 0.2s ease;
        ">
          ${unit.id.split('-')[1] || unit.id.slice(-2)}
        </div>
      `;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'geolinker-leaflet-marker',
        iconSize: isSelected ? [32, 32] : [26, 26],
        iconAnchor: isSelected ? [16, 16] : [13, 13],
      });

      if (markersRef.current[unit.id]) {
        markersRef.current[unit.id].setLatLng([unit.lat, unit.lng]);
        markersRef.current[unit.id].setIcon(customIcon);
      } else {
        const marker = L.marker([unit.lat, unit.lng], { icon: customIcon }).addTo(map);
        marker.on('click', () => onSelectUnit(unit.id));
        markersRef.current[unit.id] = marker;
      }

      // Popup details
      const popupHtml = `
        <div style="font-family: monospace; font-size: 11px; color: #0f172a; padding: 2px;">
          <strong style="font-size: 12px; color: #0f172a;">${unit.id} - ${unit.name}</strong><br/>
          <span style="color: #475569;">Operador: ${unit.driver}</span><br/>
          <div style="margin-top: 4px; border-top: 1px solid #cbd5e1; padding-top: 4px;">
            <span>Tipo: <strong>${unit.type === 'drone' ? '🚁 Dron Aéreo' : '🚛 Vehículo Terrestre'}</strong></span><br/>
            <span>Velocidad: <strong>${unit.speed} km/h</strong></span><br/>
            <span>Rumbo: <strong>${unit.heading}°</strong></span><br/>
            <span>${unit.type === 'drone' ? 'Batería' : 'Combustible'}: <strong>${unit.type === 'drone' ? unit.battery : unit.fuel}%</strong></span>
            ${unit.cargoTon ? `<br/><span>Carga: <strong>${unit.cargoTon} Ton</strong></span>` : ''}
            ${unit.alert ? `<br/><span style="color: #dc2626; font-weight: bold;">⚠️ ${unit.alert}</span>` : ''}
          </div>
        </div>
      `;
      markersRef.current[unit.id].bindPopup(popupHtml);

      // 2. Render Individual Polyline Route for this unit
      if (unit.route && unit.route.length > 0) {
        const latlngs: [number, number][] = unit.route.map(r => [r.lat, r.lng]);
        const isGroundVehicle = unit.type !== 'drone';

        if (polylinesRef.current[unit.id]) {
          polylinesRef.current[unit.id].setLatLngs(latlngs);
          polylinesRef.current[unit.id].setStyle({
            color: unitColor,
            weight: isSelected ? 6 : 3.5,
            dashArray: isGroundVehicle ? undefined : '5, 8',
            opacity: isSelected ? 1.0 : 0.75,
          });
        } else {
          polylinesRef.current[unit.id] = L.polyline(latlngs, {
            color: unitColor,
            weight: isSelected ? 6 : 3.5,
            dashArray: isGroundVehicle ? undefined : '5, 8',
            opacity: isSelected ? 1.0 : 0.75,
          }).addTo(map);
        }
      }
    });
  }, [units, selectedIndustry, selectedUnitId]);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden border border-slate-800 flex flex-col">
      {/* Top Bar Banner */}
      <div className="bg-slate-950/90 backdrop-blur-md px-3 py-2 border-b border-slate-800 flex justify-between items-center z-[1000] text-xs font-mono">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          <span className="font-bold text-white uppercase tracking-wider text-[11px]">
            MAPA SATELITAL EN VIVO GEOLINKER (ESRI SATELLITE ENGINE)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1">
            <Key className="w-3 h-3 text-emerald-400" />
            TOKEN: {apiKey.length > 16 ? `${apiKey.slice(0, 10)}...` : apiKey}
          </span>
          <span className="bg-slate-800 text-slate-200 border border-slate-700 px-2 py-0.5 rounded text-[9.5px] font-bold">
            Fallback manual habilitado
          </span>

          <button
            onClick={onResetKey}
            className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] rounded border border-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
            title="Cambiar API Key"
          >
            <RotateCcw className="w-3 h-3" /> Cambiar Key
          </button>
        </div>
      </div>

      {/* Leaflet Canvas Container */}
      <div className="w-full flex-1 relative z-0">
        <div ref={containerRef} className="w-full h-full" />

        {/* Floating Route & Color Legend Overlay */}
        <div className="absolute top-3 right-3 z-[1000] bg-slate-950/90 backdrop-blur-md p-2.5 rounded-xl border border-slate-800 shadow-2xl flex flex-col gap-1.5 font-mono text-[10px] max-w-[210px]">
          <span className="text-[9.5px] font-bold text-purple-300 uppercase tracking-wider border-b border-slate-800 pb-1 flex items-center justify-between">
            <span>RUTAS Y UNIDADES</span>
            <span className="text-[8.5px] text-slate-400 font-normal">({activeUnits.length})</span>
          </span>
          <div className="flex flex-col gap-1 max-h-36 overflow-y-auto pr-0.5">
            {activeUnits.map(unit => {
              const uColor = getUnitColor(unit);
              const isSelected = unit.id === selectedUnitId;
              return (
                <button
                  key={unit.id}
                  onClick={() => onSelectUnit(unit.id)}
                  className={`flex items-center justify-between p-1 rounded-lg border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900 border-purple-500/50 shadow-sm'
                      : 'bg-slate-950/50 border-transparent hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                      style={{ backgroundColor: uColor, boxShadow: `0 0 6px ${uColor}` }}
                    />
                    <span className="font-bold text-white truncate text-[10px]">{unit.id}</span>
                  </div>
                  <span className="text-[8px] text-slate-400 shrink-0 ml-1">
                    {unit.type === 'drone' ? '🚁 Vuelo' : '🛣️ Vía'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Footer */}
      <div className="bg-slate-950/90 backdrop-blur-md px-3 py-2 border-t border-slate-800 flex justify-between items-center z-[1000] text-[10.5px] font-mono">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">UNIDAD EN SEGUIMIENTO:</span>
          <span className="text-white font-bold">{selectedUnit?.name || 'TRK-F01'}</span>
          <span className="text-slate-500">({selectedUnit?.driver})</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-2 py-0.5 rounded text-[9.5px] font-bold border" style={{
            backgroundColor: `${getUnitColor(selectedUnit)}20`,
            color: getUnitColor(selectedUnit),
            borderColor: `${getUnitColor(selectedUnit)}50`
          }}>
            {selectedUnit?.type !== 'drone' ? '🛣️ Ruta Terrestre (Por Carreteras)' : '🚁 Vuelo Aéreo Directo'}
          </span>
          <span className="text-slate-400">POSICIÓN GPS:</span>
          <span className="text-cyan-400 font-bold">
            {selectedUnit?.lat.toFixed(4)}°S, {Math.abs(selectedUnit?.lng || 0).toFixed(4)}°W
          </span>
          <span className="text-amber-400 font-bold">
            ⚡ {selectedUnit?.speed} km/h
          </span>
        </div>
      </div>
    </div>
  );
}

