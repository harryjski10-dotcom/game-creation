// Isolated browser because xatlas-web 0.1.0 is a legacy web-only WASM build.
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {dirname,join} from 'node:path'
const require=createRequire(import.meta.url),{chromium}=require('playwright'),js=require.resolve('xatlas-web')
const wasm=await readFile(join(dirname(js),'xatlas-web.wasm'))
const data=JSON.parse(await readFile(process.argv[2],'utf8'))[0].parts.find(p=>p.name==='body')
const browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
try{
 const page=await browser.newPage()
 await page.route('**/*',r=>r.abort())
 await page.addScriptTag({path:js})
 const result=await page.evaluate(({raw,p,indices})=>new Promise((resolve,reject)=>{
  const f=indices.filter((_,i)=>{const j=i-i%3,a=indices[j],b=indices[j+1],c=indices[j+2];const u=[0,1,2].map(k=>p[3*b+k]-p[3*a+k]),v=[0,1,2].map(k=>p[3*c+k]-p[3*a+k]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8})
  // The published U16 wrapper uses a typed heap for the input.
  const init=window.xatlas||window.Module
  if(typeof init!=='function'){reject(Error('xatlas factory missing'));return}
  let m; m=init({wasmBinary:Uint8Array.from(atob(raw),c=>c.charCodeAt(0)),onRuntimeInitialized(){
   try{
    m.createAtlas()
    const buf=m.createMesh(p.length/3,f.length,false,false)
    m.HEAPF32.set(p,buf.positionOffset/4);m.HEAPU16.set(f,buf.indexOffset/2)
    if(m.addMesh()!==0)throw Error('mesh rejected')
    m.generateAtlas()
    const info=m.getMeshData(0),uv=Array.from(m.HEAPF32.slice(info.uvOffset/4,info.uvOffset/4+info.newVertexCount*2))
    const remap=Array.from(m.HEAPU32.slice(info.originalIndexOffset/4,info.originalIndexOffset/4+info.newVertexCount))
    resolve({vertices:info.newVertexCount,indices:info.newIndexCount,expected:f.length,valid:uv.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&remap.every(i=>i<p.length/3)})
    m.destroyAtlas()
   }catch(e){reject(e)}
  }})
 }),{raw:wasm.toString('base64'),p:data.p,indices:data.indices})
 assert.ok(result.valid&&result.vertices>0&&result.indices===result.expected,JSON.stringify(result))
 console.log(result)
}finally{await browser.close()}
