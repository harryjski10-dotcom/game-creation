// Export the original approved V3 geometry, pivot locations and vertex colours.
import { createServer } from 'vite';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { writeFile } from 'node:fs/promises';
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const engine=new NullEngine(),scene=new Scene(engine);
try{
 const {enemyRig,kinds}=await host.ssrLoadModule('/src/rendering/enemies.ts');
 const data=kinds.map(kind=>{
   const rig=enemyRig(scene,kind);
   return {kind,parts:rig.root.getChildMeshes().map(m=>({
     name:m.name.slice(kind.length+1),pivot:m.position.asArray(),
     p:Array.from(m.getVerticesData('position')),n:Array.from(m.getVerticesData('normal')),
     uv:Array.from(m.getVerticesData('uv')),color:Array.from(m.getVerticesData('color')),indices:Array.from(m.getIndices())
   }))};
 });
 await writeFile(process.argv[2],JSON.stringify(data));
}finally{scene.dispose();engine.dispose();await host.close()}
