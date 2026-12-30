export type Mode = 'Retro' | 'Smooth' | 'Realistic';
export const preferenceKey = 'ashwrought.graphics.v1';
export const modes=['Retro','Smooth','Realistic'] as const
export const graphicsProfiles={
 Retro:{height:720,atlasScale:2,shadowSize:768,shadowCasters:6,sun:1.18,ambient:.82,outline:.13},
 Smooth:{height:Infinity,atlasScale:4,shadowSize:1024,shadowCasters:10,sun:1.22,ambient:.78,outline:.055},
 Realistic:{height:Infinity,atlasScale:8,shadowSize:1536,shadowCasters:16,sun:1.28,ambient:.71,outline:.028}
} as const
export function modeFrom(value: string | null): Mode {
  return value === 'Smooth' || value === 'Realistic' ? value : 'Retro';
}
export function renderSize(width: number, height: number, mode: Mode) {
  const scale=mode==='Retro'?Math.max(1,height/graphicsProfiles.Retro.height):1;
  return { width: Math.max(1, Math.round(width / scale)), height: Math.max(1, Math.round(height / scale)) };
}
