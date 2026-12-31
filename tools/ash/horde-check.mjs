import {build,preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=await mkdtemp(join(tmpdir(),'ash-horde-')),prefix=process.argv[2]??'/tmp/horde'
let server,browser
try{
 const config={configFile:false,base:'./',publicDir:false,logLevel:'error',build:{outDir:join(out,'site'),target:'es2022',rollupOptions:{input:resolve('tools/ash/horde.html')}}}
 await build(config)
 server=await preview({...config,preview:{host:'127.0.0.1',port:0,open:false}})
 const url='http://127.0.0.1:'+server.httpServer.address().port
 browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
 await page.goto(url+'/tools/ash/horde.html')
 await page.waitForFunction(()=>typeof window.benchmark==='function')
 const result=await page.evaluate(()=>window.benchmark())
 result.browser=browser.version();result.errors=errors
 await page.screenshot({path:prefix+'.png'})
 await page.evaluate(()=>window.advanceCrowd())
 await page.screenshot({path:prefix+'-moving.png'})
 await writeFile(prefix+'.json',JSON.stringify(result,null,2))
 console.log(JSON.stringify(result))
 assert.equal(result.actors,200);assert.ok(result.onScreen>=40);if(result.submitted!==null)assert.ok(result.submitted>=result.onScreen&&result.submitted<=200);assert.deepEqual(errors,[])
}finally{await browser?.close();await server?.close();await rm(out,{recursive:true,force:true})}
