import assert from 'node:assert/strict'
export default async function expansion(load){
 const {Combat}=await load('combat'),{Movement}=await load('movement'),{characterKit}=await load('characters'),{Swarm}=await load('swarm')
 const {ids}=await load('relics'),{recipes}=await load('runes'),{forms,xpAt,levelAt,weapons}=await load('expansion')
 const idle={x:0,z:0,jump:false,dash:false,sprint:false}
 const make=id=>{
  const c=new Combat(),m=new Movement(undefined,[],200),s=new Swarm(()=>0,[],()=>true)
  m.setKit(characterKit(id));m.position={x:0,y:0,z:0};c.selectCharacter(id);c.reset();c.autoAttack=false;c.invincible=true
  return {c,m,s,tick:(input={})=>{const i={...idle,...input};m.update(1/60,i);c.step(1/60,m,i,s)}}
 }
 for(let l=1;l<=50;l++){assert.equal(levelAt(xpAt(l)),l);if(l>1)assert.equal(levelAt(xpAt(l)-1),l-1)}
 assert.equal(levelAt(999999),50);assert.equal(xpAt(50),110000)
 for(const elite of [false,true,'boss','wall','dead']){
  const {c,s,tick}=make('Scrapling')
  assert(s.spawn('Barkbound',0,10))
  const a=s.actors[0];a.hp=a.maxHp=elite==='dead'?1:1000;a.elite=elite===true
  if(elite==='boss')a.bossDamage=n=>{a.hp-=n;return n}
  if(elite==='wall')s.lineClear=()=>false
  for(let i=0;i<90;i++)tick({grapple:i===0})
  assert.equal(a.hp<1000,elite!=='wall')
  if(elite==='dead'){assert.equal(c.kills,1);assert.equal(c.run.drops.length,1)}
  assert(Math.abs(a.motion.z-(elite===true?5.9:elite?10:1.8))<.02,'pull '+elite+' '+a.motion.z)
  assert(!c.reel.tip)
 }
 const {c:smith}=make('Runesmith')
 smith.signature.cooldown=14
 for(let i=1;i<8;i++){
  const w=weapons[i];smith.run.level=w.level-1;assert(!smith.forge(i))
  smith.run.level++;assert(smith.forge(i));smith.forgeTime=0;assert.equal(smith.signature.cooldown,14)
 }
 smith.reset();assert.equal(smith.weaponIndex,0)
 const storage=globalThis.localStorage
 try{
  for(const [id,form] of Object.entries(forms)){
   assert.equal(form.skins.length,5);assert.equal(form.upgrades.length,3)
   for(const alt of [0,1]){
    globalThis.localStorage={getItem:()=>String(alt)}
    const {c,s,tick}=make(id);c.run.mastery=110000
    s.spawn('Barkbound',0,2);s.actors[0].hp=s.actors[0].maxHp=100000
    tick({special:true});assert.equal(c.signature.alternate,!!alt,id)
    if(alt)assert.equal(c.signature.cooldown,form.cd*.85)
    for(let i=0;i<540;i++)tick({attack:true})
    assert(Number.isFinite(c.dealt)&&c.dealt>0,id)
   }
  }
 }finally{if(storage)globalThis.localStorage=storage;else delete globalThis.localStorage}
 for(const n of [5,25,50,100,180,ids.length]){
  const {c,s,tick}=make('Gravecaller');c.run.mastery=110000
  ids.slice(0,n).forEach(k=>c.magic.owned.add(k))
  for(const r of Object.keys(recipes))if(c.magic.canForge(r))c.magic.forge(r)
  const count=n===5?10:n===25?20:22
  for(let i=0;i<count;i++){
   const q=i*2*Math.PI/count
   assert(s.spawn('Hollowling',6*Math.sin(q),6*Math.cos(q)))
   s.actors[i].hp=s.actors[i].maxHp=100000000
  }
  const frames=n===ids.length?108000:600,start=performance.now()
  for(let i=0;i<frames;i++)tick({special:i%2000===0})
  console.log(n,'abilities',frames,'frames',((performance.now()-start)/frames).toFixed(3),'ms/simulation step')
  assert.equal(c.magic.owned.size,n);assert(Number.isFinite(c.dealt));assert(c.dealt>0)
  if(n===ids.length)assert.equal(c.magic.forged.size,Object.keys(recipes).length)
  c.reset();assert(!c.magic.owned.size&&!c.magic.forged.size&&!c.magic.sparks.length)
 }
 return 'Phase 16.5 passed'
}
