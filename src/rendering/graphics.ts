export type Mode = 'Retro' | 'Smooth' | 'Realistic';
export const preferenceKey = 'ashwrought.graphics.v1';
export const modes=['Retro','Smooth','Realistic'] as const
export const graphicsProfiles={
 Retro:{height:540,atlasScale:1,shadowSize:512,shadowCasters:4,sun:1.02,ambient:.72,outline:.16},
 Smooth:{height:Infinity,atlasScale:1,shadowSize:1024,shadowCasters:8,sun:1.12,ambient:.67,outline:.055},
 Realistic:{height:Infinity,atlasScale:4,shadowSize:1536,shadowCasters:14,sun:1.27,ambient:.54,outline:.028}
} as const
export function modeFrom(value: string | null): Mode {
  return value === 'Smooth' || value === 'Realistic' ? value : 'Retro';
}
export function renderSize(width: number, height: number, mode: Mode) {
  const scale=mode==='Retro'?Math.max(1,height/graphicsProfiles.Retro.height):1;
  return { width: Math.max(1, Math.round(width / scale)), height: Math.max(1, Math.round(height / scale)) };
}
