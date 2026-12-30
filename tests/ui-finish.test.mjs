import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/'+name+'.ts')
const {Combat}=await load('gameplay/combat'),{Round}=await load('gameplay/round'),{Exploration}=await load('gameplay/exploration')
const {ids,catalogue}=await load('gameplay/relics')
const {snapshot,restore,journal}=await load('gameplay/checkpoint'),{runResult,validRunResult}=await load('gameplay/run-result')
const {rewardState}=await load('ui/reward-state'),{resultsMarkup,resultMetrics}=await load('ui/results')
const {abilityDiscovery}=await load('gameplay/ability-discovery')
const {uiPreferences,parseUiPreferences,defaultUiPreferences,applyUiPreferences}=await load('ui/ui-preferences')
const memory=()=>{const m=new Map();return ()=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)})}
test('real reward choices: chest priority, one remaining ability and no repeat claims',()=>{
 const c=new Combat();c.run.choices=['power','life','speed']
 assert.deepEqual(rewardState(c).cards.map(o=>o.label),['Rank 1','Rank 1','Rank 1'])
 ids.slice(0,-1).forEach(id=>c.magic.owned.add(id))
 c.magic.nearby=0;c.magic.open()
 const state=rewardState(c)
 assert.equal(state.chest,true);assert.equal(state.cards.length,1);assert.equal(state.cards[0].name,catalogue[ids.at(-1)][0])
 c.choose(0);assert.equal(c.magic.owned.size,ids.length)
 assert.equal(rewardState(c).chest,false);c.choose(0);assert.equal(c.run.ranks.power,1);assert.equal(c.run.ranks.life,0)
 c.magic.nearby=0;c.magic.open();assert.equal(c.magic.offers.length,0)
})
test('result counters track actual rewards separately from spend and preserve old saves',()=>{
 const c=new Combat(),e=new Exploration([],[]),r=new Round(),p={x:0,y:0,z:0}
 c.run.drop('Hollowling',0,0,0);c.run.collect(p,()=>true)
 c.run.earnCoins(9);assert.ok(c.run.spendCoins(3));c.elapsed=125.7;c.kills=2;c.dealt=25;r.step(4)
 c.magic.owned.add(ids[0]);c.magic.owned.add(ids[1]);c.magic.borrowed.add(ids[1])
 const result=runResult(c,e,r,'defeat')
 assert.equal(result.coinsEarned,10);assert.equal(result.coins,7);assert.equal(result.masteryEarned,5);assert.equal(result.elapsed,125);assert.equal(result.waves,1);assert.deepEqual([...result.owned],[ids[0]])
 assert.ok(validRunResult(result));assert.ok(!validRunResult({...result,waves:41}))
 assert.equal(resultMetrics(result).find(x=>x[0]==='Time')[1],'2:05');assert.match(resultsMarkup(result,true),/Practice · Not saved/)
 const storage=memory(),j=journal(storage);j.write(c.run.mastery,null,false,result)
 assert.deepEqual(journal(storage).profile.lastResult,result)
 const saved=snapshot(c,e,r,p,new Set());delete saved.coinsEarned;delete saved.masteryEarned
 c.reset();restore(saved,c,e,r);c.run.earnCoins(3)
 assert.equal(c.run.coinsEarned,null);assert.equal(c.run.masteryEarned,null)
 assert.match(resultsMarkup(runResult(c,e,r,'defeat'),false),/Not tracked/)
})
test('discovery is durable informational storage and rejects invalid IDs',()=>{
 const storage=memory(),d=abilityDiscovery(storage)
 d.remember([ids[0],ids[0],'invalid'])
 assert.deepEqual([...abilityDiscovery(storage).entries],[ids[0]])
 assert.equal(d.failed,false)
 const blocked=abilityDiscovery(()=>{throw Error('blocked')})
 blocked.remember([ids[1]]);assert.equal(blocked.failed,true);assert.ok(blocked.entries.has(ids[1]))
})
test('settings validate unknown data, persist camera and switch real interface classes',()=>{
 const storage=memory(),p=uiPreferences(storage)
 assert.deepEqual(parseUiPreferences('bad'),defaultUiPreferences)
 assert.deepEqual(parseUiPreferences('{"camera":"bad","largeText":"yes"}'),defaultUiPreferences)
 p.set('camera','Tactical');p.set('enemyBars',false);p.set('largeText',true);p.set('abilityPanel',false);p.set('damageNumbers',false)
 const reopened=uiPreferences(storage)
 assert.equal(reopened.values.camera,'Tactical')
 const classes=new Set(),root={classList:{toggle:(name,value)=>value?classes.add(name):classes.delete(name)}}
 applyUiPreferences(reopened.values,true,root)
 assert.deepEqual([...classes],['ui-no-numbers','ui-no-enemy-bars','ui-no-build','ui-large-text','ui-reduced-motion'])
 p.set('camera','Normal');assert.equal(uiPreferences(storage).values.camera,'Normal')
})
