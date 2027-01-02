import {ids as relicIDs} from '../gameplay/relics'
import {type RuneId as ForgeKey} from '../gameplay/runes'
import {dress} from './skins'
import {frostIds} from '../gameplay/relics'
import {createSealRig} from './seal-rig'
import {characterKit,playable,type CharacterId} from '../gameplay/characters'
import {createGolemRig} from './golem-rig'
import {createExpansionRig} from './expansion-rig'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {journal,snapshot,restore} from '../gameplay/checkpoint'
import {runResult,type RunResult} from '../gameplay/run-result'
import {Round} from '../gameplay/round'
import {campaignBlessingInterval} from '../gameplay/progression'
import {pickupView} from './drops'
import {magicView} from './magic-view'
import {sites,discoveries,placeName} from '../gameplay/eldergrove'
import {Exploration,shrineNames,type StationKind} from '../gameplay/exploration'
import {recipes} from '../gameplay/runes'
import {drawCourse} from './lab-course'
import {kitFor,course,bank,stations,type Preset} from '../gameplay/movement-lab'
import { Gates, arenaRadius, arenaX, north, exitZ } from '../gameplay/gates';
import { gateways } from './gates';
import {Boss,crystalSites,campaignBossHP,campaignHealth} from '../gameplay/boss'
import {summonView} from './summons'
import {bossView} from './boss-view'
import {BossCinematic} from '../gameplay/boss-cinematic'
import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { createIronclad } from './ironclad';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { grove, radius, inland, randomStream, waterDepth, submergedDepth, wadingSpeed,channel as channelForFixture,trail,bridges } from '../gameplay/eldergrove';
import { woodland } from './woodland';
import { skyProbe,configureSurfaces } from './surfaces';
import {graphicsProfiles} from './graphics';
import {cameraZoom,cameraPitch,thirdPersonOffset,safeCamera,cameraRelative} from './camera-motion';
import {registerSilhouette,configureSilhouettes} from './outlines';
import { createAtmosphere } from './atmosphere';
import { createScattering } from './scattering';
import { createGpuAtmosphere } from './gpu-atmosphere';
import { createLoreVignette } from './lore-vignette';
import {livingEnvironment} from './living';
import type { Mode } from './graphics';
import {Swarm} from '../gameplay/swarm';
import {createSwarmView} from './swarm-view';
import {kinds} from './enemies';
import {Combat} from '../gameplay/combat';
import {combatView} from './combat-view';
import { SPAWN } from '../gameplay/course';
import type { Box } from '../gameplay/course';
import { Movement, HEAVY } from '../gameplay/movement';
import type { Intent, Position } from '../gameplay/movement';

// Segment/slab intersection: only obstacles actually between camera and player fade.
export function obstructsCamera(a: Position, b: Position, box: Box): boolean {
  let lo=0, hi=1;
  const bounds = [
    [a.x,b.x,box.x-box.width/2,box.x+box.width/2],
    [a.y,b.y,box.bottom,box.bottom+box.height],
    [a.z,b.z,box.z-box.depth/2,box.z+box.depth/2],
  ] as const;
  for(const [start,end,min,max] of bounds) {
    const d=end-start;
    if(Math.abs(d)<1e-7) {if(start<min || start>max)return false; continue;}
    const t1=(min-start)/d,t2=(max-start)/d;
    lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
    if(lo>hi)return false;
  }
  return hi>.01 && lo<.99;
}

