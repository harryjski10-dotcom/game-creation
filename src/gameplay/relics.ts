export const tiers=['Common','Uncommon','Rare','Epic','Legendary','Mythic'] as const
export const colours=['#e4dbba','#87e6ac','#80caff','#dba1ff','#ffd173','#ff9595'] as const
const weights=[36,24,14,7,3,1]
import {recipes} from './runes.ts'
import {inscriptions} from './inscriptions.ts'
import {details} from './resonance.ts'
export const catalogue={
 'universal.fireball':['Fireball',0,'☄','Launch a fiery bolt that bursts on impact.'],
 'universal.swift':['Swift Step',0,'➤','Run and sprint 15% faster.'],
 'universal.vitality':['Vitality',0,'♥','Gain 40 health and maximum HP.'],
 'universal.iron':['Iron Skin',0,'⬟','Reduce incoming damage by 20%.'],
 'universal.magnet':['Arcane Magnet',0,'◎','Reach drops from 3 metres farther away.'],
 'universal.fury':['Fury',1,'⚔','Swing your sword 25% faster.'],
 'universal.bolt':['Frostbolt',1,'❄','Launch a shard that slows its target for 2 seconds.'],
 'universal.blade':['Crescent Blade',1,'☽','A silver blade sweeps through nearby foes.'],
 'universal.regrowth':['Regrowth',1,'✚','Restore 3 HP each second.'],
 'universal.feather':['Featherstep',1,'⇈','Increase jump speed by 20%.'],
 'universal.storm':['Frost Storm',2,'❅','Freeze and damage enemies around you.'],
 'universal.chain':['Chain Lightning',2,'ϟ','Arc between up to four enemies.'],
 'universal.orb':['Solar Orb',2,'☀','A sphere of sunlight burns enemies in its path.'],
 'universal.root':['Entanglement',2,'♧','Root enemies in a patch of twisting vines.'],
 'universal.guardian':['Spectral Guardian',3,'♜','A spirit follows you and fires at nearby foes.'],
 'universal.trail':['Ember Trail',3,'♨','Leave burning embers as you move.'],
 'universal.well':['Gravity Well',3,'◉','Pull nearby enemies towards a dark vortex.'],
 'universal.thunder':['Thunderheart',4,'ϟ','Call down lightning on up to eight enemies.'],
 'universal.oath':["Guardian’s Oath",4,'♢','Block a hit. The barrier renews after 8 seconds.'],
 'universal.rime':['Rime Path',1,'❆','Leave patches of slowing ice behind you as you move.'],
 'universal.halo':['Ice Halo',1,'◯','A rotating ring chills nearby enemies.'],
 'universal.bell':['Glacial Bell',2,'♢','Freeze minor enemies in a pulse every six seconds.'],
 'universal.echo':['Arcane Echo',5,'✧','Every fourth eligible spell casts twice.'],
 ...details
} as const
export type Relic=keyof typeof catalogue
export const frostIds:readonly Relic[]=['universal.bolt','universal.storm','universal.rime','universal.halo','universal.bell']
export const ids=Object.keys(catalogue) as Relic[]
export class Treasure{
 owned=new Set<Relic>()
 readonly borrowed=new Set<Relic>()
 opened=new Set<number>()
 fromChest=false
 offers:Relic[]=[]
 nearby=-1
 get available(){return ids.filter(id=>!this.owned.has(id)||this.borrowed.has(id)).length}
 // Two roaming bosses and a wave may award picks on the same tick.
 extraEndlessPicks=0
 endlessReward(){
  if(this.offers.length)this.extraEndlessPicks=Math.min(this.available,this.extraEndlessPicks+1)
  else this.draft()
 }
 reset(){this.extraEndlessPicks=0;this.fromChest=false;this.borrowed.clear();this.owned.clear();this.opened.clear();this.offers=[];this.nearby=-1}
 open(random=Math.random){
  if(this.nearby<0||this.opened.has(this.nearby)||this.offers.length)return
  this.draft(random,true)
 }
 draft(random=Math.random,chest=false){
  if(this.offers.length)return
  const pool=ids.filter(id=>!this.owned.has(id)||this.borrowed.has(id))
  if(!pool.length)return
  this.fromChest=chest
  const count=Math.min(3,pool.length)
  const partners=new Set<string>()
  const earned=new Set([...this.owned].filter(id=>!this.borrowed.has(id)))
  for(const id of earned){
   const entry=inscriptions[id as keyof typeof inscriptions]
   if(entry)partners.add(entry[4])
  }
  // Both directions matter: taking a partner can strengthen an earned spell,
  // or a new spell can already have its partner in the player's build.
  for(const id of pool){const entry=inscriptions[id as keyof typeof inscriptions];if(entry&&earned.has(entry[4] as Relic))partners.add(id)}
  for(const recipe of Object.values(recipes))if(recipe.requires.some(id=>earned.has(id)))recipe.requires.forEach(id=>partners.add(id))
  const weight=(id:Relic)=>weights[catalogue[id][1]]!*(partners.has(id)?12:1)
  while(this.offers.length<count){
   let draw=random()*pool.reduce((sum,id)=>sum+weight(id),0)
   const index=pool.findIndex(id=>(draw-=weight(id))<0)
   this.offers.push(pool.splice(index,1)[0]!)
  }
  if(chest)this.opened.add(this.nearby);this.nearby=-1
 }
 choose(i:number){
  const id=this.offers[i]
  if(!id)return
  this.borrowed.delete(id);this.owned.add(id);this.offers=[];this.fromChest=false
  if(this.extraEndlessPicks>0){this.extraEndlessPicks--;this.draft();if(!this.offers.length)this.extraEndlessPicks=0}
  return id
 }
}
