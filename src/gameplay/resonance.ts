import {inscriptions} from './inscriptions.ts'
import type {Actor,Swarm} from './swarm'
import type {Spark} from './magic'
type Point={x:number,y:number,z:number}
type Key=keyof typeof inscriptions
const families=[
 ['ff703e','scorch healthy foes'],['86eaff','freeze'],['79bbff','arc to another foe'],['87dc78','root'],
 ['ffda70','heal on a kill'],['bd8bff','execute weakened foes'],['dc96ff','hasten your next skill'],['ceabff','pull inward'],
 ['93b8df','repel'],['ff8995','restore health'],['95ffdf','strike harder in motion'],['ff553e','scale with missing health'],
 ['94ffbd','hunt distant enemies'],['ffebae','deal double at 2–4 m'],['88dbab','slow'],['ad96ff','repeat against injured foes'],
 ['ffc454','earn coins on kills'],['a8c2ff','extend existing control'],['55deff','wash foes back and slow'],
 ['d1a876','punish rooted or frozen foes'],['bebaff','scale with distance'],['98eb91','heal at low health'],
 ['ffad66','scale with forged runes'],['fff4ca','scale with other families'],['ffdf49','trip on impact']
] as const
const patterns=['seeking dart','impact burst','close pulse','orbiting blade','moving wake','long shot','forked volley','defensive circle','outer ring','low-health nova']
const delays=[1.9,4,3.6,.48,2.2,2.6,3,4.5,3.2,5]
const glyphs='➶✷◉☽➤✦ϟ♢◎✚'
export const details=Object.fromEntries(Object.entries(inscriptions).map(([id,[name,t,f,k]])=>[
 id,[name,t,glyphs[k]!,id==='universal.U003'?'A spreading ground-level firefront scorches each foe once; double damage to healthy foes. 3.6s · Paired +35%.':id==='universal.U018'?'Plants a visible ice crystal that bursts after 0.78s, freezing nearby minor foes. 4.5s · Paired +35%.':patterns[k]+' · '+families[f]![1]+' · '+delays[k]+'s. '+(k===9?'Below 65% HP. ':'')+'Paired +35%.']
])) as unknown as Record<Key,readonly [string,0|1|2|3|4,string,string]>
export type Benefits={hp:number,maxHP:number,cooldown:number,coins:number,moving:boolean,level:number}
// A cast batch shares one spatial index and one visibility result per enemy.
// Keep original swarm ordering for equal distances and recheck HP per cast.
export class TargetBatch{
 private cells=new Map<number,Actor[]>()
 private visibility=new Map<Actor,boolean>()
 private ranges=new Map<number,Actor[]>()
 constructor(private s:Swarm,private p:Point){
  for(const a of s.actors){
   const k=this.key(a.motion.x,a.motion.z)
   let group=this.cells.get(k)
   if(!group)this.cells.set(k,group=[])
   group.push(a)
  }
 }
 private key(x:number,z:number){return 1024*Math.floor(x/8)+Math.floor(z/8)}
 query(r:number){
  const known=this.ranges.get(r)
  if(known)return known
  const p=this.p,found:Actor[]=[]
  const d=Math.ceil((r+6)/8)
  for(let x=-d;x<=d;x++)for(let z=-d;z<=d;z++){
   const cell=this.cells.get(this.key(p.x+x*8,p.z+z*8))
   if(!cell)continue
   for(const a of cell){
    if(a.hp<=0||a.friendly||Math.abs(a.y+.75-p.y)>=3||Math.hypot(a.motion.x-p.x,a.motion.z-p.z)>r+a.radius)continue
    if(!this.visibility.has(a))this.visibility.set(a,this.s.lineClear(p,{x:a.motion.x,y:a.y+.75,z:a.motion.z}))
    if(this.visibility.get(a))found.push(a)
   }
  }
  found.sort((a,b)=>this.s.actors.indexOf(a)-this.s.actors.indexOf(b))
  this.ranges.set(r,found);return found
 }
}
export function cast(id:Key,time:number,p:Point,s:Swarm,hit:(a:Actor,n:number)=>void,
 b:Benefits,owned:ReadonlySet<string>,runes:ReadonlySet<string>,emit:(spark:Spark)=>void,batch=new TargetBatch(s,p)){
 const [,tier,f,k,pair]=inscriptions[id]
 const colour='#'+families[f]![0],angle=time*(2.3+f*.065)
 const origin=k===3?{...p,x:p.x+2.4*Math.cos(angle),z:p.z+2.4*Math.sin(angle)}:p
 const dist=(a:Actor,o=p)=>Math.hypot(a.motion.x-o.x,a.motion.z-o.z)
 const point=(a:Actor)=>({x:a.motion.x,y:a.y+.75,z:a.motion.z})
 if(k===4&&!b.moving||k===9&&b.hp>b.maxHP*.65)return .25
 const range=[11,10,4,1.65,3,16,9,2.6,7,6][k]!
 const targets=batch.query(k===3?range+2.4:range).filter(a=>a.hp>0&&!a.friendly&&dist(a,origin)<=range+a.radius&&(k!==8||dist(a)>3)).sort((a,c)=>(dist(a)-dist(c))*(f===12||k===5?-1:1))
 const first=targets[0]
 if(!first)return .2
 const centre=k===1?point(first):origin
 const burst=f===24&&runes.has('banana-split')||id==='universal.U201'&&runes.has('meteor-shower')
 // Acquisition range selects an impact, not the blast boundary. Resolve splash
 // from the impact itself so the displayed radius and terrain cover agree.
 const impact=point(first)
 const local=(at:Point,r:number)=>s.actors.filter(a=>a.hp>0&&!a.friendly&&
  dist(a,at)<=r+a.radius&&Math.abs(point(a).y-at.y)<2.6&&s.lineClear(at,point(a)))
 const victims=burst?local(impact,3).sort((a,b)=>dist(a,impact)-dist(b,impact)).slice(0,6):
  k===1?local(impact,2.8):targets.slice(0,[0,5,6].includes(k)?k===6?3:1:7)
 const mark=(o:Point,shape:Spark['shape'],r:number,end?:Point)=>emit({...o,shape,r,end,colour,life:.24})
 if(burst)mark(point(first),'ring',3)
 if(f===24)emit({...p,end:point(first),colour,shape:'blade',r:.55,life:.68})
 else if(k===3)mark(origin,'blade',.45)
 else if([0,5,6].includes(k))for(const a of victims)mark(p,'ray',.1,point(a))
 else mark(centre,'ring',k===1?2.8:range)

 const base=[17,20,16,8,16,27,12,26,18,37][k]!*(1+tier*.12)*(owned.has(pair)?1.35:1)*(1+Math.min(40,b.level)*.018)
 for(const a of victims){
  if(a.hp<=0||a.friendly)continue
  let damage=base
  const ratio=a.hp/a.maxHp,d=dist(a)
  if(f===0&&ratio>.7||f===5&&ratio<.35||f===10&&b.moving||f===13&&d>=2&&d<=4||f===15&&ratio<.7||f===19&&(a.root||a.freeze))damage*=2
  if(f===11)damage*=2-b.hp/b.maxHP
  if(f===20)damage*=1+d*.09
  if(f===22)damage*=1+.3*runes.size
  if(f===23)damage*=1+.05*new Set([...owned].map(x=>inscriptions[x as Key]?.[2])).size
  if(!a.bossDamage){
   if(f===1||f===24)a.freeze=Math.max(a.freeze,f===1?.72:.35)
   if(id==='universal.U033'&&runes.has('briar-frost'))a.freeze=Math.max(a.freeze,1)
   if(f===3)a.root=Math.max(a.root,1.3)
   if(f===14||f===18)a.slow=Math.max(a.slow,1.6)
   if(f===17){if(a.freeze||a.root||a.slow){a.freeze=Math.min(2,a.freeze+.45)}else a.slow=.8}
   if(f===7||f===8||f===18){const force=(f===7?-4:f===8?7:3)/Math.max(.1,d);a.knockX=(a.motion.x-p.x)*force;a.knockZ=(a.motion.z-p.z)*force}
  }
  hit(a,Math.round(damage))
  if(a.hp<=0&&f===16)b.coins++
  if(a.hp<=0&&f===4)b.hp+=3
 }
 if(f===2){
  // A true secondary arc, never a second hit on the primary or a friendly unit.
  const next=local(impact,5).filter(a=>!victims.includes(a)).sort((a,b)=>dist(a,impact)-dist(b,impact))[0]
  if(next){hit(next,8);mark(impact,'ray',.12,point(next))}
 }
 if(f===6)b.cooldown=Math.max(0,b.cooldown-.35)
 if(f===9||f===21&&b.hp<b.maxHP*.5)b.hp+=f===9?2:5
 return delays[k]!
}
