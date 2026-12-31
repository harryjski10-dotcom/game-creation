import type {Scene} from '@babylonjs/core/scene'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateGround} from '@babylonjs/core/Meshes/Builders/groundBuilder'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {bank,course} from '../gameplay/movement-lab'
import {craftedSurface,atlasUV} from './surfaces'
export function drawCourse(scene:Scene){
 const pieces:{b:typeof course[number],m:ReturnType<typeof CreateBox>}[]=[]
 const rock=craftedSurface(scene,'Practice masonry',true,true),trim=craftedSurface(scene,'Practice brass',true,true)
 rock.albedoColor=Color3.FromHexString('#909297').toLinearSpace()
 trim.albedoColor=Color3.FromHexString('#eeb65a').toLinearSpace()
 trim.emissiveColor=new Color3(.23,.12,.02)
 for(const b of course)for(const cap of [false,true]){
  const m=CreateBox('Practice block',{width:b.width+(cap?.03:0),depth:b.depth+(cap?.03:0),height:cap?.09:b.height},scene)
  pieces.push({b,m});m.position.set(b.x,cap?b.height-.045:b.height/2,b.z);m.material=cap?trim:rock
  const uv=m.getVerticesData('uv')!
  for(let i=0;i<uv.length;i+=2){const v=atlasUV(cap?'brass':'stone',uv[i]!,uv[i+1]!);uv[i]=v[0];uv[i+1]=v[1]}
  m.setVerticesData('uv',uv)
 }
 const ramp=CreateGround('Downhill practice',{width:8,height:12,subdivisions:48,updatable:true},scene)
 ramp.position.set(40,.015,-63);ramp.material=rock
 const p=ramp.getVerticesData('position')!,uv=ramp.getVerticesData('uv')!
 for(let i=0;i<p.length;i+=3){
  p[i+1]=bank(p[i]!+40,p[i+2]!-63)
  const j=i/3*2,v=atlasUV('stone',uv[j]!,uv[j+1]!);uv[j]=v[0];uv[j+1]=v[1]
 }
 ramp.updateVerticesData('position',p,true);ramp.updateVerticesData('uv',uv);ramp.createNormals(true)
 return pieces
}
