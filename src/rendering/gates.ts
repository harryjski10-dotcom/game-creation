import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {randomStream} from '../gameplay/eldergrove';
export const crystalSites=Array.from({length:6},(_,i)=>({x:24*Math.sin((i+.5)*Math.PI/3),z:24*Math.cos((i+.5)*Math.PI/3)}));
const empty=new Set<number>();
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
  const arena=new TransformNode('Ancient Forest Beast · The dusk sanctuary',scene);
  arena.position.x=arenaX;
  const rand=randomStream(7091)
  const earth=material('#ffffff'),pixels=new Uint8Array(256*256*4)
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const x=i*Math.PI/128,z=j*Math.PI/128,k=4*(j*256+i)
    const moss=Math.sin(x*2+Math.sin(z*3))+Math.sin(z*3-x)+.55*Math.sin(x*5+z*6)+.32*Math.cos(x*14-z*7)
    const leaf=rand()<.006
    const n=Math.floor(rand()*3)*4
    pixels.set(leaf?[104,79,42,255]:moss>.63?[33+n,51+n,39+n,255]:moss<-.65?[49+n,43+n,37+n,255]:[43+n,48+n,44+n,255],k)
  }
  const ground=RawTexture.CreateRGBATexture(pixels,256,256,scene,true,false,Texture.NEAREST_SAMPLINGMODE)
  ground.uScale=ground.vScale=5;earth.diffuseTexture=ground
  disk(arena,earth,arenaRadius*2,0)
  const brassInlay=material('#756346',.14)
  for(const d of [11.6,12,38,66,68])ring(arena,brassInlay,d,.012,.08)
  // Tapered segments batched by sector so foreground trunks never mask the player.
  function batch(name:string,m:StandardMaterial){
    const pos:number[]=[],idx:number[]=[],rgb:number[]=[]
    function form(x:number,y:number,z:number,r:number,X:number,Y:number,Z:number,R:number,c:number,n=7){
      for(let i=0;i<n;i++){
        const j=pos.length/3,hue=.76+.23*Math.sin(i*11.3)
        const v=(u:number,v:number,w:number,radius:number,a:number,f:number)=>{
          pos.push(u+Math.sin(a)*radius,v,w+Math.cos(a)*radius)
          rgb.push((c>>16)/255*f,((c>>8)&255)/255*f,(c&255)/255*f,1)
        }
        const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
        v(x,y,z,r,a,hue*.75);v(X,Y,Z,R,a,hue);v(X,Y,Z,R,b,hue);v(x,y,z,r,b,hue*.75)
        v(X,Y,Z,0,0,1.12)
        idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+2,j+1)
      }
    }
    function finish(){
      const mesh=new Mesh(name,scene),data=new VertexData(),normal:number[]=[]
      VertexData.ComputeNormals(pos,idx,normal)
      data.positions=pos;data.indices=idx;data.normals=normal;data.colors=rgb;data.applyToMesh(mesh)
      mesh.parent=arena;mesh.material=m;mesh.isPickable=false;return mesh
    }
    return {form,finish}
  }
  const bark=material('#ffffff');bark.backFaceCulling=false
  const forest=Array.from({length:16},(_,i)=>{
    const {form,finish}=batch('Gloamwood grove',bark)
    for(let j=0;j<3;j++){
      const a=(3*i+j)*Math.PI/24,r=j===0?40:44+rand()*5
      const x=r*Math.sin(a),z=r*Math.cos(a),h=13+rand()*10
      const dx=Math.cos(a)*2,dz=-Math.sin(a)*2
      form(x,-.3,z,4,x+dx,6,z+dz,2.1,0x45342d,9)
      form(x+dx,6,z+dz,2.1,x,h,z,1.2,0x3d342e,9)
      for(let l=0;l<6;l++){
        const angle=l*Math.PI/3+a,u=Math.sin(angle),w=Math.cos(angle)
        form(x+u*4.8,-.2,z+w*4.8,.37,x+u*2,1.9,z+w*2,1.1,0x443328)
        form(x+u*2,1.9,z+w*2,1.1,x+dx,5+rand()*4,z+dz,.7,0x584032)
        form(x+dx,6+l,z+dz,1.3,x+u*4,h*.82+l,z+w*4,.77,0x46352b)
        form(x+u*4,h*.82+l,z+w*4,.77,x+u*7+dx,h+l+3,z+w*7+dz,.12,0x392f2b)
        form(x+u*5,h+l,z+w*5,1.4,x+u*5,h+l+2.5,z+w*5,4.8,0x293f31)
        form(x+u*5,h+l+2.5,z+w*5,4.8,x+u*5,h+l+5,z+w*5,1.1,0x435239)
      }
      const X=36.5*Math.sin(a),Z=36.5*Math.cos(a),H=i%3===0&&j===0?6:1+rand()*2
      form(X,-.4,Z,1.35,X,H,Z,.92,0x625f5d,6)
      form(X,H-.19,Z,1.04,X,H+.2,Z,.98,0x495e3a,6)
      if(H>5)form(X,H+.2,Z,.96,X,H+.65,Z,1.25,0x888074,6)
    }
    return finish()
  })
  const mint=material('#ffffff',.75);mint.backFaceCulling=false
  const crystals=crystalSites.map(({x,z})=>{
    const {form,finish}=batch('Springlight · 25 HP',mint)
    for(let j=0;j<6;j++){
      const a=j*Math.PI*.4,u=j?Math.sin(a)*.53:0,v=j?Math.cos(a)*.53:0
      const h=j?.45+rand()*.5:1.4,r=j?.2:.35
      form(.4*u,0,.4*v,r*.75,u,h,v,r,0x2bcdad,5)
      form(u,h,v,r,u*1.25,h+.48,v*1.25,.006,0x94ffda,5)
    }
    const mesh=finish();mesh.position.set(x,.05,z)
    ring(mesh,mint,1.95,.015,.045)
    return mesh
  })
  const fog=scene.fogColor.clone(),sky=scene.clearColor.clone()
  const dusk=[new Color3(.088,.137,.145),new Color3(.133,.145,.113),new Color3(.19,.123,.093)]
  let inside=false
  const out=new TransformNode('Return dais',scene);out.parent=arena;out.position.z=exitZ;
  out.scaling.set(.9,.76,.9)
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
  return (state:Gates,phase=1,collected:ReadonlySet<number>=empty,reduced=false,time=0)=>{
    if(state.inside){
      inside=true
      const hue=dusk[phase-1]??dusk[0]!
      scene.fogColor.copyFrom(hue);scene.clearColor.set(hue.r,hue.g,hue.b,1)
      brassInlay.emissiveColor.set(.08*phase,.04*phase,.012)
      crystals.forEach((m,i)=>{
        m.setEnabled(!collected.has(i))
        m.scaling.y=reduced?1:1+.065*Math.sin(2.9*time+i)
      })
      const cam=scene.activeCamera?.position
      if(cam)forest.forEach((m,i)=>{
        const a=(3*i+1)*Math.PI/24
        m.setEnabled(Math.hypot(cam.x-arenaX-41*Math.sin(a),cam.z-41*Math.cos(a))>14)
      })
    }else if(inside){
      inside=false;scene.fogColor.copyFrom(fog);scene.clearColor.copyFrom(sky)
    }
    court.setEnabled(!state.inside);arena.setEnabled(state.inside);
    entry(state.inside?0:state.progress);exit(state.inside?state.progress:0);
  };
}
