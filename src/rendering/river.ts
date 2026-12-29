import type { Scene } from '@babylonjs/core/scene';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';

export function river(scene:Scene){
  const surface=CreateGround('Blackwater reach',{width:300,height:7.8},scene);
  surface.position.y=-.38;
  const vertexSource=`
    precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec2 riverXZ;
    void main(){
      riverXZ=position.xz;
      gl_Position=worldViewProjection*vec4(position,1.);
    }`;
  const fragmentSource=`
    precision highp float;
    varying vec2 riverXZ;
    uniform float clock;
    void main(){
      vec2 p=floor(riverXZ*14.)/14.;
      float t=clock*.62;
      float current=sin(p.y*7.+sin(p.x*1.25-t)*1.5+t*.36)
                   +.66*sin(p.y*12.+p.x*.8-t)+.35*sin(p.x*3.-t*2.+p.y*18.);
      float bank=smoothstep(2.3,3.9,abs(p.y)+current*.18);
      vec3 c=mix(vec3(.043,.137,.206),vec3(.085,.254,.299),bank);
      c+=vec3(.02,.045,.062)*floor(1.2+current*.76);
      c+=vec3(.14,.22,.24)*smoothstep(1.58,1.9,current);
      c+=bank*vec3(.11,.16,.13)*step(1.19,current);
      float under=1.-smoothstep(2.3,3.65,abs(mod(p.x+45.,90.)-45.));
      gl_FragColor=vec4(c*(1.-.48*under),1.);
    }`;
  const mat=new ShaderMaterial('Deep current',scene,{vertexSource,fragmentSource},{
    attributes:['position'],uniforms:['worldViewProjection','clock']
  });
  surface.material=mat;
  let t=0;
  scene.onBeforeRenderObservable.add(()=>{
    t+=Math.min(.08,scene.getEngine().getDeltaTime()/1000);
    mat.setFloat('clock',t);
  });
}
