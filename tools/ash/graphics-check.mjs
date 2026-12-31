// Current production Visual Comparison Lab (not the legacy H/J menu route).
import {preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=resolve(process.argv[2]??'/tmp/ash-graphics')
await mkdir(out,{recursive:true})
const errors=[],report={errors,captures:[]}
let server,browser
try{
  server=await preview({configFile:false,base:'./',publicDir:false,logLevel:'error',
    build:{outDir:resolve('dist')},preview:{host:'127.0.0.1',port:0,open:false}})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
  report.browser=browser.version()
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
  await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(url+'/?test=visual')
  const panel=page.locator('#visual-workshop')
  await panel.waitFor({timeout:60000})
  const capture=async name=>{
    await page.evaluate(async()=>{for(let i=0;i<8;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:join(out,name+'.png')})
    report.captures.push(name)
  }
  const graphics=panel.locator('[data-graphics]'),camera=panel.locator('[data-camera]')
  for(const mode of ['Retro','Smooth','Realistic']){
    await graphics.selectOption(mode)
    assert.equal(await page.locator('#graphics').inputValue(),mode)
    for(const view of ['Normal','Close','Tactical']){
      await camera.selectOption(view)
      await panel.locator('[data-reset]').click()
      await capture(mode.toLowerCase()+'-'+view.toLowerCase())
    }
  }
  await graphics.selectOption('Retro')
  await camera.selectOption('Tactical')
  await panel.locator('[data-horde]').click()
  await page.waitForFunction(()=>+document.querySelector('#swarm-status').textContent===200,null,{timeout:90000})
  report.horde=Number(await page.locator('#swarm-status').textContent())
  await capture('horde')
  await camera.selectOption('Close')
  await capture('horde-close')
  await page.keyboard.down('a')
  try{await capture('horde-moving')}finally{await page.keyboard.up('a')}
  await panel.locator('[data-reset]').click()
  await page.waitForFunction(()=>document.querySelector('#swarm-status').textContent==='Off',null,{timeout:90000})
  await capture('reset')
  assert.equal(await page.locator('#error').isHidden(),true)
  assert.deepEqual(errors,[])
  report.result='PASS'
}finally{
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report,null,2))
  await browser?.close();await server?.close()
}
