import {preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=resolve(process.argv[2]??'/tmp/ash-combat')
await mkdir(out,{recursive:true})
const errors=[],report={errors,captures:[]}
let server,browser
try {
 server=await preview({configFile:false,base:'./',publicDir:false,logLevel:'error',build:{outDir:resolve('dist')},preview:{host:'127.0.0.1',port:0,open:false}})
 const url='http://127.0.0.1:'+server.httpServer.address().port
 browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
 report.browser=browser.version()
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
 await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await page.goto(url+'/')
 await page.locator('#status').filter({hasText:'Ironclad'}).waitFor()
 const capture=async(name)=>{await page.screenshot({path:join(out,name+'.png')});report.captures.push(name)}
 const wait=async(predicate)=>page.waitForFunction(predicate,null,{timeout:120000})
 const num=async selector=>Number(await page.locator(selector).textContent())
 await page.locator('#game-canvas').click({position:{x:400,y:300}});await page.keyboard.down('f')
 await page.waitForTimeout(1400);await page.keyboard.up('f');await capture('practice')
 await page.locator('#start-run').click()
 await wait(()=>Number(document.querySelector('#swarm-status').textContent)>=15)
 report.initial=await num('#swarm-status')
 await capture('ordinary')
 await wait(()=>+document.querySelector('#kills').textContent>0)
 report.ordinaryKills=await num('#kills')
 await capture('blade')
 await page.keyboard.press('q')
 await wait(()=>document.querySelector('#shield-state').textContent.endsWith('s'))
 await capture('shield')
 // Exercise movement, trailing camera, and reset before full-density testing.
 await page.keyboard.press('c');await page.keyboard.down('w');await page.waitForTimeout(1300);await page.keyboard.up('w')
 await page.keyboard.press('e');await capture('close')
 await page.keyboard.press('r')
 await wait(()=>document.querySelector('#swarm-status').textContent==='Off'&&document.querySelector('#health').value===160)
 await page.keyboard.press('j')
 await wait(()=>+document.querySelector('#swarm-status').textContent===200)
 report.fullHorde=await num('#swarm-status')
 await capture('horde')
 await wait(()=>document.querySelector('#player-locator').hidden===false||+document.querySelector('#kills').textContent>0)
 await page.keyboard.press('q')
 await wait(()=>document.querySelector('#shield-state').textContent.endsWith('s'))
 await capture('horde-shield')
 const samples=await page.evaluate(async()=>{const t=[];let last=performance.now();for(let i=0;i<18;i++){await new Promise(requestAnimationFrame);const now=performance.now();t.push(now-last);last=now}return t})
 const sorted=samples.sort((a,b)=>a-b)
 report.frameMs={median:+sorted[9].toFixed(1),p95:+sorted[17].toFixed(1),samples:18}
 await wait(()=>document.querySelector('#health').value<160)
 report.hordeHP=await page.locator('#health').evaluate(e=>e.value)
 report.hordeKills=await num('#kills')
 await capture('horde-combat')
 // Deliberately do not move to validate the defeat screen and restart.
 await wait(()=>!document.querySelector('#defeat').hidden)
 await capture('defeat')
 await page.locator('#retry-run').click()
 await wait(()=>document.querySelector('#defeat').hidden&&document.querySelector('#health').value===160)
 await page.keyboard.press('r');await wait(()=>document.querySelector('#swarm-status').textContent==='Off')
 await capture('reset')
 assert.deepEqual(errors,[]);assert.equal(await page.locator('#error').isHidden(),true);report.result='PASS'
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser?.close();await server?.close()}
