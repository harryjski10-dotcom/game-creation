import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {createMovementScene} from '../src/rendering/movement-scene.ts'
import {ids} from '../src/gameplay/relics.ts'
export async function bench(){
 const original=new Map()
 function alternate(id){
  const key='ash.165.'+id+'R'
  if(!original.has(key))original.set(key,localStorage.getItem(key))
  localStorage.setItem(key,'1')
 }
 try{
 const g=createMovementScene(new NullEngine(),false,false,true)
 const tick=i=>g.update(1/60,{x:0,z:0,sprint:false,jump:false,dash:false,...i})
 const c=g.combat
 const result=[]
 for(const mode of ['Retro','Smooth']){
  g.setVisualMode(mode)
  for(const n of [5,25,50,100,180,ids.length]){
   g.selectCharacter('Gravecaller')
   alternate('Gravecaller')
   g.devLoad(n)
   const row=[mode,n,g.swarmCount,!!g.boss,!!g.roamingPartner]
   tick({special:true})
   for(let i=0;i<90;i++)tick({})
   g.render(1,1/60)
   row.push(c.signature.units.length,c.magic.owned.size,c.magic.forged.size)
   result.push(row)
  }
 }
 for(const id of ['Runesmith','Scrapling','Thornwalker','Rootkeeper','Ironclad','Rift Rider','Windstrider','Embermage','Runegolem','Frostweaver','Bloodforged']){
  g.selectCharacter(id);alternate(id);g.devLoad(25)
  tick({special:true})
  for(let i=0;i<8;i++){
   if(c.smith)c.forge(i)
   for(let j=0;j<65;j++)tick({attack:true})
   g.render(1,1/60)
  }
  result.push([id,c.weaponIndex,c.signature.cooldown,c.dealt])
 }
 return result
 }finally{for(const [key,value] of original)value===null?localStorage.removeItem(key):localStorage.setItem(key,value)}
}
