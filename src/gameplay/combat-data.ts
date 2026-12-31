// Stage 6 starting values; balance during the user's playtest.
export const ENEMY_STATS={
 Hollowling:{hp:25,damage:5}, Barkbound:{hp:100,damage:15}, Thornstalker:{hp:40,damage:8},
 Ruinboar:{hp:80,damage:20}, Blightwisp:{hp:55,damage:5}, Sporekeeper:{hp:90,damage:10},
 Duskfang:{hp:40,damage:7}
} as const
export const MAX_HP=160
export const ATTACK_SLOTS=8
export const MAX_PROJECTILES=24
export const MAX_HAZARDS=8
export const MAX_EFFECTS=64
export const SHIELD_COOLDOWN=5
export const BLADE_RANGE=2.6
export const BLADE_HIT=.15
export const BLADE_END=.52

// Shared existing balance timings; presentation styles differ, hit time and damage
// remain the same. Future forms may supply their own preset at the rig layer.
export const IRONCLAD_COMBAT_PRESETS=[
 {name:'Crosscut',windup:-1.18,arc:.18,twist:.46,sweep:1.48},
 {name:'Return cut',windup:-1.05,arc:-.24,twist:.55,sweep:1.55},
 {name:'Overhead',windup:-1.72,arc:.53,twist:.32,sweep:1.12}
] as const
