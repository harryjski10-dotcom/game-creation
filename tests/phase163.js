export default async function verify(load){
 const {Combat}=await load('combat'),{Movement}=await load('movement'),{characterKit,characters}=await load('characters'),{Swarm}=await load('swarm'),{Round}=await load('round'),{talents}=await load('talents')
 const ok=(x,msg)=>{if(!x)throw Error(msg)}
 const results=[]
 for(const id of Object.keys(characters)){
  const c=new Combat(),m=new Movement(undefined,[],200),s=new Swarm(()=>0,[],()=>true)
  c.selectCharacter(id);c.reset();m.setKit(characterKit(id));c.autoAttack=false
  const tick=(input={})=>{let i={x:0,z:0,sprint:false,dash:false,jump:false,...input};m.update(1/60,i);c.step(1/60,m,i,s)}
  tick();tick({jump:true});for(let i=0;i<10;i++)tick()
  ok(!m.grounded,id+' jump')
  tick({attack:true})
  ok(m.traversal.plunge,id+' plunge')
  for(let i=0;i<90&&!m.grounded;i++){ok(!c.effects.some(e=>e.kind==='slam'),id+' early');tick()}
  ok(m.grounded&&c.effects.filter(e=>e.kind==='slam').length===1,id+' land')
  for(let i=0;i<50;i++)tick()
  c.run.mastery=43500;c.attunement.excluded=2
  const beats=[],shots=[]
  for(let i=0;i<300;i++){
   const before=c.swinging;tick({attack:!before})
   if(!before&&c.swinging)beats.push(c.combo)
   if(c.playerProjectiles.length)shots.push(c.playerProjectiles.length)
  }
  ok(beats.includes(0)&&beats[0]===1,id+' combo '+beats)
  ok(c.spec.kind==='melee'||Math.max(...shots)>=2,id+' volley')
  ok(talents(id).length===5,id)
  for(let i=0;i<5;i++){c.attunement.excluded=i;ok(talents(id).filter((_,j)=>c.has(j)).length===5,id)}
  c.run.mastery=43500;ok(c.evolved,id+' evolution')
  results.push([id,beats.slice(0,5),Math.max(0,...shots)])
 }
 const r=new Round();r.endless=true
 for(let i=1;i<=10000;i++){ok(r.wave===i&&r.fighting&&r.activeCap<=22,'endless '+i);r.step(r.total)}
 const normal=new Round()
 const {Exploration}=await load('exploration'),{Gates}=await load('gates'),{survivalBonus}=await load('swarm')
 const trader=new Exploration([],[]),buyer=new Combat()
 buyer.run.earnCoins(500)
 trader.nearby={id:'merchant',kind:'merchant'}
 ok(trader.act(buyer,'merchant','steel')&&buyer.run.ranks.power===1&&!trader.act(buyer,'merchant','steel'),'shop')
 buyer.magic.nearby=0;buyer.magic.open();ok(buyer.magic.offers.length===3,'chest')
 buyer.choose(0);ok(buyer.magic.owned.size===1,'loot')
 trader.nearby={id:'forge',kind:'forge'}
 buyer.magic.owned.add('universal.fireball');buyer.magic.owned.add('universal.bolt')
 ok(trader.act(buyer,'forge','thermal-cycle')&&buyer.magic.forged.size===1,'forge')
 const {snapshot,journal,restore}=await load('checkpoint')
 let raw=null
 const storage=()=>({getItem:()=>raw,setItem:(_,value)=>{raw=value}})
 const saves=journal(storage),pos={x:0,y:0,z:0}
 const campaign=snapshot(new Combat(),new Exploration([],[]),normal,pos,new Set())
 r.step(9);buyer.elapsed=12345;buyer.hp=55
 saves.profile.survival={...snapshot(buyer,trader,r,pos,new Set()),encounterIn:18,roamers:[{kind:'beast',x:9,z:2,hp:5012,maxHp:9000,phase:2}]}
 saves.write(0,campaign)
 const reload=journal(storage),saved=reload.profile.survival
 ok(saved&&reload.profile.active.ticks===0&&!reload.failed,'separate saves')
 const resumed=new Round(),hero=new Combat()
 resumed.endless=true
 restore(saved,hero,new Exploration([],[]),resumed)
 ok(resumed.wave===10001&&resumed.defeated===9&&hero.elapsed===12345&&hero.hp===55&&hero.magic.forged.size===1,'late survival restore')
 resumed.step(resumed.remaining)
 ok(resumed.wave===10002&&resumed.fighting,'resume keeps spawning')
 const horde=new Swarm(()=>0,[],()=>true,()=>.5)
 horde.endless=true;horde.wave=10002
 const spawn=horde.spawn.bind(horde)
 horde.spawn=(kind,x,z)=>kind==='Hollowling'&&spawn(kind,x,z)
 ok(horde.seedNear(pos,1)===1,'fallback when enemy cannot fit')
 const gates=new Gates()
 gates.unlock(true);gates.step(2,0,122,122);gates.step(.01,0,122,124)
 ok(gates.stage==='arena'&&gates.victorious(),'arena')
 gates.step(2,0,0,0);gates.step(.01,0,21,23);ok(gates.stage==='complete','victory')
 ok(survivalBonus(10000)>survivalBonus(41)&&survivalBonus(41)>survivalBonus(40),'hp')
 for(let i=1;i<=40;i++){
  while(normal.breakTicks||normal.phase==='rest')normal.step()
  ok(normal.wave===i,'normal '+i);normal.step(normal.total)
  if(i===20)ok(normal.phase==='sentinel'&&normal.win(),'sentinel')
 }
 ok(normal.phase==='gate','gate');normal.phase='beast';ok(normal.win()&&normal.phase==='exit','beast')
 return [results,r.wave,normal.phase]
}
