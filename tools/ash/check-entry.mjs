// Production entry smoke test: lightweight lab route, no WebGL/browser install.
// Minimal DOM stubs deliberately fail any attempt to preload the game renderer on the portal.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
const html=await readFile('dist/index.html','utf8')
const entry=html.match(/<script type="module"[^>]*src="\.\/([^"]+)"/)?.[1]
assert.ok(entry,'production JavaScript entry not found')
const data=await readFile(resolve('dist',entry))
assert.ok(data.length<50_000,'navigation entry eagerly includes engine code')
assert.ok(!html.includes('rel="modulepreload"'),'HTML should not preload the renderer on the lab portal')
const cssPaths=[...html.matchAll(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"/g)].map(m=>m[1])
const styles=(await Promise.all(cssPaths.map(f=>readFile(resolve('dist',f),'utf8')))).join('\n')
assert.match(styles,/\.dev-shell/,'lab styling must be in initial CSS')
assert.match(styles,/\.dev-hub/)
assert.match(styles,/@font-face/,'local font declarations must be available without renderer')
function setup(search){
 const app={className:'',innerHTML:''},status={textContent:''},error={hidden:true},detail={textContent:''}
 const elements=new Map([['#app',app],['#status',status],['#error',error],['#error-detail',detail]])
 globalThis.location={search}
 globalThis.document={
  createElement(name){assert.equal(name,'link');return {relList:{supports:()=>true}}},
  querySelector(selector){return elements.get(selector)??null},
  head:{appendChild(){throw Error('unexpected renderer preload')}}
 }
 return {app,status,error,detail}
}
const url=pathToFileURL(resolve('dist',entry)).href
const lab=setup('?test=dev')
await import(url+'?lab')
assert.equal(lab.app.className,'dev-hub')
for(const route of ['visual','hud','bosses','abilities','exploration','movement','chests','combat','progression'])
 assert.ok(lab.app.innerHTML.includes('?test='+route),route+' missing')
assert.equal(lab.error.hidden,true)
const missingCanvas=setup('')
await import(url+'?missing-canvas')
assert.equal(missingCanvas.error.hidden,false)
assert.match(missingCanvas.detail.textContent,/Game canvas was not found/)
console.log(JSON.stringify({entryBytes:data.length,gzipBytes:gzipSync(data).length,initialCssBytes:Buffer.byteLength(styles),labRoutes:9,missingCanvasError:'PASS',rendererPreloadOnLab:'none'}))
