// Authoritative identities and starting stats from AI_MEMORY/Character-Design.md.
// Non-Ironclad ranges/timings are provisional world-unit tuning. Planned
// profiles stay unavailable until their rig and gameplay are implemented.
import {BALANCED,LIGHT,HEAVY} from './movement'
import {makeKit,type Kit} from './traversal'
import {kitFor} from './movement-lab'
export const characterRoster=['Ironclad','Embermage','Thornwalker','Rift Rider','Runegolem','Gravecaller','Bloodforged','Scrapling','Rootkeeper','Runesmith','Windstrider','Frostweaver'] as const
export type CharacterId=typeof characterRoster[number]
export type CombatKind='melee'|'magic'|'ranged'
type Family='heavy'|'light'|'agile'|'balanced'|'board'|'wall'
export type InnateAbility={damage:number,radius:number,shape:'self'|'target'|'cone',knock:number,absorb:boolean}
export type CharacterSpec={innate:InnateAbility,hp:number,damage:number,move:number,rate:number,defence:number,resist:number,crit:number,regen:number,family:Family,kind:CombatKind,weapon:string,guard:string,ability:string,range:number,projectileSpeed:number,attackHit:number,attackEnd:number,attackMove:number,guardMove:number,colour:string,implemented:boolean,unlock:string}
function spec(stats:readonly [number,number,number,number,number,number,number],family:Family,kind:CombatKind,weapon:string,guard:string,ability:string,range:number,projectileSpeed:number,colour:string,unlock:string,implemented=false,innate:InnateAbility={damage:48,radius:4.6,shape:'self',knock:10,absorb:true}):CharacterSpec{
 const [hp,damage,move,rate,defence,resist,crit]=stats
 return {hp,damage,move,rate,defence,resist,crit,regen:0,innate,family,kind,weapon,guard,ability,range,projectileSpeed,attackHit:kind==='melee'?.15:kind==='magic'?.24:.20,attackEnd:kind==='melee'?.52:kind==='magic'?.72:.60,attackMove:kind==='melee'?.75:.83,guardMove:.58,colour,unlock,implemented}
}
export const characters:Record<CharacterId,CharacterSpec>={
 Ironclad:spec([160,115,85,85,140,40,7],'heavy','melee','Bastion Blade','Shield guard','Shieldquake',2.6,0,'#b9cbdc','Starter',true),
 Embermage:spec([90,120,110,100,75,10,8],'light','magic','Flame staff','Ember ward','Ember pulse',13,19,'#ff9b49','Starter',true,{damage:42,radius:3.7,shape:'target',knock:3,absorb:false}),
 Thornwalker:{...spec([95,105,125,110,80,10,12],'agile','ranged','Longbow','Nature ward','Briar pulse',17,30,'#a1d38b','Open 15 chests in concluded runs',true,{damage:32,radius:5.2,shape:'self',knock:8,absorb:true}),attackHit:.36,attackEnd:.63},
 'Rift Rider':spec([100,95,140,115,80,15,6],'board','magic','Energy gauntlets','Energy barrier','Energy pulse',10,24,'#6ac7fc','Travel 10,000 m',true,{damage:36,radius:5.2,shape:'cone',knock:7,absorb:false}),
 Runegolem:spec([210,130,65,65,160,60,4],'heavy','melee','Stone hammer','Stone ward','Rune surge',3.1,0,'#81baff','Defeat the first miniboss',true,{damage:54,radius:4.9,shape:'self',knock:12,absorb:true}),
 Gravecaller:{...spec([85,115,95,90,70,10,9],'light','magic','Necromancer staff','Spectral ward','Spectral pulse',14,16,'#bc87e3','Defeat 1,000 enemies',true,{damage:38,radius:4.2,shape:'target',knock:-8,absorb:false}),attackHit:.31,attackEnd:.79,attackMove:.84,guardMove:.54},
 Bloodforged:{...spec([130,135,105,100,100,25,10],'balanced','melee','Crimson battle axe','Crimson guard','Crimson pulse',3,0,'#e97b84','Clear Eldergrove',true,{damage:64,radius:4.1,shape:'cone',knock:8,absorb:false}),attackHit:.24,attackEnd:.61,attackMove:.81,guardMove:.63},
 Scrapling:{...spec([105,90,120,135,90,20,8],'agile','ranged','Scrap launcher','Mechanical guard','Scrap pulse',12,22,'#d6b078','Jump 250 times',true,{damage:24,radius:3.8,shape:'self',knock:13,absorb:true}),attackHit:.14,attackEnd:.49,attackMove:.96,guardMove:.68},
 Rootkeeper:{...spec([185,110,70,75,150,50,4],'heavy','melee','Wooden arms','Bark ward','Root pulse',3,0,'#8cbc77','Visit 20 shrines',true,{damage:43,radius:4.6,shape:'self',knock:9,absorb:true}),attackHit:.32,attackEnd:.71,attackMove:.57,guardMove:.43},
 Runesmith:{...spec([145,120,90,95,125,35,6],'balanced','melee','Forge hammer','Rune barrier','Forge pulse',2.8,0,'#e5b975','Forge five distinct recipes',true,{damage:58,radius:3.75,shape:'cone',knock:11,absorb:false}),attackHit:.225,attackEnd:.62,attackMove:.78,guardMove:.54},
 Windstrider:{...spec([80,90,135,130,70,5,10],'wall','melee','Bō staff','Whirlwind Guard','Cyclone Vault',2.9,0,'#acede6','Clear a realm within ten minutes',true,{damage:51,radius:4.8,shape:'self',knock:10,absorb:false}),attackHit:.235,attackEnd:.535,attackMove:.93,guardMove:.68},
 Frostweaver:{...spec([90,110,115,95,80,10,8],'light','magic','Frost crystals','Crystal ward','Frost pulse',14,20,'#a9e4ff','Discover five distinct frost abilities',true,{damage:34,radius:4.4,shape:'target',knock:5,absorb:false}),attackHit:.245,attackEnd:.68,attackMove:.87,guardMove:.58}
}
export function isCharacter(value:unknown):value is CharacterId{return typeof value==='string'&&Object.hasOwn(characters,value)}
export function playable(value:unknown):value is CharacterId{return isCharacter(value)&&characters[value].implemented}
export const playableCharacters=characterRoster.filter(playable)
type UnlockProgress={fastClear:boolean,completedChests:number,travelMetres:number,minibossWon:boolean,enemyDefeats:number,cleared:boolean,jumps:number,shrines:number,forgedRecipes:string[],frostAbilities:string[]}
export function characterUnlocked(id:CharacterId,progress:UnlockProgress){
 if(!playable(id))return false
 switch(id){
  case 'Ironclad':case 'Embermage':return true
  case 'Thornwalker':return progress.completedChests>=15
  case 'Rift Rider':return progress.travelMetres>=10000
  case 'Runegolem':return progress.minibossWon
  case 'Gravecaller':return progress.enemyDefeats>=1000
  case 'Bloodforged':return progress.cleared
  case 'Scrapling':return progress.jumps>=250
  case 'Rootkeeper':return progress.shrines>=20
  case 'Runesmith':return new Set(progress.forgedRecipes).size>=5
  case 'Windstrider':return progress.fastClear
  case 'Frostweaver':return new Set(progress.frostAbilities).size>=5
  default:return false
 }
}
export function characterKit(id:CharacterId){
 if(id==='Ironclad'){const kit=kitFor('Ironclad');kit.profile.sprintSpeed=9.6;return kit}
 const c=characters[id],base=c.family==='heavy'?HEAVY:c.family==='light'||c.family==='agile'||c.family==='wall'?LIGHT:BALANCED
 const kit:Kit=c.family==='board'?kitFor('Rune board'):c.family==='wall'?kitFor('Wall runner'):makeKit(base)
 if(['Thornwalker','Embermage','Scrapling'].includes(id))kit.features.double=true
 if(['Embermage','Gravecaller'].includes(id))kit.features.float=true
 if(id==='Gravecaller')kit.features.lift=true
 if(id==='Runegolem'||id==='Rootkeeper')kit.features.impact=true
 const ratio=c.move/100
 Object.assign(kit.profile,{speed:BALANCED.speed*ratio,sprintSpeed:BALANCED.sprintSpeed*ratio,knockbackResistance:c.resist/100})
 // Tune response independently of the approved top-speed ratios. These are
 // grounded kits, even when the renderer makes a robe drift above the floor.
 switch(id){
  case 'Windstrider':
   kit.acrobatics=true;kit.features.double=true
   Object.assign(kit.profile,{acceleration:64,braking:67,turnRate:22,airControl:.72,jumpSpeed:9.7,dashSpeed:26,dashDuration:.16,dashCooldown:.68})
   break
  case 'Embermage':kit.profile.airControl=.94;break
  case 'Gravecaller':kit.profile.airControl=.86;Object.assign(kit.profile,{acceleration:34,braking:38,turnRate:14,dashSpeed:18,dashDuration:.21});break
  case 'Bloodforged':Object.assign(kit.profile,{acceleration:24,braking:12,sprintSpeed:14,turnRate:17,jumpSpeed:9.6,dashSpeed:21});break
  case 'Rootkeeper':Object.assign(kit.profile,{acceleration:32,braking:47,dashDuration:.145,dashSpeed:16});break
  case 'Runesmith':Object.assign(kit.profile,{acceleration:42,braking:59,jumpSpeed:8.6,dashSpeed:18});break
  case 'Frostweaver':kit.features.ice=true;Object.assign(kit.profile,{acceleration:49,braking:48,turnRate:18,dashSpeed:22});break
  case 'Scrapling':kit.profile.dashCooldown=.55;kit.grapple=true;Object.assign(kit.profile,{acceleration:68,braking:74,turnRate:23,jumpSpeed:10.6,dashSpeed:24,dashDuration:.15});break
 }
 kit.features.sprint=true
 kit.profile.sprintSpeed=Math.max(kit.profile.sprintSpeed,kit.profile.speed*1.65)
 return kit
}
