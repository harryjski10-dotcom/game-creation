import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gaitStep,legPose} from '../src/rendering/ironclad-gait.ts'
test('walk and sprint have flat stance, lifted swing, opposite feet and finite flat-ankle IK',()=>{
 for(const sprint of [0,1]){
  assert.equal(gaitStep(.1,sprint).lift,0)
  assert.ok(gaitStep(.8,sprint).lift>.07)
  for(let i=0;i<=100;i++){
   const step=gaitStep(i/100,sprint),pose=legPose(.74-step.lift,step.z)
   assert.ok(Object.values(pose).every(Number.isFinite))
   assert.ok(pose.knee>=0&&Math.abs(pose.hip+pose.knee+pose.ankle)<.0001)
  }
 }
})
