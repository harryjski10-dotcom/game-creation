import {playable,type CharacterId} from './characters'
import type {Combat} from './combat'
import type {Exploration} from './exploration'
import type {Round} from './round'
import {ids,type Relic} from './relics'
import {recipes,type RuneId} from './runes'
import {upgrades,type Upgrade} from './progression'
export type Outcome='defeat'|'clear'
export type RunResult={
 endless?:boolean;character?:CharacterId;outcome:Outcome;waves:number;elapsed:number;kills:number;damage:number;level:number;xp:number;
 coins:number;coinsEarned:number|null;masteryEarned:number|null;masteryLevel:number;
 owned:Relic[];forged:RuneId[];ranks:Record<Upgrade,number>;chests:number;discoveries:number;newFragment:boolean;
 path:Combat['path']
}
/** Capture before the checkpoint retires the round; never mutate rewards or gameplay. */
export function runResult(c:Combat,e:Exploration,r:Round,outcome:Outcome,newFragment=false):RunResult{
 return {endless:r.endless,character:c.character,outcome,waves:r.completed,elapsed:Math.floor(c.elapsed),kills:c.kills,damage:c.dealt,level:c.run.level,xp:c.run.earned,
 coins:c.run.coins,coinsEarned:c.run.coinsEarned,masteryEarned:c.run.masteryEarned,masteryLevel:c.run.masteryLevel,
 owned:[...c.magic.owned].filter(id=>!c.magic.borrowed.has(id)),forged:[...c.magic.forged],
 ranks:{...c.run.ranks},chests:c.magic.opened.size,discoveries:e.secretsFound.size,newFragment:outcome==='clear'&&newFragment,path:c.path}
}
const count=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0
export function validRunResult(value:unknown):value is RunResult{
 if(!value||typeof value!=='object')return false
 const r=value as RunResult
 return (r.character===undefined||playable(r.character))&&['defeat','clear'].includes(r.outcome)&&[r.waves,r.elapsed,r.kills,r.damage,r.level,r.xp,r.coins,r.masteryLevel,r.chests,r.discoveries].every(count)&&
 (r.endless===true||r.waves<=40)&&r.level>=1&&r.masteryLevel>=1&&r.masteryLevel<=30&&
 (r.coinsEarned===null||count(r.coinsEarned))&&(r.masteryEarned===null||count(r.masteryEarned))&&
 Array.isArray(r.owned)&&r.owned.every(id=>ids.includes(id))&&Array.isArray(r.forged)&&r.forged.every(id=>Object.hasOwn(recipes,id))&&
 !!r.ranks&&Object.keys(upgrades).every(id=>count(r.ranks[id as Upgrade]))&&typeof r.newFragment==='boolean'&&
 ['none','fortress','warlord'].includes(r.path)
}
