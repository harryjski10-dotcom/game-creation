// Diagnostic source texels only; no WebGL screenshot or runtime asset duplication.
// Use the previous revision's local commit as the baseline.
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
import {stripTypeScriptTypes} from 'node:module'
import {writeFileSync} from 'node:fs'
const dir=process.argv[2],baseline=process.argv[3]
if(!dir||!baseline)throw Error('Usage: phase13-texels.mjs OUTPUT_DIRECTORY BASELINE_COMMIT')
const prior=(path)=>execFileSync('git',['show',baseline+':'+path],{encoding:'utf8'})
const source=(code)=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(code,{mode:'transform'})).toString('base64'))
const oldTerrain=await source(prior('src/rendering/terrain-art.ts'))
const oldSurfaceCode=prior('src/rendering/surfaces.ts')
const oldSurface=await source(oldSurfaceCode.slice(oldSurfaceCode.indexOf('export const surfaceTiles='),oldSurfaceCode.indexOf('type Atlas=')))
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const {terrainTexel}=await host.ssrLoadModule('/src/rendering/terrain-art.ts')
 const {surfacePixels,detailedSurfacePixels}=await host.ssrLoadModule('/src/rendering/surfaces.ts')
 const {grove,trail,channel}=await host.ssrLoadModule('/src/gameplay/eldergrove.ts')
 const world=grove(),w=160
 const terrain=(fn)=>{const data=new Uint8Array(w*w*4)
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){const x=-29+(i+.5)/8,z=-30+(j+.5)/8
   const col=fn(x,z,world.ground(x,z),trail(x,z),Math.abs(z-channel(x)))
   data.set([...col,255],(j*w+i)*4)
  }
  return data
 }
 for(const [name,p] of Object.entries({old:oldSurface.surfacePixels(),new:surfacePixels(),retro:detailedSurfacePixels(2),smooth:detailedSurfacePixels(4),realistic:detailedSurfacePixels(8)})){
  writeFileSync(dir+'/'+name+'.rgba',p.albedo)
  writeFileSync(dir+'/'+name+'.json',JSON.stringify({width:p.width,height:p.height}))
 }
 writeFileSync(dir+'/old-terrain.rgba',terrain(oldTerrain.terrainColour))
 writeFileSync(dir+'/new-terrain.rgba',terrain((x,z,h,t,r)=>terrainTexel(x,z,h,t,r,Math.abs(x+19)<4.2&&Math.abs(z+17)<2.85?1:0)))
}finally{await host.close()}
