import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const {groundImpact}=await host.ssrLoadModule('/src/rendering/ground-impact.ts')
test('ground impacts follow sloped terrain, build branching cracks and bounded 3D debris with soft dust',()=>{
 const floor=(x,z)=>.14*x-.08*z
 const e={kind:'slam',x:2,y:floor(2,1),z:1,radius:4,life:.5,total:1,yaw:.7,amount:2}
 const sample=(t,reduced=false,cone=false)=>{const parts=[];groundImpact({...e,life:1-t},floor,(...q)=>parts.push(q),reduced,cone);return parts}
 const early=sample(.08),peak=sample(.44),late=sample(.95)
 assert.ok(peak.length>early.length&&peak.length<300)
 assert.ok(peak.every(q=>q.slice(0,4).flat().every(Number.isFinite)))
 assert.ok(peak.some(q=>q.slice(0,4).some(([x,y,z])=>y-floor(x,z)>.5)))
 assert.ok(peak.some(q=>q[5]?.some(c=>c[3]===0)))
 assert.ok(late.every(q=>q[4][3]<=.16))
 const reduced=sample(.44,true);assert.ok(reduced.length<peak.length&&reduced.length>0)
 assert.ok(reduced.every(q=>q.slice(0,4).every(([x,y,z])=>y-floor(x,z)<.1)))
 const cone=sample(.44,true,true)
 assert.ok(cone.every(q=>q.slice(0,4).every(([x,y,z])=>Math.hypot(x-e.x,z-e.z)<.2||((x-e.x)*Math.sin(e.yaw)+(z-e.z)*Math.cos(e.yaw))/Math.hypot(x-e.x,z-e.z)>.18)))
})
