import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Progression,rewards} from '../src/gameplay/progression.ts'
import {masteryCounter} from '../src/gameplay/mastery.ts'
const here={x:0,y:0,z:0},open=()=>true
test('pickups obey distance, elevation and cover, then credit both tracks once',()=>{
 const p=new Progression()
 p.drop('Barkbound',4,0,0)
 p.collect(here,open);assert.equal(p.mastery,0)
 p.ranks.reach++;p.collect(here,()=>false);p.collect({...here,y:3},open)
 assert.equal(p.coins,0)
 p.collect(here,open);p.collect(here,open)
 assert.deepEqual([p.xp,p.mastery,p.coins],[15,15,2])
})
test('multi-level awards keep remainder, offer three unique ranks, reset only temporary values',()=>{
 const p=new Progression(()=>0)
 for(let n=0;n<5;n++)p.drop('Sporekeeper',0,0,0)
 p.collect(here,open)
 assert.equal(new Set(p.choices).size,3);assert.equal(p.choose(3),undefined)
 assert.equal(p.choose(0),'power');assert.ok(p.paused);p.choose(0)
 assert.deepEqual([p.level,p.xp,p.masteryLevel,p.ranks.power,p.paused],[3,35,2,2,false])
 p.reset();assert.deepEqual([p.level,p.mastery,p.coins,p.ranks.power],[1,100,0,0])
})
test('dense drops merge without losing currency or XP, Insight affects both tracks',()=>{
 const p=new Progression();p.ranks.wisdom=1
 for(let n=0;n<50;n++)for(const kind of Object.keys(rewards))p.drop(kind,0,0,0)
 assert.equal(p.drops.length,256)
 p.collect(here,open)
 assert.deepEqual([p.coins,p.mastery,p.earned],[550,5700,5700])
})
test('mastery survives reload, rejects invalid saves and warns on storage denial',()=>{
 const s=new Map(),store=()=>({getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)})
 const a=masteryCounter(store);a.add(35);assert.equal(masteryCounter(store).value,35)
 s.set([...s.keys()][0],'broken');const b=masteryCounter(store);b.add(10)
 assert.ok(b.failed);assert.equal([...s.values()][0],'broken')
 const c=masteryCounter(()=>{throw Error()});c.add(10);assert.ok(c.failed);assert.equal(c.value,10)
})
