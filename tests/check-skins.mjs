import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const load=name=>server.ssrLoadModule('/src/rendering/'+name+'.ts')
 const {dress}=await load('skins')
 const {forms}=await load('../gameplay/expansion')
 const scene=new Scene(new NullEngine())
 for(const character of Object.keys(forms)){
  const rig=character==='Ironclad'?(await load('ironclad')).createIronclad(scene):character==='Runegolem'?(await load('golem-rig')).createGolemRig(scene):['Embermage','Thornwalker','Rift Rider'].includes(character)?(await load('expansion-rig')).createExpansionRig(scene,character):(await load('seal-rig')).createSealRig(scene,character)
  const materials=[...new Set(rig.root.getChildMeshes().map(m=>m.material).filter(m=>m?.albedoColor))]
  const capture=()=>materials.map(m=>[m.albedoColor.toHexString(),m.emissiveColor.toHexString()].join())
  const base=capture(),seen=new Set()
  for(const previewSkin of [1,2,3,4,0]){
   dress(rig.root,{character,previewSkin,signature:{}},true)
   const colors=capture()
   if(!previewSkin)assert.deepEqual(colors,base)
   else assert.ok(colors.filter((v,i)=>v!==base[i]).length>=3,character)
   materials.forEach((m,i)=>{if(/skin|hair|iris|eye|lip|warm ochre|russet|linework|storm grey|beard|braid$|ivory|jade/.test(m.name))assert.equal(colors[i],base[i],m.name)})
   seen.add(colors.join())
  }
  assert.equal(seen.size,5,character)
  console.log(character,'passed')
 }
 scene.dispose()
}finally{await server.close()}
