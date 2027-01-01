import {savePrefix,maxPlaytest} from './playtest'
import {ids,type Relic} from './relics'
const key=savePrefix+'ashwrought.v1.ability-discovery'
/** Discovery is informational only. It never grants or removes abilities. */
export function abilityDiscovery(storage:()=>Pick<Storage,'getItem'|'setItem'>){
 const entries=new Set<Relic>(maxPlaytest?ids:[]);let failed=false
 function read(){
  const raw=storage().getItem(key);if(raw===null)return
  const list:unknown=JSON.parse(raw)
  if(!Array.isArray(list)||list.some(id=>!ids.includes(id)))throw Error('Invalid discovery data')
  for(const id of list)entries.add(id)
 }
 try{read()}catch{failed=true}
 return {entries,get failed(){return failed},remember(earned:Iterable<Relic>){
  let changed=false
  for(const id of earned)if(ids.includes(id)&&!entries.has(id)){entries.add(id);changed=true}
  if(changed&&!failed)try{read();storage().setItem(key,JSON.stringify([...entries]))}catch{failed=true}
 }}
}
