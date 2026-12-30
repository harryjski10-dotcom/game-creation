import type {Mode} from './graphics'
import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Vector2 } from '@babylonjs/core/Maths/math.vector';
import { channel, inland, waterLevel, riverSurfaceHalfWidth } from '../gameplay/eldergrove';

export function river(scene:Scene){
  const surface=new Mesh('Blackwater reach',scene);
  const data=new VertexData(),positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let x=-150;x<=150;x++){
    const k=positions.length/3;
    for(const side of [-1,1]){
      positions.push(x,0,channel(x)+side*riverSurfaceHalfWidth);
      uv.push(x,side*riverSurfaceHalfWidth);
    }
    if(k && inland(x,channel(x)))indices.push(k-2,k,k-1,k-1,k,k+1);
  }
  data.positions=positions;data.uvs=uv;data.indices=indices;data.applyToMesh(surface);
  surface.position.y=waterLevel;
  const vertexSource=`
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 riverXZ;
    varying vec3 waterPoint;
    void main(){
      riverXZ=uv;
      waterPoint=position+vec3(0.,${waterLevel},0.);
      gl_Position=worldViewProjection*vec4(position,1.);
    }`;
  const fragmentSource=`
    precision highp float;
    varying vec2 riverXZ;
    varying vec3 waterPoint;
    uniform float clock;
    uniform float retro;
    uniform float detail;
    uniform vec3 eye;
    uniform vec3 haze;
    uniform vec2 fogRange;
    void main(){
      // Deliberate world-space texels and intersecting wavelets, not sliding blue stripes.
      vec2 p=mix(riverXZ,floor(riverXZ*19.+.5)/19.,retro);
      float t=clock*.8;
      float a=p.x*2.6+p.y*5.3-t;
      float b=p.x*4.7-p.y*3.5+t*.77;
      float c=p.y*12.5+p.x*.94-t*1.62;
      float ripple=sin(a)+.48*sin(b)+.24*sin(c);
      vec2 slope=vec2(.073*cos(a)+.053*cos(b)+.018*cos(c),.095*cos(a)-.04*cos(b)+.053*cos(c));
      vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 viewDir=normalize(eye-waterPoint);
      vec3 refl=reflect(-viewDir,normal);
      float fresnel=.055+.70*pow(1.-max(0.,dot(normal,viewDir)),4.);
      float nearBridge=smoothstep(2.7,6.,abs(mod(p.x+45.,90.)-45.));
      float shore=mix(3.0,3.9,nearBridge);
      float shallow=smoothstep(1.2,shore,abs(p.y)+ripple*.19);
      vec3 water=mix(vec3(.039,.116,.155),vec3(.073,.199,.174),shallow);
      float sky=smoothstep(-.14,.88,refl.y);
      vec3 reflection=mix(vec3(.08,.16,.14),vec3(.31,.43,.48),sky);
      float glint=pow(max(0.,dot(reflect(-normalize(vec3(.48,1.,-.38)),normal),viewDir)),mix(38.,90.,detail));
      water=mix(water,reflection,fresnel)+glint*vec3(.25,.20,.10);
      water+=vec3(.013,.026,.027)*mix(1.+ripple*.60,floor(1.+ripple*.60),retro);
      float crest=smoothstep(1.04,1.27,ripple)*smoothstep(.30,.62,sin(p.x*4.1+p.y*2.8-t));
      water+=crest*vec3(.054,.079,.081);
      float edge=smoothstep(shore-.55,shore,abs(p.y)+ripple*.17)*(1.-smoothstep(shore+.35,shore+.65,abs(p.y)));
      float foam=edge*smoothstep(.67,1.28,ripple+sin(p.x*6.7+p.y*4.)*.26);
      water=mix(water,vec3(.39,.48,.42),foam*.44);
      float under=1.-smoothstep(2.3,3.65,abs(mod(p.x+45.,90.)-45.));
      water*=1.-.46*under;
      float fog=smoothstep(fogRange.x,fogRange.y,length(eye-waterPoint));
      gl_FragColor=vec4(mix(water,haze,fog),clamp(mix(.78,.43,shallow)+fresnel*.17+foam*.12,.4,.94));
    }`;
  const mat=new ShaderMaterial('Blackwater reflected sky',scene,{vertexSource,fragmentSource},{
    needAlphaBlending:true,attributes:['position','uv'],uniforms:['worldViewProjection','clock','retro','detail','eye','haze','fogRange']
  });
  mat.disableDepthWrite=true;surface.alphaIndex=0;surface.material=mat;surface.isPickable=false;
  let t=0,reduced=false;mat.setFloat('retro',1);mat.setFloat('detail',0);const fogRange=new Vector2();
  scene.onBeforeRenderObservable.add(()=>{
    if(!reduced)t+=Math.min(.08,scene.getEngine().getDeltaTime()/1000);
    mat.setFloat('clock',t);
    if(scene.activeCamera)mat.setVector3('eye',scene.activeCamera.globalPosition);
    mat.setColor3('haze',scene.fogColor);
    mat.setVector2('fogRange',fogRange.set(scene.fogStart,scene.fogEnd));
  });
  return {configure(mode:Mode,reduce:boolean){reduced=reduce;mat.setFloat('retro',mode==='Retro'?1:0);mat.setFloat('detail',mode==='Realistic'?1:0)}}
}
