import type {Scene} from '@babylonjs/core/scene'
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture'
import {RawCubeTexture} from '@babylonjs/core/Materials/Textures/rawCubeTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import '@babylonjs/core/Materials/Textures/baseTexture.polynomial'
import {SphericalPolynomial} from '@babylonjs/core/Maths/sphericalPolynomial'
import {Color3} from '@babylonjs/core/Maths/math.color'

export const surfaceTiles={steel:0,bark:1,cloth:2,organic:3,stone:4,leaf:5,clay:6,brass:7} as const
export type Surface=keyof typeof surfaceTiles
const tileSize=32,tiles=8,width=tileSize*tiles
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const byte=(v:number)=>Math.round(clamp(v)*255)
export function atlasUV(tile:Surface,u:number,v:number):[number,number]{
 return [(surfaceTiles[tile]*tileSize+2.5+27*clamp(u))/width,(2.5+27*clamp(v))/tileSize]
}
export function surfaceForColor(r:number,g:number,b:number):Surface{
 if(g>r*1.08&&g>b*1.12)return 'leaf'
 if(r>.73&&g>.43&&g<r*.91&&b<g*.82)return 'brass'
 if(b>r&&b-g<.17&&g-r<.21)return r>.3?'steel':'cloth'
 if(r>g*1.45&&g>b*1.10&&r>.46)return 'clay'
 if(r>g*1.19&&g>b*1.04)return 'bark'
 if(b>g*1.12&&r>g*1.03)return 'cloth'
 if(Math.max(r,g,b)-Math.min(r,g,b)<.11)return 'stone'
 return 'organic'
}
// Deterministic hand-shaped material marks, not arbitrary static noise.
// One 256×32 atlas, three maps, shared across meshes and all 200 enemies.
export function surfacePixels(){
 const albedo=new Uint8Array(width*tileSize*4),orm=new Uint8Array(albedo.length),normal=new Uint8Array(albedo.length)
 const height=new Float32Array(width*tileSize)
 const noise=(x:number,y:number,t:number)=>(((Math.imul(x+17,19349663)^Math.imul(y+23,73856093)^Math.imul(t+1,83492791))>>>0)%997)/997
 for(let y=0;y<tileSize;y++)for(let x=0;x<width;x++){
  const t=x>>5,u=x%tileSize,n=noise(u,y,t),p=noise(u>>2,y>>2,t)
  let shade=.92,rough=.82,metal=0,relief=.5,ao=1
  if(t===0||t===7){
   const scratch=(u+Math.floor(y/3)*5)%19===0&&y%11<6
   const chip=n<.03&&p>.64
   shade=(scratch?.79:chip?.68:.89+.09*p)+.025*n
   rough=(t===0?.51:.48)+(scratch?.16:chip?.20:0)+.08*p
   metal=t===0?.78:.69;relief=scratch?.36:chip?.31:.51
  }else if(t===1){
   const grain=(u+Math.floor(1.6*Math.sin(y*.32))+Math.floor(p*2))%7
   relief=grain===0?.18:grain===1?.39:.72
   shade=(grain===0?.61:grain===1?.78:.88)+.09*p
   rough=.89;ao=grain===0?.76:1
  }else if(t===2){
   const warp=(u+y)%5===0,weft=(u-y+32)%7===0
   shade=(warp?.75:weft?.82:.93)+.04*p;relief=warp?.34:weft?.43:.57;rough=.91
  }else if(t===3){
   shade=.82+.12*p+.045*n;relief=.42+.22*p;rough=.77
  }else if(t===4){
   const crack=(u+Math.floor(y/4)*3)%17===0&&y%13<8
   shade=crack?.68:.82+.14*p+.035*n;relief=crack?.24:.44+.35*p;rough=.91;ao=crack?.78:1
  }else if(t===5){
   // Layered leaf clusters, three deliberate value bands and short veins.
   const l=Math.sin(u*.63+y*.18)+Math.cos(y*.69-u*.26)+.75*p
   shade=l>1.05?.99:l<-.38?.71:.86
   relief=l>1.05?.74:l<-.38?.27:.53;rough=.90;ao=l<-.38?.84:1
  }else{
   const scratch=(u+Math.floor(y/4)*2)%11===0&&p<.41
   shade=scratch?.66:.84+.12*p;relief=scratch?.28:.46+.26*p;rough=.87
  }
  const i=y*width+x,k=i*4
  height[i]=relief
  albedo.set([byte(shade),byte(shade),byte(shade),255],k)
  orm.set([byte(ao),byte(rough),byte(metal),255],k)
 }
 for(let y=0;y<tileSize;y++)for(let x=0;x<width;x++){
  const tile=x>>5,u=x%tileSize,at=(a:number,b:number)=>height[((b+tileSize)%tileSize)*width+tile*tileSize+((a+tileSize)%tileSize)]!
  const dx=(at(u+1,y)-at(u-1,y))*.38,dy=(at(u,y+1)-at(u,y-1))*.38,len=Math.hypot(dx,dy,1)
  normal.set([byte(.5-.5*dx/len),byte(.5-.5*dy/len),byte(.5+.5/len),255],(y*width+x)*4)
 }
 return {albedo,orm,normal,width,height:tileSize}
}
const maps=new WeakMap<Scene,{albedo:RawTexture,orm:RawTexture,normal:RawTexture}>()
function atlas(scene:Scene){
 const cached=maps.get(scene);if(cached)return cached
 const p=surfacePixels()
 const make=(data:Uint8Array,gamma:boolean,name:string)=>{
  const t=RawTexture.CreateRGBATexture(data,p.width,p.height,scene,false,false,Texture.NEAREST_SAMPLINGMODE)
  t.gammaSpace=gamma;t.name=name;return t
 }
 const result={albedo:make(p.albedo,true,'Crafted pixel albedo'),orm:make(p.orm,false,'Pixel occlusion roughness metallic'),normal:make(p.normal,false,'Pixel normal relief')}
 result.normal.level=.45;maps.set(scene,result);return result
}
// Small original sky-light probe. Standard mipmaps are a cheap roughness approximation;
// no external HDRI, capture, realtime reflection pass or GPU readback.
export function skyProbe(scene:Scene){
 if(scene.environmentTexture||!scene.getEngine().getCaps().textureLOD)return
 const size=32,faces:Uint8Array[]=[]
 const directions=[(u:number,v:number)=>[1,-v,-u],(u:number,v:number)=>[-1,-v,u],(u:number,v:number)=>[u,1,v],(u:number,v:number)=>[u,-1,-v],(u:number,v:number)=>[u,-v,1],(u:number,v:number)=>[-u,-v,-1]]
 for(const direction of directions){
  const a=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const [x,y,z]=direction((i+.5)*2/size-1,(j+.5)*2/size-1),len=Math.hypot(x!,y!,z!)
   const dy=y!/len,dx=x!/len,dz=z!/len
   const sky=smooth(-.35,.38,dy)
   const sun=Math.pow(Math.max(0,(.40*dx+.84*dy-.36*dz)),13)
   const clearing=smooth(-.15,.22,dy)*(.67+.33*Math.sin(dx*5+dz*3))
   const c=[.07+.36*sky+.18*clearing+.37*sun,.095+.43*sky+.13*clearing+.25*sun,.08+.52*sky+.055*clearing+.11*sun]
   a.set(c.map(v=>byte(Math.pow(clamp(v),1/2.2))).concat(255),(j*size+i)*4)
  }
  faces.push(a)
 }
 const cube=new RawCubeTexture(scene,faces,size,5,0,true,false,Texture.TRILINEAR_SAMPLINGMODE)
 cube.name='Eldergrove authored sky light';cube.gammaSpace=true;cube.lodGenerationScale=.8
 const light=new SphericalPolynomial()
 light.addAmbient(new Color3(.19,.23,.27));light.y.set(.08,.09,.10)
 cube.sphericalPolynomial=light
 scene.environmentTexture=cube
}
export function craftedSurface(scene:Scene,name:string,normalDetail:boolean,oneSided:boolean){
 const textures=atlas(scene),m=new PBRMaterial(name,scene)
 m.albedoTexture=textures.albedo;m.metallicTexture=textures.orm
 if(normalDetail&&scene.getEngine().getCaps().standardDerivatives)m.bumpTexture=textures.normal
 m.metallic=1;m.roughness=1;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true
 m.useMetallnessFromMetallicTextureBlue=true;m.useAmbientOcclusionFromMetallicTextureRed=true
 m.directIntensity=1.42;m.environmentIntensity=.78;m.specularIntensity=.72
 m.backFaceCulling=oneSided;m.twoSidedLighting=!oneSided
 return m
}
// Dense crowd LOD shares the *same* original colour maps, and derives a
// specular/gloss map from the ORM values. Only the shading model changes.
const fast=new WeakMap<Scene,StandardMaterial>()
export function fastCrowdSurface(scene:Scene){
 const prior=fast.get(scene);if(prior)return prior
 const t=atlas(scene),pixels=surfacePixels(),gloss=new Uint8Array(pixels.orm.length)
 for(let i=0;i<gloss.length;i+=4){
  const rough=pixels.orm[i+1]!/255,metal=pixels.orm[i+2]!/255
  const reflectance=.14+.46*metal*(1-rough)
  gloss.set([byte(reflectance),byte(reflectance),byte(reflectance),byte(1-rough)],i)
 }
 const spec=RawTexture.CreateRGBATexture(gloss,pixels.width,pixels.height,scene,false,false,Texture.NEAREST_SAMPLINGMODE)
 spec.gammaSpace=false;spec.name='Dense crowd roughness-derived gloss'
 const mat=new StandardMaterial('Horde atlas · dense shading',scene)
 mat.diffuseTexture=t.albedo;mat.specularTexture=spec;mat.specularTexture.hasAlpha=true
 mat.useGlossinessFromSpecularMapAlpha=true;mat.specularColor=new Color3(.32,.33,.34);mat.specularPower=60
 mat.backFaceCulling=true
 fast.set(scene,mat);return mat
}
export function linear(rgb:number){return Math.pow(Math.max(0,rgb),2.2)}