export function createMovementScene(engine: Engine,lab=false,bossTrial=false,sandbox=false) {
  const scene=new Scene(engine);
  scene.ambientColor=new Color3(.38,.38,.38);
  skyProbe(scene);
  const camera=new FreeCamera('elevated-follow',new Vector3(0,13,-23),scene);
  camera.minZ=.1;camera.maxZ=105;camera.fov=.88;
  scene.activeCamera=camera;
  const ambient=new HemisphericLight('sky',new Vector3(0,1,0),scene);
  ambient.intensity=.60;ambient.diffuse=new Color3(.83,.91,1);ambient.groundColor=new Color3(.21,.23,.26);
  const sun=new DirectionalLight('sun',new Vector3(-.55,-1,.45),scene);
  sun.position.set(15,26,-13);sun.intensity=.92;sun.diffuse=Color3.FromHexString('#FFE0AC');
  const shadow=new ShadowGenerator(1024,sun);
  shadow.usePoissonSampling=true;
  shadow.bias=.002;shadow.normalBias=.045;
  const world=grove(), forest=woodland(scene,world), atmosphere=createAtmosphere(scene,world),living=livingEnvironment(scene),scattering=createScattering(scene),gpuAtmosphere=createGpuAtmosphere(scene);
  const lodges=world.props.filter(o=>o.style==='lodge')
  // Reuse one nearby practical light instead of multiplying dynamic lights by
  // the number of buildings. The warm fill reveals indoor material detail.
  const hearth=new PointLight('Nearby lodge hearth',new Vector3(0,1.25,0),scene)
  hearth.diffuse.set(1,.65,.32);hearth.range=8;hearth.intensity=.80;hearth.setEnabled(false)
  scene.fogMode=Scene.FOGMODE_LINEAR;
  scene.fogStart=27;scene.fogEnd=54;
  scene.fogColor=new Color3(.28,.36,.39);
  scene.clearColor=new Color4(.48,.55,.53,1);scattering.configure('Retro');
  forest.refresh(SPAWN.x,SPAWN.z);
  const player=new TransformNode('Active playable form',scene)
  type PlayerRig=ReturnType<typeof createIronclad|typeof createExpansionRig|typeof createGolemRig|typeof createSealRig>
  const rigs=new Map<CharacterId,PlayerRig>()
  const sockets=new Map<CharacterId,ReturnType<typeof player.getChildTransformNodes>>()
  function rigFor(id:CharacterId):PlayerRig{
    const old=rigs.get(id);if(old)return old
    const next=id==='Runegolem'?createGolemRig(scene):
      id==='Embermage'||id==='Thornwalker'||id==='Rift Rider'?createExpansionRig(scene,id):
      id==='Windstrider'||id==='Gravecaller'||id==='Bloodforged'||id==='Scrapling'||id==='Rootkeeper'||id==='Runesmith'||id==='Frostweaver'?createSealRig(scene,id):createIronclad(scene)
    next.root.parent=player
    const nodes=next.root.getChildTransformNodes()
    sockets.set(id,nodes.filter(n=>id==='Rift Rider'?n.name.endsWith(' hand'):id==='Frostweaver'?n.name.includes('orbit crystal '):id==='Gravecaller'?n.name.endsWith(' soul'):n.name.endsWith(' release point')))
    for(const mesh of next.root.getChildMeshes()){
      if(mesh.metadata?.heroDetail)continue
      shadow.addShadowCaster(mesh)
      if(id!=='Ironclad'||['breastplate','sallet','pauldron','cuisses','greave','blade'].includes(mesh.name))registerSilhouette(scene,mesh as import('@babylonjs/core/Meshes/mesh').Mesh,'hero')
    }
    rigs.set(id,next);return next
  }
  let rig=rigFor('Ironclad')
  function activateRig(id:CharacterId){
    const next=rigFor(id)
    if(next!==rig){rig.root.setEnabled(false);rig=next;rig.root.setEnabled(true)}
  }
  let visualMode:Mode='Retro';const landscapeCasters=new Set<import('@babylonjs/core/Meshes/mesh').Mesh>();let shadowRefresh=1,shadowX=Infinity,shadowZ=Infinity;
  const nearby:Box[]=[];
  const valley=new Movement(HEAVY,nearby,radius,lab?(x,z)=>Math.max(world.floor(x,z),bank(x,z)):world.floor);
  valley.grappleSurfaces=world.colliders
  const obstacles=lab?drawCourse(scene):[];
  valley.setKit(kitFor('Ironclad'));
  const arena=new Movement(HEAVY,[],arenaRadius);
  arena.setKit(kitFor('Ironclad'));let reducedFX=false;
  const gates=new Gates(), drawGates=gateways(scene);
  const cinematic=new BossCinematic()
  const lore=createLoreVignette(scene)
  const cinemaRim=new DirectionalLight('Cinematic rim',new Vector3(.76,-.38,-.44),scene);
  cinemaRim.diffuse=new Color3(.76,.87,1);cinemaRim.intensity=0;cinemaRim.setEnabled(false)
  const filmedPhase=new WeakMap<Boss,number>()
  function filmTransformation(){
    const b=boss;if(round?.endless||!b||b.move!=='transform'||b.phase<2||filmedPhase.get(b)===b.phase)return
    filmedPhase.set(b,b.phase)
    cinematic.start(b.kind==='sentinel'?'sentinel-transform':'beast-transform',{...b.p,x:b.p.x+(gates.inside?arenaX:0)},reducedFX,b.phase)
  }

  const chests=sites.filter(s=>s.type==='chest').map(s=>({...s,y:world.floor(s.x,s.z)}))
  const drawMagic=magicView(scene,chests)
  const drawDrops=pickupView(scene);
  const drawSummons=summonView(scene)
  const combat=new Combat(),effects=combatView(scene);
  let boss:Boss|undefined
  const drawBoss=!lab?bossView(scene,shadow):undefined
  const crystals=new Set<number>()
  const bossTargets=new Swarm(()=>0,[],()=>true)
  let bossHP=1000,trialHP=300
  let miniWon=false,miniSpawnWait=0
  function startBoss(kind:'sentinel'|'beast',hp:number){
    boss=new Boss(kind,kind==='sentinel'?{x:48,y:world.floor(48,-62),z:-62}:{x:0,y:0,z:3},hp,!!round)
    boss.yaw=Math.PI // Both entrances face the southern approach.
    miniSpawnWait=0
    cinematic.start(kind,{...boss.p,x:boss.p.x+(kind==='beast'?arenaX:0)},reducedFX)
  }
  let companion:Boss|undefined,drawCompanion:typeof drawBoss
  function clearBoss(){companion=undefined;cinematic.stop();boss=undefined;crystals.clear();miniWon=false;bossTargets.clear()}

  const stationKinds=['shrine','forge','fountain','merchant'] as const
  const stationNames={forge:['Ember Anvil','Moonfire Forge'],fountain:['Silver Spring','Mosswater Well','Cairn Spring'],merchant:['Wayfarer’s Stall','Bridge Market'],shrine:shrineNames}
  const exploration=new Exploration(stationKinds.flatMap(kind=>sites.filter(s=>s.type===kind).map((s,i)=>({
    id:kind+':'+i,kind:kind as StationKind,name:stationNames[kind][i]!,x:s.x,z:s.z,y:world.floor(s.x,s.z)
  }))),discoveries.map((s,i)=>({id:'secret:'+i,name:placeName(s.x,s.z),x:s.x,z:s.z,y:world.floor(s.x,s.z)})))
  function selectCharacter(id:CharacterId){
    if(!playable(id))return false
    combat.selectCharacter(id);activateRig(id)
    valley.setKit(characterKit(id));arena.setKit(characterKit(id))
    rig.update(movement,0,true,combat)
    return true
  }
  function resetRun(){combat.reset();exploration.reset();clearBoss()}
  let stress=false,combatYaw=0,labHold=false;
  let swarm:Swarm|undefined;
  let swarmView:ReturnType<typeof createSwarmView>|undefined;
  function clearSwarm(){labHold=false;swarm?.clear();swarm=undefined;swarmView?.clear();combat.clearThreats();}
  const interactionRange=4.5
  function interactionClear(a:Position,b:Position,site:{x:number,z:number}){
    // Ignore the interacted object's own collision body (including tall shrines).
    return !nearby.some(box=>!(Math.abs(box.x-site.x)<.01&&Math.abs(box.z-site.z)<.01)&&obstructsCamera(a,b,box))
  }
  function findChest(){
    const pos=movement.position,magic=combat.magic
    magic.nearby=-1
    if(lab||gates.inside||combat.defeated||combat.paused||cinematic.active)return
    refreshColliders()
    let best=interactionRange
    chests.forEach((chest,i)=>{
      const d=Math.hypot(chest.x-pos.x,chest.z-pos.z)
      if(magic.opened.has(i)||Math.abs(chest.y-pos.y)>2.4||d>best)return
      if(interactionClear({...pos,y:pos.y+1.2},{...chest,y:chest.y+1.05},chest)){best=d;magic.nearby=i}
    })
  }
  function scanExploration(){
    if(!gates.inside)refreshColliders()
    exploration.scan(movement.position,combat,interactionClear,!lab&&!gates.inside&&!cinematic.active&&(gates.stage==='sealed'||gates.stage==='open'))
  }
  function scanInteractions(){
    findChest();scanExploration()
    const i=combat.magic.nearby,station=exploration.nearby
    if(i<0||!station)return
    const chest=chests[i]!,p=movement.position
    const chestDistance=Math.hypot(chest.x-p.x,chest.z-p.z),stationDistance=Math.hypot(station.x-p.x,station.z-p.z)
    if(combat.magic.available===0||stationDistance<chestDistance){combat.magic.nearby=-1}
    else exploration.nearby=undefined
  }
  function startSwarm(count:number,keepExploration=false){
    clearSwarm();if(!keepExploration)resetRun();stress=count>=100;
    swarm=new Swarm(world.floor,world.colliders,inland,randomStream(314159));
    swarmView??=createSwarmView(scene);
    swarm.seedNear(movement.position,count,5,count>100?17:15);
  }
  function toggleSwarm(){
    if(bossTrial&&boss&&!boss.finished)return;
    if(swarm&&!combat.defeated){clearSwarm();resetRun();return;}
    if(combat.defeated){gates.reset();relocate(valley,SPAWN.z);}
    if(gates.inside||gates.stage!=='sealed')return;
    startSwarm(18,combat.elapsed===0&&!combat.defeated);
  }
  let movement=valley;
  const offset=()=>gates.inside?arenaX:0;
  // Sample the live hand/weapon on the simulation release tick, including arena offset.
  function poseAtContact(){
    const p=movement.position
    player.position.set(p.x+offset(),p.y,p.z)
    if(combat.swinging)player.rotation.y=combatYaw=combat.swingYaw
    rig.update(movement,0,false,combat)
  }
  combat.socket=beat=>{
    const list=sockets.get(combat.character)
    if(!list?.length)return
    poseAtContact()
    const q=list[combat.character==='Rift Rider'?(beat%2):beat%list.length]!.computeWorldMatrix(true).getTranslation()
    return {x:q.x-offset(),y:q.y,z:q.z}
  }
  combat.contact=()=>{
    poseAtContact()
    const tip=rig.root.getChildTransformNodes().find(n=>n.name.endsWith('impact tip'))
    if(!tip)return movement.position
    const q=tip.computeWorldMatrix(true).getTranslation(),x=q.x-offset(),z=q.z
    return {x,y:gates.inside?0:world.floor(x,z),z}
  }
  function relocate(m:Movement,z:number){
    clearSwarm();combat.magic.clearTransient();movement=m;m.reset();m.position.z=z;m.previous={...m.position};
    collisionX=Infinity;snap();
  }
  let collisionX=Infinity,collisionZ=Infinity;
  function refreshColliders(){
    const {x,z}=movement.position;
    if(Math.abs(x-collisionX)<5 && Math.abs(z-collisionZ)<5)return;
    collisionX=x;collisionZ=z;nearby.length=0;if(lab)nearby.push(...course);
    for(const o of world.colliders)if(Math.abs(o.x-x)<o.width/2+9 && Math.abs(o.z-z)<o.depth/2+9)nearby.push(o);
  }
  refreshColliders();
  const follow=new Vector3(SPAWN.x,SPAWN.y+.8,SPAWN.z);
  type CameraMode='Normal'|'Close'|'Tactical'
  const cameraModes:CameraMode[]=['Normal','Close','Tactical']
  let cameraMode:CameraMode='Normal'
  let back=15.8,height=13.9,heading=0;
  let yaw=0,orbitHeading=0,orbitPitch=.23,orbitManual=false,zoomFactor=1,instant=true
  const placeCamera=(gateScale:number,dt=0,snap=false)=>{
    const close=cameraMode==='Close',wide=cameraMode==='Tactical'
    const desiredBack=(wide?26:15.8)*gateScale*zoomFactor
    const desiredHeight=(wide?32:13.9)*gateScale*zoomFactor
    const desiredHeading=orbitManual?orbitHeading:close?yaw:0
    const f=snap||instant||reducedFX?1:1-Math.exp(-12*Math.max(0,Math.min(dt,.1)))
    instant=false
    back+=(desiredBack-back)*f;height+=(desiredHeight-height)*f
    heading+=Math.atan2(Math.sin(desiredHeading-heading),Math.cos(desiredHeading-heading))*f
    if(close){
      // True shoulder-level chase/orbit: look ahead through the world rather than down at it.
      const p=movement.position,shift=.55,anchor={x:p.x+offset()+Math.cos(heading)*shift,y:p.y+1.48,z:p.z-Math.sin(heading)*shift}
      const o=thirdPersonOffset(heading,orbitPitch,6.5*zoomFactor*Math.min(1.24,gateScale))
      const wanted={x:anchor.x+o.x,y:anchor.y+o.y,z:anchor.z+o.z}
      const boxes=gates.inside?[]:world.colliders.filter(o=>Math.abs(o.x-p.x)<15&&Math.abs(o.z-p.z)<15)
      const actual=safeCamera(anchor,wanted,boxes,gates.inside?()=>0:(x,z)=>world.floor(x,z))
      camera.position.set(actual.x,actual.y,actual.z)
      // Pitch controls horizon/ground aim as well as boom angle.
      const look=4.2
      camera.setTarget(new Vector3(anchor.x+Math.sin(heading)*look,anchor.y-Math.tan(orbitPitch)*look,anchor.z+Math.cos(heading)*look))
    }else{
      camera.position.copyFrom(follow).addInPlaceFromFloats(-Math.sin(heading)*back,height,-Math.cos(heading)*back)
      camera.setTarget(follow)
    }
  };
  const snap=()=>{
    follow.set(movement.position.x+offset(),movement.position.y+.8,movement.position.z);
    yaw=combatYaw=movement.facing;orbitHeading=yaw;orbitManual=false;instant=true;
    placeCamera(1,0,true);
  };
  let station:keyof typeof stations='Wall lane'
  function goTo(name:keyof typeof stations){
    if(!lab)return
    station=name
    const [x,z]=stations[name]
    valley.reset();valley.position={x,y:valley.floor(x,z),z};valley.previous={...valley.position}
    collisionX=Infinity;refreshColliders();snap()
  }
  let round:Round|undefined
  const peaceTargets=new Swarm(world.floor,world.colliders,inland)
  let spawnWait=0
  let sandboxSave:string|null=null
  const saves=journal(()=>sandbox?{getItem:()=>sandboxSave,setItem:(_key:string,value:string)=>{sandboxSave=value}}:localStorage)
  let stamp='',nextSave=0
  let lastResult:RunResult|undefined
  function checkpoint(force=false){
    if(!round)return
    if(!sandbox)for(const id of frostIds)if(combat.magic.owned.has(id)&&!combat.magic.borrowed.has(id)&&!saves.profile.frostAbilities.includes(id))saves.profile.frostAbilities.push(id)
    if(round.endless){
      if(!sandbox&&!combat.defeated&&(force||performance.now()>=nextSave||stamp!==String(round.wave))){
        stamp=String(round.wave);nextSave=performance.now()+5000
        const roamers=[boss,companion].flatMap(b=>b&&b.hp>0?[{kind:b.kind,x:b.p.x,z:b.p.z,hp:b.hp,maxHp:b.maxHp,phase:b.phase}]:[])
        saves.profile.survival=structuredClone({...snapshot(combat,exploration,round,movement.position,crystals),encounterIn:round.encounterIn,roamers})
        saves.write(combat.run.mastery,saves.profile.active,false,undefined,combat.character)
      }
      if(combat.defeated){
        saves.profile.survival=null
        lastResult=runResult(combat,exploration,round,'defeat')
        saves.profile.completedChests+=lastResult.chests
        saves.write(combat.run.mastery,saves.profile.active,false,lastResult,combat.character)
        round=undefined
      }
      return
    }
    const done=gates.stage==='complete'
    const marker=[round.phase,round.ticks-(round.phase==='rest'?round.ticks%900:0),round.defeated,combat.run.mastery,combat.run.coins,combat.run.choices.join(),combat.magic.owned.size,combat.magic.opened.size,combat.magic.offers.join(),combat.magic.forged.size,exploration.used.size,exploration.secretsFound.size,combat.path].join('|')
    if(!force&&!done&&!combat.defeated&&stamp===marker&&performance.now()<nextSave)return
    stamp=marker;nextSave=performance.now()+5000
    if(done||combat.defeated)lastResult=runResult(combat,exploration,round,done?'clear':'defeat',done&&!saves.profile.cleared)
    saves.write(combat.run.mastery,done||combat.defeated?null:snapshot(combat,exploration,round,movement.position,crystals,boss),done,done||combat.defeated?lastResult:undefined,combat.character)
    if(done||combat.defeated)round=undefined
  }
  function populate(){
    if(!round)return
    swarm=new Swarm(world.floor,world.colliders,inland,randomStream(314159+round.ticks))
    swarm.endless=round.endless;swarm.wave=round.wave
    swarmView??=createSwarmView(scene)
    spawnWait=0
    if(!round.breakTicks){
      const added=swarm.seedNear(movement.position,Math.min(3,round.remaining,round.activeCap),6,12)
      // Give the opening group a head start before the first reinforcements.
      if(added&&!round.endless)spawnWait=round.reinforcementDelay
    }
  }
  function encounter(dt:number,pos:{x:number,y:number,z:number}){
    if(!round?.endless||!swarm)return
    if(companion&&Math.hypot(companion.p.x-pos.x,companion.p.z-pos.z)>65)companion=undefined
    if(!boss&&companion){boss=companion;companion=undefined}
    if(boss&&!boss.finished){
      if(Math.hypot(boss.p.x-pos.x,boss.p.z-pos.z)>55){
        boss=companion;companion=undefined;round.postponeEncounter()
      }
      if(companion||round.wave<16)return
    }
    if((round.encounterIn-=dt)>0)return
    const kind=boss?.kind==="sentinel"?"beast":boss?.kind==="beast"?"sentinel":Math.random()<.5?'sentinel':'beast',radius=kind==='sentinel'?2.3:3.8
    for(let i=0;i<48;i++){
      const angle=Math.random()*Math.PI*2,d=13+Math.random()*9
      const x=pos.x+d*Math.sin(angle),z=pos.z+d*Math.cos(angle),y=world.floor(x,z)
      if(!swarm.free(x,z,radius)||Math.abs(y-pos.y)>4||
        !swarm.lineClear({...pos,y:pos.y+1.4},{x,y:y+1.4,z})||
        swarm.actors.some(a=>Math.hypot(x-a.motion.x,z-a.motion.z)<radius+a.radius))continue
      if(boss){companion=boss;drawCompanion??=bossView(scene,shadow)}
      boss=new Boss(kind,{x,y,z},campaignBossHP[kind]*(.48+round.wave*.025))
      boss.roamingClear=(x,z,y)=>!!swarm?.free(x,z,radius*.6,y)
      boss.chargeReachable=(a,b)=>!!swarm?.chargeReachable(a,b)
      boss.yaw=Math.atan2(pos.x-x,pos.z-z)
      round.postponeEncounter()
      return
    }
    round.encounterIn=3
  }
  function midway(){
    relocate(valley,-72)
    valley.position={x:48,y:world.floor(48,-72),z:-72}
    valley.previous={...valley.position};snap()
    startBoss('sentinel',campaignHealth('sentinel',combat.run.masteryLevel))
  }
  function campaign(resume:boolean,style:Combat['style']='balanced',showIntro=false,character:CharacterId=combat.character,endless=false,excluded=4){
    const survival=resume&&endless?saves.profile.survival:null
    const saved=resume?(endless?survival:saves.profile.active):null
    if(resume&&!saved)return
    const id=saved?.character??(saved?'Ironclad':character)
    if(!playable(id)||!sandbox&&!saves.unlocked(id))return
    demo=undefined;effects.cancelReveal();selectCharacter(id);resetRun();combat.run.mastery=saves.masteryFor(id);lastResult=undefined;gates.reset();relocate(valley,SPAWN.z)
    round=new Round();round.endless=endless
    combat.run.interval=campaignBlessingInterval
    combat.attunement.excluded=excluded
    combat.style=style
    if(!saved)combat.hp=combat.maxHP
    if(saved){
      restore(saved,combat,exploration,round)
      saved.crystals.forEach(i=>crystals.add(i))
      if(round.phase==='beast'||round.phase==='exit'){
        gates.stage='arena';relocate(arena,-22)
        if(round.phase==='exit')gates.victorious()
        else startBoss('beast',campaignHealth('beast',combat.run.masteryLevel))
      }else if(round.phase==='sentinel')midway()
      else{
        valley.position={x:saved.x,y:world.floor(saved.x,saved.z),z:saved.z}
        valley.previous={...valley.position};snap()
        if(round.phase==='gate')gates.unlock(true)
      }
    }
    if(survival){
      round.encounterIn=survival.encounterIn
      const restored=survival.roamers.map(b=>{
        const enemy=new Boss(b.kind,{x:b.x,y:world.floor(b.x,b.z),z:b.z},b.maxHp)
        enemy.restorePhase(b.phase,b.hp)
        enemy.roamingClear=(x,z,y)=>!!swarm?.free(x,z,(b.kind==='sentinel'?2.3:3.8)*.6,y)
        enemy.chargeReachable=(a,b)=>!!swarm?.chargeReachable(a,b)
        return enemy
      })
      ;[boss,companion]=restored
      if(companion)drawCompanion??=bossView(scene,shadow)
    }
    if(saved?.boss&&boss){
      const priorMax=saved.boss.maxHp??(boss.kind==='sentinel'?500:1000)
      boss.restorePhase(saved.boss.phase,saved.boss.hp*boss.maxHp/priorMax)
    }
    if(showIntro&&!round.endless&&!saved&&!sandbox&&!reducedFX)cinematic.start('intro',{...SPAWN},false)
    else if(round.phase==='first'||round.phase==='second')populate()
    checkpoint(true)
  }
  function suspend(){
    checkpoint(true);round=undefined;lastResult=undefined
    resetRun();combat.run.mastery=saves.masteryFor(combat.character);gates.reset();relocate(valley,SPAWN.z)
  }

  let demo:Combat|undefined
  if(lab)goTo(station);else snap();
  return {
    campaign,suspend,checkpoint,saves,
    demoCombo(omit:number){
      demo=new Combat();demo.selectCharacter(combat.character);demo.run.mastery=combat.run.mastery
      demo.attunement.excluded=omit;demo.swingTime=0;demo.combo=1
    },
    selectCharacter(id:CharacterId){
      if(round&&!sandbox||!sandbox&&!saves.unlocked(id))return false
      if(sandbox){clearSwarm();round=undefined}
      demo=undefined;const ok=selectCharacter(id)
      if(ok){resetRun();combat.run.mastery=sandbox?0:saves.masteryFor(id);effects.reveal()}
      return ok
    },
    devPreset(name:Preset){if(!sandbox)return false;valley.setKit(kitFor(name));arena.setKit(kitFor(name));return true},get round(){return round},get result(){return lastResult},
    visualFixture(name:string){
      if(!sandbox)return false
      const fixtures:Record<string,[number,number]>={bank:[0,-9],hamlet:[-19,-18.5],court:[0,45],eastwatch:[99,30.8],chapel:[0,19],meadow:[-41,35],encounter:[-41,35],wall:[3.45,-120],lodge:[0,-108],interior:[0,-117.8],river:[18,channelForFixture(18)],riverbank:[6,channelForFixture(6)-7]}
      const point=fixtures[name];if(!point)return false
      round=undefined;lastResult=undefined;resetRun();gates.reset();relocate(valley,point[1])
      valley.position={x:point[0],y:world.floor(point[0],point[1]),z:point[1]};valley.previous={...valley.position}
      collisionX=Infinity;refreshColliders();snap();forest.refresh(point[0],point[1],true,true)
      if(name==='encounter'){
       clearSwarm();swarm=new Swarm(world.floor,world.colliders,inland,randomStream(7812),kinds.length)
       swarmView??=createSwarmView(scene)
       for(const [i,kind] of kinds.entries()){
        for(let j=0;j<12;j++){
         const x=point[0]+(i-3)*1.7+j*.18,z=point[1]+4.4+Math.abs(i-3)*.53+j*.27
         if(swarm.spawn(kind,x,z)){const a=swarm.actors[swarm.actors.length-1]!;a.motion.yaw=a.previousYaw=Math.atan2(point[0]-x,point[1]-z);break}
        }
       }
      }
      return true
    },
    devEncounter(kind:typeof kinds[number],count=1,distance=3.2,hold=false){
      if(!sandbox||!kinds.includes(kind))return false
      this.visualFixture('meadow');combat.invincible=true
      const p=movement.position,limit=Math.max(1,Math.min(200,Math.floor(count)))
      clearSwarm();swarm=new Swarm(world.floor,world.colliders,inland,randomStream(7812),limit)
      swarmView??=createSwarmView(scene)
      labHold=!!hold
      for(let i=0;i<limit*12&&swarm.actors.length<limit;i++){
        const radius=limit===1?Math.max(1,Math.min(26,Number.isFinite(distance)?distance:3.2)):3.6+Math.sqrt(i)*1.68,angle=i*2.399963
        swarm.spawn(kind,p.x+Math.sin(angle)*radius,p.z+Math.cos(angle)*radius)
      }
      return swarm.actors.length>0
    },
    get devTarget(){const a=sandbox?swarm?.actors[0]:undefined;return a?{hp:a.hp,max:a.maxHp,distance:Math.hypot(a.motion.x-movement.position.x,a.motion.z-movement.position.z)}:undefined},
    devReaction(kind:'hit'|'block'|'defeat'|'seal'){
      if(!sandbox)return false
      if(kind==='hit')combat.hurtPose=.28
      if(kind==='seal')effects.reveal()
      if(kind==='block'){combat.blockImpact=.23;combat.blockBlend=1}
      if(kind==='defeat'){combat.hp=0;combat.blocking=false;combat.blockBlend=0}
      return true
    },
    devReward(kind:'upgrade'|'chest'){
      if(!sandbox||!round||combat.paused||combat.defeated||cinematic.active)return false
      if(kind==='chest'){
        const i=Array.from({length:chests.length},(_,i)=>i).find(i=>!combat.magic.opened.has(i))
        if(i===undefined)return false
        combat.magic.nearby=i;combat.magic.open();return combat.magic.offers.length>0
      }
      let target=0;for(let level=combat.run.level;level<combat.run.nextBlessing;level++)target+=25+15*(level-1)
      const grant=Math.max(0,target-combat.run.xp)
      combat.run.xp+=grant;combat.run.earned+=grant;combat.run.collect(movement.position,()=>false)
      return combat.run.paused
    },
    devResult(outcome:'defeat'|'clear'){
      if(!sandbox||!round||combat.paused||cinematic.active)return false
      if(outcome==='defeat')combat.hp=0
      else {round.phase='exit';round.ticks=36000;gates.stage='complete'}
      checkpoint(true);return true
    },
    devLoad(n:number){
      if(!sandbox||![5,25,50,100,180,relicIDs.length].includes(n))return
      campaign(false,'balanced',false,combat.character,true)
      combat.invincible=true;combat.run.mastery=110000;combat.run.level=25;combat.hp=combat.maxHP
      const count=n===5?10:n===25?20:22
      round!.ticks=900*(count===10?7:count===20?19:40)
      clearSwarm();populate()
      swarm!.seedNear(movement.position,count-swarm!.actors.length,5,13)
      for(const a of swarm!.actors)a.hp=a.maxHp=1000000
      for(const id of relicIDs.slice(0,n))combat.magic.owned.add(id)
      for(const id of Object.keys(recipes))combat.magic.forge(id as ForgeKey)
      if(n===relicIDs.length){
        for(let i=0;i<2;i++){round!.encounterIn=0;encounter(0,movement.position)}
      }
    },
    devWave(wave:number){
      if(!sandbox||!Number.isInteger(wave)||wave<1||wave>40)return false
      campaign(false);round!.phase=wave<=20?'first':'second';round!.ticks=(wave-1)*900;clearSwarm();populate();checkpoint(true);return true
    },
    devBoss(kind:'sentinel'|'beast'){
      if(!sandbox)return false
      campaign(false);clearSwarm()
      if(kind==='sentinel'){round!.phase='sentinel';round!.ticks=18000;midway()}
      else{round!.phase='beast';round!.ticks=36000;gates.stage='arena';relocate(arena,-22);startBoss('beast',campaignHealth('beast',combat.run.masteryLevel))}
      checkpoint(true);return true
    },
    devIntro(){
      if(!sandbox)return false
      campaign(false);clearSwarm();cinematic.start('intro',{...SPAWN},reducedFX);return true
    },
    devTransform(phase:number){
      if(!sandbox||!boss||phase<2||phase>boss.phases)return false
      boss.forcePhase(phase);filmedPhase.delete(boss);filmTransformation();return true
    },
    mapState(){return {position:{...movement.position},arena:gates.inside,floor:world.floor,opened:combat.magic.opened,used:exploration.used,crystals,boss}},
    healthMarkers(alpha:number){
      const p=movement.sample(alpha),markers=[{name:combat.character as string,x:p.x+offset(),y:p.y+2.48,z:p.z,hp:combat.hp,max:combat.maxHP,player:true,boss:false}]
      const heights={Hollowling:1.75,Duskfang:1.78,Barkbound:2.7,Thornstalker:2.15,Blightwisp:1.95,Ruinboar:1.6,Sporekeeper:2.55}
      if(boss&&!boss.finished)markers.push({name:boss.kind==='sentinel'?'Rootbound Sentinel':'Forest Beast',x:boss.p.x+offset(),y:boss.p.y+(boss.kind==='beast'?6.5:4.5),z:boss.p.z,hp:boss.hp,max:boss.maxHp,player:false,boss:true})
      if(companion&&!companion.finished)markers.push({name:companion.kind==="sentinel"?"Rootbound Sentinel":"Forest Beast",x:companion.p.x,y:companion.p.y+5,z:companion.p.z,hp:companion.hp,max:companion.maxHp,player:false,boss:true})
      const nearby=(swarm?.actors??[]).filter(a=>a.hp>0&&Math.hypot(a.motion.x-p.x,a.motion.z-p.z)<27).sort((a,b)=>Math.hypot(a.motion.x-p.x,a.motion.z-p.z)-Math.hypot(b.motion.x-p.x,b.motion.z-p.z)).slice(0,36)
      for(const a of nearby)markers.push({name:a.motion.kind,x:a.previous.x+(a.motion.x-a.previous.x)*alpha+offset(),y:a.y+heights[a.motion.kind],z:a.previous.z+(a.motion.z-a.previous.z)*alpha,hp:a.hp,max:a.maxHp,player:false,boss:false})
      return markers
    },
    goTo,selectPreset(name:Preset){if(lab)valley.setKit(kitFor(name))},
    scene,gates,combat,exploration,cinematic,skipCinematic(){cinematic.stop()},get roamingPartner(){return companion},get boss(){return boss},get crystals(){return crystals},get miniWon(){return miniWon},get movement(){return movement;},toggleSwarm,
    startMini(hp=500){
      if(!bossTrial)return
      gates.reset();clearBoss();relocate(valley,-72);valley.position={x:48,y:world.floor(48,-72),z:-72};valley.previous={...valley.position};collisionX=Infinity;snap()
      combat.baseHP=trialHP;combat.hp=combat.maxHP;combat.clearThreats()
      startBoss('sentinel',hp);swarm=new Swarm(world.floor,world.colliders,inland,randomStream(314159),2);swarmView??=createSwarmView(scene)
    },
    startBeast(hp=1000,playerHP=300){
      if(!bossTrial)return
      clearSwarm();clearBoss();gates.reset();gates.stage='arena';relocate(arena,-22);trialHP=playerHP;combat.baseHP=playerHP;combat.hp=combat.maxHP;combat.clearThreats();startBoss('beast',hp)
    },
    visitBossGate(hp=1000,playerHP=300){
      if(!bossTrial)return
      bossHP=hp;trialHP=playerHP;clearBoss();gates.reset();relocate(valley,north-7);combat.baseHP=trialHP;combat.hp=combat.maxHP
    },
    forceBossPhase(phase:number){if(!bossTrial||!boss)return;boss.forcePhase(phase);filmedPhase.delete(boss);filmTransformation()},
    unlockBossGate(){if(bossTrial&&Math.hypot(movement.position.x,movement.position.z-north)<14&&!gates.inside&&gates.unlock(true))cinematic.start('threshold',{x:0,y:0,z:north},reducedFX)},
    setBossPlayerHP(hp:number){trialHP=hp;combat.baseHP=hp;combat.hp=combat.maxHP},
    startRun(byChest=false){
      if(bossTrial){resetRun();gates.reset();relocate(valley,SPAWN.z);return}
      const carry=!swarm&&!combat.defeated&&!lab&&!byChest&&combat.elapsed===0&&(combat.magic.opened.size>0||exploration.used.size>0||exploration.secretsFound.size>0||combat.magic.forged.size>0)
      if(carry){startSwarm(18,true);findChest();scanExploration();return}
      gates.reset();relocate(valley,SPAWN.z)
      if(byChest){
        const {x,z}=chests[0]!
        valley.position={x,y:world.floor(x,z-2),z:z-2};valley.previous={...valley.position};collisionX=Infinity;snap()
      }
      startSwarm(18);findChest();scanExploration()
    },
    openChest(){if(combat.paused)return;findChest();combat.magic.open();if(combat.magic.nearby>=0&&!combat.magic.available)exploration.notify('All universal abilities already collected')},
    scanExploration,scanInteractions,
    useStation(stationId:string,action:string){
      scanExploration();const ok=exploration.act(combat,stationId,action)
      if(ok&&round&&!sandbox){
        if(stationId.startsWith('shrine:'))saves.profile.shrines++
        if(stationId.startsWith('forge:')&&!saves.profile.forgedRecipes.includes(action))saves.profile.forgedRecipes.push(action)
      }
      return ok
    },
    // Explicit opt-in exploration lab: no resources or teleporters in normal runs.
    visitTrial(id:string){
      const station=exploration.stations.find(s=>s.id===id)??exploration.secrets.find(s=>s.id===id)??(id.startsWith('chest:')?chests[Number(id.split(':')[1])]:undefined)
      if(!station||lab||combat.paused||combat.defeated)return false
      const candidates=Array.from({length:12},(_,i)=>({x:station.x+Math.sin(i*Math.PI/6)*2.7,z:station.z-Math.cos(i*Math.PI/6)*2.7}))
      const approach=candidates.find(p=>{
        const y=world.floor(p.x,p.z),a={...p,y:y+1.2},b={...station,y:station.y+1.2}
        return inland(p.x,p.z)&&Math.abs(y-station.y)<1.8&&!world.colliders.some(o=>
          (Math.abs(p.x-o.x)<o.width/2+.55&&Math.abs(p.z-o.z)<o.depth/2+.55&&o.bottom<y+2&&o.bottom+o.height>y)||
          (!(o.x===station.x&&o.z===station.z)&&obstructsCamera(a,b,o)))
      })
      if(!approach)return false
      gates.reset();relocate(valley,approach.z);valley.position={...approach,y:world.floor(approach.x,approach.z)};valley.previous={...valley.position}
      collisionX=Infinity;refreshColliders();snap();findChest();scanExploration()
      return true
    },
    startExplorationTrial(){
      resetRun();gates.reset();relocate(valley,SPAWN.z)
      combat.run.coins=100;combat.hp=90
      for(const recipe of Object.values(recipes))for(const id of recipe.requires)combat.magic.owned.add(id)
    },
    testForgingSwarm(){
      if(lab||combat.paused||combat.defeated)return
      gates.reset();relocate(valley,-62)
      valley.position={x:48,y:world.floor(48,-62),z:-62};valley.previous={...valley.position}
      collisionX=Infinity;refreshColliders();snap();startSwarm(30,true)
    },
    get worldOffset(){return offset();},
    setVisualMode(mode:Mode,reduced=false){
      visualMode=mode;shadowRefresh=1;reducedFX=reduced;if(reduced)cinematic.stop();
      const p=graphicsProfiles[mode];sun.intensity=p.sun;ambient.intensity=p.ambient
      ambient.groundColor=new Color3(.27,.29,.30)
      sun.diffuse=new Color3(1,.92,.80)
      shadow.usePoissonSampling=true;shadow.usePercentageCloserFiltering=false
      if(shadow.getShadowMap()?.getSize().width!==p.shadowSize)shadow.getShadowMap()?.resize(p.shadowSize)
      configureSilhouettes(scene,mode,cameraMode)
      configureSurfaces(scene,mode);scattering.configure(mode);forest.configure(mode,reduced);atmosphere.configure(mode,reduced);effects.configure(reduced);
    },
    get graphicsMode(){return visualMode},
    get terrainStreaming(){return forest.streaming},
    get waterDepth(){return gates.inside?0:waterDepth(world.floor,movement.position.x,movement.position.z)},
    get surface(){return gates.inside?'stone':submergedDepth(world.floor,movement.position.x,movement.position.y,movement.position.z)>.04?'water':world.floor(movement.position.x,movement.position.z)>8||bridges.some(b=>Math.abs(movement.position.x-b)<2.6&&Math.abs(movement.position.z-channelForFixture(b))<4)?'stone':trail(movement.position.x,movement.position.z)<1.6?'soil':'grass'},
    fullHorde(){ if(bossTrial)return; // Explicit review control: relocate to the existing open combat clearing.
      if(gates.inside||gates.stage!=='sealed')return;
      relocate(valley,-62);
      movement.position.x=48;movement.position.y=world.floor(48,-62);movement.previous={...movement.position};
      collisionX=Infinity;refreshColliders();snap();forest.refresh(movement.position.x,movement.position.z,true,true);
      startSwarm(200);
    },
    get swarmDrawn(){return swarmView?.drawn??0;},
    get swarmCount(){return swarm?.actors.length??0;},get swarmActive(){return !!swarm;},
    get focusNeeded(){
      if(cameraMode==='Tactical'&&!cinematic.active)return true;
      if(!swarm||swarm.actors.length<20)return false;
      const {x,z}=movement.position;let near=0;
      for(const a of swarm.actors)if(Math.hypot(a.motion.x-x,a.motion.z-z)<3.6&&++near>=5)return true;
      return false;
    },
    get playerPosition(){return player.position;},
    preview(){
      if(bossTrial){if(!gates.inside&&Math.hypot(movement.position.x,movement.position.z-north)<14&&gates.unlock(true))cinematic.start('threshold',{x:0,y:0,z:north},reducedFX);return}
      if(gates.stage==='sealed'){
        if(Math.hypot(movement.position.x,movement.position.z-north)>14)relocate(valley,north-7);
        else gates.unlock(true);
      }else if(gates.stage==='arena'){
        relocate(arena,exitZ-7);
        gates.victorious();
      }
    },
    get cameraMode(){return cameraMode},
    setCameraMode(mode:CameraMode){if(cameraModes.includes(mode)&&mode!==cameraMode){cameraMode=mode;orbitHeading=yaw;orbitManual=false;instant=true}},
    toggleView(){this.setCameraMode(cameraModes[(cameraModes.indexOf(cameraMode)+1)%cameraModes.length]!)},
    orbitCamera(dx:number,dy:number){if(cinematic.active)return;orbitHeading=(orbitManual?orbitHeading:cameraMode==='Close'?yaw:0)+dx*.005;orbitManual=true;if(cameraMode==='Close')orbitPitch=cameraPitch(orbitPitch+dy*.004);instant=true},
    zoomCamera(delta:number){zoomFactor=cameraZoom(zoomFactor*Math.exp(delta*.001));instant=true},
    cameraInput(input:Intent):Intent{return orbitManual?{...input,aimYaw:orbitHeading,...cameraRelative(input.x,input.z,orbitHeading),dodgeAngle:Math.atan2(input.x,input.z)}:{...input,aimYaw:0}},
    get cameraZoom(){return zoomFactor},
    resetCameraOrbit(){orbitManual=false;orbitPitch=.23;zoomFactor=1;instant=true},

    update(dt:number,input:Intent){
      if(lab){
        if(input.reset){cameraMode='Normal';goTo(station)}
        else {refreshColliders();movement.update(dt,input)}
        if(input.reset)resetRun()
        else combat.step(dt,movement,{...input,attack:false,ability:false})
        rig.update(movement,dt,input.reset)
        return
      }
      if(combat.paused&&!input.reset)return;
      if(input.reset&&round){cameraMode='Normal';suspend();return}
      if(input.reset){cameraMode='Normal';gates.reset();resetRun();relocate(valley,SPAWN.z);}
      if(combat.defeated){movement.traversal?.grapple?.release();rig.update(movement,dt,false,combat);return;}
      if(!cinematic.active)filmTransformation();
      if(cinematic.active){
        // Gate and emergence animations advance, but the player cannot be hurt or move during a shot.
        cinematic.step(dt);gates.step(dt,movement.position.x,movement.position.z,movement.position.z);
        if(boss?.move==='emerge'||boss?.move==='transform'){
          const phaseShot=cinematic.kind==='sentinel-transform'||cinematic.kind==='beast-transform';
          boss.step(phaseShot?dt*2.8/4.65:dt,movement.position,gates.inside?()=>0:world.floor,()=>{});
        }
        rig.update(movement,dt,false,combat);return
      }
      if(!gates.inside)refreshColliders();
      if(gates.stage==='complete')return;
      const magic=combat.magic
      const intent=boss&&boss.stun>0?{...input,x:0,z:0,jump:false,dash:false,roll:false,slide:false,sprint:false,grapple:false,ability:combat.character==='Windstrider'?false:input.ability}:input
      if(intent.dash&&['Ironclad','Runesmith','Thornwalker','Bloodforged'].includes(combat.character))intent.roll=true
      movement.update(dt,intent,(combat.smith?Math.min(1.1,.58+.42*combat.weapon.speed):1)*(combat.run.masteryLevel>=7?1.045:1)*(combat.character==='Ironclad'?1:combat.blocking?combat.spec.guardMove:combat.swinging?combat.spec.attackMove:1)*(1+.08*combat.run.ranks.speed+(magic.owned.has('universal.swift')?.15:0))*(gates.inside?1:wadingSpeed(submergedDepth(world.floor,movement.position.x,movement.position.y,movement.position.z))),magic.owned.has('universal.feather')?1.2:1);
      const pos=movement.position;
      if(gates.inside){
        const distance=Math.hypot(pos.x,pos.z);
        if(distance>34.1){pos.x*=34.1/distance;pos.z*=34.1/distance;}
      }
        const inside=gates.inside,line=inside?exitZ:north;
      const active=gates.stage==='open'||gates.stage==='exit';
      if(!round?.endless&&Math.abs(pos.x)<3.99 && Math.abs(pos.z-line)<1.25 && (!active||Math.abs(pos.x)>2.05)){
        if(Math.abs(movement.previous.x)>=3.99)pos.x=Math.sign(movement.previous.x)*4;
        else if(active&&Math.abs(movement.previous.x)<=2.05)pos.x=Math.sign(pos.x)*2.05;
        else pos.z=line+(movement.previous.z<=line?-1.25:1.25);
      }
      if(round&&!sandbox&&!input.reset){const d=Math.hypot(pos.x-movement.previous.x,pos.z-movement.previous.z);if(d<=1)saves.profile.travelMetres+=d;if(movement.didJump)saves.profile.jumps++}
      gates.step(dt,pos.x,movement.previous.z,pos.z);
      if((gates.stage as string)==='complete'){
        cinematic.start('completion',{x:arenaX,y:0,z:exitZ},reducedFX);rig.update(movement,dt,false,combat);return
      }
      if(!inside&&gates.inside){relocate(arena,-22);if(round){round.phase='beast';startBoss('beast',campaignHealth('beast',combat.run.masteryLevel))}else if(bossTrial){combat.baseHP=trialHP;combat.hp=combat.maxHP;crystals.clear();startBoss('beast',bossHP)}}

      const killsBefore=combat.kills
      const fighting=round?.fighting
      if(round?.fighting&&!round.breakTicks){
        // Endless quotas change spawn difficulty without resetting living foes or navigation.
        if(swarm&&round.endless)swarm.wave=round.wave
        else if(!swarm||swarm.wave!==round.wave)populate()
        spawnWait-=dt
        const need=(round.endless?round.activeCap:Math.min(round.remaining,round.activeCap))-(swarm?.actors.length??0)
        if(swarm&&need>0&&spawnWait<=0){swarm.seedNear(pos,Math.min(need,3),7,13);spawnWait=round.reinforcementDelay}
      }
      if(gates.stage!=='sealed'&&swarm)clearSwarm();
      encounter(dt,pos)
      if((round||bossTrial)&&boss&&!boss.finished){
        const b=boss,ground=gates.inside?()=>0:world.floor
        if(!round?.endless&&b.kind==='sentinel'&&swarm){miniSpawnWait-=dt;if(miniSpawnWait<=0&&swarm.actors.length<2){swarm.seedNear(pos,1,8,12);miniSpawnWait=10}}
        swarm?.step(dt,movement.position,false,true,combat.elapsed,false)
        combat.prepareGuard(movement,intent)
        b.step(dt,movement.position,ground,(n,src,root)=>{const hit=combat.bossStrike(movement,n,src,b.data?.shape==='front');if(hit&&root)b.stun=root;return hit})
        const targetSet=swarm??bossTargets
        if(b.hp>0)targetSet.actors.push(b.actor)
        const extra=companion
        if(extra){
          extra.step(dt,movement.position,ground,(n,src)=>combat.bossStrike(movement,n,src,extra.data?.shape==='front'))
          if(extra.hp>0)targetSet.actors.push(extra.actor)
        }
        combat.step(dt,movement,intent,targetSet)
        if(extra){
          const slot=targetSet.actors.indexOf(extra.actor)
          if(slot>=0)targetSet.actors.splice(slot,1)
          if(extra.finished){combat.run.bossReward(250);companion=undefined;combat.run.earnCoins(45);combat.run.ranks.power++;combat.magic.endlessReward()}
        }
        filmTransformation()
        const i=targetSet.actors.indexOf(b.actor);if(i>=0)targetSet.actors.splice(i,1)
        if(b.finished){
          if(round)combat.run.bossReward(b.kind==='beast'?600:300)
          if(round?.endless){
            combat.magic.endlessReward();combat.run.earnCoins(b.kind==='beast'?50:25)
            combat.hp=Math.min(combat.maxHP,combat.hp+40)
            combat.run.ranks.power++
            boss=undefined
          }else if(round?.win()){
            if(!round.endless&&b.kind==='sentinel'&&!sandbox)saves.profile.minibossWon=true
            combat.run.earnCoins(b.kind==='beast'?50:25)
            combat.run.drop('Barkbound',movement.position.x,movement.position.y,movement.position.z)
            combat.run.collect(movement.position,()=>true)
          }
          if(!round?.endless){
          if(b.kind==='beast'){gates.victorious();cinematic.start('victory',{x:arenaX,y:0,z:exitZ},reducedFX)}else{miniWon=true;clearSwarm()}}}
        if(gates.inside&&combat.hp<combat.maxHP)crystalSites.forEach((c,i)=>{if(!crystals.has(i)&&Math.hypot(c.x-movement.position.x,c.z-movement.position.z)<1.5&&movement.position.y<1.8){crystals.add(i);combat.hp=Math.min(combat.maxHP,combat.hp+25)}})
      }else{
        if(!labHold)swarm?.step(dt,pos,!round,true,combat.elapsed,stress);
        combat.step(dt,movement,intent,swarm??(round||sandbox?(gates.inside?bossTargets:peaceTargets):undefined));
      }
      if(round&&!sandbox)saves.profile.enemyDefeats+=Math.max(0,combat.kills-killsBefore)
      scanInteractions()
      if((swarm||round)&&!combat.defeated){
        const targets=swarm??(gates.inside?bossTargets:peaceTargets)
        combat.run.collect(pos,(a,b)=>targets.lineClear(a,b),(magic.owned.has('universal.magnet')?3:0)+(round?.pickupSweep??0))
      }
      if(round&&!combat.defeated&&(fighting||round.phase==='rest'&&(!boss||boss.finished))){
        const before=round.phase,completed=round.completed
        round.step(fighting?combat.kills-killsBefore:0)
        if(round.completed>completed){
          if(round.endless)for(let i=Math.floor(completed/4);i<Math.floor(round.completed/4);i++)combat.magic.endlessReward()
          combat.hp=Math.min(combat.maxHP,combat.hp+(round.endless?4*(round.completed-completed):10))
          if(!round.endless)combat.projectiles.length=combat.hazards.length=0
        }
        if(before!==round.phase){
          if(round.phase==='sentinel')midway()
          else if(round.phase==='second')populate()
          else if(round.phase==='gate'){clearSwarm();gates.unlock(true);cinematic.start('threshold',{x:0,y:0,z:north},reducedFX)}
        }
      }
      rig.update(movement,dt,input.reset,combat);
      if(input.reset) snap();
    },
    render(alpha:number,dt:number,fixtureCrowd=0,previewTurn?:number){
      dress(rig.root,combat,previewTurn!==undefined)
      const p=movement.sample(alpha);
      drawCompanion?.(companion,offset(),movement.position,reducedFX);p.x+=offset();drawBoss?.(boss,offset(),movement.position,reducedFX);
      player.position.set(p.x,p.y,p.z);
      const blend=1-Math.exp(-13*Math.min(.1,Math.max(0,dt)));
      const delta=Math.atan2(Math.sin(movement.facing-yaw),Math.cos(movement.facing-yaw));
      yaw+=delta*(combat.swinging||combat.blocking?1-Math.exp(-22*Math.max(0,dt)):blend);
      const attackYaw=combat.swinging?combat.swingYaw:yaw;
      combatYaw+=Math.atan2(Math.sin(attackYaw-combatYaw),Math.cos(attackYaw-combatYaw))*blend;
      player.rotation.y=combatYaw
      const empowered=combat.signature.alternate&&combat.signature.time>0
      const growth=empowered?(combat.character==='Runegolem'?1.38:combat.character==='Scrapling'?1.62:combat.character==='Embermage'?1.12:1):1
      player.scaling.setAll(player.scaling.x+(growth-player.scaling.x)*blend)
      // Frame both participants without losing player readability at long range.
      configureSilhouettes(scene,visualMode,previewTurn!==undefined?'Portrait':cameraMode)
      const b=boss&&!boss.finished?boss:undefined,closeView=cameraMode==='Close',wideView=cameraMode==='Tactical';
      const dx=b?b.p.x+offset()-p.x:0,dz=b?b.p.z-p.z:0,span=Math.hypot(dx,dz),share=b&&!closeView?Math.min(.29,9/Math.max(1,span)):0;
      follow.x+=(p.x+dx*share-follow.x)*blend;follow.y+=(p.y+(b&&!closeView?(b.kind==='beast'?2.6:1.8):.8)-follow.y)*blend;follow.z+=(p.z+dz*share-follow.z)*blend;
      const gateDistance=Math.hypot(p.x-offset(),p.z-(gates.inside?exitZ:north));
      const zoom=round?.endless?1:1+.29*Math.min(1,Math.max(0,(18-gateDistance)/10));
      const bossScale=b?(wideView?1.12:closeView?1.23:b.kind==='beast'?2.05+Math.min(.3,span*.009):1.55):1;
      placeCamera(bossScale*zoom*(lab?1+Math.min(.12,Math.hypot(movement.velocity.x,movement.velocity.z)*.007):1),dt);
      camera.maxZ=wideView?175:gates.inside?160:closeView?140:110;
      const shot=cinematic.sample;
      const intro=shot?.kind==='intro',focus=intro?shot.target:p;
      player.setEnabled(!intro||shot.cut>=3);
      lore.render(shot,world.floor,cinematic.origin,boss?.phase??1)
      const lodge=gates.inside?undefined:lodges.find(o=>Math.abs(focus.x-o.x)<o.width/2+1.8&&Math.abs(focus.z-o.z)<o.depth/2+1.8)
      hearth.setEnabled(!!lodge)
      if(lodge){
       hearth.position.set(lodge.x,lodge.bottom+1.32,lodge.z-(lodge.facing??1)*(lodge.depth/2-1.4))
       hearth.intensity=.70+(reducedFX?0:.08*Math.sin(combat.elapsed*7.3)+.04*Math.cos(combat.elapsed*12.3))
      }
      const strength=shot?.blend??0,profile=graphicsProfiles[visualMode];
      cinemaRim.setEnabled(previewTurn!==undefined||strength>0);cinemaRim.intensity=previewTurn!==undefined?.76:strength*(gates.inside?.83:.58);
      cinemaRim.diffuse=gates.inside?new Color3(.48,.82,.73):new Color3(.78,.88,1);
      const desiredShadow=strength>.01?Math.max(profile.shadowSize,1024):profile.shadowSize;
      if(shadow.getShadowMap()?.getSize().width!==desiredShadow)shadow.getShadowMap()?.resize(desiredShadow)

      const baseFov=closeView?1.12:.88;camera.fov=shot?.blend ? baseFov+(shot.fov-baseFov)*shot.blend : baseFov
      if(!reducedFX&&combat.impactTime>0&&!shot)camera.position.y+=.065*Math.sin(combat.impactTime*80)*combat.impactTime/.16
      if(shot){camera.maxZ=Math.max(camera.maxZ,150);const shotPosition=new Vector3(shot.position.x,shot.position.y,shot.position.z);
        if(!gates.inside)shotPosition.y=Math.max(shotPosition.y,world.floor(shotPosition.x,shotPosition.z)+.62)
        camera.position.copyFrom(Vector3.Lerp(camera.position,shotPosition,shot.blend));camera.setTarget(Vector3.Lerp(camera.getTarget(),new Vector3(shot.target.x,shot.target.y,shot.target.z),shot.blend))}
      drawGates(gates,boss?.phase??1,crystals,reducedFX,boss?.time??0,!!round?.endless)
      sun.intensity=profile.sun*(1+strength*.16);ambient.intensity=profile.ambient*(gates.inside?1.09:1)*(1-strength*.12)
      if(!gates.inside){sun.diffuse.set(1,.92,.80);ambient.diffuse.set(.83,.91,1)}
      if(wideView){scene.fogStart=66;scene.fogEnd=112}
      else {scene.fogStart=closeView?34:31;scene.fogEnd=closeView?78:64}
      // Wider film-grade vista; gameplay cameras retain their established fog.
      if(intro){scene.fogStart=42;scene.fogEnd=104}
      if(gates.inside){
        // Keep the combatants in front of the haze as the director pulls out.
        const depth=Math.max(0,camera.position.y-12)
        scene.fogStart+=depth*1.18
        scene.fogEnd+=depth*1.18
      }
      for(const {b,m} of obstacles){
        const opacity=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},b)?.14:1;
        m.visibility+=(opacity-m.visibility)*blend;
      }
      if(!gates.inside)forest.refresh(focus.x,focus.z,true);
      sun.position.set(focus.x+15,Math.max(0,focus.y)+26,focus.z-13);
      for(const [shape,mesh] of forest.treeMeshes){
        if(Math.abs(shape.x-p.x)>(wideView?38:closeView?22:12) || Math.abs(shape.z-p.z)>(wideView?43:27)){mesh.visibility=1;continue;}
        const o=(shape.style==='pine'||shape.style==='oak')?{...shape,width:shape.height*.58,depth:shape.height*.58}:shape;
        // Layered roof boards compound opacity. Fade the house and sails together.
        const house=shape.style==='lodge'||shape.style==='mill';
        const bounds=house?{...o,width:o.width+1.2,depth:o.depth+1.5,height:o.height+1.7}:o;
        const blocked=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},bounds);
        // In close mode the swept camera boom already avoids solid obstructions.
        // In tactical views fade only when the object covers the actual player,
        // retaining the silhouette instead of making the entire building vanish.
        const target=shot?1:blocked?(closeView?.85:house?.34:.42):1;
        mesh.visibility+=(target-mesh.visibility)*blend;
        if(mesh.visibility>.995)mesh.visibility=1;
        const canopy=forest.canopies.get(mesh);if(canopy)canopy.visibility=mesh.visibility;
      }
      // Bounded nearby shadow casters only, in addition to the characters.
      shadowRefresh+=dt;if(shadowRefresh>.3||Math.hypot(focus.x-shadowX,focus.z-shadowZ)>3){shadowRefresh=0;shadowX=focus.x;shadowZ=focus.z;
      const nextCasters=new Set([...forest.treeMeshes].filter(([o,m])=>m.isEnabled()&&m.visibility>.8&&Math.hypot(o.x-focus.x,o.z-focus.z)<18).sort((a,b)=>Math.hypot(a[0].x-focus.x,a[0].z-focus.z)-Math.hypot(b[0].x-focus.x,b[0].z-focus.z)).slice(0,graphicsProfiles[visualMode].shadowCasters).flatMap(([,m])=>{const c=forest.canopies.get(m);return c?[m,c]:[m]}))
      for(const m of landscapeCasters)if(!nextCasters.has(m)){shadow.removeShadowCaster(m);landscapeCasters.delete(m)}
      for(const m of nextCasters)if(!landscapeCasters.has(m)){shadow.addShadowCaster(m);landscapeCasters.add(m)}}
      if(!gates.inside)forest.animate(dt,combat.magic.opened,reducedFX,focus.x,focus.z,closeView||!!shot);
      const depth=gates.inside?0:submergedDepth(world.floor,p.x,p.y,p.z),speed=Math.hypot(movement.velocity.x,movement.velocity.z),count=swarm?.actors.length??fixtureCrowd;
      const nearTorch=!gates.inside?forest.nearestTorch(p.x,p.z):undefined;
      const shotOrigin=shot?cinematic.origin:undefined
      const gpu=gpuAtmosphere.render(focus.x,focus.y,focus.z,visualMode,count,reducedFX,gates.inside,(intro?focus:shotOrigin)??nearTorch,!intro&&depth>.05&&speed>.65,!!shot)
      scattering.render(gates.inside,shot?.blend??0,boss?.phase??1)
      living.render(p,depth,speed,dt,reducedFX,gates.inside,gpu);
      if(swarm)swarmView?.render(swarm,alpha,dt,p.x,p.z,combat.signature.converts);
      atmosphere.render(focus.x,focus.z,dt,count,gates.inside,gpu,intro?focus:shotOrigin);
      drawSummons(combat.signature,offset())
      drawMagic(combat.magic,combat.elapsed,!lab&&(!gates.inside||bossTrial||!!round),p,reducedFX,offset())
      drawDrops(combat.run,!!swarm||!!round,reducedFX?0:combat.elapsed);
      effects.render(combat,gates.inside?()=>0:world.floor,offset(),movement.position,dt,sockets.get(combat.character));
      if(previewTurn!==undefined){
        ambient.intensity=1.38;sun.intensity=1.46
        if(demo){
          demo.swingTime+=dt*demo.attackRate
          if(demo.swingTime>=demo.spec.attackEnd){
           if(demo.combo===0)demo=undefined
           else{demo.combo=(demo.combo+1)%demo.comboCount;demo.swingDirection*=-1;demo.swingTime=0}
          }
        }
        rig.update(movement,reducedFX?0:dt,false,demo)
        player.rotation.y=Math.PI+.52+previewTurn+(reducedFX?0:.13*Math.sin(performance.now()/1800))
        const aspect=engine.getRenderWidth()/engine.getRenderHeight()
        const portrait=aspect<1.1,shift=portrait?0:Math.min(2.25,1.08*aspect)
        camera.fov=portrait?1.14:1.04
        camera.position.set(p.x-shift,p.y+1.32,p.z-(portrait?3.82:3.65))
        camera.setTarget(new Vector3(p.x-shift,p.y+(portrait?.34:.88),p.z))
      }
      rig.trails(movement,reducedFX);scene.render();
    },
  };
}
