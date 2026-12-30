import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modeFrom,renderSize,graphicsProfiles} from '../src/rendering/graphics.ts'
test('legacy Classic migrates to clearer Retro; graphics preferences are safe',()=>{
 for(const value of [null,'','unknown','Classic','Retro'])assert.equal(modeFrom(value),'Retro')
 for(const mode of ['Smooth','Realistic'])assert.equal(modeFrom(mode),mode)
 assert.ok(graphicsProfiles.Realistic.atlasScale>graphicsProfiles.Smooth.atlasScale)
 assert.ok(graphicsProfiles.Realistic.shadowSize>graphicsProfiles.Smooth.shadowSize)
})
test('Retro retains controlled pixelation; Smooth and Realistic are native',()=>{
 assert.deepEqual(renderSize(1600,1000,'Retro'),{width:1152,height:720})
 for(const mode of ['Smooth','Realistic'])assert.deepEqual(renderSize(960,640,mode),{width:960,height:640})
 assert.deepEqual(renderSize(300,150,'Retro'),{width:300,height:150})
 assert.deepEqual(renderSize(0,0,'Retro'),{width:1,height:1})
})
