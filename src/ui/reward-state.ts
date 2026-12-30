import type {Combat} from '../gameplay/combat'
import {catalogue,tiers,colours,type Relic} from '../gameplay/relics'
import {upgrades,type Upgrade} from '../gameplay/progression'
export type RewardCard={id:Relic|Upgrade;name:string;description:string;label:string;colour:string}
export function rewardState(c:Combat){
 const chest=c.magic.offers.length>0
 const cards:RewardCard[]=chest?c.magic.offers.map(id=>{const [name,tier,,description]=catalogue[id];return {id,name,description,label:tiers[tier],colour:colours[tier]}}):
 c.run.choices.map(id=>{const [name,description]=upgrades[id];return {id,name,description,label:'Rank '+(c.run.ranks[id]+1),colour:'#e7c07b'}})
 return {chest,cards}
}
