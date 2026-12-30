import {preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=resolve(process.argv[2]??'/tmp/ash-boss')
await mkdir(out,{recursive:true})
let browser,server;const report={errors:[],captures:[]}
try{
 server=await preview({configFile:false,base:'./',publicDir:false,logLevel:'error',build:{outDir:resolve('dist')},preview:{host:'127.0.0.1',port:0,open:false}})
 const url='http://127.0.0.1:'+server.httpServer.address().port
 browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
 await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
 await page.goto(url+'/?test=bosses#bosses')
 await page.locator('#boss-workshop').waitFor({timeout:60000})
 await page.locator('#boss-invincible').check();await page.locator('#boss-ai').uncheck()
 await page.locator('#spawn-mini').click()
 await page.waitForFunction(()=>document.querySelector('#boss-health small').textContent.includes('idle'),null,{timeout:90000})
 const shot=async(name)=>{await page.screenshot({path:join(out,name+'.png')});report.captures.push(name)}
 await shot('sentinel')
 await page.locator('#boss-phase').selectOption('2');await page.locator('#force-phase').click()
 await page.waitForFunction(()=>document.querySelector('#boss-health small').textContent.includes('Phase 2')&&document.querySelector('#boss-health small').textContent.includes('idle'),null,{timeout:90000})
 await shot('sentinel-phase2')
 await page.locator('#visit-gate').click();await page.locator('#unlock-gate').click()
 await page.waitForFunction(()=>document.querySelector('#place').textContent.includes('Walk north'),null,{timeout:90000})
 await page.keyboard.down('w')
 await page.waitForFunction(()=>document.querySelector('#boss-health strong').textContent.includes('Ancient Forest Beast'),null,{timeout:90000})
 await page.keyboard.up('w')
 await page.waitForFunction(()=>document.querySelector('#boss-health small').textContent.includes('idle'),null,{timeout:90000})
 await shot('beast')
 await page.locator('#boss-phase').selectOption('3');await page.locator('#force-phase').click()
 await page.waitForFunction(()=>document.querySelector('#boss-health small').textContent.includes('Phase 3')&&document.querySelector('#boss-health small').textContent.includes('idle'),null,{timeout:90000})
 await shot('beast-phase3')
 assert.equal(await page.locator('#error').isHidden(),true)
 assert.deepEqual(report.errors,[])
 report.result='PASS'
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser?.close();await server?.close()}
