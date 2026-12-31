import {foliagePixels,undergrowthDensity} from './foliage-art'
import {terrainTexel,terrainMicroPixels} from './terrain-art'
import {taperedTube,archStone} from './procedural-mesh'
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type {Mode} from './graphics'
import { river } from './river';
import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Material } from '@babylonjs/core/Materials/material';
import { craftedSurface, surfaceForColor, atlasUV, linear, type Surface } from './surfaces';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { sites, bridges, channel, riverBankWidth, waterLevel, inland, randomStream, seed, trail, rim } from '../gameplay/eldergrove';
import type { grove, Feature } from '../gameplay/eldergrove';

class Batch {
  pos:number[]=[];idx:number[]=[];rgb:number[]=[];uv:number[]=[];
  constructor(readonly crafted=true){}
  point(x:number,y:number,z:number,c:number,k=1,u=.5,v=.5,surface?:Surface){
    const r=(c>>16)/255,g=((c>>8)&255)/255,b=(c&255)/255
    this.pos.push(x,y,z);this.rgb.push(...(this.crafted?[linear(r*k),linear(g*k),linear(b*k)]:[r*k,g*k,b*k]),1)
    if(this.crafted)this.uv.push(...atlasUV(surface??surfaceForColor(r,g,b),u,v))
  }
  // Faceted polygon rings, shared by stonework, plants and architecture.
  form(x:number,y:number,z:number,w:number,h:number,d:number,c:number,t=1,n=4,dx=0,dz=0,surface?:Surface){
    const r=n===4?.707107:.5;
    for(let i=0;i<n;i++){
      const a=(i+.5)*Math.PI*2/n,b=(i+1.5)*Math.PI*2/n;
      const u=Math.sin(a)*w*r,v=Math.cos(a)*d*r,U=Math.sin(b)*w*r,V=Math.cos(b)*d*r;
      const j=this.pos.length/3;
      const tile=surface??surfaceForColor((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
      this.point(x+u,y,z+v,c,.86,0,0,tile);this.point(x+u*t+dx,y+h,z+v*t+dz,c,1,0,1,tile);
      this.point(x+U*t+dx,y+h,z+V*t+dz,c,1,1,1,tile);this.point(x+U,y,z+V,c,.86,1,0,tile);
      this.point(x+dx,y+h,z+dz,c,1,.5,.5,tile);
      this.idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+2,j+1);
    }
  }
  // A bevelled, chipped masonry block; eight perimeter corners and four
  // ledges give real edge highlights rather than endlessly repeating cubes.
  ashlar(x:number,y:number,z:number,w:number,h:number,d:number,c:number,random:()=>number,moss=0){
    const bevel=Math.min(w,d,h)*(.065+random()*.06),r=bevel*.82,n=8,start=this.pos.length/3
    const corners=[[-w/2+r,-d/2], [w/2-r,-d/2],[w/2,-d/2+r],[w/2,d/2-r],[w/2-r,d/2],[-w/2+r,d/2],[-w/2,d/2-r],[-w/2,-d/2+r]]
    const rows=[0,bevel,h-bevel,h]
    for(let j=0;j<4;j++)for(let i=0;i<n;i++){
      const [dx,dz]=corners[i]!,k=j===0||j===3?.92:1
      const top=j===3&&moss>0&&i%3!==0?0x78815b:c
      this.point(x+dx!*k,y+rows[j]!,z+dz!*k,top,.90+.15*random(),(i%4)/3,j/3,'stone')
      if(j){const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n,g=start+j*n+i,f=start+j*n+(i+1)%n;this.idx.push(a,g,f,a,f,b)}
    }
    for(let i=1;i<n-1;i++)this.idx.push(start,start+i,start+i+1,start+3*n,start+3*n+i+1,start+3*n+i)
  }
  // Curved tapered leaf with a midrib and individual pointed tip. Geometric
  // undergrowth remains readable in both tactical and eye-level perspectives.
  blade(x:number,y:number,z:number,length:number,width:number,a:number,rise:number,c:number){
    const dx=Math.cos(a),dz=Math.sin(a),vx=-dz*width*.5,vz=dx*width*.5,k=this.pos.length/3
    this.point(x,y,z,c,.66,.5,0,'leaf')
    this.point(x+dx*length*.40+vx,y+rise*.58,z+dz*length*.40+vz,c,.87,0,.5,'leaf')
    this.point(x+dx*length*.46,y+rise*.68+.022,z+dz*length*.46,c,1,.5,.5,'leaf')
    this.point(x+dx*length*.40-vx,y+rise*.58,z+dz*length*.40-vz,c,.84,1,.5,'leaf')
    this.point(x+dx*length,y+rise,z+dz*length,c,.97,.5,1,'leaf')
    this.idx.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
  }
  boulder(x:number,y:number,z:number,w:number,h:number,d:number,base:number,top:number,rand:()=>number,high=false){
    const n=high?13:11,start=this.pos.length/3,rotation=rand()*Math.PI*2
    const profile=[[-.12,.64],[.05,.93],[.34,1],[.61,.89],[.82,.63],[.98,.25]] as const
    const jitter=Array.from({length:n},()=>.80+rand()*.34),heights=Array.from({length:n},()=>.83+rand()*.27)
    const leanX=(rand()-.5)*w*.35,leanZ=(rand()-.5)*d*.32
    for(let j=0;j<profile.length;j++)for(let i=0;i<n;i++){
     const [rheight,rad]=profile[j]!,a=i*Math.PI*2/n+rotation,jit=jitter[i]!,tilt=heights[i]!
     const c=j<2?base:j>=4?top:((i+j)%3===0?top:base)
     this.point(x+Math.cos(a)*w*.5*rad*jit+leanX*rheight,y+h*(rheight*tilt+.027*Math.sin(i*4.2+j*.4)),z+Math.sin(a)*d*.5*rad*jit+leanZ*rheight,c,.93+.14*rand(),i/n,j/(profile.length-1),'stone')
     if(j){const k=start+j*n+i,k1=start+j*n+(i+1)%n;this.idx.push(k-n,k1,k,k-n,k1-n,k1)}
    }
    for(let i=1;i<n-1;i++)this.idx.push(start,start+i+1,start+i,start+(profile.length-1)*n,start+(profile.length-1)*n+i,start+(profile.length-1)*n+i+1)
  }
  // Offset, irregular rings give each crown and outcrop a different silhouette.
  crown(x:number,y:number,z:number,w:number,h:number,d:number,base:number,top:number,rand:()=>number,surface?:Surface){
    const n=7,start=this.pos.length/3,rotation=rand()*6;
    const tile=surface??surfaceForColor((top>>16)/255,((top>>8)&255)/255,(top&255)/255);
    for(let ring=0;ring<4;ring++)for(let i=0;i<n;i++){
      const a=rotation+i*Math.PI*2/n+ring*.24,r=[.19,.51,.46,.18][ring]!*(.82+rand()*.34);
      this.point(x+w*r*Math.cos(a),y+h*([-.5,-.24,.19,.43][ring]!+.1*rand()),z+d*r*Math.sin(a),
        ring<2?base:top,.84+rand()*.25,i/n,ring/3,tile);
      const k=start+ring*n+i,l=start+ring*n+(i+1)%n;
      if(ring)this.idx.push(k-n,l,k,k-n,l-n,l);
      if(ring===0&&i>0&&i<n-1)this.idx.push(start,start+i+1,start+i,start+3*n,start+3*n+i,start+3*n+i+1);
    }
  }
  tube(sections:Parameters<typeof taperedTube>[0],c:number,sides=8,seed=0){
    const g=taperedTube(sections,sides,seed),start=this.pos.length/3
    for(let i=0;i<g.positions.length;i+=3)this.point(g.positions[i]!,g.positions[i+1]!,g.positions[i+2]!,c,g.tones[i/3]!,g.uv[i/3*2]!,g.uv[i/3*2+1]!,'bark')
    this.idx.push(...g.indices.map(k=>k+start))
  }
  arch(x:number,y:number,z:number,inner:number,outer:number,depth:number,c:number,n=13){
    for(let j=0;j<n;j++){
     const g=archStone(x,y,z,inner,outer,depth,j*Math.PI/n+.012,(j+1)*Math.PI/n-.012),start=this.pos.length/3
     for(let i=0;i<g.positions.length;i+=3)this.point(g.positions[i]!,g.positions[i+1]!,g.positions[i+2]!,c,.83+.16*Math.sin(j*.81)**2,g.uv[i/3*2]!,g.uv[i/3*2+1]!,'stone')
     this.idx.push(...g.indices.map(k=>k+start))
    }
  }
  finish(scene:Scene,material:Material,name:string,dynamic=false,normalOverride?:number[]){
    const mesh=new Mesh(name,scene),v=new VertexData(),normal:number[]=[];
    VertexData.ComputeNormals(this.pos,this.idx,normal);
    v.positions=this.pos;v.indices=this.idx;v.normals=normalOverride??normal;v.colors=this.rgb;
    if(this.uv.length)v.uvs=this.uv;
    v.applyToMesh(mesh,dynamic);mesh.material=material;mesh.freezeWorldMatrix();return mesh;
  }
}
export function woodland(scene:Scene,world:ReturnType<typeof grove>){
  // Cut-out foliage uses one batch per tree and two shared native textures.
  // Radial normals light leaf sprays as a volume, rather than upright cards.
  const foliageMaterials=[false,true].map(conifer=>{
    const mat=new PBRMaterial(conifer?'Eldergrove needle sprays':'Eldergrove broadleaf sprays',scene)
    mat.metallic=0;mat.roughness=.91;mat.specularIntensity=.20;mat.backFaceCulling=false;mat.twoSidedLighting=true
    mat.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHATEST;mat.alphaCutOff=.35;mat.useAlphaFromAlbedoTexture=true
    mat.environmentIntensity=.94;mat.directIntensity=1.24
    return mat
  })
  const foliageAtlas=new Map<string,RawTexture>()
  function foliageTexture(conifer:boolean,mode:Mode){
    const size=mode==='Retro'?96:160,key=String(conifer)+size
    let t=foliageAtlas.get(key)
    if(!t){const p=foliagePixels(conifer,size);t=RawTexture.CreateRGBATexture(p.pixels,size,size,scene,true,false,mode==='Retro'?Texture.NEAREST_NEAREST_MIPLINEAR:Texture.TRILINEAR_SAMPLINGMODE)
      t.name='Original '+(conifer?'pine':'oak')+' leaf sprays '+size;t.hasAlpha=true;t.gammaSpace=true;t.wrapU=t.wrapV=Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;foliageAtlas.set(key,t)}
    return t
  }
  foliageMaterials.forEach((m,i)=>m.albedoTexture=foliageTexture(i===1,'Retro'))
  const canopies=new Map<Mesh,Mesh>()
  class Sprays {
    readonly b=new Batch(false);readonly normals:number[]=[]
    card(x:number,y:number,z:number,w:number,h:number,a:number,tilt:number,color:number,shade:number){
      const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(tilt),sp=Math.sin(tilt),start=this.b.pos.length/3
      // v-axis tilts each spray away from vertical; multiple angles fill the volume.
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        this.b.pos.push(x+u!*ca*w/2-v!*sa*sp*h/2,y+v!*cp*h/2,z+u!*sa*w/2+v!*ca*sp*h/2)
        this.b.uv.push((u!+1)/2,(v!+1)/2)
        const r=(color>>16)/255,g=((color>>8)&255)/255,b=(color&255)/255
        const k=shade*(v!>0?1.04:.91);this.b.rgb.push(linear(r*k),linear(g*k),linear(b*k),1)
        const nx=ca*u!*.42,ny=.84,nz=sa*u!*.42,l=Math.hypot(nx,ny,nz);this.normals.push(nx/l,ny/l,nz/l)
      }
      this.b.idx.push(start,start+2,start+1,start,start+3,start+2)
    }
  }
  const water=river(scene);
  let visualMode:Mode='Retro';
  const shared=craftedSurface(scene,'Woodland crafted PBR atlas',true,false);
  const micro=terrainMicroPixels(),makeMicro=(data:Uint8Array,name:string)=>{
    const t=RawTexture.CreateRGBATexture(data,micro.size,micro.size,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
    t.name=name;t.gammaSpace=false;t.uScale=t.vScale=10;t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=8;return t
  };
  const groundORM=makeMicro(micro.orm,'Turf PBR roughness and occlusion'),groundNormal=makeMicro(micro.normal,'Turf PBR height relief');groundNormal.level=.27;
  const torches=world.props.filter(o=>['pillar','forge','shrine'].includes(o.style));
  const roofs=new Map<Mesh,{body:Mesh,x:number,z:number,w:number,d:number}>();

  const far=new Batch(false),ridgeMat=new StandardMaterial('Distant mountain silhouettes',scene);
  ridgeMat.diffuseColor=new Color3(.83,.90,.87);ridgeMat.specularColor=Color3.Black();ridgeMat.backFaceCulling=false
  // Layered low-frequency ridges and saddles behind the real map boundary.
  // Multiple radial relief sections avoid the old vertical faceted grey wall.
  const radial=7,segments=180
  for(let i=0;i<=segments;i++){
    const a=i*Math.PI*2/segments,r=rim(a)+5
    const peak=10+17*(.5+.5*Math.sin(a*5+.6))**2+8*(.5+.5*Math.cos(a*9-1.3)),spur=5*Math.sin(a*17)*Math.sin(a*17)
    for(let j=0;j<radial;j++){
      const q=j/(radial-1),radius=r+j*8,profile=Math.sin(Math.PI*q)**1.3,altitude=profile*(peak+spur*(.5+.5*Math.cos(j*.64)))+.8*q
      const color=[0x63736a,0x61776f,0x788d82,0x9aab9f,0x82978e,0x70887f,0x6b827a][j]!
      far.point(Math.cos(a)*radius,altitude,Math.sin(a)*radius,color)
      if(i&&j){const k=i*radial+j;far.idx.push(k-radial-1,k-radial,k-1,k-1,k-radial,k)}
    }
  }
  const horizon=far.finish(scene,ridgeMat,'Eldergrove distant ridgeline');horizon.isPickable=false;

  shared.directIntensity=1.36;shared.environmentIntensity=.95;
  const treeMeshes=new Map<Feature,Mesh>();
  const swaying=new Map<Mesh,{base:Float32Array,out:Float32Array,weights:Float32Array,x:number,z:number,seed:number}>();
  let windTime=0,windTick=0,windWasReduced=false;
  function wind(mesh:Mesh,x:number,z:number,baseY:number,height:number,grass=false){
    const base=new Float32Array(mesh.getVerticesData('position')!),out=new Float32Array(base),weights=new Float32Array(base.length/3);
    for(let i=0;i<weights.length;i++)weights[i]=grass?Math.max(0,base[i*3+1]!-world.ground(base[i*3]!,base[i*3+2]!))*.31:Math.max(0,(base[i*3+1]!-baseY)/height)**2*.13;
    swaying.set(mesh,{base,out,weights,x,z,seed:x*.31+z*.17});mesh.onDisposeObservable.add(()=>swaying.delete(mesh))
  }
  const chests=sites.filter(s=>s.type==='chest')
  const lids=new Map<Mesh,{index:number,light:Mesh}>()
  const radiance=new StandardMaterial('Reliquary light',scene)
  radiance.disableLighting=true; radiance.emissiveColor=new Color3(1,.81,.4)
  radiance.alpha=.68;radiance.backFaceCulling=false
  function lid(o:Feature){
    const b=new Batch()
    // An arched walnut lid with raised metal hoops, built around the back hinge.
    const widths=[.87,.795,.64,.415]
    for(const [j,d] of widths.entries()){
      const t=(widths[j+1]??.21)/d
      b.form(0,j*.081,-.43,1.255,.08,d,j%2?0x964623:0xb46332,1,4,0,0,'bark')
      for(const side of [-1,1]){
        const u=side*.46
        b.form(u,j*.081,-.43,.15,.083,d+.042,0x30343a,1,4,0,0,'steel')
        b.form(u,j*.081,-.43,.09,.09,d+.056,0xe7a742,t,4,0,0,'brass')
      }
    }
    // Carved brass clasp and turquoise inset on the crown.
    b.form(0,.323,-.43,.33,.052,.33,0xeaa85d,.78,8,0,0,'brass')
    b.form(0,.374,-.43,.204,.088,.204,0x57f0ce,.31,6)
    b.form(0,-.09,-.884,.205,.212,.073,0xf7c16c,.8,4,0,.036,'brass')
    b.form(0,-.037,-.923,.071,.093,.024,0x273744)
    b.form(0,-.026,-.431,1.235,.045,.826,0x482737)
    // Close the underside, exposed when the lid swings back.
    b.form(0,-.027,-.431,1.138,-.01,.734,0x713625)
    const mesh=b.finish(scene,shared,'Chest lid')
    mesh.unfreezeWorldMatrix();mesh.position.set(o.x,o.bottom+.51,o.z+.43)
    const shafts=new Batch(false)
    for(let i=-2;i<=2;i++){
      shafts.form(i*.186,0,0,.118,.92-.21*Math.abs(i),.127,0xffd961,.03,5,i*.08)
    }
    const light=shafts.finish(scene,radiance,'Reliquary glint')
    light.unfreezeWorldMatrix();light.position.set(o.x,o.bottom+.46,o.z)
    light.isPickable=false;light.isVisible=false
    lids.set(mesh,{index:chests.findIndex(c=>c.x===o.x&&c.z===o.z),light})
    mesh.onDisposeObservable.add(()=>{lids.delete(mesh);light.dispose()})
    return mesh
  }
  function createCanopy(o:Feature,body:Mesh){
    const {x,z,height:h,bottom:y,style}=o,oak=style==='oak',sprays=new Sprays(),rand=randomStream(Math.round(x*724+z*271))
    const fall=oak&&rand()<.10,green=fall?[0xa16a31,0xc18e42,0xe1b85b]:oak?[0x42683a,0x6f934a,0x9cba65]:[0x315e43,0x4b7b51,0x72965d]
    const n=oak?31:40
    for(let i=0;i<n;i++){
      const t=i/(n-1),a=i*2.39996+rand()*.32
      const level=oak?h*(.52+.43*t):h*(.27+.72*t)
      const envelope=oak?(Math.sin(Math.PI*(.14+.85*t))*.91+.10):1-t*.92
      const spread=h*(oak?.30:.31)*envelope*(.5+.5*rand()),cx=x+Math.cos(a)*spread,cz=z+Math.sin(a)*spread
      const size=h*(oak?.35:.31)*(oak?.82+.20*rand():.62+.47*(1-t))
      const color=green[t>.65?2:t>.26?1:0]!,shade=.89+.13*rand()
      for(let j=0;j<3;j++)sprays.card(cx,y+level,cz,size*(.89+rand()*.18),size*(oak?.83:.65),a+j*Math.PI/3,.18+(j===1?.67:.15)*Math.sin(i*.94+j*.59),color,shade)
    }
    const mesh=sprays.b.finish(scene,foliageMaterials[oak?0:1]!,oak?'oak leaf sprays':'pine needle sprays',true,sprays.normals)
    mesh.isPickable=false;mesh.receiveShadows=true;wind(mesh,x,z,y,h)
    canopies.set(body,mesh);body.onDisposeObservable.add(()=>canopies.delete(body));return mesh
  }
  function prop(o:Feature,b:Batch){
    const {x,z,bottom:y,height:h,width:w,depth:d,style}=o;
    const random=randomStream(Math.round(x*724+z*271));
    if(style==='oak'||style==='pine'){
      const oak=style==='oak',lean=(random()-.5)*.88,bark=oak?0x72513b:0x5c4234;
      b.tube([{point:[x,y-.35,z],radius:w*.64},{point:[x+lean*.14,y+h*.12,z-.07],radius:w*.46},{point:[x+lean*.48,y+h*.28,z-.12],radius:w*.36},{point:[x+lean,y+h*.51,z+.1],radius:w*.26},{point:[x+lean*.65,y+h*.72,z+.17],radius:w*.14},{point:[x+lean*.38,y+h*.94,z+.11],radius:.035}],bark,12,x*.17+z*.2);
      for(let i=0;i<5;i++){
       const a=i*2.399+random()*.24,dx=Math.cos(a),dz=Math.sin(a),r=.75+random()*.54
       b.tube([{point:[x+dx*.17,y+.66,z+dz*.17],radius:w*.23},{point:[x+dx*r*.52,y+.14,z+dz*r*.52],radius:w*.15},{point:[x+dx*r,y-.10,z+dz*r],radius:.032}],bark,6,i+x*.08)
      }
      // Curved main branches and forks; each terminates inside a leaf spray
      // produced by createCanopy, with no geometric cones or oversized balls.
      for(let i=0;i<(oak?9:15);i++){
       const a=i*2.39996,level=oak?h*(.47+i*.051):h*(.26+i*.041),span=oak?h*(.19+.055*Math.sin(i*1.4))*(1-i*.063):h*(.30-i*.014)
       const dx=Math.cos(a)*span,dz=Math.sin(a)*span,up=oak?h*.12:h*.025
       const baseX=x+lean*.60
       b.tube([{point:[baseX,y+level-h*.08,z],radius:oak?.16:.09},{point:[baseX+dx*.55,y+level+up*.48,z+dz*.55],radius:oak?.10:.05},{point:[baseX+dx,y+level+up,z+dz],radius:.025}],bark,oak?8:6,a)
       if(oak&&i%2===0){for(const sign of [-1,1])b.tube([{point:[baseX+dx*.54,y+level+up*.48,z+dz*.54],radius:.072},{point:[baseX+dx*.86-sign*dz*.26,y+level+up+.27,z+dz*.86+sign*dx*.26],radius:.026}],bark,6,a+sign)}
      }
    }else if(style==='cliff'){
      const stone=random()>.45?0x777b70:0x818379
      b.boulder(x,y,z,w*1.74,h*1.05,d*1.68,0x48564f,stone,random,true)
      // Strata lean into a main outcrop, breaking the skyline in a natural way.
      for(let j=0;j<4;j++){
       const a=random()*6.28,r=w*(.25+random()*.30)
       b.boulder(x+Math.cos(a)*r,y+h*.025,z+Math.sin(a)*r,w*(.65+random()*.48),h*(.28+random()*.55),d*(.72+random()*.4),0x4c5651,j%2?0x788171:0x656d63,random)
      }
    }else if(style==='rock'){
      b.boulder(x,y,z,w*1.32,h*1.16,d*1.29,0x555e57,0x919182,random)
      b.boulder(x-w*.32,y-.03,z+d*.21,w*.65,h*.53,d*.72,0x59645a,0x7b8465,random)
      b.boulder(x+w*.32,y-.03,z-d*.35,w*.56,h*.25,d*.54,0x4d5b50,0x87916c,random)
    }else if(style==='timber-post'){
      b.form(x,y-.12,z,w*1.16,.27,d*1.16,0x81877a,.92,4,0,0,'stone')
      b.form(x,y+.12,z,w*.84,h-.05,d*.84,0x765338,.83,4,0,0,'bark')
      b.form(x,y+h-.28,z,w*1.08,.14,d*1.08,0x493f37,.95,4,0,0,'bark')
    }else if(style==='shelter'){
      b.form(x,y-.12,z,w*1.10,.21,d*1.12,0x684a38,1,4,0,0,'bark')
      for(let row=0;row<5;row++)b.form(x,y+row*.14,z,w*(1.15-row*.218),.15,d*1.17,row%2?0x736553:0x82776a,.82,4,0,0,'stone')
      b.form(x,y+.68,z,.14,.11,d*1.2,0x4f493c,1,4,0,0,'bark')
    }else if(style==='paving'){
      // This feature is baked into the ground atlas and has no collision.
      return
    }else if(style==='waystone'||style==='relic-plinth'){
      const plinth=style==='relic-plinth',body=plinth?h*.55:h*.7
      b.form(x,y-.08,z,w*1.04,.26,d*1.04,0x5d6156,1,4,0,0,'stone')
      b.form(x,y+.16,z,w*.79,body,d*.79,0x777c6e,.85,6,0,0,'stone')
      b.form(x,y+.16+body,z,w*.89,.17,d*.89,0xa19a79,.76,6,0,0,'stone')
      if(!plinth){
       const crown=h-.34-body
       b.form(x,y+.32+body,z,w*.70,crown,d*.70,0x969784,.1,5,0,0,'stone')
       // Carved ancient rune motif set into the visible stone face.
       const front=z-d*.42
       b.form(x,y+.46,z-d*.31,w*.42,body*.66,.075,0x303b35,.94,4,0,0,'stone')
       b.form(x,y+.58,front,.085,body*.51,.055,0x70af96,1,4,0,0,'organic')
       for(const sign of [-1,1])b.form(x+sign*.10,y+.58+body*.21,front,.085,body*.26,.055,0x70af96,1,4,sign*.16,0,'organic')
      }else{
       b.form(x,y+h-.08,z,.65,.11,.65,0x827b58,.72,8,0,0,'brass')
       b.form(x,y+h+.03,z,.38,.043,.38,0x345f53,1,8,0,0,'organic')
      }
    }else if(style==='ruined-arch'){
      const spring=y+h-2.3,inner=w/2-1.12,outer=w/2
      for(const sign of [-1,1]){
       const cx=x+sign*(w/2-.56)
       b.ashlar(cx,y-.06,z,1.15,.28,d*1.1,0x7d8073,random,.35)
       for(let j=0;j<6;j++)b.ashlar(cx,y+.2+j*(spring-y-.20)/6,z,1.05,(spring-y-.20)/6-.025,d*(.99-j*.012),[0x7b7f72,0x969282,0x838778][j%3]!,random,j>3?.4:0)
      }
      b.arch(x,spring,z,inner,outer,d,0x8d8a7c,13)
      b.arch(x,spring,z-d*.49,inner,inner+.18,.16,0xa2a291,13)
      for(const sign of [-1,1])for(let j=0;j<24;j++){
       const a=j*.81,r=.12+random()*.16,xx=x+sign*(w/2-.57)+(random()-.5)*.45,yy=spring+.35-random()*1.85,zz=z-d*.52
       b.blade(xx,yy,zz,r,.12,a,-.05-random()*.10,j%2?0x7a954d:0x5b7b3e)
      }
    }else if(style==='low-wall'){
      for(let row=0;row<3;row++)for(let j=0;j<3;j++)
       b.form(x+(j-1)*w/3,y+row*h/3,z,w/3-.022,h/3-.018,d*(1-row*.075),row===2?0x6d775f:0x77756d,.97,4,0,0,'stone')
    }else if(style==='fountain'){
      // Moss-dark stone basin, inset teal water and a gilded fluted font.
      b.form(x,y-.06,z,1.94,.22,1.94,0x414954,.96,10,0,0,'stone');
      b.form(x,y+.16,z,1.86,.15,1.86,0x717e7f,.91,10,0,0,'stone');
      b.form(x,y+.31,z,1.66,.035,1.66,0x27788a,1,10,0,0,'organic');
      for(let i=0;i<10;i++){
        const a=i*Math.PI*.2,dx=Math.sin(a),dz=Math.cos(a);
        b.form(x+.79*dx,y+.15,z+.79*dz,.28,.25,.28,i%2?0x707e84:0x899495,.85,6,0,0,'stone');
        b.form(x+.78*dx,y+.395,z+.78*dz,.22,.047,.22,0xadb9b6,1,6,0,0,'stone');
      }
      b.form(x,y+.33,z,.67,.15,.67,0x46535b,.87,8,0,0,'stone');
      b.form(x,y+.48,z,.51,.19,.51,0x959d92,.56,8,0,0,'stone');
      b.form(x,y+.67,z,.29,.69,.29,0x69777b,1,8,0,0,'stone');
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,dx=Math.sin(a),dz=Math.cos(a);
        b.form(x+.139*dx,y+.67,z+.139*dz,.075,.71,.075,0xabb3a8,.82,5,0,0,'stone');
        b.form(x+.56*dx,y+.42,z+.56*dz,.041,.90,.041,0x50b1bd,.58,5,-.43*dx,-.43*dz,'organic');
      }
      b.form(x,y+1.37,z,.40,.13,.40,0x9b8052,1.55,8,0,0,'brass');
      b.form(x,y+1.5,z,.64,.10,.64,0x6d9192,.88,8,0,0,'stone');
      b.form(x,y+1.6,z,.52,.025,.52,0x55b9c0,1,8,0,0,'organic');
      b.form(x,y+1.625,z,.23,.22,.23,0x73d9d2,.19,6,0,0,'organic');
    }else if(style==='forge'){
      // Blackstone firebox, clinker embers, tapered chimney and anvil.
      b.form(x,y-.045,z,1.59,.17,1.19,0x423d44,.92,4,0,0,'stone');
      for(let row=0;row<3;row++){
        b.form(x,y+.125+row*.175,z,1.43,.163,1.05,row===1?0x5a4a49:0x51464b,1,4,0,0,'stone');
        for(let i=-1;i<=1;i++)b.form(x+i*.46,y+.142+row*.175,z-.532,.42,.134,.032,(row+i)%2?0x74615b:0x665459,1,4,0,0,'stone');
      }
      b.form(x,y+.66,z,1.53,.12,1.12,0x69606a,.92,4,0,0,'stone');
      b.form(x+.31,y+.78,z+.13,.85,.12,.73,0x642321,1,4,0,0,'clay');
      for(let i=0;i<6;i++){
        const u=(i%3-1)*.22,v=(Math.floor(i/3)-.5)*.24;
        b.form(x+.31+u,y+.88,z+.13+v,.19,.12+.045*(i%3),.21,i%2?0xd54c29:0xf6a34a,.44,5,0,0,'clay');
      }
      for(const side of [-1,1]){
        b.form(x+.31+side*.36,y+.76,z+.15,.19,.76,.71,0x51464d,.92,4,0,0,'stone');
        b.form(x+.31+side*.12,y+1.23,z+.15,.36,.23,.72,0x75615d,.85,4,-side*.04,0,'stone');
      }
      b.form(x+.31,y+1.51,z+.15,.80,.34,.75,0x57494b,.65,4,0,0,'stone');
      b.form(x+.31,y+1.85,z+.15,.52,.48,.49,0x6f5652,.92,4,0,0,'stone');
      b.form(x+.31,y+2.33,z+.15,.59,.12,.55,0x322e35,1,4,0,0,'steel');
      b.form(x+.31,y+2.45,z+.15,.43,.04,.39,0x322a31,1,4,0,0,'steel');
      b.form(x-.39,y+.76,z-.23,.44,.13,.38,0x553b32,.83,6,0,0,'bark');
      b.form(x-.39,y+.89,z-.23,.28,.27,.26,0x373940,1.25,4,0,0,'steel');
      b.form(x-.39,y+1.16,z-.23,.59,.12,.40,0x8e9a9f,.85,4,0,0,'steel');
      b.form(x-.67,y+1.16,z-.23,.16,.12,.37,0x828d93,.10,4,-.08,0,'steel');
      b.form(x+.43,y+1.626,z-.239,.21,.21,.034,0xdaa458,.75,4,0,0,'brass');
      b.form(x+.43,y+1.68,z-.261,.084,.127,.021,0xf9be64,.6,4,0,0,'brass');
    }else if(style==='lodge'){
      const start=b.pos.length
      const variant=Math.abs(Math.round(x*.81+z*.53))%3
      const wall=[0xb09475,0xa3a28b,0xad8266][variant]!,wood=[0x584234,0x4c4138,0x664c37][variant]!,stone=0x716e65;
      // Walls and front opening match lodgeCollision() exactly. No solid proxy
      // cube inside this occupied building. The roof is a separate occluder.
      b.form(x,y-.11,z,w+.04,.13,d+.04,stone,1,4,0,0,'stone');
      for(let i=0;i<9;i++)b.form(x+(i-4)*w/9,y+.025,z,w/9-.034,.035,d-.21,i%2?0x765b3d:0x8d7052,1,4,0,0,'bark');
      for(const side of [-1,1]){
       b.form(x+side*(w/2-.14),y,z,.28,3.1,d,wall,1,4,0,0,'clay');
       b.form(x+side*(w+2.3)/4,y,z+d/2-.14,(w-2.3)/2,3.1,.28,wall,1,4,0,0,'clay');
       for(const end of [-1,1]){
        b.form(x+side*(w/2-.13),y,z+end*(d/2-.14),.25,3.22,.25,wood,1,4,0,0,'bark');
        b.form(x+side*(w/2-.22),y+.11,z+end*d*.32,.18,1.38,.16,wood,1,4,0,-end*.88,'bark');
       }
       b.form(x+side*(w/2-.14),y+2.93,z,.20,.20,d+.1,wood,1,4,0,0,'bark');
       b.form(x+side*1.17,y,z+d/2-.1,.24,3.12,.33,wood,1,4,0,0,'bark');
       b.form(x+side*(w/2-.67),y+.08,z-.35,.56,.42,2.05,wood,1,4,0,0,'bark');
       b.form(x+side*(w/2-.67),y+.49,z-.35,.65,.12,2.15,0xa27e57,1,4,0,0,'bark');
       // Glazed window set on the facade, framed with original mullions.
       const windowX=x+side*(w/2+1.15)/2
       b.form(windowX,y+1.42,z+d/2+.01,.91,1.07,.075,wood,1,4,0,0,'bark');
       b.form(windowX,y+1.54,z+d/2+.061,.68,.83,.052,0xe5c482,1,4,0,0,'organic');
       b.form(windowX,y+1.51,z+d/2+.097,.07,.88,.04,wood,1,4,0,0,'bark');
       b.form(windowX,y+1.89,z+d/2+.097,.73,.065,.05,wood,1,4,0,0,'bark');
       // Foundation masonry and timber facade cross-members.
       for(let k=0;k<Math.ceil(d/.64);k++)b.form(x+side*w*.5,y,z-d/2+(k+.5)*d/Math.ceil(d/.64),.13,.45,d/Math.ceil(d/.64)-.023,stone,.99,4,0,0,'stone')
       b.form(x+side*(w+2.3)/4,y+2.68,z+d/2+.03,(w-2.3)/2,.17,.13,wood,1,4,0,0,'bark')
       // Side wall framing reduces giant unbroken texture stretches.
       for(const end of [-1,1]){
        b.form(x+side*w*.5,y+.44,z+end*d*.27,.15,2.58,.18,wood,1,4,0,0,'bark')
        b.form(x+side*w*.502,y+1.65,z+end*d*.10,.08,.88,.66,wood,1,4,0,0,'bark')
        b.form(x+side*(w*.502+.055),y+1.75,z+end*d*.10,.045,.66,.48,0xd9b977,1,4,0,0,'organic')
       }
      }
      b.form(x,y,z-d/2+.14,w,3.1,.28,wall,1,4,0,0,'clay');
      b.form(x,y+2.93,z-d/2+.12,w,.20,.22,wood,1,4,0,0,'bark');
      b.form(x,y+2.65,z+d/2-.14,2.45,.46,.29,wood,1,4,0,0,'bark');
      // Low hearth along the rear with a dark inset, and a wall-mounted shelf.
      b.form(x,y+.035,z-d/2+.72,1.65,.85,.90,stone,1,4,0,0,'stone');
      b.form(x,y+.88,z-d/2+.66,1.85,.18,1.10,0x827b6e,1,4,0,0,'stone');
      b.form(x,y+.23,z-d/2+1.18,.82,.49,.055,0x2e2b2b,1,4,0,0,'stone');
      for(let i=-1;i<=1;i++)b.form(x+i*.24,y+.24,z-d/2+1.23,.17,.22,.07,i%2?0xf08f39:0xc75622,.6,5,0,0,'clay');
      for(const side of [-1,1]){
       b.form(x+side*1.83,y+1.36,z-d/2+.38,1.13,.10,.4,wood,1,4,0,0,'bark');
       for(let i=0;i<3;i++)b.form(x+side*1.83+(i-1)*.27,y+1.46,z-d/2+.39,.17,.31,.18,[0x568a7a,0x876d57,0xa78455][i]!,.68,7,0,0,'clay')
      }
      if(o.facing===-1)for(let k=start;k<b.pos.length;k+=3){b.pos[k]=2*x-b.pos[k]!;b.pos[k+2]=2*z-b.pos[k+2]!}
    }else if(style==='mill'){
      const mill=true,wood=0x4c3027,eave=y+h-1.45;
      b.form(x,y-.12,z,w+.24,.86,d+.25,0x5a5661,.97);
      b.form(x,y+.65,z,w,h-2,d,mill?0xb5a78c:0xb99368);
      for(const side of [-1,1]){
        const flank=x+side*w/2;
        for(const j of [-1,1]){
          b.form(flank,y+.62,z+j*1.84,.22,h-1.95,.17,wood);
          b.form(flank,y+.72,z+j*1.8,.17,1.29,.16,wood,1,4,0,-j*.96);
        }
        b.form(flank,y+.62,z,.18,.2,d,wood);
        b.form(flank,y+1.32,z,.16,1.37,1.24,wood);
        for(const j of [-1,1])
          b.form(flank+side*.09,y+1.48,z+.26*j,.08,1.02,.39,0xffb455);
        b.form(flank,y+1.24,z,.51,.15,1.4,0x603d26);
        const face=z+side*(d/2+.04);
        for(const i of [-1,1]){
          b.form(x+i*w*.47,y+.59,face,.21,h-1.94,.24,wood);
          b.form(x+i*w*.47,y+.75,face,.17,1.06,.17,wood,1,4,-i*.92);
          const u=x+i*w*.28;
          b.form(u,y+1.2,face,.95,1.42,.25,wood);
          b.form(u,y+1.33,face+side*.1,.68,1.14,.12,0xffb549);
          b.form(u,y+1.28,face+side*.18,.084,1.25,.08,wood);
          b.form(u,y+1.9,face+side*.18,.82,.09,.08,wood);
          b.form(u,y+1.15,face,.99,.13,.5,0x65422a);
        }
        for(const dy of [.65,h-1.6])b.form(x,y+dy,face,w+.16,.21,.23,wood);
        b.form(x,y,face,1.34,2.54,.25,wood);
        for(let j=-2;j<=2;j++)b.form(x+j*.215,y+.06,face+side*.155,.201,2.27,.12,0x804629);
        for(const dy of [.46,1.84])b.form(x,y+dy,face+side*.23,1.1,.11,.06,0x322934);
        b.form(x+.36,y+1,face+side*.29,.12,.15,.1,0xe7ad4a);
        if(!mill){
          for(const i of [-1,1])b.form(x+i*.88,y,face+side*.6,.15,2.58,.16,wood);
          b.form(x,y+2.47,face+side*.38,2.25,.22,1.22,0x66372b);
          b.form(x,y+2.67,face+side*.21,2.23,.17,.87,0x98472a);
        }
        // Gable infill and timber rafters follow the pitch of the roof.
        for(let j=0;j<8;j++){
          b.form(x,eave+j*.29,face,w*(1-j/8),.31,.18,0xa88b69);
          b.form(x,eave+j*.29,face,.15,.31,.25,wood);
        }
        b.form(x+side*w*.5,eave,z,.19,2.42,d+.28,wood,1,4,-side*w*.5);
        const tiles=mill?[0x34445d,0x445473,0x344b66]:[0x873d30,0x9e4b32,0xaf5839];
        for(let row=0;row<8;row++){
          const offset=(w/2+.48)/8;
          b.form(x+side*(8-row)*offset,eave-.16+row*.31,z,.45,.37,d+.92,
            tiles[(row+2)%3]!,1,4,-side*offset);
        }
      }
      b.form(x,eave+2.24,z,.38,.32,d+1,0x462e31);
      if(!mill){
        b.form(x+1.6,eave+.64,z-1,.73,2.25,.8,0x62555b);
        b.form(x+1.6,eave+2.76,z-1,.96,.27,1,0x423947);
        b.form(x+1.6,eave+3.03,z-1,.59,.12,.62,0x272737);
      }
    }else if(style==='tower'){
      b.form(x,y-.14,z,w*1.4,.68,d*1.35,0x404051,.84,8);
      for(let i=0;i<12;i++){
        const span=w*(i%3===0?1.18:1.10);
        b.form(x,y+.42+i*(h-.42)/12,z,span,(h-.42)/12+.005,span,i%3===0?0x797979:0x656678,.97,8);
      }
      for(const side of [-1,1]){
        b.form(x+side*w*.39,y+.4,z-w*.35,.23,h*.68,.27,0x777572,.74);
        b.form(x+side*w*.39,y+h*.74,z-w*.35,.25,.44,.3,0x434359,.06);
      }
      b.form(x,y+h*.62,z-w*.509,.26,.93,.078,0x191e2e,.8);
      b.form(x,y+h*.63,z-w*.55,.067,.78,.04,0xe5a847);
      b.form(x,y+h-.23,z,w*1.19,.31,w*1.19,0x86858a,1.1,8);
      for(let j=0;j<3;j++)b.form(x,y+h+j*.65,z,w*(1.49-j*.45),.79,w*(1.49-j*.45),[0x293449,0x34435a,0x40536c][j]!,j===2?.04:.61,8);
      b.form(x,y+h+2,z,.1,.74,.1,0xc28a46,.2,6);
      b.form(x+.4,y+h+2.21,z,.8,.29,.05,0xa52636,.86,4,.08);
    }else if(style==='watch'){
      // Broken observatory/watch walls: open weathered courses, buttresses and
      // surviving window recesses. Retain the original tower collision footprint.
      b.form(x,y-.14,z,w+.32,.34,d+.28,0x6c7067,.98,4,0,0,'stone')
      for(let row=0;row<Math.ceil(h/.44);row++){
       const yy=y+.16+row*.44,limit=Math.min(.43,y+h-yy);
       if(limit<=.015)continue;
       for(const side of [-1,1])for(let j=0;j<4;j++){
        if(row>5&&row%5===2&&j===1&&side===1)continue
        b.form(x+(j-1.5)*w/4,yy,z+side*(d/2-.20),w/4-.027,limit,.40,[0x827f78,0x6c6e65,0x949184][(j+row)%3]!,.98,4,0,0,'stone')
        b.form(x+side*(w/2-.18),yy,z+(j-1.5)*d/4,.36,limit,d/4-.027,[0x777a70,0x8a887e,0x65695e][(j+row+1)%3]!,.98,4,0,0,'stone')
       }
      }
      for(const side of [-1,1]){
       b.form(x+side*w*.48,y,z+d*.42,.36,h*.7,.52,0x77776d,.55,4,0,-d*.1,'stone')
       b.form(x+side*w*.34,y+h-.24,z-d*.32,.73,.52,.69,0x7f8176,.82,4,.09*side,0,'stone')
      }
      b.form(x,y+h*.62,z+d/2+.005,.74,1.12,.022,0x373e40,1,4,0,0,'stone')
      b.form(x,y+h*.60,z+d/2+.036,.96,.12,.13,0x9c998b,1,4,0,0,'stone')
    }else if(style==='chest'){
      b.form(x,y+.012,z,1.20,.384,.8,0x442635)
      for(let i=0;i<3;i++)b.form(x,y+.083+i*.121,z,1.224,.115,.82,i===1?0x8c3a22:0xa6562e,1,4,0,0,'bark')
      b.form(x,y+.447,z,1.192,.011,.803,0x241727)
      for(const h of [.052,.453]){
        for(const side of [-1,1]){
          b.form(x,y+h,z+side*.4,1.296,.051,.082,0x3b3740,1,4,0,0,'steel')
          b.form(x+side*.603,y+h,z,.082,.051,.826,0xa76a35,1,4,0,0,'brass')
        }
      }
      for(const side of [-1,1]){
        b.form(x+side*.46,y+.006,z,.148,.503,.897,0x353139,1,4,0,0,'steel')
        b.form(x+side*.46,y+.04,z,.086,.47,.912,0xdfa049,1,4,0,0,'brass')
        for(const end of [-1,1]){
          b.form(x+side*.46,y+.074,z+end*.453,.068,.073,.044,0xffdb89,.78,6)
          b.form(x+side*.542,y-.02,z+end*.354,.179,.136,.189,0x926030,.85,4,0,0,'brass')
        }
      }
      b.form(x,y+.241,z-.441,.254,.206,.076,0xac6d30,1,4,0,0,'brass')
      b.form(x,y+.284,z-.485,.089,.099,.016,0x291d24,.7)
      for(let k=0;k<12;k++)b.form(x+(k%4-1.5)*.23,y+.46,z+(Math.floor(k/4)-1)*.166,.205,.02+.009*(k%3),.18,k%3?0xffbf43:0xffe084,.96,8,0,0,'brass')
    }else if(style==='merchant'){
      // Cloth stall with distinct bottles, weighing scales and timber detail.
      b.form(x,y,z,1.49,.14,.85,0x483329,1,4,0,0,'bark');
      for(let i=0;i<5;i++){
        const u=x+(i-2)*.276;
        b.form(u,y+.13,z,.266,.73,.8,i%2?0x775039:0x865c40,1,4,0,0,'bark');
      }
      b.form(x,y+.86,z,1.56,.14,.91,0x5c3a2a,1,4,0,0,'bark');
      for(const side of [-1,1]){
        for(const face of [-1,1])
          b.form(x+side*.65,y+.05,z+face*.365,.12,2.17,.12,0x503b33,1,4,0,0,'bark');
        b.form(x+side*.63,y+1.93,z,.17,.17,1.30,0x76533c,1,4,0,0,'bark');
        b.form(x+side*.63,y+.22,z-.446,.14,.58,.04,0x91724a,1,4,0,0,'brass');
      }
      for(let i=-3;i<=3;i++){
        const hue=i%2?0x813941:0xc8af79;
        for(const side of [-1,1]){
          b.form(x+i*.29,y+2.08,z+side*.68,.278,.32,.09,hue,1,4,0,-side*.62,'cloth');
          b.form(x+i*.29,y+1.945,z+side*.72,.278,.14,.055,hue,.97,4,0,0,'cloth');
          b.form(x+i*.29,y+1.905,z+side*.72,.268,.044,.05,0xb99859,1,4,0,0,'cloth');
        }
      }
      b.form(x,y+2.395,z,2.09,.07,.14,0x654a37,.88,4,0,0,'bark');
      for(let i=0;i<3;i++){
        const u=x-.50+i*.20,shade=[0x499b96,0x8d4868,0x577d59][i]!;
        b.form(u,y+1,z+.16,.155,.19+i*.02,.155,shade,.86,6,0,0,'organic');
        b.form(u,y+1.19+i*.02,z+.16,.09,.09,.09,shade,1,6,0,0,'organic');
        b.form(u,y+1.275+i*.02,z+.16,.102,.06,.102,0xa27b4c,.92,6,0,0,'bark');
        b.form(u,y+1.066,z+.16,.158,.058,.158,0xcfbc8e,.98,6,0,0,'cloth');
      }
      b.form(x+.36,y+1.01,z+.16,.28,.08,.22,0x92754e,.86,6,0,0,'brass');
      b.form(x+.36,y+1.09,z+.16,.06,.36,.06,0xcab37b,1,6,0,0,'brass');
      b.form(x+.36,y+1.45,z+.16,.48,.044,.06,0xba975a,1,4,0,0,'brass');
      for(const side of [-1,1]){
        const u=x+.36+side*.20;
        b.form(u,y+1.28,z+.16,.038,.17,.034,0xae905b,1,4,0,0,'brass');
        b.form(u,y+1.23,z+.16,.22,.065,.22,0x9a7951,1.1,8,0,0,'brass');
      }
      for(let i=0;i<4;i++)b.form(x-.45+i*.11,y+1.015,z-.22,.098,.024,.098,0xf3c46e,1,8,0,0,'brass');
      b.form(x,y+.46,z-.419,.58,.34,.03,0xa76b3b,.93,4,0,0,'bark');
      b.form(x,y+.54,z-.439,.19,.19,.02,0xd6ad62,.81,8,0,0,'brass');
    }else if(style==='shrine'){
      // Rune spire with a carved stone shoulder and brass crystal cradle.
      b.form(x,y-.035,z,1.40,.20,1.40,0x3d4b4b,.90,8,0,0,'stone');
      b.form(x,y+.165,z,1.20,.19,1.20,0x778987,.87,8,0,0,'stone');
      b.form(x,y+.355,z,.91,.46,.91,0x596669,.91,8,0,0,'stone');
      b.form(x,y+.815,z,.77,.54,.77,0x697781,.72,8,0,0,'stone');
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a);
        b.form(x+.29*dx,y+.43,z+.29*dz,.16,.62,.16,0xa1a694,.57,4,0,0,'stone');
        b.form(x+.34*dx,y+.87,z+.34*dz,.10,.36,.11,0x9c8749,.60,4,-dx*.10,-dz*.10,'brass');
        b.form(x+.37*dx,y+.68,z+.37*dz,.105,.14,.105,0x6ed3d0,.63,6,0,0,'organic');
      }
      b.form(x,y+1.355,z,.69,.16,.69,0x8b7447,.78,8,0,0,'brass');
      b.form(x,y+1.515,z,.33,.24,.33,0x335e67,1.59,6,0,0,'organic');
      b.form(x,y+1.755,z,.52,.40,.52,0x46aeb7,.88,6,0,0,'organic');
      b.form(x,y+2.155,z,.46,.42,.46,0x9cf1df,.05,6,0,0,'organic');
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a);
        b.form(x+.26*dx,y+1.38,z+.26*dz,.11,.35,.11,0xb6a065,.74,6,dx*.10,dz*.10,'brass');
        b.form(x+.36*dx,y+1.73,z+.36*dz,.085,.24,.085,0xd4bf7a,.16,6,-dx*.07,-dz*.07,'brass');
      }
    }else if(style!=='water'){
      const rows=Math.ceil(h/.46),cols=Math.ceil(Math.max(w,d)/.88),long=w>=d;
      for(let i=0;i<rows;i++){
       const step=1/cols,edges=[0]
       for(let t=(i%2?.5:1)*step;t<1-.001;t+=step)edges.push(t)
       edges.push(1)
       for(let j=0;j<edges.length-1;j++){
        const t=(edges[j]!+edges[j+1]!)/2-.5,span=edges[j+1]!-edges[j]!
        b.ashlar(x+(long?w*t:0),y+i*h/rows,z+(long?0:d*t),long?w*span-.014:w,h/rows-.012,long?d:d*span-.014,
          [0x77796f,0x8b887a,0x9b9584,0x656d64][Math.floor(random()*4)]!,random,i>=rows-2?.55:0)
       }
      }
      b.ashlar(x,y+h-.08,z,w+.09,.13,d+.09,0x787e67,random,1)
      if(style==='wall'||style==='ruined-arch'){
        for(let j=0;j<4;j++)b.ashlar(x+(random()-.5)*w,y+h-.02,z+(random()-.5)*d,.28+random()*.16,.12+random()*.18,.28,0x788272,random,.6);
        const side=random()<.5?-1:1
        for(let j=0;j<16;j++){
         const u=(random()-.5)*w,base=y+h-random()*Math.min(h,.95),a=random()*6.28;
         b.blade(x+u,base,z+side*(d*.5+.035),.13+random()*.15,.09+random()*.08,a,-.16-random()*.16,0x769448)
        }
      }
      if(style==='pillar'){
        b.form(x,y+h,z,.75,.26,.75,0x424256,.62);
        b.form(x,y+h+.26,z,.4,.64,.4,0xff9223,.04,7);
        b.form(x,y+h+.29,z-.1,.27,.39,.27,0xffdf6b,.03,6);
        b.form(x,y+h-1.48,z-.445,.54,1.28,.045,0x9d2437,.99);
        b.form(x,y+h-1.24,z-.475,.09,.79,.04,0xeeb352);
      }
    }
  }
  function lodgeRoof(o:Feature,body:Mesh){
    const {x,z,bottom:y,width:w,depth:d}=o,b=new Batch(),eave=y+3.08
    const palette=x===0?[0x66443b,0x805448,0x93604b]:Math.abs(Math.round(x))%2?[0x4e5550,0x606a61,0x7a8172]:[0x694732,0x8f694c,0xa27a50]
    for(const side of [-1,1]){
      for(let row=0;row<9;row++){
        const dx=(w/2+.42)/9,xx=x+side*(9-row)*dx,yy=eave+row*.245
        for(let i=0;i<11;i++){
          const dz=(d+.7)/11;
          const shade=Math.abs(Math.round(Math.sin(i*97.3+row*54.7+x*13.2+z*7.34)*1000))%3
          b.form(xx,yy,z+(i-5)*dz,dx*1.18,.27,dz*.99,palette[shade]!,.91,4,-side*dx*.78,0,'clay')
        }
      }
      for(const end of [-1,1])b.form(x+side*(w/2+.26),eave-.08,z+end*(d/2+.34),.22,2.25,.22,0x493c33,1,4,-side*(w/2+.26),0,'bark')
    }
    b.form(x,eave+2.1,z,.32,.27,d+.84,0x59463c,1,4,0,0,'bark')
    for(const end of [-1,1])for(let i=0;i<7;i++)b.form(x,eave+i*.29,z+end*(d/2-.11),w*(1-i/7),.31,.18,0xb29476,1,4,0,0,'clay')
    b.form(x+.68,eave+.86,z-d*.26,.72,1.85,.8,0x746b64,1,4,0,0,'stone')
    b.form(x+.68,eave+2.67,z-d*.26,.91,.19,1,0x655b55,1,4,0,0,'stone')
    if(o.facing===-1)for(let k=0;k<b.pos.length;k+=3){b.pos[k]=2*x-b.pos[k]!;b.pos[k+2]=2*z-b.pos[k+2]!}
    const m=b.finish(scene,shared,'lodge roof');m.isPickable=false
    roofs.set(m,{body,x,z,w,d});m.onDisposeObservable.add(()=>roofs.delete(m));return m
  }
  // One pivot and one draw for the complete rotor. Dispose it with its terrain chunk.
  const rotors=new Map<Mesh,Mesh>();
  function sails(o:Feature,body:Mesh){
    const b=new Batch();
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,cs=Math.cos(a),sn=Math.sin(a);
      const start=b.pos.length;
      b.form(0,0,0,.14,3.54,.14,0x513527);
      b.form(.35,1.06,0,.62,2.32,.07,0xe0c69a,.82);
      for(let j=0;j<5;j++)b.form(.31,1.08+j*.56,.046,.74,.062,.064,0x895a35);
      for(let j=start;j<b.pos.length;j+=3){
        const u=b.pos[j]!,v=b.pos[j+1]!;
        b.pos[j]=u*cs-v*sn;b.pos[j+1]=u*sn+v*cs;
      }
    }
    b.form(0,-.25,0,.5,.5,.58,0x583922);
    const rotor=b.finish(scene,shared,'mill sails');
    rotor.unfreezeWorldMatrix();
    rotor.position.set(o.x,o.bottom+4.1,o.z+o.depth/2+.59);
    rotor.rotation.z=.46;
    rotors.set(rotor,body);
    rotor.onDisposeObservable.add(()=>rotors.delete(rotor));
    return rotor;
  }
  type Chunk={meshes:Mesh[],mat:PBRMaterial,trees:Feature[],base:RawTexture,pixels:Uint8Array,detail?:RawTexture};
  const chunks=new Map<string,Chunk>();
  const groundRes=240,texelsPerMetre=groundRes/20
  function terrainDetail(base:Uint8Array){
    const n=groundRes*2,out=new Uint8Array(n*n*4)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=i/2,v=j/2,x=Math.floor(u),y=Math.floor(v),dx=u-x,dy=v-y,k=(j*n+i)*4
      const xx=Math.min(x+1,groundRes-1),yy=Math.min(y+1,groundRes-1)
      const coarse=(c:number)=>(1-dy)*((1-dx)*base[(y*groundRes+x)*4+c]!+dx*base[(y*groundRes+xx)*4+c]!)+dy*((1-dx)*base[(yy*groundRes+x)*4+c]!+dx*base[(yy*groundRes+xx)*4+c]!)
      const micro=Math.sin(i*1.73+Math.sin(j*.68))*Math.cos(j*1.41+i*.14)*4.2+Math.sin(i*.87+j*1.96)*1.7
      for(let c=0;c<3;c++)out[k+c]=Math.max(0,Math.min(255,Math.round(base[(y*groundRes+x)*4+c]!*.15+coarse(c)*.85+micro)))
      out[k+3]=255
    }
    const t=RawTexture.CreateRGBATexture(out,n,n,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE);t.anisotropicFilteringLevel=8;return t
  }
  function applyTerrain(c:{mat:PBRMaterial,base:RawTexture,pixels:Uint8Array,detail?:RawTexture}){
   if(visualMode!=='Retro'){c.detail??=terrainDetail(c.pixels);c.mat.albedoTexture=c.detail}
   else {c.base.updateSamplingMode(Texture.NEAREST_NEAREST_MIPLINEAR);c.mat.albedoTexture=c.base}
  }
  function* build(X:number,Z:number):Generator<void,Chunk,void>{
    const ground=new Batch(false),decor=new Batch(),grass=new Batch(),trees:Feature[]=[],meshes:Mesh[]=[];
    const rand=randomStream(seed+X*91+Z*747);
    let mat:PBRMaterial|undefined,base:RawTexture|undefined,complete=false;
    try {
    mat=new PBRMaterial('sward',scene);
    mat.metallic=0;mat.roughness=1;mat.metallicTexture=groundORM;mat.useRoughnessFromMetallicTextureAlpha=false;mat.useRoughnessFromMetallicTextureGreen=true;mat.useAmbientOcclusionFromMetallicTextureRed=true;
    mat.bumpTexture=scene.getEngine().getCaps().standardDerivatives?groundNormal:null;mat.specularIntensity=.24;mat.directIntensity=1.12;mat.environmentIntensity=.74;
    const pixels=new Uint8Array(groundRes*groundRes*4);
    const paving=world.props.filter(o=>o.style==='paving'&&Math.abs(o.x-X-10)<21&&Math.abs(o.z-Z-10)<21)
    const solidFootprints=world.props.filter(o=>['lodge','mill','watch','paving','relic-plinth','wall','waystone','ruined-arch'].includes(o.style)&&Math.abs(o.x-X-10)<21&&Math.abs(o.z-Z-10)<21)
    const xs=Array.from({length:groundRes},(_,i)=>X+(i+.5)/texelsPerMetre),channels=xs.map(channel),banks=xs.map(riverBankWidth);
    for(let j=0;j<groundRes;j++){for(let i=0;i<groundRes;i++){
      const x=xs[i]!,z=Z+(j+.5)/texelsPerMetre;
      const pave=paving.reduce((best,o)=>Math.max(best,Math.max(0,Math.min(1,Math.min(o.width/2-Math.abs(x-o.x),o.depth/2-Math.abs(z-o.z))/.45))),0)
      const col=terrainTexel(x,z,world.ground(x,z),trail(x,z),Math.abs(z-channels[i]!)*4.6/banks[i]!,pave,texelsPerMetre)
      const p=(j*groundRes+i)*4
      pixels[p]=col[0]!;pixels[p+1]=col[1]!;pixels[p+2]=col[2]!;pixels[p+3]=255;
    }if(j%4===3)yield; }
    // Directional canopy silhouettes plus soft ambient contacts baked into the land
    // texture. No extra shadow-map passes for hundreds of static trees.
    function shade(x:number,z:number,rx:number,rz:number,strength:number,dapple=false){
      const cx=(x-X)*texelsPerMetre,cz=(z-Z)*texelsPerMetre
      for(let j=Math.max(0,Math.floor(cz-rz*texelsPerMetre));j<Math.min(groundRes,cz+rz*texelsPerMetre);j++)
        for(let i=Math.max(0,Math.floor(cx-rx*texelsPerMetre));i<Math.min(groundRes,cx+rx*texelsPerMetre);i++){
          const u=(i-cx)/(texelsPerMetre*rx),v=(j-cz)/(texelsPerMetre*rz),d=u*u+v*v
          if(d>1)continue
          const soft=Math.max(0,Math.min(1,(1-d)*2.15))
          const breakup=dapple?.82+.18*Math.sin((X*8+i)*.53+(Z*8+j)*.71)*Math.cos((Z*8+j)*.62):1
          const f=soft*soft*(3-2*soft)*strength*breakup,k=(j*groundRes+i)*4
          pixels[k]=Math.round(pixels[k]!*(1-f))
          pixels[k+1]=Math.round(pixels[k+1]!*(1-f*.86))
          pixels[k+2]=Math.round(pixels[k+2]!*(1-f*.49))
        }
    }
    for(const o of world.props){
      if(o.style==='water'||o.style==='paving'||Math.abs(o.x-X-10)>24||Math.abs(o.z-Z-10)>24)continue
      const tree=o.style==='pine'||o.style==='oak',r=tree?o.height*.35:Math.max(o.width,o.depth)*.62
      if(tree){
        shade(o.x-o.height*.36,o.z+o.height*.28,r*1.15,r*.87,.18,true)
        shade(o.x-o.height*.60,o.z+o.height*.46,r*.77,r*.71,.085,true)
        shade(o.x+.06,o.z,Math.max(1.05,o.width*.65),Math.max(1.05,o.depth*.65),.37)
      }else{
        shade(o.x-o.height*.22,o.z+o.height*.18,r+r*.21,r,.29)
        shade(o.x,o.z,Math.max(.7,o.width*.74),Math.max(.7,o.depth*.74),.24)
      }
    }
    base=RawTexture.CreateRGBATexture(pixels,groundRes,groundRes,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE);base.anisotropicFilteringLevel=4;base.gammaSpace=true;mat.albedoTexture=base;yield;
    const landNormals:number[]=[];
    for(let j=0;j<=20;j++)for(let i=0;i<=20;i++){
      const x=X+i,z=Z+j,k=ground.pos.length/3;
      ground.point(x,world.ground(x,z),z,0xffffff);ground.uv.push(i/20,j/20);
      const dx=(world.ground(Math.min(149.99,x+.45),z)-world.ground(Math.max(-149.99,x-.45),z))/.9,dz=(world.ground(x,Math.min(149.99,z+.45))-world.ground(x,Math.max(-149.99,z-.45)))/.9,l=Math.hypot(dx,1,dz);landNormals.push(-dx/l,1/l,-dz/l);
      if(i&&j&&inland(x-.5,z-.5))ground.idx.push(k-22,k-21,k-1,k-1,k-21,k);
    }
    if(ground.idx.length){
      const land=ground.finish(scene,mat,'meadow',false,landNormals);land.receiveShadows=true;meshes.push(land);land.setEnabled(false);
    }
    yield;
    const inside=(x:number,z:number)=>x>=X&&x<X+20&&z>=Z&&z<Z+20;
    for(const o of world.props)if(inside(o.x,o.z)&&o.style!=='water'){
      if(['mill','lodge','watch','rune','pine','oak','tower','pillar','cliff','wall','rock','waystone','ruined-arch','relic-plinth'].includes(o.style)){
        const b=new Batch();prop(o,b);const tree=o.style==='oak'||o.style==='pine';const m=b.finish(scene,shared,o.style,tree);
        if(tree){wind(m,o.x,o.z,o.bottom,o.height);meshes.push(createCanopy(o,m))}m.receiveShadows=true;
        treeMeshes.set(o,m);trees.push(o);meshes.push(m);
        if(o.style==='mill')meshes.push(sails(o,m));
        if(o.style==='lodge')meshes.push(lodgeRoof(o,m));
      }else {
        prop(o,decor)
        if(o.style==='chest')meshes.push(lid(o))
      }
      for(const mesh of meshes)mesh.setEnabled(false);
      yield;
    }
    for(let i=0;i<680;i++){
      if(i%32===0)yield;
      const x=X+rand()*20,z=Z+rand()*20,y=world.ground(x,z),path=trail(x,z);
      if(!inland(x,z)||y<waterLevel+.07||solidFootprints.some(o=>Math.abs(x-o.x)<o.width/2+.12&&Math.abs(z-o.z)<o.depth/2+.12))continue;
      if(path<1.8){if(rand()<.045)decor.ashlar(x,y-.025,z,.15+rand()*.19,.055,.12+rand()*.16,0x887c64,rand);continue}
      if(rand()>undergrowthDensity(x,z,path,y))continue;
      const palette=[0x779d4d,0x93ae61,0xb4bf69,0x5c8841],color=palette[Math.floor(rand()*palette.length)]!
      for(let j=0;j<3;j++){
        const a=x+(rand()-.5)*.29,b=z+(rand()-.5)*.29,h=.11+rand()*.20,angle=rand()*6.283
        grass.blade(a,world.ground(a,b)-.024,b,.12+rand()*.19,.036+rand()*.045,angle,h,color)
      }
      // Fern rosettes and clover on verge/woodland floor, not oversize spikes.
      if(i%19===0&&path>2.35)for(let j=0;j<7;j++){
        const a=j*2.39996+rand()*.4
        grass.blade(x,y,z,.34+rand()*.31,.13+rand()*.07,a,.19+rand()*.18,0x7b9d50)
        for(const sign of [-1,1])grass.blade(x+Math.cos(a)*.20,y+.15,z+Math.sin(a)*.20,.24,.095,a+sign*.65,.08,0x94b262)
      }
      if(i%13===0&&path>2.1){
       const color=[0xe4c467,0xe8e1c6,0xbba0cf][Math.abs(Math.floor(x*.27+z*.31))%3]!
       for(let j=0;j<3;j++){
        const u=x+(rand()-.5)*.4,v=z+(rand()-.5)*.4,g=world.ground(u,v),h=.22+rand()*.25
        grass.form(u,g,v,.025,h,.025,0x688745,.75,4,.035,0,'leaf')
        for(let k=0;k<5;k++)grass.blade(u+.035,g+h,v,.085,.065,k*1.2566,.012,color)
        grass.form(u+.035,g+h+.008,v,.052,.025,.052,0xcaa44e,.65,5,0,0,'organic')
       }
      }
    }
    if(Z<36&&Z+20> -29){
      for(let i=0;i<68;i++){
        const x=X+rand()*20,side=i%2?1:-1,z=channel(x)+(riverBankWidth(x)*(.78+rand()*.19))*side;
        if(!inside(x,z)||!inland(x,z))continue;
        if(bridges.some(b=>Math.abs(x-b)<2.79))continue;
        const size=.14+rand()*.56;
        decor.crown(x,world.ground(x,z)-.035,z,size,size*.8,size*.84,0x3b4146,0x717164,rand);
        if(i%3===0)for(let j=0;j<5;j++)
          decor.form(x+rand()*.28,-.4,z,.048,.7+rand()*.48,.048,0x8c8b3d,.06,4,.13*rand(),.13*side);
      }
      for(const b of bridges)if(inside(b,channel(b))){
        for(let j=0;j<16;j++)for(let i=0;i<5;i++)
          decor.form(b+i-2,-1.32,channel(b)+j*.5-3.75,.998,1.32,.497,(i+j)%3?0x6d6d71:0x807c76);
        for(const s of [-1,1])for(const t of [-1,1])decor.form(b+2.33*s,0,channel(b)+3.83*t,.62,1.1,.62,0x676879);
      }
    }

    if(inside(0,25)){
      decor.arch(0,3.48,25,2.05,2.59,.92,0x85867e,15);
      decor.arch(0,3.48,24.58,2.03,2.24,.19,0xaaa597,15);
      decor.form(0,5.76,25,.63,.65,1.13,0xab914e);
      decor.form(0,5.96,24.4,.26,.26,.09,0x46c9be);
      // Broken flagstone axis inside the chapel is level with the existing route.
      for(let j=0;j<11;j++)for(let i=-2;i<=2;i++){
       const x=i*.78,z=25+j*.91;
       if((i+j*3)%7===0)continue
       decor.form(x,world.ground(x,z)-.026,z,.74,.048,.82,[0x858477,0x96907f,0x74776c][Math.abs(i+j)%3]!,1,4,0,0,'stone')
      }
    }
    yield;
    if(decor.idx.length)meshes.push(decor.finish(scene,shared,'riverbank, masonry and undergrowth'));
    if(decor.idx.length)meshes.at(-1)!.setEnabled(false);
    yield;
    if(grass.idx.length){const m=grass.finish(scene,shared,'wind-bent grasses',true);meshes.push(m);wind(m,X+10,Z+10,0,1,true)}
    const chunk:Chunk={meshes,mat,trees,base,pixels};applyTerrain(chunk);complete=true;return chunk;
    }finally{if(!complete){for(const t of trees)treeMeshes.delete(t);for(const m of meshes)m.dispose();mat?.dispose(false,false);base?.dispose()}}
  }
  let last='',currentI=-1,currentJ=-1,all=true;
  const pending=new Map<string,[number,number]>();
  let active:{key:string,job:Generator<void,Chunk,void>}|undefined;
  function disposeChunk(key:string,c:Chunk){
    for(const t of c.trees)treeMeshes.delete(t);
    for(const m of c.meshes)m.dispose();
    c.mat.dispose(false,false);c.base.dispose();c.detail?.dispose();chunks.delete(key);
  }
  function finish(key:string,c:Chunk){
    chunks.set(key,c);pending.delete(key);
    const b=Number(key.split(',')[1]);for(const m of c.meshes)m.setEnabled(all||b>=currentJ-1)
  }
  function warm(key:string,a:number,b:number){
    if(chunks.has(key))return;
    const job=active?.key===key?active.job:build(a*20-150,b*20-150);
    if(active?.key===key)active=undefined;
    let next=job.next();while(!next.done)next=job.next();finish(key,next.value)
  }
  function loadBudget(){
    const started=performance.now();
    do{
      if(!active){const first=pending.entries().next().value;if(!first)return;
        const [key,[a,b]]=first;active={key,job:build(a*20-150,b*20-150)}}
      const next=active.job.next();
      if(next.done){finish(active.key,next.value);active=undefined}
    }while(performance.now()-started<7)
  }
  scene.onDisposeObservable.add(()=>{active?.job.return(undefined as never);active=undefined;pending.clear()});
  return {treeMeshes,canopies,nearestTorch(x:number,z:number){
    let best=15*15,point:{x:number,y:number,z:number}|undefined
    for(const o of torches){const d=(o.x-x)**2+(o.z-z)**2;if(d<best){best=d;point={x:o.x,y:o.bottom+(o.style==='shrine'?2.08:o.style==='forge'?1.12:o.height+.30),z:o.z}}}return point
  },configure(mode:Mode,reduced:boolean){visualMode=mode;water.configure(mode,reduced);foliageMaterials.forEach((m,i)=>m.albedoTexture=foliageTexture(i===1,mode));groundNormal.level=mode==='Retro'?.27:.40;for(const c of chunks.values())applyTerrain(c);horizon.visibility=mode==='Retro'?.81:1},animate(dt:number,opened?:ReadonlySet<number>,reduced=false,x=0,z=0,closeView=false){
    if(!reduced)windTime=(windTime+Math.min(.1,Math.max(0,dt)))%3600;windTick+=dt;
    if(reduced!==windWasReduced||!reduced&&windTick>.067){windTick=0;windWasReduced=reduced;for(const [mesh,w] of swaying){if(!mesh.isEnabled()||Math.hypot(w.x-x,w.z-z)>23)continue;const phase=windTime*1.65+w.seed,sx=reduced?0:Math.sin(phase),sz=reduced?0:Math.cos(phase*.76)*.55;for(let i=0;i<w.weights.length;i++){const q=i*3,weight=w.weights[i]!;w.out[q]=w.base[q]!+sx*weight;w.out[q+2]=w.base[q+2]!+sz*weight}mesh.updateVerticesData('position',w.out,false,false)}}
    for(const [body,canopy] of canopies)canopy.visibility=body.visibility
    for(const [mesh,{index,light}] of lids){
      const goal=opened?.has(index)?1.72:0
      mesh.rotation.x+=(goal-mesh.rotation.x)*(reduced?1:1-Math.exp(-8*dt))
      const lift=mesh.rotation.x/1.72
      light.isVisible=mesh.isEnabled()&&goal>0&&!reduced&&lift>.03&&lift<.999
      light.scaling.y=Math.sin(lift*Math.PI)*lift*2.4
    }
    for(const [roof,r] of roofs){
      const inside=Math.abs(x-r.x)<r.w/2+.22&&Math.abs(z-r.z)<r.d/2+.22
      const target=inside&&!closeView?.16:r.body.visibility
      roof.visibility+=(target-roof.visibility)*(reduced?1:1-Math.exp(-10*dt))
    }
    for(const [rotor,body] of rotors){
      rotor.visibility=body.visibility;
      if(rotor.isEnabled()&&!reduced)rotor.rotation.z+=Math.min(.1,dt)*.32;
    }
  },get streaming(){return {loaded:chunks.size,pending:pending.size,building:!!active}},refresh(x:number,z:number,allDirections=false,prewarm=false){
    const i=Math.max(0,Math.min(14,Math.floor((x+150)/20))),j=Math.max(0,Math.min(14,Math.floor((z+150)/20)));
    const region=i+','+j+','+allDirections;
    if(last===region&&!prewarm){loadBudget();return;}
    const initial=last==='';
    const jumped=Math.max(Math.abs(i-currentI),Math.abs(j-currentJ))>1;
    currentI=i;currentJ=j;all=allDirections;last=region;
    const keep=new Set<string>(),desired:{key:string,a:number,b:number,d:number}[]=[];
    for(let a=Math.max(0,i-2);a<=Math.min(14,i+2);a++)for(let b=Math.max(0,j-2);b<=Math.min(14,j+2);b++){
      const key=a+','+b;keep.add(key);
      if(allDirections||b>=j-1)desired.push({key,a,b,d:(a-i)**2+(b-j)**2});
      const c=chunks.get(key);if(c)for(const m of c.meshes)m.setEnabled(allDirections||b>=j-1);
    }
    if(active&&!keep.has(active.key)){active.job.return(undefined as never);active=undefined}
    pending.clear();
    for(const [key,c] of chunks)if(!keep.has(key))disposeChunk(key,c);
    desired.sort((a,b)=>a.d-b.d||a.a-b.a||a.b-b.b);
    for(const {key,a,b,d} of desired){
      if(chunks.has(key))continue;
      // Explicit loading/teleport setup makes the nearby map ready before gameplay;
      // ordinary border crossings only prepare the missing centre synchronously.
      if((initial||prewarm||jumped)&&d<=2||d===0)warm(key,a,b);
      else pending.set(key,[a,b]);
    }
    if(active&&!pending.has(active.key)){active.job.return(undefined as never);active=undefined}
    if(!prewarm&&!initial)loadBudget();
  }};
}
