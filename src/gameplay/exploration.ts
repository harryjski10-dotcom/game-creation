import {savePrefix,maxPlaytest} from './playtest'
import type {Combat} from './combat'
import {recipes,type RuneId} from './runes'

export type StationKind='shrine'|'forge'|'fountain'|'merchant'
export type Station={id:string,kind:StationKind,name:string,x:number,y:number,z:number}
export type Secret={id:string,name:string,x:number,y:number,z:number}
type Point={x:number,y:number,z:number}
export const forgePrice=12
export const shrineNames=['Shrine of the Blade','Shrine of the Heart','Shrine of the Wind','Shrine of Gathering'] as const
export const shrineRanks=['power','life','speed','reach'] as const
export const merchantStock={
 scroll:{name:'Sealed scroll',price:14,description:'Choose one of three new abilities.'},
 remedy:{name:'Herbal draught',price:6,description:'Restore 50 HP.'},
 steel:{name:'Honed edge',price:10,description:'Gain one Warborn rank (+15% base attack damage).'},
 vitality:{name:'Heartstone',price:10,description:'Gain 30 maximum and current HP.'}
} as const
export type Purchase=keyof typeof merchantStock
type Option={id:string,name:string,description:string,price:number,disabled?:string}
export class Exploration{
 nearby?:Station
 readonly used=new Set<string>()
 readonly secretsFound=new Set<string>()
 message=''
 messageRevision=0
 constructor(readonly stations:readonly Station[],readonly secrets:readonly Secret[]){}
 reset(){
  this.nearby=undefined;this.used.clear();this.secretsFound.clear();this.message='';this.messageRevision++
 }
 notify(message:string){this.message=message;this.messageRevision++}
 scan(pos:Point,c:Combat,clear:(a:Point,b:Point,site:Point)=>boolean,active:boolean){
  this.nearby=undefined
  if(!active||c.paused||c.defeated)return
  let best=4.5
  const eye={...pos,y:pos.y+1.2}
  for(const station of this.stations){
   const d=Math.hypot(pos.x-station.x,pos.z-station.z)
   if(d>=best||Math.abs(pos.y-station.y)>2.4||!clear(eye,{...station,y:station.y+1.2},station))continue
   best=d;this.nearby=station
  }
  for(const secret of this.secrets){
   if(this.secretsFound.has(secret.id)||Math.hypot(pos.x-secret.x,pos.z-secret.z)>4||Math.abs(pos.y-secret.y)>2.3||
      !clear(eye,{...secret,y:secret.y+1.2},secret))continue
   this.secretsFound.add(secret.id);c.run.earnCoins(5)
   this.notify('Discovered '+secret.name+' · +5 coins')
  }
 }
 options(c:Combat,station=this.nearby):Option[]{
  if(!station)return []
  const used=this.used.has(station.id)
  if(station.kind==='shrine'){
   const rank=shrineRanks[Number(station.id.split(':')[1])]!
   const text={power:'+15% base attack damage',life:'+30 max and current HP',speed:'+8% movement speed',reach:'+1.5m pickup radius'}
   return [{id:'blessing',name:'Receive blessing',description:text[rank],price:0,disabled:used?'Already blessed this run':undefined}]
  }
  if(station.kind==='fountain')return [{id:'heal',name:'Drink from the spring',description:'Restore all missing HP.',price:0,disabled:used?'Spring exhausted this run':c.hp>=c.maxHP?'Health already full':undefined}]
  if(station.kind==='merchant')return Object.entries(merchantStock).map(([id,item])=>({id,...item,disabled:this.used.has(station.id+':'+id)?'Already purchased here':id==='remedy'&&c.hp>=c.maxHP?'Health already full':c.run.coins<item.price?'Not enough coins':undefined}))
  return (Object.entries(recipes) as [RuneId,(typeof recipes)[RuneId]][]).map(([id,r])=>({
   id,name:r.name,description:r.description,price:forgePrice,
   disabled:c.magic.forged.has(id)?'Forged this run':r.requires.some(j=>!c.magic.owned.has(j)||c.magic.borrowed.has(j))?'Requires both source abilities':c.run.coins<forgePrice?'Not enough coins':undefined
  }))
 }
 // Caller rescans actual player position before each operation. A dialog's station
 // ID is a lease and cannot buy from a different station after movement/reset.
 act(c:Combat,stationId:string,id:string):boolean{
  const s=this.nearby
  if(!s||s.id!==stationId||c.paused||c.defeated)return false
  const option=this.options(c,s).find(o=>o.id===id)
  if(!option||option.disabled)return false
  if(s.kind==='forge'){
   if(!c.magic.forge(id as RuneId))return false
   // The synchronous validation above ensures spendCoins cannot fail.
   c.run.spendCoins(option.price)
  }else if(s.kind==='merchant'){
   if(id==='scroll'&&!c.magic.available)return false
   if(!c.run.spendCoins(option.price))return false
   if(id==='scroll')c.magic.draft()
   this.used.add(s.id+':'+id)
   if(id==='remedy')c.hp=Math.min(c.maxHP,c.hp+50)
   if(id==='steel')c.run.ranks.power++
   if(id==='vitality'){c.run.ranks.life++;c.hp+=30}
  }else{
   this.used.add(s.id)
   if(s.kind==='fountain')c.hp=c.maxHP
   else{
    const rank=shrineRanks[Number(s.id.split(':')[1])]!
    c.run.ranks[rank]++
    if(rank==='life')c.hp+=30
   }
  }
  this.notify(s.kind==='forge'?'Forged '+option.name:option.name+' · '+option.description)
  return true
 }
}

const codexKey=savePrefix+'ashwrought.v1.rune-codex'
export function runeCodex(storage:()=>Pick<Storage,'getItem'|'setItem'>){
 const entries=new Set<RuneId>(maxPlaytest?Object.keys(recipes) as RuneId[]:[])
 let failed=false
 function read(){
  const raw=storage().getItem(codexKey)
  if(raw===null)return
  const data:unknown=JSON.parse(raw)
  if(!Array.isArray(data)||data.some(v=>typeof v!=='string'||!Object.hasOwn(recipes,v)))throw Error('Invalid Rune Codex')
  for(const id of data)entries.add(id as RuneId)
 }
 try{read()}catch{failed=true}
 return {entries,get failed(){return failed},remember(id:RuneId){
  if(entries.has(id))return
  entries.add(id)
  if(!failed)try{read();storage().setItem(codexKey,JSON.stringify([...entries]))}catch{failed=true}
 }}
}
