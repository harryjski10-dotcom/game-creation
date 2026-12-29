import {build,preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {checkMesh} from './mesh.mjs'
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
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await page.goto(url+'/tools/ash/lab.html')
  await page.waitForFunction(()=>!!window.study,null,{timeout:45000})
  const data=await page.evaluate(()=>window.study.data)
  report.runeTriangles=checkMesh(data)
  await writeFile(join(out,'seal.json'),JSON.stringify(data))
  const shot=async name=>page.screenshot({path:join(out,name+'.png')})
  const pose=async tick=>page.evaluate(t=>window.study.pose(t),tick)
  const idle=await pose(0),a=await shot('idle')
  const jump=await pose(22),b=await shot('jump')
  assert.ok(idle.grounded && jump.height>0 && !jump.grounded)
  assert.ok((await pose(82)).grounded)
  await shot('land')
  await pose(0)
  const replay=await shot('repeat')
  const diff=async (first,second)=>page.evaluate(async pair=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    const pixels=await Promise.all(pair.map(async raw=>{
      const im=new Image();im.src='data:image/png;base64,'+raw;await im.decode()
      if(im.width!==960||im.height!==540)throw Error('Expected 960x540')
      canvas.width=im.width;canvas.height=im.height;ctx.drawImage(im,0,0)
      return ctx.getImageData(0,0,960,540).data
    }))
    let count=0
    for(let i=0;i<pixels[0].length;i+=4)
      if([0,1,2].some(c=>Math.abs(pixels[0][i+c]-pixels[1][i+c])>12))count++
    return count
  },[first,second].map(x=>x.toString('base64')))
  report.idle=idle;report.jump=jump
  report.motionPixels=await diff(a,b);report.repeatPixels=await diff(a,replay)
  assert.ok(report.motionPixels>1000 && report.repeatPixels<520,JSON.stringify(report))
  if(process.env.ASH_BASELINE)report.changedPixels=await diff(a,await readFile(process.env.ASH_BASELINE))
  if(!process.argv.includes('--lab-only')){
    await page.goto(url+'/')
    const wait=label=>page.locator('#place').filter({hasText:label}).waitFor({timeout:75000})
    await wait('South Bank')
    report.timing=await page.evaluate(async()=>{
      const d=[],frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      for(let i=0;i<6;i++)await frame()
      let t=await frame()
      for(let i=0;i<40;i++){const now=await frame();d.push(now-t);t=now}
      d.sort((a,b)=>a-b)
      return {samples:d.length,medianMs:d[19],p95Ms:d[37],mode:document.querySelector('#graphics').value}
    })
    await shot('bank')
    for(const [key,label,name] of [['g','North Gate','sealed'],['g','amber','entrance'],
      ['w','Hollow King','arena'],['g','turquoise','exit'],['w','complete','complete'],['r','South Bank','reset']]){
      if(key==='w')await page.keyboard.down(key);else await page.keyboard.press(key)
      try{await wait(label)}finally{if(key==='w')await page.keyboard.up(key)}
      await shot(name);report.frames.push(name)
    }
  }
  assert.deepEqual(errors,[])
  console.log(report)
} catch(e){console.error(errors);throw e}
finally{
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2))
  await browser?.close()
  await server?.close()
  await rm(tmp,{recursive:true,force:true})
}
