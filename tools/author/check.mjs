// Run only the pinned local binaries, over standard input/output, without provider credentials.
import {createInterface} from 'node:readline'
import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const cwd=mkdtempSync(join(tmpdir(),'ash-assets-'))
const run=(path,args,input)=>{
  const binary=fileURLToPath(new URL('./node_modules/'+path,import.meta.url))
  const r=spawnSync(process.execPath,[binary,...args],{cwd,env:{PATH:process.env.PATH},input,timeout:15000,encoding:'utf8'})
  assert.equal(r.status,0,r.stderr||String(r.error))
  return r.stdout
}
for(const [key,type,field] of [['nge','geometry','geometryName'],['nme','material','materialName'],['npe','particle_system','particleSystemName']]){
  const rpc=(id,method,params={})=>JSON.stringify({jsonrpc:'2.0',id,method,params})
  const name='AshStudy'
  const messages=[rpc(1,'initialize',{protocolVersion:'2025-06-18',clientInfo:{name:'ash',version:'1'},capabilities:{}}),
    rpc(undefined,'notifications/initialized'),rpc(2,'tools/list'),
    rpc(3,'tools/call',{name:'create_'+type,arguments:{name}}),
    rpc(4,'tools/call',{name:'describe_'+type,arguments:{[field]:name}})]
  const binary=fileURLToPath(new URL('./node_modules/@babylonjs/'+key+'-mcp-server/dist/'+key+'-mcp-server.js',import.meta.url))
  const child=spawn(process.execPath,[binary],{cwd,env:{PATH:process.env.PATH},stdio:['pipe','pipe','inherit']})
  const timeout=setTimeout(()=>child.kill('SIGKILL'),15000)
  const responses=[]
  try{
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
    for(const message of messages){
      child.stdin.write(message+'\n')
      const {id}=JSON.parse(message)
      if(!id)continue
      while(!responses.some(r=>r.id===id)){
        const line=await lines.next()
        assert.ok(!line.done,'Server stopped before returning '+id)
        responses.push(JSON.parse(line.value))
      }
    }
  }finally{clearTimeout(timeout);child.kill()}
  const result=id=>responses.find(r=>r.id===id)?.result
  for(const id of [1,2,3,4])assert.ok(result(id)&&!result(id).isError,JSON.stringify(result(id)))
  assert.ok(JSON.stringify(result(4)).includes(name))
  console.log(key,result(2).tools.length,'tools, created and described',name)
}
run('sculta-3d/bin/sculta.mjs',['eval','--out','stone.glb'],'box(0.6, 0.2, 0.4) | bevel(all, 0.03)\n')
const bytes=readFileSync(join(cwd,'stone.glb'))
assert.equal(bytes.toString('ascii',0,4),'glTF')
assert.equal(bytes.readUInt32LE(4),2)
assert.equal(bytes.readUInt32LE(8),bytes.length)
const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
assert.ok(gltf.meshes[0].primitives.length)
console.log('Sculta bevelled stone GLB',bytes.length,'bytes in',cwd)
