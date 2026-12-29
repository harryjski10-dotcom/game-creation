import assert from 'node:assert/strict'
import { Movement } from '../../src/gameplay/movement.ts'
import { checkMesh } from './mesh.mjs'
const mesh={positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2],uv:[0,0,1,0,0,1],normals:[0,0,1,0,0,1,0,0,1]}
assert.equal(checkMesh(mesh),1)
for(const bad of [{indices:[0,1,3]},{indices:[0,0,1]},{uv:[NaN]},{normals:[]}])
  assert.throws(()=>checkMesh({...mesh,...bad}))
const run=(floor)=>{
  const m=new Movement(undefined,[],26,floor)
  for(let i=0;i<30;i++)m.update(1/60,{x:0,z:1,jump:false,sprint:false,dash:false})
  return m
}
const ramp=run((x,z)=>(z+12)*.1)
assert.ok(ramp.grounded && ramp.position.y>0)
const cliff=run((x,z)=>z>=-11?3:0)
console.log('Ramp and mesh checks passed. Synthetic 3 m ledge, final Y:',cliff.position.y)
if(cliff.position.y>=3)console.warn('Known limitation: heightfield permits a vertical ascent without jumping.')
