import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modeFrom,renderSize} from '../src/rendering/graphics.ts';
test('Classic is the default and invalid preferences recover safely',()=>{
 for(const value of [null,'','unknown','Classic']) assert.equal(modeFrom(value),'Classic');
 for(const mode of ['Retro','Smooth']) assert.equal(modeFrom(mode),mode);
});
test('graphics limits preserve viewport shape without upscaling small buffers',()=>{
 assert.deepEqual(renderSize(960,640,'Classic'),{width:480,height:320});
 assert.deepEqual(renderSize(960,640,'Retro'),{width:300,height:200});
 assert.deepEqual(renderSize(960,640,'Smooth'),{width:960,height:640});
 assert.deepEqual(renderSize(300,150,'Classic'),{width:300,height:150});
 assert.deepEqual(renderSize(0,0,'Retro'),{width:1,height:1});
});
