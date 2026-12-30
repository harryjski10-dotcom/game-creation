import {build,preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=await mkdtemp(join(tmpdir(),'ash-review-'))
console.log('Evidence:',out)
const tmp=join(out,'site')
const errors=[], report={frames:[],errors}
let server,browser
try{
  const config={configFile:false,base:'./',publicDir:false,logLevel:'error',
    build:{outDir:tmp,target:'es2022',rollupOptions:{input:[resolve('tools/ash/lab.html'),resolve('index.html')]}}}
  await build(config)
  server=await preview({...config,preview:{host:'127.0.0.1',port:0,open:false}})
  const url='http://127.0.0.1:'+server.httpServer.address().port
  browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
  report.browser=browser.version()
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
  await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort())
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(url+'/')
  await page.locator('#place').filter({hasText:'South Bank'}).waitFor()
  const capture=async name=>{
    await page.evaluate(async()=>{for(let i=0;i<9;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:'/tmp/'+process.argv[2]+name+'.png'})
  }
  await capture('main')
  await page.keyboard.press('h')
  await page.waitForFunction(()=>+document.querySelector('#swarm-status').textContent>=15,null,{timeout:90000})
  await capture('swarm')
  const count=await page.locator('#swarm-status').textContent()
  await page.keyboard.press('c');await capture('swarm-close')
  await page.keyboard.down('a');await capture('swarm-side');await page.keyboard.up('a')
  await page.keyboard.press('h')
  await page.locator('#swarm-status').filter({hasText:'Off'}).waitFor()
  await page.keyboard.press('j')
  await page.waitForFunction(()=>+document.querySelector('#swarm-status').textContent===200,null,{timeout:90000})
  await capture('horde')
  await page.keyboard.press('c');await capture('horde-close')
  await page.keyboard.press('h');await page.locator('#swarm-status').filter({hasText:'Off'}).waitFor()
  await page.keyboard.press('r');await capture('swarm-reset')
  console.log('Swarm count',count)
  assert.deepEqual(errors,[])
}finally{await browser?.close();await server?.close();await rm(out,{recursive:true,force:true})}
