import type {Scene} from '@babylonjs/core/scene'
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture'
import {RawCubeTexture} from '@babylonjs/core/Materials/Textures/rawCubeTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import '@babylonjs/core/Materials/Textures/baseTexture.polynomial'
import {SphericalPolynomial} from '@babylonjs/core/Maths/sphericalPolynomial'
import {graphicsProfiles,type Mode} from './graphics'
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
   shade=(scratch?.65:chip?.57:.78+.20*p)+.045*n
   rough=(t===0?.51:.48)+(scratch?.16:chip?.20:0)+.08*p
   metal=t===0?.78:.69;relief=scratch?.36:chip?.31:.51
  }else if(t===1){
   const grain=(u+Math.floor(1.9*Math.sin(y*.29))+Math.floor(p*2))%7
   relief=grain===0?.18:grain===1?.39:.72
   shade=(grain===0?.45:grain===1?.66:grain===2?.80:.89)+.10*p
   rough=.89;ao=grain===0?.76:1
  }else if(t===2){
   const warp=(u+y)%5===0,weft=(u-y+32)%7===0
   shade=(warp?.56:weft?.72:.91)+.08*p;relief=warp?.28:weft?.40:.62;rough=.91
  }else if(t===3){
   const crease=Math.sin(u*.44+Math.sin(y*.38)*1.35),pore=n<.075;shade=.77+.13*p+.065*crease+(pore?-.12:.03*n);relief=.48+.12*crease+.10*p-(pore?.12:0);rough=.78+.09*p
  }else if(t===4){
   const fissure=(u+Math.floor(y/4)*3+Math.round(2*Math.sin(y*.3)))%17===0&&y%13<11
   const ledge=(y+Math.round(2*Math.sin(u*.31)))%11===0&&u%13>2
   shade=fissure?.49:ledge?.63:.74+.22*p+.045*n;relief=fissure?.20:ledge?.33:.44+.35*p;rough=.91;ao=fissure?.77:1
  }else if(t===5){
   // Layered leaf clusters, three deliberate value bands and short veins.
   const l=Math.sin(u*.63+y*.18)+Math.cos(y*.69-u*.26)+.75*p
   const vein=(u+2*y)%11===0&&y%5<3
   shade=vein?.95:l>1.05?1:l<-.38?.52:.76
   relief=l>1.05?.74:l<-.38?.27:.53;rough=.90;ao=l<-.38?.84:1
  }else{
   const scratch=(u+Math.floor(y/4)*2)%11===0&&p<.41
   const seam=y%9===0||((u+Math.floor(y/9)*6)%15===0&&y%9<7)
   shade=seam?.49:scratch?.63:.77+.19*p;relief=seam?.23:scratch?.28:.46+.26*p;rough=.87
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
// Original native-resolution material detail. Keep the same UV tile layout and
// add coherent microrelief within each tile, avoiding cross-tile filtering.
export function detailedSurfacePixels(scale=4){
 const base=surfacePixels(),w=base.width*scale,h=base.height*scale
 const output={albedo:new Uint8Array(w*h*4),orm:new Uint8Array(w*h*4),normal:new Uint8Array(w*h*4),width:w,height:h}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const tile=Math.floor(x/(32*scale)),u=x/scale-tile*32,v=y/scale,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const x0=tile*32+i,x1=tile*32+Math.min(31,i+1),y1=Math.min(31,j+1)
  const uv=(map:Uint8Array,ch:number)=>{
   const hard=map[(j*base.width+x0)*4+ch]!
   const filtered=((1-a)*hard+a*map[(j*base.width+x1)*4+ch]!)*(1-b)+((1-a)*map[(y1*base.width+x0)*4+ch]!+a*map[(y1*base.width+x1)*4+ch]!)*b
   // Keep authored pixel motifs in every mode; smoothly blend only the
   // microstructure in high-res modes. Retro is distinctly crisp.
   return scale<=2?hard*.30+filtered*.70:hard*.12+filtered*.88
  }
  // Different coherent, material-specific signals, rather than a universal noise wash.
  // Macro surface markings are present even in the lowest-resolution atlas.
  const k=(y*w+x)*4
  const grain= tile===1?Math.sin(u*5.0+Math.sin(v*.72)*1.8+Math.cos(v*.19)*1.6):
   tile===4?Math.sin(u*2.3+Math.sin(v*1.7))*Math.cos(v*2.0+Math.sin(u*.91)):
   tile===2?.62*Math.sin(u*6.28)*Math.sin(v*6.28)+.38*Math.cos(u*3.14):
   tile===5?Math.sin(u*3.3+Math.sin(v*1.69))*Math.sin(v*2.7-u*.8):
   tile===0||tile===7?Math.sin(u*.8+Math.sin(v*.31))*.45+Math.sin(v*17.5+u*.015)*.55:
   Math.sin(u*4.3+Math.sin(v*.9))*Math.sin(v*6.1+u*.16)
  const grain2=Math.sin(u*13.5+Math.sin(v*3.7)*2.3)*Math.cos(v*11.3+u*1.4)
  const fine=tile===1?.10:tile===4?.085:tile===2?.060:tile===5?.065:.034
  // Native detail has a second wavelength between the coarse motifs: no
  // nearest-upscaled checkerboard on clothing, leather or stone in Smooth.
  const micro=grain2*(tile===1?.036:tile===4?.042:tile===2?.028:.019)
  // Long, irregular wear marks and woven crossing threads at native detail scale.
  const scratch=(tile===0||tile===7)?Math.max(0,Math.sin(v*6.2+u*.12+Math.sin(u*.3))-.975)*18*Math.max(0,Math.sin(u*.8+v*.11)):0
  const stitch=tile===2?.023*Math.sin(u*8.4)*Math.sin(v*8.4+Math.sin(u*.9)):0
  const nx=(uv(base.normal,0)/127.5-1)+grain*(tile===1?.14:.07)-scratch*.09
  const ny=(uv(base.normal,1)/127.5-1)+Math.cos(v*6.1+u*.13)*.05
  const nz=Math.max(.1,uv(base.normal,2)/127.5-1),len=Math.hypot(nx,ny,nz)
  for(let c=0;c<3;c++){
   output.albedo[k+c]=byte(uv(base.albedo,c)/255+fine*grain+micro+stitch-scratch*.034)
   output.orm[k+c]=byte(uv(base.orm,c)/255+(c===1?grain*.035+scratch*.07:0))
  }
  output.normal[k]=byte(.5+.5*nx/len);output.normal[k+1]=byte(.5+.5*ny/len);output.normal[k+2]=byte(.5+.5*nz/len)
  output.albedo[k+3]=output.orm[k+3]=output.normal[k+3]=255
 }
 return output
}
type Atlas={albedo:RawTexture,orm:RawTexture,normal:RawTexture}
const maps=new WeakMap<Scene,{atlases:Map<number,Atlas>,mode:Mode,materials:Map<PBRMaterial,boolean>}>()
function registry(scene:Scene){
 let r=maps.get(scene)
 if(!r){r={mode:'Retro',materials:new Map(),atlases:new Map()};maps.set(scene,r)}
 return r
}
function atlas(scene:Scene,scale=2){
 const r=registry(scene),cached=r.atlases.get(scale);if(cached)return cached
 const p=scale===1?surfacePixels():detailedSurfacePixels(scale)
 const make=(data:Uint8Array,gamma:boolean,name:string)=>{
  const t=RawTexture.CreateRGBATexture(data,p.width,p.height,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
  t.gammaSpace=gamma;t.name=name;t.anisotropicFilteringLevel=8
  t.wrapU=Texture.CLAMP_ADDRESSMODE;t.wrapV=Texture.CLAMP_ADDRESSMODE;return t
 }
 const result={albedo:make(p.albedo,true,'Eldergrove '+scale+'x albedo'),orm:make(p.orm,false,'Eldergrove '+scale+'x ORM'),normal:make(p.normal,false,'Eldergrove '+scale+'x relief')}
 result.normal.level=scale===2?.40:scale===4?.57:.84;r.atlases.set(scale,result);return result
}
function applySurface(m:PBRMaterial,detail:boolean,mode:Mode,scene:Scene){
 const t=atlas(scene,graphicsProfiles[mode].atlasScale)
 m.albedoTexture=t.albedo;m.metallicTexture=t.orm
 // Normal relief is important for reading short armour, stone and wood edges; retain
 // it in Retro too. Low-cost/crowd material may intentionally opt out.
 m.bumpTexture=detail&&scene.getEngine().getCaps().standardDerivatives?t.normal:null
 const bias=lightBias.get(m)
 m.directIntensity=(mode==='Smooth'?1.40:1.36)*(bias?.direct??1);m.environmentIntensity=(mode==='Smooth'?.96:.89)*(bias?.environment??1);m.specularIntensity=(mode==='Smooth'?.78:.69)*(bias?.specular??1)
}
export function configureSurfaces(scene:Scene,mode:Mode){
 const r=registry(scene);r.mode=mode
 const t=atlas(scene,graphicsProfiles[mode].atlasScale)
 for(const tex of Object.values(t))tex.updateSamplingMode(mode==='Retro'?Texture.NEAREST_NEAREST_MIPLINEAR:Texture.TRILINEAR_SAMPLINGMODE)
 for(const [m,detail] of r.materials)applySurface(m,detail,mode,scene)
 const crowd=fast.get(scene);if(crowd)crowd.diffuseTexture=t.albedo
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
 const m=new PBRMaterial(name,scene),r=registry(scene)
 m.metallic=1;m.roughness=1;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true
 m.useMetallnessFromMetallicTextureBlue=true;m.useAmbientOcclusionFromMetallicTextureRed=true
 r.materials.set(m,normalDetail);m.onDisposeObservable.add(()=>r.materials.delete(m))
 applySurface(m,normalDetail,r.mode,scene)
 m.backFaceCulling=oneSided;m.twoSidedLighting=!oneSided
 return m
}
// Dense crowd LOD shares the *same* original colour maps, and derives a
// specular/gloss map from the ORM values. Only the shading model changes.
const fast=new WeakMap<Scene,StandardMaterial>()
export function fastCrowdSurface(scene:Scene){
 const prior=fast.get(scene);if(prior)return prior
 const t=atlas(scene,graphicsProfiles[registry(scene).mode].atlasScale),pixels=surfacePixels(),gloss=new Uint8Array(pixels.orm.length)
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

/** Preserve authored material lighting through mode switches (hero metal,
 * woodland and articulated bosses use the same atlas but different fill). */
const lightBias=new WeakMap<PBRMaterial,{direct:number,environment:number,specular:number}>()
export function surfaceLightBias(scene:Scene,m:PBRMaterial,direct:number,environment:number,specular=1){
 lightBias.set(m,{direct,environment,specular})
 const r=registry(scene);applySurface(m,r.materials.get(m)??true,r.mode,scene)
}
/** Chart an existing articulated model against stable material tiles. A vertex
 * is only split when adjacent triangles actually use different surface tiles;
 * normals/indices otherwise preserve the underlying approved sculpt. */
export function chartSculpt(p:number[],c:number[],indices:number[],normals:number[]){
 const positions:number[]=[],colors:number[]=[],uvs:number[]=[],outNormals:number[]=[],outIndices:number[]=[],mapped=new Map<string,number>()
 const colorAt=(i:number)=>[c[i*4]!,c[i*4+1]!,c[i*4+2]!]
 for(let t=0;t<indices.length;t+=3){
  const face=indices.slice(t,t+3),rgb=face.map(colorAt).reduce((a,b)=>a.map((v,j)=>v+b[j]!/3),[0,0,0]),[r,g,b]=rgb as [number,number,number]
  const tile:Surface=g>r*1.1&&g>b*1.12?'leaf':r>g*1.13&&g>b*1.065?'bark':r>.62&&g>.56&&b>.36?'organic':Math.max(r,g,b)-Math.min(r,g,b)<.15?'stone':'organic'
  for(const i of face){
   const key=i+':'+tile;let n=mapped.get(key)
   if(n===undefined){
    n=positions.length/3;const x=p[i*3]!,y=p[i*3+1]!,z=p[i*3+2]!
    positions.push(x,y,z);outNormals.push(...normals.slice(i*3,i*3+3))
    colors.push(...colorAt(i).map(linear),c[i*4+3]!);
    uvs.push(...atlasUV(tile,.5+.46*Math.tanh((x+.63*z)*.63),.5+.46*Math.tanh((y+z*.17)*.66)));mapped.set(key,n)
   }
   outIndices.push(n)
  }
 }
 return {positions,colors,uvs,normals:outNormals,indices:outIndices}
}
