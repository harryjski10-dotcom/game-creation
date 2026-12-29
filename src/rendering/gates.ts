import type { Scene } from '@babylonjs/core/scene';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { arenaX, arenaRadius, exitZ, north } from '../gameplay/gates';
import type { Gates } from '../gameplay/gates';

export function gateways(scene:Scene){
  function material(hex:string, glow=0){
    const m=new StandardMaterial(hex,scene);
    m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();
    m.emissiveColor=m.diffuseColor.scale(glow);return m;
  }
  const ash=material('#414057'),silver=material('#868591'),brass=material('#C68F4D');
  const dark=material('#252538'),fire=material('#FF782C',.85),ice=material('#3AE9DE',.82);
  function block(parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,width:number,height:number,depth:number){
    const b=CreateBox('masonry',{width,height,depth},scene);
    b.position.set(x,y,z);b.material=m;b.parent=parent;return b;
  }
  function ring(parent:TransformNode,m:StandardMaterial,d:number,y:number,thickness:number){
    const b=CreateTorus('inlay',{diameter:d,thickness,tessellation:64},scene);
    b.parent=parent;b.position.y=y;b.material=m;
  }
  function disk(parent:TransformNode,m:StandardMaterial,d:number,y:number){
    const b=CreateCylinder('paving',{height:.22,diameter:d,tessellation:64},scene);
    b.position.y=y-.11;b.parent=parent;b.material=m;b.receiveShadows=true;
  }
  const court=new TransformNode('King’s threshold',scene);
  court.position.set(0,0,north);
  const arena=new TransformNode('Hollow King arena',scene);
  arena.position.x=arenaX;
  disk(arena,ash,arenaRadius*2,0);
  for(const d of [10,12,38,66,68])ring(arena,d===12?brass:dark,d,.01,.16);
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20;
    const node=new TransformNode('battlement',scene);node.parent=arena;node.rotation.y=a;
    block(node,dark,0,.48,35.4,5.7,1,.86);
    if(i%4===0){
      block(node,silver,0,2,35.4,1.4,4,1.4);
      block(node,brass,0,4,35.4,1.8,.28,1.8);
      block(node,fire,0,4.55,35.4,.6,.85,.6).rotation.z=.38;
    }
    block(node,i%5===0?brass:dark,0,.016,5.5,.19,.03,1.1).rotation.y=.5;
  }
  const out=new TransformNode('Return dais',scene);out.parent=arena;out.position.z=exitZ;
  function build(base:TransformNode,light:StandardMaterial){
    disk(base,dark,10,.035);disk(base,ash,9.3,.055);
    for(const d of [9.4,6.8,5.9])ring(base,brass,d,.065,.09);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      block(base,light,4*Math.sin(a),.079,4*Math.cos(a),.14,.04,.43).rotation.y=a;
    }
    const arch=new TransformNode('rising gate',scene);arch.parent=base;
    for(const s of [-1,1]){
      block(arch,dark,s*2.78,2.2,0,1.22,4.4,1.37);
      for(let i=0;i<6;i++)block(arch,i%2?ash:silver,s*2.78,.41+i*.7,0,1.12,.65,1.48);
      for(const y of [.3,3.96])block(arch,brass,s*2.78,y,0,1.55,.29,1.75);
      block(arch,light,s*2.78,2,-.755,.12,2.5,.04);
    }
    for(let i=0;i<13;i++){
      const a=(i-6)*Math.PI/13;
      block(arch,i===6?brass:i%2?ash:silver,2.78*Math.sin(a),4.18+2.78*Math.cos(a),0,.74,i===6?1.64:1.13,1.5).rotation.z=-a;
    }
    block(arch,light,0,6.91,-.8,.56,.56,.14).rotation.z=Math.PI/4;
    const veil=material(light===fire?'#E04F1F':'#1DD9D9',.54);
    veil.alpha=.37;
    const curtain=block(arch,veil,0,2.07,0,4.31,4.14,.07);
    const halo=CreateCylinder('portal arch',{diameter:4.32,height:.07,tessellation:32},scene);
    halo.rotation.x=Math.PI/2;halo.position.y=4.12;halo.parent=arch;halo.material=veil;
    return (t:number)=>{
      arch.setEnabled(t>0);arch.position.y=-8.1*(1-t*t*(3-2*t));
      curtain.isVisible=halo.isVisible=t===1;
    };
  }
  const entry=build(court,fire),exit=build(out,ice);
  return (state:Gates)=>{
    court.setEnabled(!state.inside);arena.setEnabled(state.inside);
    entry(state.inside?0:state.progress);exit(state.inside?state.progress:0);
  };
}
