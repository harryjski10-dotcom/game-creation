export type Mode = 'Classic' | 'Retro' | 'Smooth';
export const preferenceKey = 'ashwrought.graphics.v1';

export function modeFrom(value: string | null): Mode {
  return value === 'Retro' || value === 'Smooth' ? value : 'Classic';
}

export function renderSize(width: number, height: number, mode: Mode) {
  const scale = mode === 'Smooth' ? 1 : Math.max(1, height / (mode === 'Classic' ? 432 : 200));
  return { width: Math.max(1, Math.round(width / scale)), height: Math.max(1, Math.round(height / scale)) };
}
