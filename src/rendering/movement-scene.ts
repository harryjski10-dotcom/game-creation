import {pickupView} from './drops'
import {magicView} from './magic-view'
import {sites,discoveries,placeName} from '../gameplay/eldergrove'
import {Exploration,shrineNames,type StationKind} from '../gameplay/exploration'
import {recipes} from '../gameplay/runes'
import {drawCourse} from './lab-course'
import {kitFor,course,bank,stations,type Preset} from '../gameplay/movement-lab'
import { Gates, arenaRadius, arenaX, north, exitZ } from '../gameplay/gates';
import { gateways } from './gates';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { createIronclad } from './ironclad';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { grove, radius, inland, randomStream } from '../gameplay/eldergrove';
import { woodland } from './woodland';
import { skyProbe } from './surfaces';
import { createAtmosphere } from './atmosphere';
import type { Mode } from './graphics';
import {Swarm} from '../gameplay/swarm';
import {createSwarmView} from './swarm-view';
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

export function createMovementScene(engine: Engine,lab=false) {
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
  const shadow=new ShadowGenerator(512,sun);
  shadow.usePoissonSampling=true;
  shadow.bias=.002;shadow.normalBias=.045;
  const world=grove(), forest=woodland(scene,world), atmosphere=createAtmosphere(scene,world);
  scene.fogMode=Scene.FOGMODE_LINEAR;
  scene.fogStart=27;scene.fogEnd=54;
  scene.fogColor=new Color3(.28,.36,.39);
  scene.clearColor=new Color4(.28,.36,.39,1);
  forest.refresh(SPAWN.x,SPAWN.z);
  const rig=createIronclad(scene);
  const player=rig.root;
  for(const mesh of player.getChildMeshes())shadow.addShadowCaster(mesh);
  const nearby:Box[]=[];
  const valley=new Movement(HEAVY,nearby,radius,lab?(x,z)=>Math.max(world.floor(x,z),bank(x,z)):world.floor);
  const obstacles=lab?drawCourse(scene):[];
  valley.setKit(kitFor('Ironclad'));
  const arena=new Movement(HEAVY,[],arenaRadius);
  arena.setKit(kitFor('Ironclad'));let reducedFX=false;
  const gates=new Gates(), drawGates=gateways(scene);
  const chests=sites.filter(s=>s.type==='chest').map(s=>({...s,y:world.floor(s.x,s.z)}))
  const drawMagic=magicView(scene,chests)
  const drawDrops=pickupView(scene);
  const combat=new Combat(),effects=combatView(scene);
  const stationKinds=['shrine','forge','fountain','merchant'] as const
  const stationNames={forge:['Ember Anvil','Moonfire Forge'],fountain:['Silver Spring','Mosswater Well','Cairn Spring'],merchant:['Wayfarer’s Stall','Bridge Market'],shrine:shrineNames}
  const exploration=new Exploration(stationKinds.flatMap(kind=>sites.filter(s=>s.type===kind).map((s,i)=>({
    id:kind+':'+i,kind:kind as StationKind,name:stationNames[kind][i]!,x:s.x,z:s.z,y:world.floor(s.x,s.z)
  }))),discoveries.map((s,i)=>({id:'secret:'+i,name:placeName(s.x,s.z),x:s.x,z:s.z,y:world.floor(s.x,s.z)})))
  function resetRun(){combat.reset();exploration.reset()}
  let stress=false,combatYaw=0;
  let swarm:Swarm|undefined;
  let swarmView:ReturnType<typeof createSwarmView>|undefined;
  function clearSwarm(){swarm?.clear();swarm=undefined;swarmView?.clear();combat.clearThreats();}
  function findChest(){
    const pos=movement.position,magic=combat.magic
    magic.nearby=-1
    if(lab||gates.inside||combat.defeated||combat.paused)return
    magic.nearby=chests.findIndex((chest,i)=>{
      if(magic.opened.has(i)||Math.abs(chest.y-pos.y)>2.3||Math.hypot(chest.x-pos.x,chest.z-pos.z)>3.8)return false
      // Trace toward the lid, above the chest's own collider.
      const a={...pos,y:pos.y+1.2},b={...chest,y:chest.y+1.35}
      return swarm?swarm.lineClear(a,b):!nearby.some(box=>obstructsCamera(a,b,box))
    })
  }
  function scanExploration(){
    if(!gates.inside)refreshColliders()
    exploration.scan(movement.position,combat,(a,b,site)=>!nearby.some(box=>
      !(box.x===site.x&&box.z===site.z)&&obstructsCamera(a,b,box)),!lab&&!gates.inside&&gates.stage==='sealed')
  }
  function startSwarm(count:number,keepExploration=false){
    clearSwarm();if(!keepExploration)resetRun();stress=count>=100;
    swarm=new Swarm(world.floor,world.props,inland,randomStream(314159));
    swarmView??=createSwarmView(scene);
    swarm.seedNear(movement.position,count,5,count>100?17:15);
  }
  function toggleSwarm(){
    if(swarm&&!combat.defeated){clearSwarm();resetRun();return;}
    if(combat.defeated){gates.reset();relocate(valley,SPAWN.z);}
    if(gates.inside||gates.stage!=='sealed')return;
    startSwarm(18,combat.elapsed===0&&!combat.defeated);
  }
  let movement=valley;
  const offset=()=>gates.inside?arenaX:0;
  function relocate(m:Movement,z:number){
    clearSwarm();movement=m;m.reset();m.position.z=z;m.previous={...m.position};
    closeView=false;collisionX=Infinity;snap();
  }
  let collisionX=Infinity,collisionZ=Infinity;
  function refreshColliders(){
    const {x,z}=movement.position;
    if(Math.abs(x-collisionX)<5 && Math.abs(z-collisionZ)<5)return;
    collisionX=x;collisionZ=z;nearby.length=0;if(lab)nearby.push(...course);
    for(const o of world.props)if(Math.abs(o.x-x)<o.width/2+9 && Math.abs(o.z-z)<o.depth/2+9)nearby.push(o);
  }
  refreshColliders();
  const follow=new Vector3(SPAWN.x,SPAWN.y+.8,SPAWN.z);
  let closeView=false;
  let yaw=0;
  // Preserve the elevated main angle. Close view trails the rendered facing,
  // leaving movement and gate directions in their original world coordinates.
  const placeCamera=(gateScale:number)=>{
    const back=(closeView?11.2:15.8)*gateScale;
    const heading=closeView?yaw:0;
    camera.position.copyFrom(follow).addInPlaceFromFloats(
      -Math.sin(heading)*back,(closeView?8.45:13.9)*gateScale,-Math.cos(heading)*back);
    camera.setTarget(follow);
  };
  const snap=()=>{
    follow.set(movement.position.x+offset(),movement.position.y+.8,movement.position.z);
    yaw=combatYaw=movement.facing;
    placeCamera(1);
  };
  let station:keyof typeof stations='Wall lane'
  function goTo(name:keyof typeof stations){
    if(!lab)return
    station=name
    const [x,z]=stations[name]
    valley.reset();valley.position={x,y:valley.floor(x,z),z};valley.previous={...valley.position}
    collisionX=Infinity;refreshColliders();snap()
  }
  if(lab)goTo(station);else snap();
  return {
    goTo,selectPreset(name:Preset){if(lab)valley.setKit(kitFor(name))},
    scene,gates,combat,exploration,get movement(){return movement;},toggleSwarm,
    startRun(byChest=false){
      const carry=!swarm&&!combat.defeated&&!lab&&!byChest&&combat.elapsed===0&&(combat.magic.opened.size>0||exploration.used.size>0||exploration.secretsFound.size>0||combat.magic.forged.size>0)
      if(carry){startSwarm(18,true);findChest();scanExploration();return}
      gates.reset();relocate(valley,SPAWN.z)
      if(byChest){
        const {x,z}=chests[0]!
        valley.position={x,y:world.floor(x,z-2),z:z-2};valley.previous={...valley.position};collisionX=Infinity;snap()
      }
      startSwarm(18);findChest();scanExploration()
    },
    openChest(){if(combat.paused)return;findChest();combat.magic.open()},
    scanExploration,
    useStation(stationId:string,action:string){scanExploration();return exploration.act(combat,stationId,action)},
    // Explicit opt-in exploration lab: no resources or teleporters in normal runs.
    visitTrial(id:string){
      const station=exploration.stations.find(s=>s.id===id)??exploration.secrets.find(s=>s.id===id)
      if(!station||lab||combat.paused||combat.defeated)return false
      const candidates=Array.from({length:12},(_,i)=>({x:station.x+Math.sin(i*Math.PI/6)*2.7,z:station.z-Math.cos(i*Math.PI/6)*2.7}))
      const approach=candidates.find(p=>{
        const y=world.floor(p.x,p.z),a={...p,y:y+1.2},b={...station,y:station.y+1.2}
        return inland(p.x,p.z)&&Math.abs(y-station.y)<1.8&&!world.props.some(o=>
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
    setVisualMode(mode:Mode,reduced=false){reducedFX=reduced;atmosphere.configure(mode,reduced);effects.configure(reduced);},
    fullHorde(){ // Explicit review control: relocate to the existing open combat clearing.
      if(gates.inside||gates.stage!=='sealed')return;
      relocate(valley,-62);
      movement.position.x=48;movement.position.y=world.floor(48,-62);movement.previous={...movement.position};
      collisionX=Infinity;refreshColliders();snap();
      startSwarm(200);
    },
    get swarmDrawn(){return swarmView?.drawn??0;},
    get swarmCount(){return swarm?.actors.length??0;},get swarmActive(){return !!swarm;},
    get focusNeeded(){
      if(!swarm||swarm.actors.length<20)return false;
      const {x,z}=movement.position;let near=0;
      for(const a of swarm.actors)if(Math.hypot(a.motion.x-x,a.motion.z-z)<3.6&&++near>=5)return true;
      return false;
    },
    get playerPosition(){return player.position;},
    preview(){
      if(gates.stage==='sealed'){
        if(Math.hypot(movement.position.x,movement.position.z-north)>14)relocate(valley,north-7);
        else gates.unlock(true);
      }else if(gates.stage==='arena'){
        relocate(arena,exitZ-7);
        gates.victorious();
      }
    },
    toggleView(){closeView=!closeView;},
    update(dt:number,input:Intent){
      if(lab){
        if(input.reset)goTo(station)
        else {refreshColliders();movement.update(dt,input)}
        if(input.reset)resetRun()
        else combat.step(dt,movement,{...input,attack:false,ability:false})
        rig.update(movement,dt,input.reset)
        return
      }
      if(combat.paused&&!input.reset)return;
      if(input.reset){gates.reset();resetRun();relocate(valley,SPAWN.z);}
      if(combat.defeated)return;
      if(!gates.inside)refreshColliders();
      if(gates.stage==='complete')return;
      const magic=combat.magic
      movement.update(dt,input,1+.08*combat.run.ranks.speed+(magic.owned.has('universal.swift')?.15:0),magic.owned.has('universal.feather')?1.2:1);
      const pos=movement.position;
      if(gates.inside){
        const distance=Math.hypot(pos.x,pos.z);
        if(distance>34.1){pos.x*=34.1/distance;pos.z*=34.1/distance;}
      }
      const inside=gates.inside,line=inside?exitZ:north;
      const active=gates.stage==='open'||gates.stage==='exit';
      if(Math.abs(pos.x)<3.99 && Math.abs(pos.z-line)<1.25 && (!active||Math.abs(pos.x)>2.05)){
        if(Math.abs(movement.previous.x)>=3.99)pos.x=Math.sign(movement.previous.x)*4;
        else if(active&&Math.abs(movement.previous.x)<=2.05)pos.x=Math.sign(pos.x)*2.05;
        else pos.z=line+(movement.previous.z<=line?-1.25:1.25);
      }
      gates.step(dt,pos.x,movement.previous.z,pos.z);
      if(!inside&&gates.inside)relocate(arena,-22);
      if(gates.stage!=='sealed'&&swarm)clearSwarm();
      swarm?.step(dt,pos,true,true,combat.elapsed,stress);
      combat.step(dt,movement,input,swarm);
      findChest();scanExploration()
      if(swarm&&!combat.defeated){
        combat.run.collect(pos,(a,b)=>swarm!.lineClear(a,b),magic.owned.has('universal.magnet')?3:0)
      }
      rig.update(movement,dt,input.reset,combat);
      if(input.reset) snap();
    },
    render(alpha:number,dt:number,fixtureCrowd=0){
      const p=movement.sample(alpha);
      p.x+=offset();drawGates(gates);
      player.position.set(p.x,p.y,p.z);
      const blend=1-Math.exp(-13*Math.min(.1,Math.max(0,dt)));
      const delta=Math.atan2(Math.sin(movement.facing-yaw),Math.cos(movement.facing-yaw));
      yaw+=delta*blend;
      const attackYaw=combat.swinging?combat.swingYaw:yaw;
      combatYaw+=Math.atan2(Math.sin(attackYaw-combatYaw),Math.cos(attackYaw-combatYaw))*blend;
      player.rotation.y=combatYaw;
      follow.x+=(p.x-follow.x)*blend;follow.y+=(p.y+.8-follow.y)*blend;follow.z+=(p.z-follow.z)*blend;
      const gateDistance=Math.hypot(p.x-offset(),p.z-(gates.inside?exitZ:north));
      const zoom=1+.29*Math.min(1,Math.max(0,(18-gateDistance)/10));
      placeCamera(zoom*(lab?1+Math.min(.12,Math.hypot(movement.velocity.x,movement.velocity.z)*.007):1));
      for(const {b,m} of obstacles){
        const opacity=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},b)?.14:1;
        m.visibility+=(opacity-m.visibility)*blend;
      }
      if(!gates.inside)forest.refresh(p.x,p.z,closeView);
      sun.position.set(p.x+15,p.y+26,p.z-13);
      for(const [shape,mesh] of forest.treeMeshes){
        if(Math.abs(shape.x-p.x)>(closeView?22:12) || Math.abs(shape.z-p.z)>27){mesh.visibility=1;continue;}
        const o=(shape.style==='pine'||shape.style==='oak')?{...shape,width:shape.height*.58,depth:shape.height*.58}:shape;
        // Layered roof boards compound opacity. Fade the house and sails together.
        const house=shape.style==='lodge'||shape.style==='mill';
        const bounds=house?{...o,width:o.width+1.2,depth:o.depth+1.5,height:o.height+1.7}:o;
        const blocked=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},bounds);
        const target=blocked?(house?.028:.23):1;
        mesh.visibility+=(target-mesh.visibility)*blend;
        if(mesh.visibility>.995)mesh.visibility=1;
      }
      if(!gates.inside)forest.animate(dt,combat.magic.opened,reducedFX);
      if(swarm)swarmView?.render(swarm,alpha,dt,p.x,p.z);
      atmosphere.render(p.x,p.z,dt,swarm?.actors.length??fixtureCrowd,gates.inside);
      drawMagic(combat.magic,combat.elapsed,!lab&&!gates.inside,p,reducedFX)
      drawDrops(combat.run,!!swarm,reducedFX?0:combat.elapsed);
      effects.render(combat,gates.inside?()=>0:world.floor,offset());
      rig.trails(movement,reducedFX);scene.render();
    },
  };
}
