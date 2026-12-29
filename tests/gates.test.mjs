import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Gates,north,exitZ} from '../src/gameplay/gates.ts';
import {trail,grove} from '../src/gameplay/eldergrove.ts';
test('gates only admit a forward crossing after the right event and full rise',()=>{
 const g=new Gates();
 assert.equal(g.unlock(false),false);assert.equal(g.victorious(),false);
 g.step(1,0,north-1,north+1);assert.equal(g.stage,'sealed');
 assert.ok(g.unlock(true));g.step(.5,0,north-1,north+1);assert.equal(g.stage,'rising');
 g.step(2,0,0,0);g.step(.1,4,north-1,north+1);assert.equal(g.stage,'open');
 g.step(.1,0,north+1,north-1);assert.equal(g.stage,'open');
 g.step(.1,0,north-1,north+1);assert.equal(g.stage,'arena');
 g.step(.1,0,exitZ-1,exitZ+1);assert.equal(g.stage,'arena');
 assert.ok(g.victorious());g.step(2,0,0,0);g.step(.1,0,exitZ-1,exitZ+1);
 assert.equal(g.stage,'complete');g.reset();assert.equal(g.stage,'sealed');
});
test('both approaches end at a clear level gate pad',()=>{
 const w=grove();
 for(const [x,z] of [[-29,111],[-12,113],[1,109],[0,116],[0,120],[0,north]])assert.ok(trail(x,z)<.1);
 for(let x=-4;x<=4;x++)for(let z=north-4;z<=north+4;z++)assert.equal(w.floor(x,z),0);
 for(const o of w.props)assert.ok(Math.abs(o.x)>o.width/2+2.1||Math.abs(o.z-north)>o.depth/2+4,o.style);
});
