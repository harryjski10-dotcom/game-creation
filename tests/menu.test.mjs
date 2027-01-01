import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const {characterRoster,startingKits,allowedKit,masteryProgress,checkpointWave}=await host.ssrLoadModule('/src/ui/menu-state.ts')
const {xpAt,masteryHealth}=await host.ssrLoadModule('/src/gameplay/expansion.ts')
const {Progression}=await host.ssrLoadModule('/src/gameplay/progression.ts')
test('roster lists all twelve planned forms without inventing additional characters',()=>{
 assert.equal(characterRoster.length,12);assert.equal(characterRoster[0],'Ironclad')
 assert.equal(new Set(characterRoster).size,12)
 assert.ok(characterRoster.includes('Windstrider'));assert.ok(characterRoster.includes('Frostweaver'))
})
test('kit selection follows actual mastery gates and rejects invalid or locked selections',()=>{
 assert.equal(startingKits.length,3)
 assert.equal(allowedKit('blade',2),'balanced');assert.equal(allowedKit('blade',3),'blade')
 assert.equal(allowedKit('ward',4),'balanced');assert.equal(allowedKit('ward',5),'ward')
 assert.equal(allowedKit('invalid',30),'balanced')
})
test('character level display uses actual mastery thresholds and does not mix run XP',()=>{
 const p=new Progression()
 for(const xp of [0,99,100,280,300,599,600,4500,43500,100000,110000,120000]){
  p.mastery=xp;p.xp=10000
  const m=masteryProgress(xp,p.masteryLevel)
  assert.ok(m.value<=m.max&&m.value>=0)
  assert.equal(m.remaining,p.masteryLevel===50?0:xpAt(p.masteryLevel+1)-xp)
 }
 assert.equal(checkpointWave(0),1);assert.equal(checkpointWave(18000,'second'),21);assert.equal(checkpointWave(18000,'sentinel'),20);assert.equal(checkpointWave(18710,'rest'),20);assert.equal(checkpointWave(36000),40);assert.equal(checkpointWave(36000,'first',true),41);assert.equal(masteryHealth(50),52)
})
