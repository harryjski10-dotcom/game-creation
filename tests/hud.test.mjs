import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const {Round}=await host.ssrLoadModule('/src/gameplay/round.ts')
const {waveHud,showEnemyMarker}=await host.ssrLoadModule('/src/ui/hud-state.ts')
test('HUD reflects live wave quotas, completions and countdown',()=>{
 const r=new Round()
 assert.deepEqual(waveHud(r),{title:'Wave 1 / 40',detail:'4 remaining · 0 / 4 defeated',extra:'Hollowling · melee goblin'})
 r.step(2);assert.match(waveHud(r).detail,/2 remaining/)
 r.step(2);assert.equal(waveHud(r).title,'Wave 1 completed');assert.equal(waveHud(r).detail,'Next wave in 4s')
 for(let i=0;i<240;i++)r.step()
 assert.equal(waveHud(r).title,'Wave 2 / 40')
 assert.match(waveHud(r).extra,/Duskfang/)
 r.phase='sentinel';assert.equal(waveHud(r).title,'Rootbound Sentinel')
 r.phase='rest';r.ticks=18000;assert.equal(waveHud(r).detail,'Next wave in 12s')
 r.phase='gate';assert.match(waveHud(r).detail,/Wave 40 completed/)
 assert.equal(waveHud(undefined,true).title,'Eldergrove cleared')
})
test('only living damaged ordinary enemies have overhead health labels',()=>{
 const marker={hp:10,max:20,player:false,boss:false}
 assert.ok(showEnemyMarker(marker))
 for(const change of [{hp:0},{hp:20},{player:true},{boss:true}])assert.equal(showEnemyMarker({...marker,...change}),false)
})
