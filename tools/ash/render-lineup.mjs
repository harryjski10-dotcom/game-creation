import {build} from 'vite'
import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const r=await build({configFile:false,logLevel:'error',build:{write:false,lib:{entry:'tools/ash/lineup.js',name:'aerial',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}})
const js=(Array.isArray(r)?r[0]:r).output[0].code
const browser=await chromium.launch({executablePath:process.env.ASH_CHROMIUM})
try{
 const page=await browser.newPage({viewport:{width:2400,height:1770}})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,100))})
 await page.setContent('<body style="margin:0"><canvas width="2400" height="1770"></canvas>')
 await page.addScriptTag({content:js})
 await page.waitForFunction(()=>window.done,null,{timeout:100000})
 const data=await page.evaluate(()=>document.querySelector('canvas').toDataURL())
 await writeFile('Eldergrove-enemies.png',Buffer.from(data.split(',')[1],'base64'))
 if(process.env.ASH_FRAMES)for(let i=0;i<75;i++){
   const frame=await page.evaluate(n=>window.motionFrame(n),i)
   await writeFile(process.env.ASH_FRAMES+"/"+i+".jpg",Buffer.from(frame.split(",")[1],"base64"))
 }
}finally{await browser.close()}
