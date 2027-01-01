import {levelAt} from './expansion.ts'
export const blessingInterval=5
export const campaignBlessingInterval=3
export const rewards={Hollowling:5,Barkbound:15,Thornstalker:10,Ruinboar:15,Blightwisp:20,Sporekeeper:20,Duskfang:10}
export const upgrades={
 power:['Warborn','+15% attack damage','✦'],
 life:['Ironheart','+30 maximum and current HP','♥'],
 speed:['Swift Step','+8% run and sprint speed','➤'],
 reach:['Lodestone','+1.5 m pickup radius','◎'],
 haste:['Quickdraw','+12% sword attack rate','⚔'],
 wisdom:['Insight','+20% XP from drops','✧'],
 shield:['Resonance','+15% Shieldquake recharge rate','◈'],
 renewal:['Regrowth','Recover 1 HP per second','✚']
} as const
export type Upgrade=keyof typeof upgrades
type Point={x:number,y:number,z:number}
type Drop=Point&{xp:number,coins:number}
const empty=()=>({power:0,life:0,speed:0,reach:0,haste:0,wisdom:0,shield:0,renewal:0})
export class Progression{
 interval=blessingInterval
 level=1;xp=0;coins=0;mastery=0;earned=0
 // null means an older checkpoint did not record the full run total.
 coinsEarned:number|null=0;masteryEarned:number|null=0
 ranks=empty()
 choices:Upgrade[]=[]
 drops:Drop[]=[]
 private pool:Drop[]=[]
 private readonly random:()=>number
 constructor(random=Math.random){this.random=random}
 get nextBlessing(){return this.level+this.interval-this.level%this.interval}
 earnCoins(amount:number){
  if(!Number.isSafeInteger(amount)||amount<0)return
  this.coins+=amount;if(this.coinsEarned!==null)this.coinsEarned+=amount
 }
 spendCoins(amount:number){
  if(!Number.isSafeInteger(amount)||amount<0||this.coins<amount)return false
  this.coins-=amount;return true
 }
 get target(){return 25+15*(this.level-1)}
 bossReward(value:number){this.mastery+=value;if(this.masteryEarned!==null)this.masteryEarned+=value}
 get masteryLevel(){return levelAt(this.mastery)}
 get paused(){return this.choices.length>0}
 reset(){
  this.interval=blessingInterval;this.level=1;this.xp=this.coins=this.earned=0;this.coinsEarned=this.masteryEarned=0;this.ranks=empty();this.choices=[]
  this.pool.push(...this.drops);this.drops.length=0
 }
 drop(kind:keyof typeof rewards,x:number,y:number,z:number){
  const xp=rewards[kind],coins=Math.ceil(xp/10)
  // Keep the visual pool bounded, preserving reward totals in dense crowds.
  if(this.drops.length>=256){
   let best=this.drops[0]!,distance=Infinity
   for(const d of this.drops){
    const r=(d.x-x)**2+(d.z-z)**2+(d.y-y)**2
    if(r<distance){best=d;distance=r}
   }
   best.xp+=xp;best.coins+=coins;return
  }
  this.drops.push(Object.assign(this.pool.pop()??{}, {x,y,z,xp,coins}))
 }
 collect(p:Point,clear:(a:Point,b:Point)=>boolean,bonus=0){
  if(this.paused)return
  const radius=6+bonus+1.5*this.ranks.reach
  for(let i=this.drops.length-1;i>=0;i--){
   const d=this.drops[i]!
   if((d.x-p.x)**2+(d.z-p.z)**2>radius*radius||Math.abs(d.y-p.y)>2.5||
     !clear({x:p.x,y:p.y+.75,z:p.z},{x:d.x,y:d.y+.6,z:d.z}))continue
   const value=Math.round(d.xp*(1+.2*this.ranks.wisdom))
   this.xp+=value;this.mastery+=d.xp;this.earned+=value;this.earnCoins(d.coins);if(this.masteryEarned!==null)this.masteryEarned+=d.xp
   this.pool.push(d);this.drops[i]=this.drops.at(-1)!;this.drops.pop()
  }
  this.offer()
 }
 private offer(){
  // Keep overflow for the next pass if a pickup crosses multiple milestones.
  while(this.xp>=this.target){
   this.xp-=this.target;this.level++
   if(this.level%this.interval===0){this.prepareChoices();return}
  }
 }
 private prepareChoices(){
  const keys=Object.keys(upgrades) as Upgrade[]
  while(this.choices.length<3)this.choices.push(keys.splice(Math.floor(this.random()*keys.length),1)[0]!)
 }
 choose(index:number){
  const key=this.choices[index]
  if(!key)return
  this.ranks[key]++;this.choices=[];this.offer()
  return key
 }
}
