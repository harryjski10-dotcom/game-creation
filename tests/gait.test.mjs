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
import {kneeSlide,slideHeight,advanceGait} from '../src/rendering/ironclad-gait.ts'
test('knees contact the ground with shins trailing on scaled rigs, cadence stays bounded',()=>{
 const joint=()=>({rotation:{x:0,y:0,z:0}})
 for(const scale of [1,.78,.61])for(const side of [-1,1]){
  const leg=joint(),knee=joint(),ankle=joint()
  kneeSlide(leg,knee,ankle,side,1)
  const h=slideHeight(1,1,scale)-.424*scale*Math.cos(leg.rotation.x)
  assert.ok(h>.075&&h<.109)
  assert.ok(Math.sin(leg.rotation.x+knee.rotation.x)>.99)
  assert.ok(advanceGait(0,.45,1/60,1,scale)<.065)
 }
})
