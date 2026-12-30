import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Exploration,runeCodex,forgePrice}=await host.ssrLoadModule('/src/gameplay/exploration.ts')
const {recipes}=await host.ssrLoadModule('/src/gameplay/runes.ts')
const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
const sites=[{id:'shrine:1',kind:'shrine',name:'Heart',x:0,y:0,z:0},{id:'forge:0',kind:'forge',name:'Anvil',x:10,y:0,z:0},
 {id:'merchant:0',kind:'merchant',name:'Trader',x:20,y:0,z:0},{id:'fountain:0',kind:'fountain',name:'Spring',x:30,y:0,z:0}]
const secrets=[{id:'secret:0',name:'Moonstone',x:40,y:0,z:0}]
function setup(){const c=new Combat(),e=new Exploration(sites,secrets),go=(x,clear=()=>true,y=0,active=true)=>e.scan({x,y,z:0},c,clear,active);return {c,e,go}}
test('station range, height, line of sight, inactive area and stale station lease are enforced',()=>{
 const {c,e,go}=setup()
 go(0,()=>false);assert.equal(e.nearby,undefined)
 go(0,()=>true,3);assert.equal(e.nearby,undefined)
 go(0,()=>true,0,false);assert.equal(e.nearby,undefined)
 go(4);assert.equal(e.nearby.id,'shrine:1');go(4.6);assert.equal(e.nearby,undefined)
 go(0);assert.equal(e.nearby.id,'shrine:1')
 go(10);assert.equal(e.act(c,'shrine:1','blessing'),false)
 c.run.choices=['life','power','speed'];go(10);assert.equal(e.nearby,undefined)
})
test('shrines apply one free blessing per run; fountain heals only if wounded and cannot refill twice',()=>{
 const {c,e,go}=setup(),hp=c.maxHP
 go(0);assert.ok(e.act(c,'shrine:1','blessing'));assert.equal(c.maxHP,hp+30);assert.equal(c.hp,c.maxHP)
 assert.equal(e.act(c,'shrine:1','blessing'),false)
 go(30);assert.equal(e.act(c,'fountain:0','heal'),false)
 c.hp=1;assert.ok(e.act(c,'fountain:0','heal'));assert.equal(c.hp,c.maxHP)
 c.hp=1;assert.equal(e.act(c,'fountain:0','heal'),false)
 e.reset();go(30);assert.ok(e.act(c,'fountain:0','heal'));assert.equal(c.hp,c.maxHP)
})
test('merchant deterministic purchases, insufficient funds and repeat buys are atomic',()=>{
 const {c,e,go}=setup()
 go(20);assert.equal(e.act(c,'merchant:0','steel'),false);assert.equal(c.run.ranks.power,0)
 c.run.coins=30;assert.ok(e.act(c,'merchant:0','steel'));assert.equal(c.run.coins,20);assert.equal(c.run.ranks.power,1)
 assert.equal(e.act(c,'merchant:0','steel'),false);assert.equal(c.run.coins,20)
 c.hp=50;assert.ok(e.act(c,'merchant:0','remedy'));assert.equal(c.hp,100);assert.equal(c.run.coins,14)
 assert.ok(e.act(c,'merchant:0','vitality'));assert.equal(c.run.coins,4);assert.equal(c.hp,130)
 assert.equal(e.act(c,'merchant:0','random'),false)
})
test('forge debits exactly once, requires both earned ingredients, retains them, and resets',()=>{
 const {c,e,go}=setup();go(10)
 const id='solar-collapse',r=recipes[id]
 c.run.coins=forgePrice
 assert.equal(e.act(c,'forge:0',id),false)
 c.magic.owned.add(r.requires[0]);assert.equal(e.act(c,'forge:0',id),false)
 c.magic.owned.add(r.requires[1]);c.magic.borrowed.add(r.requires[1]);assert.equal(e.act(c,'forge:0',id),false)
 c.magic.borrowed.clear();c.run.coins=forgePrice-1;assert.equal(e.act(c,'forge:0',id),false)
 c.run.coins=forgePrice;assert.ok(e.act(c,'forge:0',id));assert.equal(c.run.coins,0)
 assert.ok(c.magic.forged.has(id));assert.ok(r.requires.every(j=>c.magic.owned.has(j)))
 c.run.coins=forgePrice;assert.equal(e.act(c,'forge:0',id),false);assert.equal(c.run.coins,forgePrice)
 c.reset();e.reset();assert.equal(c.magic.forged.size,0);assert.equal(e.nearby,undefined)
})
test('hidden discovery awards five coins once, cannot trigger through walls, and resets',()=>{
 const {c,e,go}=setup();go(40,()=>false);assert.equal(c.run.coins,0)
 go(40);go(40);assert.equal(c.run.coins,5);assert.equal(e.secretsFound.size,1)
 e.reset();go(40);assert.equal(c.run.coins,10)
})
test('Rune Codex persists only known recipe ids, merges writes, and preserves malformed storage',()=>{
 let raw=null;const storage=()=>({getItem:()=>raw,setItem:(_k,v)=>{raw=v}})
 const a=runeCodex(storage),b=runeCodex(storage)
 a.remember('solar-collapse');b.remember('glacial-orbit')
 assert.deepEqual(new Set(runeCodex(storage).entries),new Set(['solar-collapse','glacial-orbit']))
 raw='["unknown"]';const bad=runeCodex(storage);assert.ok(bad.failed)
 bad.remember('blazing-velocity');assert.equal(raw,'["unknown"]');assert.ok(bad.entries.has('blazing-velocity'))
})
