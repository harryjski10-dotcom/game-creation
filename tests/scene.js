export default async function verifyScene(){
const {NullEngine}=await import('/node_modules/@babylonjs/core/Engines/nullEngine.js')
const {createMovementScene}=await import('/src/rendering/movement-scene.ts')
const game=createMovementScene(new NullEngine(),false,false,true)
const tick=(o={})=>game.update(1/60,{x:0,z:0,dash:false,jump:false,sprint:false,...o})
let report=[]
for(const id of ['Ironclad','Embermage','Thornwalker','Rift Rider','Runegolem','Gravecaller','Bloodforged','Scrapling','Rootkeeper','Runesmith','Windstrider','Frostweaver']){
 game.campaign(false,'balanced',false,id,true,4)
 const c=game.combat;c.autoAttack=false;c.invincible=true
 tick();tick({attack:true,jump:true})
 for(let i=0;i<85&&!game.movement.grounded;i++)tick()
 const hit=c.effects.find(e=>e.kind==='slam')
 if(!hit)throw Error('no dive '+id)
 for(let i=0;i<30;i++)tick()
 tick({attack:true})
 for(let i=0;i<60&&c.swinging&&!c.playerProjectiles.length;i++)tick()
 const socket=c.socket(1)
 if(c.spec.kind!=='melee'&&!socket)throw Error('socket '+id)
 report.push([id,hit.y,socket?.y])
}
game.round.ticks=40*900;game.round.encounterIn=0;tick();game.round.encounterIn=0;tick()
report.push([game.round.wave,game.boss?.kind,game.roamingPartner?.kind,game.cinematic.active])
if(!game.roamingPartner||game.cinematic.active||game.swarmCount===0)throw Error('roaming encounter')
 const {summonView}=await import('/src/rendering/summons.ts')
 const renderAllies=summonView(game.scene)
 for(const id of ['Gravecaller','Runesmith','Scrapling','Frostweaver','Runegolem']){
  game.campaign(false,'balanced',false,id,true,0)
  const combat=game.combat
  combat.run.mastery=43500;combat.autoAttack=false;combat.invincible=true
  tick({special:true})
  for(let frame=0;frame<125;frame++){tick();renderAllies(combat.signature,0)}
  const expected=id==='Gravecaller'||id==='Runesmith'?5:id==='Scrapling'?1:0
  if(combat.signature.units.length!==expected||combat.signature.cooldown<=0)throw Error(id+' special')
  if(id==='Runegolem'&&combat.signature.pulses!==3)throw Error('slam pulses')
  report.push([id,combat.signature.units.length])
 }
game.devWave(20)
const c=game.combat
c.invincible=true
const advance=()=>{
 if(game.cinematic.active)game.skipCinematic()
 if(c.paused)c.choose(0)
 tick()
}
const clearWave=()=>{
 const original=c.step.bind(c)
 c.step=(...args)=>{original(...args);c.kills+=20}
 advance();c.step=original
}
const defeatBoss=()=>{
 for(let i=0;i<1800&&!game.boss.finished;i++){game.boss.damage(100000);advance()}
 report.push([game.round.phase,game.gates.stage])
}
clearWave()
defeatBoss()
for(let i=0;i<750&&game.round.phase==='rest';i++)advance()
if(game.round.phase!=='second')throw Error('rest '+game.round.phase)
game.devWave(40);c.invincible=true;clearWave()
for(let i=0;i<120;i++)advance()
const walkGate=z=>{
 const m=game.movement;m.position={x:0,y:m.floor(0,z-.025),z:z-.025};m.previous={...m.position}
 for(let i=0;i<10;i++){tick({z:1});if(game.cinematic.active)break}
 report.push([game.round.phase,game.gates.stage])
}
walkGate(123)
if(game.round.phase!=='beast')throw Error('entry '+JSON.stringify(report.slice(-2)))
defeatBoss()
for(let i=0;i<120;i++)advance()
walkGate(22)
if(game.gates.stage!=='complete')throw Error('exit '+JSON.stringify(report.slice(-3)))
return report}
