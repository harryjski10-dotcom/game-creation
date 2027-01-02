import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Treasure,ids,catalogue} from '../src/gameplay/relics.ts'
test('all 18 chests offer three new distinct rewards, with no slot cap or reopening',()=>{
 const t=new Treasure()
 assert.equal(ids.length,241)
 for(let i=0;i<18;i++){
  t.nearby=i;t.open(()=>.35)
  assert.equal(new Set(t.offers).size,3)
  assert.ok(t.offers.every(x=>!t.owned.has(x)))
  assert.equal(t.choose(-1),undefined);t.choose(i%3)
  t.nearby=i;t.open();assert.equal(t.offers.length,0)
 }
 assert.equal(t.owned.size,18);t.reset();assert.equal(t.opened.size+t.owned.size,0)
})
test('stratified draws favour common rewards while keeping mythic accessible',()=>{
 const counts=Array(6).fill(0)
 for(let i=0;i<10000;i++){
  const t=new Treasure();t.nearby=0;t.open(()=>(i+.5)/10000)
  counts[catalogue[t.offers[0]][1]]++
 }
 assert.ok(counts[0]>counts[3]&&counts[3]>counts[5]&&counts[5]>0)
})

test('chests with fewer than three unowned powers offer all remaining powers and cannot reopen',()=>{
 const t=new Treasure();for(const id of ids.slice(0,-2))t.owned.add(id)
 t.nearby=20;t.open(()=>.5);assert.equal(t.offers.length,2);t.choose(0)
 t.nearby=21;t.open(()=>.5);assert.equal(t.offers.length,1);t.choose(0)
 t.nearby=22;t.open(()=>.5);assert.equal(t.offers.length,0);assert.equal(t.available,0)
})

test('earned synergy partners are favoured in both directions, without trial-only forge bias',()=>{
 const firsts=(owned,borrowed=[])=>{
  const count=new Map()
  for(let i=0;i<1500;i++){
   const t=new Treasure();owned.forEach(id=>t.owned.add(id));borrowed.forEach(id=>t.borrowed.add(id))
   t.draft(()=>(i+.5)/1500);const id=t.offers[0];count.set(id,(count.get(id)??0)+1)
  }
  return count
 }
 const earned=firsts(['universal.fireball','universal.U003'])
 const trial=firsts(['universal.fireball','universal.U003'],['universal.fireball','universal.U003'])
 for(const id of ['universal.blade','universal.U008','universal.U006'])assert.ok(earned.get(id)>3*(trial.get(id)??0),id)
})
