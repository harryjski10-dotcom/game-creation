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
  await page.goto(url+'/')
  await page.locator('#status').filter({hasNotText:'Initialising'}).waitFor()
  assert.equal(await page.locator('#error').isHidden(),true)
  const capture=async name=>{
    await page.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:join(out,name+'.png')})
    report.captures.push(name)
  }
  await capture('main')
  await page.keyboard.press('c');await capture('close')
  await page.keyboard.press('c')
  const select=page.locator('#graphics')
  for(const mode of ['Retro','Smooth','Classic']){
    await select.selectOption(mode)
    assert.equal(await select.inputValue(),mode)
    await capture(mode.toLowerCase())
  }
  await select.blur()
  await page.keyboard.press('h')
  await page.waitForFunction(()=>+document.querySelector('#swarm-status').textContent>=15,null,{timeout:90000})
  await capture('swarm')
  report.swarm=Number(await page.locator('#swarm-status').textContent())
  await page.keyboard.press('h')
  await page.locator('#swarm-status').filter({hasText:'Off'}).waitFor()
  await page.keyboard.press('j')
  await page.waitForFunction(()=>+document.querySelector('#swarm-status').textContent===200,null,{timeout:90000})
  await capture('horde')
  report.horde=Number(await page.locator('#swarm-status').textContent())
  await page.keyboard.press('c');await capture('horde-close')
  await page.keyboard.down('a');await capture('horde-moving');await page.keyboard.up('a')
  await page.emulateMedia({reducedMotion:'reduce'});await capture('reduced')
  await page.keyboard.press('h');await page.locator('#swarm-status').filter({hasText:'Off'}).waitFor()
  await page.keyboard.press('r');await capture('reset')
  assert.equal(await page.locator('#error').isHidden(),true)
  assert.deepEqual(errors,[])
  report.result='PASS'
}finally{
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report,null,2))
  await browser?.close();await server?.close()
}
