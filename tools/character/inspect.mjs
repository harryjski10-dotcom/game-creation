import {build} from 'vite'
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import {basename,join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const r=await build({configFile:false,logLevel:'error',build:{write:false,lib:{entry:'tools/character/preview.js',name:'characterPreview',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}})
const js=(Array.isArray(r)?r[0]:r).output[0].code
const out=process.argv[2],browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
try{
 const page=await browser.newPage({viewport:{width:520,height:520}})
 const errors=[]
 await page.route('**/*',route=>route.abort())
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,180))})
 await page.setContent('<body style="margin:0"><canvas width="520" height="520"></canvas>')
 await page.addScriptTag({content:js})
 await page.waitForFunction(()=>typeof window.inspectGLB==='function')
 for(const file of process.argv.slice(3)){
   const base=basename(file,'.glb'),encoded=(await readFile(file)).toString('base64')
   for(const frame of [0,.25]){
     const result=await page.evaluate(([data,phase])=>window.inspectGLB(data,phase),[encoded,frame])
     assert.ok(result.stats.colors&&result.stats.joints&&result.stats.bones.length>=3&&result.stats.height>0)
     await writeFile(join(out,base+'-'+frame+'.png'),Buffer.from(result.png.split(',')[1],'base64'))
     console.log(base,frame,result.stats)
   }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
