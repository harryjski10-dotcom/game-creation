import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { COURSE, COURSE_RADIUS, SPAWN } from '../gameplay/course';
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

export function createMovementScene(engine: Engine) {
  const scene=new Scene(engine);
  scene.clearColor=new Color4(.085,.115,.10,1);
  scene.ambientColor=new Color3(.38,.38,.38);
  const camera=new FreeCamera('elevated-follow',new Vector3(0,13,-23),scene);
  camera.minZ=.1;camera.maxZ=105;camera.fov=.88;
  scene.activeCamera=camera;
  const ambient=new HemisphericLight('sky',new Vector3(0,1,0),scene);
  ambient.intensity=.83;
  const sun=new DirectionalLight('sun',new Vector3(-.55,-1,.45),scene);
  sun.position.set(15,26,-13);sun.intensity=1.25;sun.diffuse=Color3.FromHexString('#FFE0B0');
  const shadow=new ShadowGenerator(1024,sun);
  shadow.usePercentageCloserFiltering=true;
  shadow.bias=.001;
  const mat=(name:string,hex:string)=>{
    const m=new StandardMaterial(name,scene);
    m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();return m;
  };
  const grass=mat('grass-test','#56634A'), path=mat('path-test','#9B8B67');
  const stone=mat('stone-test','#797D75'), mossStone=mat('moss-test','#706C55');
  const trim=mat('trim','#C4A36C'), metal=mat('iron','#58636B');
  const cloth=mat('cloak','#8D473D'), dark=mat('leather','#303330');
  const ground=CreateGround('course-ground',{width:COURSE_RADIUS*2,height:COURSE_RADIUS*2},scene);
  ground.material=grass;ground.receiveShadows=true;
  const box=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,material:StandardMaterial,parent?:TransformNode)=>{
    const m=CreateBox(name,{width:w,height:h,depth:d},scene);
    if(parent)m.parent=parent;
    m.position.set(x,y,z);m.material=material;m.receiveShadows=true;return m;
  };
  box('road',0,.012,2,3,.025,42,path);
  for(let i=-20;i<=20;i+=5) box('trail-mark-'+i,0,.033,i,2.65,.019,.10,trim);
  // Low boundary strips are visual markers of the actual simulation bounds.
  for(const sign of [-1,1]){
    box('border-x'+sign,sign*(COURSE_RADIUS-.10),.075,0,.20,.15,COURSE_RADIUS*2,trim);
    box('border-z'+sign,0,.075,sign*(COURSE_RADIUS-.10),COURSE_RADIUS*2,.15,.20,trim);
  }
  const occluders=COURSE.map((o,i)=>{
    const mesh=box('course-obstacle-'+i,o.x,o.bottom+o.height/2,o.z,o.width,o.height,o.depth,o.kind==='step'?mossStone:stone);
    shadow.addShadowCaster(mesh);
    return {o,mesh};
  });
  // Original temporary articulated silhouette; the final Ironclad asset is a later stage.
  const player=new TransformNode('ironclad-test',scene);
  const torso=box('torso',0,1.04,0,.70,.64,.42,metal,player);
  const cape=box('cloth',0,.88,-.26,.55,.84,.08,cloth,player);
  const helmet=CreateCylinder('helm',{diameterTop:.35,diameterBottom:.49,height:.40,tessellation:8},scene);
  helmet.parent=player;helmet.position.set(0,1.51,0);helmet.material=metal;
  box('visor',0,1.51,.224,.31,.09,.035,dark,player);
  box('helmet-ridge',0,1.67,0,.08,.09,.38,trim,player);
  box('belt',0,.77,0,.76,.12,.47,trim,player);
  const legs=[-1,1].map(sign=>{
    const joint=new TransformNode('leg-'+sign,scene);joint.parent=player; joint.position.set(sign*.18,.69,0);
    box('leg',0,-.28,0,.23,.49,.25,dark,joint);
    box('boot',0,-.58,.06,.27,.21,.40,metal,joint);
    return joint;
  });
  const arms=[-1,1].map(sign=>{
    const joint=new TransformNode('arm-'+sign,scene);joint.parent=player;joint.position.set(sign*.43,1.24,0);
    box('pauldron',0,0,0,.32,.25,.37,trim,joint);
    box('arm',0,-.29,0,.21,.52,.26,metal,joint);
    return joint;
  });
  for(const m of player.getChildMeshes())shadow.addShadowCaster(m);
  torso.receiveShadows=true;cape.receiveShadows=true;
  const movement=new Movement(HEAVY);
  const follow=new Vector3(SPAWN.x,SPAWN.y+.8,SPAWN.z);
  let gait=0;
  let yaw=0;
  const snap=()=>{
    follow.set(movement.position.x,movement.position.y+.8,movement.position.z);
    camera.position.copyFrom(follow).addInPlaceFromFloats(0,13,-12);
    camera.setTarget(follow);
    yaw=movement.facing;
  };
  snap();
  return {
    scene,movement,
    update(dt:number,input:Intent){
      movement.update(dt,input);
      if(input.reset) {gait=0;snap();}
      else gait+=Math.hypot(movement.velocity.x,movement.velocity.z)*dt*2.75;
    },
    render(alpha:number,dt:number){
      const p=movement.sample(alpha);
      player.position.set(p.x,p.y,p.z);
      const blend=1-Math.exp(-13*Math.min(.1,Math.max(0,dt)));
      const delta=Math.atan2(Math.sin(movement.facing-yaw),Math.cos(movement.facing-yaw));
      yaw+=delta*blend;player.rotation.y=yaw;
      const stride=movement.grounded?Math.min(.58,Math.hypot(movement.velocity.x,movement.velocity.z)*.075):.15;
      legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(gait+i*Math.PI)*stride;});
      arms.forEach((arm,i)=>{arm.rotation.x=-Math.sin(gait+i*Math.PI)*stride*.75;});
      cape.rotation.x=movement.dashRemaining>0?-.22:0;
      follow.x+=(p.x-follow.x)*blend;follow.y+=(p.y+.8-follow.y)*blend;follow.z+=(p.z-follow.z)*blend;
      camera.position.copyFrom(follow).addInPlaceFromFloats(0,13,-12);
      camera.setTarget(follow);
      for(const {o,mesh} of occluders){
        const target=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},o)?.23:1;
        mesh.visibility+=(target-mesh.visibility)*blend;
      }
      scene.render();
    },
  };
}
