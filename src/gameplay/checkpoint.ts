import {savePrefix,maxPlaytest} from './playtest'
import {xpAt} from './expansion'
import {playableCharacters} from './characters'
import {characterUnlocked,playable,type CharacterId} from './characters'
import type {Combat} from './combat'
import type {Exploration} from './exploration'
import {waveQuota,WAVE_BREAK,type Round} from './round'
import {upgrades} from './progression'
import {ids,frostIds} from './relics'
import {recipes} from './runes'
import {validRunResult,type RunResult} from './run-result'

export function snapshot(c:Combat,e:Exploration,r:Round,p:{x:number,z:number},crystals:Set<number>,boss?:{hp:number,phase:number,maxHp?:number}){
 const {level,xp,coins,earned,ranks,choices,drops}=c.run
 const {owned,opened,offers,forged}=c.magic
 const {hp,kills,dealt,elapsed,cooldown,guard,style,path}=c
 return {extraEndlessPicks:c.magic.extraEndlessPicks,weaponIndex:c.weaponIndex,hookCooldown:c.reel.cooldown,signatureCooldown:c.signature.cooldown,signatureShots:c.signature.shots,fromChest:c.magic.fromChest,excluded:c.attunement.excluded,tempestCooldown:c.character==='Windstrider'?c.tempestCooldown:undefined,character:c.character,coinsEarned:c.run.coinsEarned,masteryEarned:c.run.masteryEarned,boss:boss?{hp:Math.max(1,boss.hp),phase:boss.phase,maxHp:boss.maxHp}:null,phase:r.phase,ticks:r.ticks,waveDefeated:r.defeated,breakTicks:r.breakTicks,x:p.x,z:p.z,crystals:[...crystals],
  combat:{hp,kills,dealt,elapsed,cooldown,guard,style,path},
  run:{level,xp,coins,earned,ranks,choices,drops},
  owned:[...owned],opened:[...opened],offers,forged:[...forged],
  used:[...e.used],secrets:[...e.secretsFound]}
}
type Save=ReturnType<typeof snapshot>
export type SurvivalSave=Save & {encounterIn:number,roamers:{kind:'sentinel'|'beast',x:number,z:number,hp:number,maxHp:number,phase:number}[]}
function validSurvival(s:SurvivalSave){
 return s.phase==='first'&&s.ticks%900===0&&valid(s,true)&&Number.isFinite(s.encounterIn)&&
  Array.isArray(s.roamers)&&s.roamers.length<=2&&s.roamers.every(b=>
   ['sentinel','beast'].includes(b.kind)&&coord(b.x)&&coord(b.z)&&Number.isFinite(b.hp)&&b.hp>0&&
   Number.isFinite(b.maxHp)&&b.maxHp>0&&b.hp<=b.maxHp&&[1,2,3].includes(b.phase))
}
type Profile={survival?:SurvivalSave|null,bestSurvival?:number,version:number,mastery:number,cleared:boolean,active:Save|null,lastResult?:RunResult|null,formMastery:Partial<Record<CharacterId,number>>,completedChests:number,travelMetres:number,minibossWon:boolean,enemyDefeats:number,jumps:number,shrines:number,forgedRecipes:string[],frostAbilities:string[],fastClear:boolean}
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
const coord=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=300
function valid(s:Save,endless=false){
 const a=s.run,b=s.combat
 const range={first:[0,17999],sentinel:[18000,18000],rest:[18000,18719],second:[18000,35999],gate:[36000,36000],beast:[36000,36000],exit:[36000,36000]}[s.phase]
 return (s.extraEndlessPicks===undefined||count(s.extraEndlessPicks)&&s.extraEndlessPicks<=ids.length)&&(s.tempestCooldown===undefined||Number.isFinite(s.tempestCooldown)&&s.tempestCooldown>=0&&s.tempestCooldown<=5)&&(s.character===undefined||playable(s.character))&&[s.coinsEarned,s.masteryEarned].every(v=>v===undefined||v===null||count(v))&&(!s.boss||(count(s.boss.hp)&&s.boss.hp>0&&s.boss.hp<=3000&&(s.boss.maxHp===undefined||(count(s.boss.maxHp)&&s.boss.maxHp>=s.boss.hp&&s.boss.maxHp<=3000))&&[1,2,3].includes(s.boss.phase)))&&
 Object.keys(a).length===7&&Object.keys(b).length===8&&Object.keys(a.ranks).length===Object.keys(upgrades).length&&
 range&&(s.waveDefeated===undefined||(count(s.waveDefeated)&&s.waveDefeated<waveQuota(Math.min(40,Math.floor(s.ticks/900)+1))))&&(s.breakTicks===undefined||(count(s.breakTicks)&&s.breakTicks<=WAVE_BREAK))&&count(s.ticks)&&s.ticks>=range[0]!&&(endless||s.ticks<=range[1]!)&&coord(s.x)&&coord(s.z)&&
 [a.level,a.xp,a.coins,a.earned,b.guard,b.kills,b.dealt].every(count)&&a.level>=1&&
 [b.elapsed,b.cooldown,b.hp].every(n=>Number.isFinite(n)&&n>=0)&&b.hp>0&&
 ['balanced','blade','ward'].includes(b.style)&&['none','fortress','warlord'].includes(b.path)&&
 Object.keys(upgrades).every(k=>count(a.ranks[k as keyof typeof upgrades]))&&
 [a.choices,s.offers,s.owned,s.opened,s.forged,s.used,s.secrets,s.crystals].every(v=>Array.isArray(v)&&new Set<unknown>(v).size===v.length)&&
 [0,3].includes(a.choices.length)&&s.offers.length<=3&&
 a.choices.every(k=>Object.hasOwn(upgrades,k))&&s.owned.every(k=>ids.includes(k))&&
 s.offers.every(k=>ids.includes(k)&&!s.owned.includes(k))&&s.forged.every(k=>Object.hasOwn(recipes,k))&&
 s.opened.every(count)&&s.crystals.every(count)&&[...s.used,...s.secrets].every(k=>typeof k==='string')&&
 Array.isArray(a.drops)&&a.drops.length<=256&&a.drops.every(d=>coord(d.x)&&coord(d.y)&&coord(d.z)&&count(d.xp)&&count(d.coins))
}
export function restore(s:Save,c:Combat,e:Exploration,r:Round){
 c.selectCharacter(s.character??'Ironclad');c.tempestCooldown=s.tempestCooldown??0;r.phase=s.phase;r.ticks=r.fighting?Math.floor(s.ticks/900)*900:s.ticks;r.defeated=s.waveDefeated??0;r.breakTicks=s.breakTicks??0
 Object.assign(c.run,s.run);c.run.coinsEarned=s.coinsEarned??null;c.run.masteryEarned=s.masteryEarned??null;Object.assign(c,s.combat)
 c.signature.cooldown=Math.max(0,Math.min(60,Number(s.signatureCooldown)||0))
 if(c.forge(s.weaponIndex)){c.forgeTime=c.echoTime=0}
 c.reel.cooldown=Math.min(5,Math.max(0,Number(s.hookCooldown)||0))
 c.signature.shots=Math.max(0,Math.floor(Number(s.signatureShots)||0))
 c.attunement.excluded=Number.isInteger(s.excluded)&&s.excluded>=0&&s.excluded<5?s.excluded:-1
 c.magic.extraEndlessPicks=s.extraEndlessPicks??0
 c.magic.fromChest=s.fromChest===true
 c.magic.owned=new Set(s.owned);c.magic.opened=new Set(s.opened);c.magic.offers=s.offers
 s.forged.forEach(k=>c.magic.forged.add(k))
 s.used.forEach(k=>e.used.add(k));s.secrets.forEach(k=>e.secretsFound.add(k))
}
const key=savePrefix+'ashwrought.v2.ironclad'
export function journal(storage:()=>Pick<Storage,'getItem'|'setItem'>){
 let failed=false
 function read(){
  try{
   const raw=storage().getItem(key)
   if(raw){
    const data=JSON.parse(raw) as Profile
    if(data.version!==2||!count(data.mastery)||typeof data.cleared!=='boolean')throw Error()
    data.formMastery=Object.fromEntries(Object.entries(data.formMastery??{}).filter(([id,xp])=>playable(id)&&id!=='Ironclad'&&count(xp)))
    data.bestSurvival=count(data.bestSurvival??-1)?data.bestSurvival:0
    data.completedChests=count(data.completedChests)?data.completedChests:0
    data.enemyDefeats=count(data.enemyDefeats)?data.enemyDefeats:0
    data.jumps=count(data.jumps)?data.jumps:0
    data.shrines=count(data.shrines)?data.shrines:0
    data.forgedRecipes=Array.isArray(data.forgedRecipes)?[...new Set(data.forgedRecipes.filter(v=>Object.hasOwn(recipes,v)))]:[]
    data.frostAbilities=Array.isArray(data.frostAbilities)?[...new Set(data.frostAbilities.filter(v=>frostIds.some(id=>id===v)))]:[]
    data.fastClear=data.fastClear===true
    data.travelMetres=Number.isFinite(data.travelMetres)&&data.travelMetres>=0?data.travelMetres:0
    try{if(data.active!==null&&!valid(data.active))throw Error()}catch{failed=true;data.active=null}
    try{if(data.survival&&!validSurvival(data.survival))throw Error()}catch{failed=true;data.survival=null}
    data.minibossWon=data.minibossWon===true||data.cleared||!!data.active&&['rest','second','gate','beast','exit'].includes(data.active.phase)
    if(data.lastResult&&!validRunResult(data.lastResult))data.lastResult=null
    return data
   }
  }catch{failed=true}
  return {version:2,mastery:0,cleared:false,active:null,lastResult:null,formMastery:{},completedChests:0,travelMetres:0,minibossWon:false,enemyDefeats:0,jumps:0,shrines:0,forgedRecipes:[],frostAbilities:[],fastClear:false} as Profile
 }
 const profile=read()
 if(maxPlaytest){
  const xp=xpAt(50)
  profile.mastery=xp
  for(const id of playableCharacters)if(id!=='Ironclad')profile.formMastery[id]=xp
  profile.cleared=profile.minibossWon=profile.fastClear=true
  profile.completedChests=Math.max(15,profile.completedChests)
  profile.travelMetres=Math.max(10000,profile.travelMetres)
  profile.enemyDefeats=Math.max(1000,profile.enemyDefeats)
  profile.jumps=Math.max(250,profile.jumps)
  profile.shrines=Math.max(20,profile.shrines)
  profile.forgedRecipes=Object.keys(recipes)
  profile.frostAbilities=[...frostIds].slice(0,5)
 }
 return {profile,masteryFor(id:CharacterId){return id==='Ironclad'?profile.mastery:profile.formMastery[id]??0},unlocked(id:CharacterId){return characterUnlocked(id,profile)},get failed(){return failed},
  write(mastery:number,active:Save|null,clear=false,result?:RunResult,character:CharacterId=active?.character??result?.character??'Ironclad'){
   if(character==='Ironclad')profile.mastery=Math.max(profile.mastery,mastery);else if(playable(character))profile.formMastery[character]=Math.max(profile.formMastery[character]??0,mastery)
   if(result?.endless)profile.bestSurvival=Math.max(profile.bestSurvival??0,result.elapsed)
   if(result&&!result.endless&&profile.active&&active===null)profile.completedChests+=result.chests;profile.active=structuredClone(active);profile.cleared ||= clear;if(result){profile.lastResult=structuredClone(result);if(result.outcome==='clear'&&result.elapsed<=600)profile.fastClear=true}
   try{storage().setItem(key,JSON.stringify(profile));failed=false}catch{failed=true}
  }}
}
