import type { FleetUnit, FleetUnitSnapshot } from './types.js';

export function getUnitColor(unit: FleetUnit | FleetUnitSnapshot): string {
  if (unit.color) return unit.color;
  if (unit.alert) return '#ef4444';
  const colorMap: Record<string, string> = {
    'TRK-F01': '#10b981', // Emerald
    'TRK-F02': '#06b6d4', // Cyan
    'DRN-F201': '#a855f7', // Purple
    'ESC-F05': '#f59e0b', // Amber
    'DRN-M301': '#ec4899', // Pink
    'DRN-M302': '#8b5cf6', // Violet
    'TRK-M101': '#f97316', // Orange
    'TRK-M102': '#eab308', // Gold
  };
  return colorMap[unit.id] || (unit.type === 'drone' ? '#a855f7' : '#10b981');
}
