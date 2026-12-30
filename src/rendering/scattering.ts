import type {Scene} from '@babylonjs/core/scene'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import type {Mode} from './graphics'

const sunDirection=new Vector3(.55,1,-.45).normalize()
const vertexSource=`
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=worldViewProjection*vec4(position,1.0);
 // Sky is always at the far plane; never cover distant terrain or other meshes.
 gl_Position.z=gl_Position.w*.99998;
}
`
const fragmentSource=`
precision highp float;
varying vec3 ray;
uniform vec3 sunDirection;
uniform float haze;
uniform float dusk;
uniform float phaseWarm;
uniform float exposure;
float saturate(float v){return clamp(v,0.,1.);}
void main(){
 vec3 d=normalize(ray);
 float y=max(d.y,0.0);
 float mu=dot(d,sunDirection);
 // Single-scattering approximation: wavelength-dependent extinction, longer
 // atmospheric path at the horizon, Rayleigh and Henyey-Greenstein phase functions.
 float mass=1.0/(.18+pow(y,.67));
 vec3 betaR=vec3(.16,.31,.62);
 float betaM=.13+.12*haze;
 vec3 optical=(betaR+vec3(betaM))*mass;
 vec3 trans=exp(-optical);
 float rayleigh=.75*(1.+mu*mu);
 const float g=.68;
 float mie=(1.-g*g)/pow(max(.055,1.+g*g-2.*g*mu),1.5);
 vec3 solar=mix(vec3(1.0,.91,.75),mix(vec3(.77,.74,.61),vec3(1.0,.59,.35),phaseWarm),dusk);
 vec3 scatter=solar*(vec3(1.)-trans)*(betaR*rayleigh+vec3(betaM*mie*.45))/(betaR+vec3(betaM));
 vec3 space=mix(vec3(.16,.32,.49),vec3(.10,.17,.25),dusk)*trans;
 vec3 sky=space+scatter*.69;
 vec3 ground=mix(vec3(.41,.47,.43),mix(vec3(.18,.26,.29),vec3(.31,.23,.19),phaseWarm),dusk);
 sky=mix(ground,sky,smoothstep(-.16,.10,d.y));
 float disk=smoothstep(.99935,.99972,mu);
 sky+=solar*disk*.58*(1.-.6*dusk);
 sky=1.-exp(-sky*exposure);
 gl_FragColor=vec4(pow(clamp(sky,0.,1.),vec3(.82)),1.0);
}
`
export const scatteringProfiles={Retro:{haze:.36,exposure:1.32},Smooth:{haze:.48,exposure:1.40},Realistic:{haze:.62,exposure:1.40}} as const
export function atmosphereHorizon(mode:Mode,arena:boolean,phase=1){
 const depth=scatteringProfiles[mode].haze
 const warmth=Math.max(0,Math.min(2,phase-1));
 return arena?new Color3(.33+warmth*.065,.40-warmth*.021,.41-warmth*.045):new Color3(.48+depth*.035,.55+depth*.025,.53+depth*.035)
}
export function createScattering(scene:Scene){
 const mesh=CreateSphere('Eldergrove scattering sky',{diameter:12,segments:16},scene)
 mesh.infiniteDistance=true;mesh.alwaysSelectAsActiveMesh=true;mesh.isPickable=false
 const material=new ShaderMaterial('Rayleigh and Mie skylight',scene,{vertexSource,fragmentSource},{attributes:['position'],uniforms:['worldViewProjection','sunDirection','haze','dusk','phaseWarm','exposure']})
 material.backFaceCulling=false;material.disableDepthWrite=true;material.fogEnabled=false
 material.setVector3('sunDirection',sunDirection);mesh.material=material
 let mode:Mode='Retro',arena=false,phase=1
 const update=(cinematic=0)=>{
  const p=scatteringProfiles[mode],sky=atmosphereHorizon(mode,arena,phase)
  material.setFloat('haze',p.haze);material.setFloat('exposure',p.exposure+cinematic*.08);material.setFloat('dusk',arena?1:0);material.setFloat('phaseWarm',arena?Math.max(0,Math.min(1,(phase-1)/2)):0)
  scene.fogColor.copyFrom(sky);scene.clearColor.set(sky.r,sky.g,sky.b,1)
 }
 update()
 return {mesh,configure(next:Mode){mode=next;update()},render(inside:boolean,cinematic=0,bossPhase=1){arena=inside;phase=bossPhase;update(cinematic)}}
}
