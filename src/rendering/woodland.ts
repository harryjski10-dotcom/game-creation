import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { bridges, randomStream, seed, trail } from '../gameplay/eldergrove';
import type { grove, Feature } from '../gameplay/eldergrove';

class Batch {
  pos:number[]=[];idx:number[]=[];rgb:number[]=[];uv:number[]=[];
  point(x:number,y:number,z:number,c:number,k=1){
    this.pos.push(x,y,z);this.rgb.push((c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255,1);
  }
  // Faceted polygon rings, shared by stonework, plants and architecture.
  form(x:number,y:number,z:number,w:number,h:number,d:number,c:number,t=1,n=4){
    const r=n===4?.707107:.5;
    for(let i=0;i<n;i++){
      const a=(i+.5)*Math.PI*2/n,b=(i+1.5)*Math.PI*2/n;
      const u=Math.sin(a)*w*r,v=Math.cos(a)*d*r,U=Math.sin(b)*w*r,V=Math.cos(b)*d*r;
      const j=this.pos.length/3;
      this.point(x+u,y,z+v,c,.78);this.point(x+u*t,y+h,z+v*t,c);
      this.point(x+U*t,y+h,z+V*t,c);this.point(x+U,y,z+V,c,.78);
      this.point(x,y+h,z,c);
      this.idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+2,j+1);
    }
  }
  finish(scene:Scene,material:StandardMaterial,name:string){
    const mesh=new Mesh(name,scene),v=new VertexData(),normal:number[]=[];
    VertexData.ComputeNormals(this.pos,this.idx,normal);
    v.positions=this.pos;v.indices=this.idx;v.normals=normal;v.colors=this.rgb;
    if(this.uv.length)v.uvs=this.uv;
    v.applyToMesh(mesh);mesh.material=material;mesh.freezeWorldMatrix();return mesh;
  }
}
export function woodland(scene:Scene,world:ReturnType<typeof grove>){
  const shared=new StandardMaterial('woodland palette',scene);
  shared.specularColor=Color3.Black();shared.backFaceCulling=false;
  const treeMeshes=new Map<Feature,Mesh>();
  function prop(o:Feature,b:Batch){
    const {x,z,bottom:y,height:h,width:w,depth:d,style}=o;
    const random=randomStream(Math.round(x*724+z*271));
    if(style==='pine'){
      b.form(x,y-.34,z,.83,h*.67,.83,0x513325,.52,7);
      const green=random()>.55?[0x123c39,0x195345,0x2e7146,0x538843]:[0x163839,0x1c514b,0x286357,0x457e5c];
      for(let j=0;j<4;j++){
        const size=h*(.69-j*.098);
        const base=y+h*(.24+j*.15);
        b.form(x,base,z,size,h*.32,size,green[j]!,j===3?.01:.22,9);
        for(let i=0;i<9;i++){
          const angle=i*.698+j*.45;
          const r=size*(.32+random()*.1);
          b.form(x+r*Math.cos(angle),base-.18*random(),z+r*Math.sin(angle),
            size*.39,h*(.09+.084*random()),size*.39,green[j]!, .04,5);
        }
      }
    }else if(style==='rock'||style==='cliff'){
      b.form(x,y-.8,z,w*1.38,h+.7,d*1.38,0x555867,.68,7);
      b.form(x,y+h-.12,z,w,.23,d,0x687b40,.82,7);
    }else if(style==='chest'){
      b.form(x,y,z,1.22,.52,.82,0x8a3e20);
      b.form(x,y+.52,z,1.25,.32,.85,0xbd6127,.77);
      for(const s of [-1,1]) b.form(x+s*.42,y,z,.11,.84,.88,0xd49f43);
      b.form(x,y+.36,z-.43,.22,.24,.1,0xffca58);
    }else if(style==='merchant'){
      b.form(x,y,z,1.6,1,.9,0x77412c);
      for(const s of [-1,1])b.form(x+s*.65,y,z,.12,2.2,.12,0x603526);
      for(let i=-3;i<=3;i++)b.form(x+i*.31,y+2,z,.31,.56,1.8,i%2?0xa42737:0xe2bf7b,.42);
    }else if(style==='shrine'){
      b.form(x,y,z,1.4,.45,1.4,0x5d606b,.75,8);
      b.form(x,y+.45,z,.85,.89,.85,0x9297a0,.7,8);
      b.form(x,y+1.5,z,.63,1.12,.63,0x52d9dd,.02,6);
    }else if(style!=='water'){
      const rows=Math.ceil(h/.46),cols=Math.ceil(Math.max(w,d)/1.4);
      for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
        const k=(j+.5)/cols-.5;
        b.form(x+(w>d?w*k:0),y+i*h/rows,z+(w>d?0:d*k),w/(w>d?cols:1)*.986,h/rows*.97,d/(w>d?1:cols)*.986,
          [0x696678,0x737480,0x858284,0x66697a][Math.floor(random()*4)]!);
      }
      b.form(x,y+h-.08,z,w+.14,.13,d+.14,0x657936,.94);
      if(style==='tower')b.form(x,y+h,z,w+.35,2.1,d+.35,0x3f485f,.02);
      if(style==='pillar'){
        b.form(x,y+h,z,.75,.26,.75,0x424256,.62);
        b.form(x,y+h+.26,z,.4,.64,.4,0xff9223,.04,7);
        b.form(x,y+h+.29,z-.1,.27,.39,.27,0xffdf6b,.03,6);
        b.form(x,y+h-1.48,z-.445,.54,1.28,.045,0x9d2437,.99);
        b.form(x,y+h-1.24,z-.475,.09,.79,.04,0xeeb352);
      }
    }
  }
  const chunks=new Map<string,{meshes:Mesh[],mat:StandardMaterial,trees:Feature[]}>();
  function build(X:number,Z:number){
    const ground=new Batch(),decor=new Batch(),trees:Feature[]=[],meshes:Mesh[]=[];
    const rand=randomStream(seed+X*91+Z*747);
    const mat=new StandardMaterial('sward',scene);
    mat.specularColor=Color3.Black();
    const pixels=new Uint8Array(160*160*4);
    for(let j=0;j<160;j++)for(let i=0;i<160;i++){
      const x=X+(i+.5)/8,z=Z+(j+.5)/8;
      const dist=trail(x,z)+.22*Math.sin(z*2+x)+rand()*.36;
      const patch=Math.sin(x*1.3+Math.sin(z*2))+Math.cos(z*1.4)+Math.sin(x*.49-z*.67);
      const road=dist<1.73,bank=Math.abs(z)<4.55+rand()*.38;
      const col=bank?0x756a56:road?(rand()<.07?0x97734f:0xac8856):patch>1?0x659039:patch<-.9?0x3f722f:0x507f32;
      const k=(.83+rand()*.21)*(rand()<.045?1.25:1);
      pixels.set([(col>>16)*k,((col>>8)&255)*k,(col&255)*k,255],(j*160+i)*4);
    }
    // Bake contact shadows into the terrain, including trees across chunk seams.
    for(const o of world.props){
      if(o.style==='water'||Math.abs(o.x-X-10)>20||Math.abs(o.z-Z-10)>20)continue;
      const pine=o.style==='pine',r=pine?o.height*.35:Math.max(o.width,o.depth)*.62;
      const cx=(o.x-X-o.height*.19)*8,cz=(o.z-Z+o.height*.16)*8;
      for(let j=Math.max(0,Math.floor(cz-r*12));j<Math.min(160,cz+r*12);j++)
        for(let i=Math.max(0,Math.floor(cx-r*12));i<Math.min(160,cx+r*12);i++){
          const u=(i-cx)/(8*r),v=(j-cz)/(8*r),dist=u*u+v*v+.55*u*v;
          if(dist>1)continue;
          const k=(j*160+i)*4;
          pixels[k]=pixels[k]!*.56;pixels[k+1]=pixels[k+1]!*.68;pixels[k+2]=pixels[k+2]!*.91;
        }
    }
    mat.diffuseTexture=RawTexture.CreateRGBATexture(pixels,160,160,scene,false,false,Texture.NEAREST_SAMPLINGMODE);
    for(let j=0;j<=20;j++)for(let i=0;i<=20;i++){
      const x=X+i,z=Z+j,k=ground.pos.length/3;
      ground.point(x,world.ground(x,z),z,0xffffff);ground.uv.push(i/20,j/20);
      if(i&&j)ground.idx.push(k-22,k-21,k-1,k-1,k-21,k);
    }
    const land=ground.finish(scene,mat,'meadow');land.receiveShadows=true;meshes.push(land);
    const inside=(x:number,z:number)=>x>=X&&x<X+20&&z>=Z&&z<Z+20;
    for(const o of world.props)if(inside(o.x,o.z)&&o.style!=='water'){
      if(['pine','tower','pillar','cliff','wall','rock'].includes(o.style)){
        const b=new Batch();prop(o,b);const m=b.finish(scene,shared,o.style);
        treeMeshes.set(o,m);trees.push(o);meshes.push(m);
      }else prop(o,decor);
    }
    for(let i=0;i<430;i++){
      const x=X+rand()*20,z=Z+rand()*20,y=world.ground(x,z);
      if(Math.abs(z)<4.1)continue;
      if(trail(x,z)<1.7){
        if(rand()<.25)decor.form(x,y-.04,z,.22+rand()*.34,.067,.21,0x92764e,.8,6);
        continue;
      }
      const flower=rand()<.14;
      for(let j=0;j<3;j++){
        const k=decor.pos.length/3,a=x+rand()*.36,h=.12+rand()*.29;
        decor.point(a,y-.07,z,0x294921);decor.point(a+.084,y+h,z+.095,0x99b542);
        decor.point(a+.13,y-.07,z,0x446525);decor.idx.push(k,k+1,k+2);
      }
      if(flower)decor.form(x,y+.17,z,.131,.115,.13,[0xf8d349,0xefe7be,0xbd86e2][i%3]!,.83);
    }
    if(Z<=0&&Z+20>0){
      decor.form(X+10,-.69,0,20,.31,7.72,0x247f92);
      for(let i=0;i<95;i++)decor.form(X+rand()*20,-.38,rand()*7.4-3.7,.22+rand()*.95,.012,.078,0x67bbc0);
      for(const b of bridges)if(inside(b,0)){
        for(let j=0;j<16;j++)for(let i=0;i<5;i++)
          decor.form(b+i-2,-1.32,j*.5-3.75,.998,1.32,.497,(i+j)%3?0x848087:0x979495);
        for(const s of [-1,1])for(const t of [-1,1])decor.form(b+2.33*s,0,3.83*t,.62,1.1,.62,0x676879);
      }
    }
    if(inside(0,132))decor.form(0,6,132,6,.95,2,0x656579);
    if(inside(0,25)){
      for(const s of [-1,1])for(let i=0;i<6;i++)decor.form(s*(1.98-i*.34),3.64+i*.27,25,.54,.68,.98,0x797986);
      decor.form(0,5,25,.55,.78,1.13,0xab914e);
      decor.form(0,5.25,24.4,.26,.26,.09,0x46c9be);
    }
    meshes.push(decor.finish(scene,shared,'wildflowers and masonry'));
    return {meshes,mat,trees};
  }
  let last='';
  return {treeMeshes,refresh(x:number,z:number){
    const i=Math.floor((x+150)/20),j=Math.floor((z+150)/20);
    if(last===i+','+j)return;
    last=i+','+j;
    const keep=new Set<string>();
    for(let a=Math.max(0,i-2);a<=Math.min(14,i+2);a++)for(let b=Math.max(0,j-2);b<=Math.min(14,j+2);b++){
      const key=a+','+b;keep.add(key);
      if(!chunks.has(key))chunks.set(key,build(a*20-150,b*20-150));
    }
    for(const [key,c] of chunks)if(!keep.has(key)){
      for(const t of c.trees)treeMeshes.delete(t);
      for(const m of c.meshes)m.dispose();
      c.mat.dispose(false,true);chunks.delete(key);
    }
  }};
}
