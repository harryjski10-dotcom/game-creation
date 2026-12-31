// Production browser check for character selection, lab switching and save isolation.
import {preview} from 'vite'
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const out=resolve(process.argv[2]??'/tmp/ash15-visual');await mkdir(out,{recursive:true})
let server,browser
const report={errors:[],captures:[]}
try{
 server=await preview({configFile:false,base:'./',publicDir:false,logLevel:'error',build:{outDir:resolve('dist')},preview:{host:'127.0.0.1',port:0,open:false}})
 const url='http://127.0.0.1:'+server.httpServer.address().port
 browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
 page.on('pageerror',e=>report.errors.push(e.message))
 await page.goto(url+'/?test=visual',{timeout:60000})
 const panel=page.locator('#visual-workshop');await panel.waitFor({timeout:60000})
 const capture=async name=>{await page.screenshot({path:join(out,name+'.png'),timeout:60000});report.captures.push(name)}
 for(const id of ['Ironclad','Embermage','Thornwalker','Rift Rider','Runegolem','Gravecaller','Bloodforged','Scrapling','Rootkeeper','Runesmith','Windstrider','Frostweaver']){
  await panel.locator('[data-character]').selectOption(id)
  await panel.locator('[data-camera]').selectOption('Close')
  await panel.locator('[data-graphics]').selectOption('Smooth')
  await capture(id+'-smooth')
  await panel.locator('[data-graphics]').selectOption('Retro')
  await capture(id+'-retro')
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('ashwrought.v2.ironclad')),null)
 await page.goto(url+'/?menu=characters',{timeout:60000})
 const menu=page.locator('#title-screen');await menu.waitFor({timeout:60000})
 assert.equal(await menu.locator('[data-form=Embermage]').isEnabled(),true)
 assert.equal(await menu.locator('[data-form=Thornwalker]').isEnabled(),false)
 await menu.locator('[data-form=Embermage]').click()
 assert.match(await menu.locator('.character-info').innerText(),/Flame staff/)
 await capture('Embermage-menu')
 assert.deepEqual(report.errors,[]);report.result='PASS'
}finally{await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser?.close();await server?.close()}
