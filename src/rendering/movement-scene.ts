import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { createIronclad } from './ironclad';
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
  ambient.intensity=.75;
  const sun=new DirectionalLight('sun',new Vector3(-.55,-1,.45),scene);
  sun.position.set(15,26,-13);sun.intensity=1.08;sun.diffuse=Color3.FromHexString('#FFE0B0');
  const shadow=new ShadowGenerator(1024,sun);
  shadow.usePercentageCloserFiltering=true;
  shadow.bias=.002;shadow.normalBias=.045;
  const mat=(name:string,hex:string)=>{
    const m=new StandardMaterial(name,scene);
    m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();return m;
  };
  const grass=mat('grass-test','#476044'), path=mat('path-test','#897456');
  const stone=mat('stone-test','#797D75'), mossStone=mat('moss-test','#706C55');
  const trim=mat('trim','#C4A36C');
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
  const rig=createIronclad(scene);
  const player=rig.root;
  for(const mesh of player.getChildMeshes())shadow.addShadowCaster(mesh);
  const movement=new Movement(HEAVY);
  const follow=new Vector3(SPAWN.x,SPAWN.y+.8,SPAWN.z);
  let inspect=false;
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
    toggleView(){inspect=!inspect;},
    update(dt:number,input:Intent){
      movement.update(dt,input);
      rig.update(movement,dt,input.reset);
      if(input.reset) snap();
    },
    render(alpha:number,dt:number){
      const p=movement.sample(alpha);
      player.position.set(p.x,p.y,p.z);
      const blend=1-Math.exp(-13*Math.min(.1,Math.max(0,dt)));
      const delta=Math.atan2(Math.sin(movement.facing-yaw),Math.cos(movement.facing-yaw));
      yaw+=delta*blend;player.rotation.y=yaw;
      follow.x+=(p.x-follow.x)*blend;follow.y+=(p.y+.8-follow.y)*blend;follow.z+=(p.z-follow.z)*blend;
      camera.position.copyFrom(follow).addInPlaceFromFloats(0,13,-12);
      if(inspect){
        camera.position.set(p.x+2.1,p.y+1.38,p.z+3.43);
        camera.setTarget(new Vector3(p.x,p.y+1.13,p.z));
      }else camera.setTarget(follow);
      for(const {o,mesh} of occluders){
        const target=obstructsCamera(camera.position,{x:p.x,y:p.y+1.1,z:p.z},o)?.23:1;
        mesh.visibility+=(target-mesh.visibility)*blend;
      }
      scene.render();
    },
  };
}
