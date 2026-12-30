import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Progression,rewards,campaignBlessingInterval} from '../src/gameplay/progression.ts'
import {masteryCounter} from '../src/gameplay/mastery.ts'
const here={x:0,y:0,z:0},open=()=>true
test('pickups obey distance, elevation and cover, then credit both tracks once',()=>{
 const p=new Progression()
 p.drop('Barkbound',7,0,0)
 p.collect(here,open);assert.equal(p.mastery,0)
 p.ranks.reach++;p.collect(here,()=>false);p.collect({...here,y:3},open)
 assert.equal(p.coins,0)
 p.collect(here,open);p.collect(here,open)
 assert.deepEqual([p.xp,p.mastery,p.coins],[15,15,2])
})
test('same XP thresholds with uninterrupted play until levels 5, 10 and 15',()=>{
 const p=new Progression(()=>0)
 const milestones=[]
 for(let level=1;level<16;level++){
  assert.equal(p.target,25+15*(level-1))
  const xp=p.target
  for(let n=0;n<xp/5;n++)p.drop('Hollowling',0,0,0)
  p.collect(here,open)
  assert.equal(p.level,level+1);assert.equal(p.xp,0)
  if(p.paused){
   milestones.push(p.level)
   assert.equal(new Set(p.choices).size,3);assert.equal(p.choose(3),undefined)
   assert.equal(p.choose(0),'power');assert.ok(!p.paused)
  }
 }
 assert.deepEqual(milestones,[5,10,15])
 assert.deepEqual([p.earned,p.mastery,p.coins,p.ranks.power],[1950,1950,390,3])
 p.reset();assert.deepEqual([p.level,p.mastery,p.coins,p.ranks.power],[1,1950,0,0])
})
test('a single 800 XP haul retains every crossed milestone and the remainder',()=>{
 const p=new Progression(()=>0)
 for(let n=0;n<40;n++)p.drop('Sporekeeper',0,0,0)
 p.collect(here,open);assert.equal(p.level,5);assert.ok(p.paused)
 p.choose(0);assert.equal(p.level,10);assert.ok(p.paused)
 p.choose(0);assert.deepEqual([p.level,p.xp,p.mastery,p.coins,p.paused],[10,35,800,80,false])
})
test('dense drops merge without losing currency or XP, Insight boosts only run XP',()=>{
 const p=new Progression();p.ranks.wisdom=1
 for(let n=0;n<50;n++)for(const kind of Object.keys(rewards))p.drop(kind,0,0,0)
 assert.equal(p.drops.length,256)
 p.collect(here,open)
 assert.deepEqual([p.coins,p.mastery,p.earned],[550,4750,5700])
})
test('mastery survives reload, rejects invalid saves and warns on storage denial',()=>{
 const s=new Map(),store=()=>({getItem:k=>s.get(k),setItem:(k,v)=>s.set(k,v)})
 const a=masteryCounter(store);a.add(35);assert.equal(masteryCounter(store).value,35)
 s.set([...s.keys()][0],'broken');const b=masteryCounter(store);b.add(10)
 assert.ok(b.failed);assert.equal([...s.values()][0],'broken')
 const c=masteryCounter(()=>{throw Error()});c.add(10);assert.ok(c.failed);assert.equal(c.value,10)
})

test('coin balance accepts valid future purchases and rejects overspending and invalid prices',()=>{
 const p=new Progression()
 p.drop('Barkbound',0,0,0);p.collect(here,open)
 for(const invalid of [-1,NaN,Infinity,1.5,3])assert.ok(!p.spendCoins(invalid))
 assert.equal(p.coins,2);assert.ok(p.spendCoins(1));assert.equal(p.coins,1)
 p.reset();assert.equal(p.coins,0)
})

test('campaign run upgrades at 3, 6, 9; character XP stays separate and survives reset',()=>{
 const p=new Progression(()=>0);p.interval=campaignBlessingInterval;p.ranks.wisdom=1
 const earned=[]
 for(let i=0;i<50;i++){
  p.drop('Sporekeeper',0,0,0);p.collect(here,open)
  if(p.paused){earned.push(p.level);p.choose(0)}
 }
 assert.deepEqual(earned,[3,6,9,12]);assert.equal(p.mastery,1000);assert.equal(p.earned,1200)
 const permanent=p.masteryLevel;p.reset();assert.equal(p.level,1);assert.equal(p.masteryLevel,permanent)
})
