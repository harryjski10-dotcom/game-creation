export default async function mastery(load){
 const {Combat}=await load('combat'),{Movement}=await load('movement'),{characterKit,characters}=await load('characters'),{Swarm}=await load('swarm')
 const {KeyboardInput}=await load('input')
 const ok=(x,msg)=>{if(!x)throw Error(msg)}
 const input=new KeyboardInput({addEventListener(){}})
 ok(input.actionFor('KeyR')==='special','R action')
 input.poll({mapping:'standard',connected:true,axes:[],buttons:Array.from({length:16},(_,i)=>({pressed:i===4,value:0}))})
 ok(input.sample().special&&!input.sample().special,'LB edge')
 const xp=n=>50*n*(n-1)
 const make=()=>new Swarm(()=>0,[],()=>true)
 const idle={x:0,z:0,jump:false,dash:false,sprint:false}
 for(const id of Object.keys(characters)){
  const c=new Combat(),m=new Movement(undefined,[],200),s=make()
  m.setKit(characterKit(id));c.selectCharacter(id);c.reset();c.autoAttack=false
  c.attunement.excluded=0
  for(let level=1;level<=30;level++){
   c.run.mastery=xp(level)
   ok([0,1,2,3,4].filter(i=>c.has(i)).length===Math.min(5,Math.floor(level/5)),id+level)
   if(level===14||level===15){
    c.step(1/60,m,{...idle,special:true},s)
    ok((c.signature.cooldown>0)===(level===15),id+' signature')
   }
  }
  for(let i=0;i<250;i++){m.update(1/60,idle);c.step(1/60,m,idle,s)}
  ok(c.signature.cooldown>0&&Number.isFinite(c.hp),id+' cooldown')
  if(id==='Gravecaller')ok(c.signature.units.length===3,'graves')
  if(id==='Frostweaver')ok(m.skating,'skates')
  for(const [x,z] of [[0,-1],[-1,0],[1,0],[1,-1],[1,1],[-1,-1],[-1,1],[0,1]]){
   for(let t=0;t<60;t++)m.update(1/60,{...idle,x,z,aimYaw:0})
   ok(Math.abs(m.facing)<.01&&m.velocity.x*x+m.velocity.z*z>0,id+' facing')
  }
 }
 const c=new Combat(),s=make(),m=new Movement(undefined,[],200);m.position={x:0,y:0,z:0}
 c.selectCharacter('Gravecaller');c.reset();c.run.mastery=xp(25);c.attunement.excluded=1;c.autoAttack=false
 for(let cast=1;cast<=5;cast++){
  c.step(1/60,m,{...idle,attack:true},s)
  for(let j=0;j<80;j++)c.step(1/60,m,idle,s)
 }
 ok(c.signature.shots===5,'cast count')
 const probe=new Combat(),field=make()
 probe.selectCharacter('Gravecaller');probe.reset();probe.autoAttack=false;probe.run.mastery=xp(25);probe.attunement.excluded=0
 probe.signature.shots=4
 field.spawn('Barkbound',0,4)
 const enemy=field.actors[0],full=enemy.hp
 probe.step(1/60,m,{...idle,attack:true},field)
 for(let t=0;t<60;t++)probe.step(1/60,m,idle,field)
 ok(probe.signature.converts[0]===enemy&&enemy.hp===full&&probe.kills===1&&field.actors.length===0,'actual fifth shot')
 for(let i=0;i<4;i++)s.spawn('Hollowling',i+1,2)
 const a=s.actors[0];a.elite=true;ok(!c.signature.convert(a,s,c),'elite');a.elite=false
 ok(c.signature.convert(a,s,c)&&c.signature.convert(s.actors[0],s,c)&&!c.signature.convert(s.actors[0],s,c),'cap')
 ok(c.kills===2&&c.run.drops.length===0,'no double rewards')
 for(let i=0;i<910;i++)c.step(1/60,m,idle,s)
 ok(!c.signature.converts.length,'expiry')
 const {recipes}=await load('runes')
 for(const [id,recipe] of Object.entries(recipes)){
  recipe.requires.forEach(k=>c.magic.owned.add(k));ok(c.magic.forge(id),id)
 }
 for(let i=0;i<180;i++)c.step(1/60,m,idle,s)
 return '12 forms, levels 1-30, eight directions, gamepad, recruitment, '+c.magic.forged.size+' recipes'
}
