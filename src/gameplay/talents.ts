import type {CharacterId} from './characters'
import type {Actor} from './swarm'
// Five situational passives per form. A shared recovery stops area attacks
// from paying out once per enemy. No extra input or animation state.
const seals:Record<CharacterId,readonly [string,string]>={
 Ironclad:['Bastion','Gain a guard charge'],
 Embermage:['Pyre','Deal 20 bonus damage'],
 Thornwalker:['Briar','Root for 2s'],
 'Rift Rider':['Slipstream','Repel and slow for 1s'],
 Runegolem:['Fault','Stagger and push back'],
 Gravecaller:['Reaping','Drain 4 HP'],
 Bloodforged:['Frenzy','Add 35% of missing HP as damage'],
 Scrapling:['Salvage','Recover one coin'],
 Rootkeeper:['Canopy','Restore 7 HP'],
 Runesmith:['Anvil','Add 8 damage per rune plus 10'],
 Windstrider:['Gale','Recharge skill by 1.5s'],
 Frostweaver:['Winter','Freeze for 1.5s']
}
import {arts} from './mastery-arts'
const conditions=['against healthy enemies (+6 damage)','after taking damage (+3 HP)','below half health (+12 damage)','against wounded enemies (slow)','every fifth hit (skill recharge)']
export function talents(id:CharacterId){
 const [seal,action]=seals[id]
 return arts[id].slice(0,5).map((name,i)=>({name:String(name),description:['Opening strike','Second technique','Jump attack','Finisher','Faster chain'][i]+' · '+seal+' · '+action+' '+conditions[i]+'. Shared 2s recovery.'}))
}
export class Attunement{
 excluded=-1
 hits=0
 ready=0
 trigger(c:{has:(i:number)=>boolean,character:CharacterId,hp:number,maxHP:number,elapsed:number,guard:number,hurt:number,cooldown:number,run:{earnCoins:(n:number)=>void},magic:{forged:Set<unknown>}},a:Actor){
  if(this.excluded<0)return 0
  this.hits++
  if(c.elapsed<this.ready)return 0
  const tests=[a.hp>=a.maxHp*.85,c.hurt>0,c.hp<c.maxHP*.5,a.hp<a.maxHp*.4,this.hits%5===0]
  const index=[4,3,2,1,0].find(i=>c.has(i)&&tests[i])??-1
  if(index<0)return 0
  if(index===1)c.hp=Math.min(c.maxHP,c.hp+3)
  if(index===3&&!a.bossDamage)a.slow=Math.max(a.slow,.85)
  if(index===4)c.cooldown=Math.max(0,c.cooldown-.5)
  const bonus=index===0?6:index===2?12:0
  this.ready=c.elapsed+2
  switch(c.character){
   case 'Ironclad':c.guard=Math.min(3,c.guard+1);break
   case 'Embermage':return bonus+20
   case 'Thornwalker':if(!a.bossDamage)a.root=Math.max(a.root,2);else return bonus+14;break
   case 'Rift Rider':if(!a.bossDamage)a.slow=Math.max(a.slow,1);else return bonus+12;break
   case 'Runegolem':if(!a.bossDamage){a.motion.interrupt();a.root=Math.max(.6,a.root)}else return bonus+16;break
   case 'Gravecaller':return bonus+4
   case 'Bloodforged':return bonus+Math.ceil((c.maxHP-c.hp)*.35)
   case 'Scrapling':c.run.earnCoins(1);break
   case 'Rootkeeper':c.hp=Math.min(c.maxHP,c.hp+7);break
   case 'Runesmith':return bonus+10+8*c.magic.forged.size
   case 'Windstrider':c.cooldown=Math.max(0,c.cooldown-1.5);break
   case 'Frostweaver':if(!a.bossDamage)a.freeze=Math.max(a.freeze,1.5);else return bonus+12
  }
  return bonus
 }
}
