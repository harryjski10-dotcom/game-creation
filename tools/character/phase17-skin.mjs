import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NullEngine, Scene, ImportMeshAsync, TransformNode, Vector3 } from '@babylonjs/core'
import '@babylonjs/loaders/glTF/index.js'

const dir = new URL('./assets/', import.meta.url)
const engine = new NullEngine()
// Standalone only. Uses the isolated tools/character lockfile and original review GLBs.
const assets = ['Barkbound','Blightwisp','Duskfang','Hollowling','Ruinboar','Sporekeeper','Thornstalker']
try {
  for (const name of assets) {
    const file = name + '.glb'
    const scene = new Scene(engine)
    try {
      const bytes = new Uint8Array(readFileSync(new URL(file, dir)))
      const result = await ImportMeshAsync(bytes, scene, { pluginExtension: '.glb' })
      const [skeleton] = result.skeletons
      const [clip] = result.animationGroups
      const mesh = result.meshes.find(m => m.skeleton)
      assert.equal(mesh.name, name)
      assert.equal(mesh.skeleton, skeleton)
      verify(mesh, skeleton, clip, scene, result.meshes[0])
    } finally {
      scene.dispose()
    }
  }
} finally {
  engine.dispose()
}

function verify(mesh, skeleton, clip, scene, root) {
  const n = mesh.getTotalVertices()
  const bind = mesh.getVerticesData('position')
  const indices = mesh.getVerticesData('matricesIndices')
  const weights = mesh.getVerticesData('matricesWeights')
  const joints = new Map(skeleton.bones.map(b => [b.getIndex(), b]))
  assert.equal(clip.name, 'JointCheck')
  assert.equal(weights.length, 4*n)
  const anchors = new Map()
  let mixed = 0
  for (let i = 0; i < n; i++) {
    const influences = []
    let total = 0
    for (let k = 4*i; k < 4*i+4; k++) {
      const weight = weights[k]
      assert(weight >= 0 && weight <= 1)
      if (!weight) continue
      const bone = joints.get(indices[k])
      assert(bone)
      influences.push({bone, weight})
      total += weight
    }
    assert(Math.abs(total-1) < 1e-5)
    if (influences.length > 1) mixed++
    // A rigid marker for each bone and a weighted pair for each distinct blend.
    const key = influences.map(x => x.bone.name).join('/')
    if (anchors.has(key)) continue
    const rest = Vector3.FromArray(bind, 3*i)
    const sockets = influences.map(({bone, weight}) => {
      const socket = new TransformNode('socket:' + bone.name, scene)
      socket.position.copyFrom(Vector3.TransformCoordinates(rest, bone.getAbsoluteInverseBindMatrix()))
      socket.attachToBone(bone, mesh)
      return {socket, weight}
    })
    anchors.set(key, {i, sockets})
  }
  for (const bone of joints.values()) assert(anchors.has(bone.name), 'Missing rigid probe for ' + bone.name)
  if (!['Ruinboar','Sporekeeper'].includes(mesh.name)) assert(mixed > 0, 'Lost blended weights')
  // Exercise handedness, scale and off-origin placement, not only an identity root.
  const actor = new TransformNode('actor', scene)
  root.parent = actor
  actor.position.set(3, 1, -2)
  actor.rotation.y = .71
  actor.scaling.setAll(.85)
  clip.start(false)
  clip.pause()
  let first, maxTravel = 0, maxDrift = 0, seam = 0
  for (let step = 0; step <= 16; step++) {
    clip.goToFrame(clip.from + (clip.to - clip.from) * step / 16)
    scene.incrementRenderId()
    const world = mesh.computeWorldMatrix(true)
    skeleton.prepare(true)
    const pose = mesh.getPositionData(true)
    if (!first) {
      first = pose.slice()
      assert(first.every((v,i) => Math.abs(v-bind[i]) < 1e-4), 'JointCheck must start at rest')
    }
    for (let i = 0; i < n; i++) {
      const travel = Vector3.Distance(Vector3.FromArray(first, 3*i), Vector3.FromArray(pose, 3*i))
      assert(Number.isFinite(travel))
      maxTravel = Math.max(maxTravel, travel)
      if (step === 16) seam = Math.max(seam, travel)
    }
    for (const {i, sockets} of anchors.values()) {
      const predicted = Vector3.Zero()
      for (const {socket, weight} of sockets) {
        predicted.addInPlace(socket.computeWorldMatrix(true).getTranslation().scale(weight))
      }
      const actual = Vector3.TransformCoordinates(Vector3.FromArray(pose, 3*i), world)
      maxDrift = Math.max(maxDrift, Vector3.Distance(actual, predicted))
    }
  }
  assert(maxTravel > .01, 'Static clip')
  assert(seam < 1e-4, 'Open loop')
  assert(maxDrift < 1e-5, 'Attachment drift')
  console.log(mesh.name, {n, mixed, probes: anchors.size, maxTravel, maxDrift, seam})
}
