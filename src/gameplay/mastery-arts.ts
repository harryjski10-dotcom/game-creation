import type {CharacterId} from './characters'
export const milestones=[5,10,15,20,25] as const
export const arts:Record<CharacterId,[string,string,string,string,string,string,number]>={
 Ironclad:['Shield Breaker','Cleaving Steel','Vanguard Charge','Whirlwind',"Executioner’s Descent",'Eternal Vanguard',18],
 Embermage:['Twin Flame','Infernal Core','Meteorfall','Splintering Flame','Trinity','Living Inferno',24],
 Thornwalker:['Quickdraw','Twin Arrow','Arrow Storm','Piercing Shot','Scattershot','Master of the Hunt',20],
 'Rift Rider':['Momentum Shot','Ricochet','Rift Surge','Board Cyclone','Phase Barrage','Dimensional Overdrive',16],
 Runegolem:['Crushing Fist','Seismic Strike',"Titan’s Wrath",'Boulder Swing','Earthsplitter','Awakened Titan',25],
 Gravecaller:['Twin Souls','Soul Harvest','Raise the Dead','Soul Division',"Death’s Allegiance",'Lord of the Fallen',35],
 Bloodforged:['Double Cleave','Advancing Strike','Bloodrage','Crimson Whirlwind','Skullsplitter','Avatar of Fury',30],
 Rootkeeper:['Branch Sweep','Entangling Grasp','Living Forest','Timber Cyclone','Earthshaker','Ancient Guardian',28],
 Scrapling:['Scatter Barrel','Blast Charge','Deploy Turret','Grappling Impact','Rotary Cannon','Mechanical Overdrive',30],
 Runesmith:['Forged Impact','Charged Anvil','Runic Arsenal','Forge Cyclone','Echo Strike','Master of the Forge',26],
 Windstrider:['Extended Reach','Spinning Staff','Eye of the Storm','Tornado Kick',"Heaven’s Descent",'Master of the Winds',19],
 Frostweaver:['Twin Shards','Shattering Ice','Absolute Zero','Ice Pirouette','Glacial Barrage','Winter Ascendant',25]
}
export function equippedAt(level:number,index:number,_omit:number){
 return level>=(milestones[index]??Infinity)
}
export const descriptions:Record<CharacterId,string[]>={
 Ironclad:['Bash with your shield','Widen the second cut','Charge behind your shield and finish with a heavy cut','Spin through surrounding foes','Plunge with a larger shockwave','Finishers fully charge your guard'],
 Embermage:['Double every third cast','Larger explosive fireballs','Rain meteors on nearby foes','Split the third cast','Triple finishing volley','Finishers leave burning ground'],
 Thornwalker:['Draw faster','Loose two arrows','Rain arrows onto enemies','Pierce a second enemy','Five-arrow spread','Explosive piercing finishers'],
 'Rift Rider':['Speed amplifies damage','Bounce to another enemy','Dash through enemies and tear open rifts','Spin the board on finishers','Triple energy barrage','Extended ricochets and surges'],
 Runegolem:['Alternate fists','Slam the hammer into the earth','Leap and trigger three shockwaves','Swing in a full circle','Send a fracture forward','Heavy hits echo with blue energy'],
 Gravecaller:['Launch two spirits','Heal on a kill','Raise three warriors for 20 seconds','Split soul projectiles','Every fifth cast recruits a regular enemy for 15s','Five warriors and three converts'],
 Bloodforged:['Double axe strike','Step into your second swing','Gain damage, attack speed and life on hit','Double spinning finisher','Overhead axe smash','Longer rage and healing finishers'],
 Rootkeeper:['Extend your reach','Snare foes on your second strike','Grow a field of grasping roots for 9 seconds','Spin with outstretched arms','Send roots out from ground impacts','Healing roots and echoed impacts'],
 Scrapling:['Fire a spread of scrap','Explosive ammunition','Place an automatic turret for 18 seconds','Reel in a target','Five-shot finishing burst','Faster turret and explosive barrage'],
 Runesmith:['Release energy on impact','Charged overhead strike','Summon three weapons for 12 seconds','Rotating hammer swing','Repeat heavy impacts','Five weapons and stronger smashes'],
 Windstrider:['Extend staff reach','Spin on your second strike','Travel inside a vortex of strikes','Aerial spinning kick','Stronger diving impact','Reset Tempest on a finisher'],
 Frostweaver:['Release two shards','Shatter shards on impact','Freeze foes in an expanding wave','Spin and scatter ice in every direction','Triple shard volley','Freeze enemies and shatter frozen targets']
}
