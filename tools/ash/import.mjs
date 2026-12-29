// Offline import check for trusted lab exports only. No URIs, materials or scripts.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js'
import {checkMesh} from './mesh.mjs'
if(!process.argv[2])throw Error('Pass the exported seal.json path')
const raw=JSON.parse(await readFile(process.argv[2],'utf8'))
const triangles=checkMesh(raw)
const engine=new NullEngine()
try{
  const scene=new Scene(engine),mesh=new Mesh('review',scene),v=new VertexData()
  v.positions=raw.positions;v.indices=raw.indices;v.uvs=raw.uv;v.normals=raw.normals
  v.applyToMesh(mesh)
  assert.equal(mesh.getTotalIndices(),triangles*3)
  assert.equal(mesh.getTotalVertices(),raw.positions.length/3)
  assert.equal(mesh.getVerticesData('uv').length,raw.uv.length)
  console.log('Imported triangles:',triangles,'vertices:',mesh.getTotalVertices())
} finally {engine.dispose()}
