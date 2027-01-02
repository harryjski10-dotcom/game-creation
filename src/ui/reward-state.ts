import type {Combat} from '../gameplay/combat'
import {catalogue,tiers,colours,type Relic} from '../gameplay/relics'
import {upgrades,type Upgrade} from '../gameplay/progression'
import {inscriptions} from '../gameplay/inscriptions'
import {recipes,type RuneId} from '../gameplay/runes'
export type RewardCard={id:Relic|Upgrade;name:string;description:string;label:string;colour:string;synergy?:string}
function synergy(c:Combat,id:Relic){
 const notes:string[]=[]
 const entry=inscriptions[id as keyof typeof inscriptions]
 const earned=(source:Relic)=>c.magic.owned.has(source)&&!c.magic.borrowed.has(source)
 if(entry&&c.magic.owned.has(entry[4] as Relic))notes.push('+35% damage with '+catalogue[entry[4] as Relic][0])
 for(const owned of c.magic.owned){
  if(owned===id||!earned(owned))continue
  const existing=inscriptions[owned as keyof typeof inscriptions]
  if(existing?.[4]===id)notes.push(catalogue[owned][0]+' gains 35% damage')
 }
 for(const [key,recipe] of Object.entries(recipes)){
  if(!c.magic.forged.has(key as RuneId)&&recipe.requires.includes(id)&&recipe.requires.every(source=>source===id||earned(source)))
   notes.push('Forge unlock: '+recipe.name)
 }
 return notes.length?notes.join(' · '):undefined
}
export function rewardState(c:Combat){
 const chest=c.magic.offers.length>0
 const cards:RewardCard[]=chest?c.magic.offers.map(id=>{const [name,tier,,description]=catalogue[id];return {id,name,description,label:tiers[tier],colour:colours[tier],synergy:synergy(c,id)}}):
 c.run.choices.map(id=>{const [name,description]=upgrades[id];return {id,name,description,label:'Rank '+(c.run.ranks[id]+1),colour:'#e7c07b'}})
 return {chest,cards}
}
