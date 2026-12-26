import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V, PI, TAU } from '../lib/space.js'
import { spindle, crankAngle, pedalPitch, contactPatch } from '../cycle/fit.js'
import { deck } from '../animal/legs.js'
import { spanLimit } from '../race/clearance.js'
import { courier } from '../trail/rider.js'

test('The fully assembled courier remains finite and attached through motion', () => {
  const world = new T.Group()
  const actor = courier(world)
  const { bike, animal } = actor
  function geometryCheck(node) {
    if (!node.isMesh) return
    const g = node.geometry,
      label = node.name
    const n = g.attributes.position.count
    for (const [key, attr] of Object.entries(g.attributes)) {
      assert.equal(attr.count, n, label + ' ' + key)
      const k = attr.array.findIndex((x) => !Number.isFinite(x))
      assert.equal(k, -1, label + ' ' + key + ' component ' + k)
    }
    if (g.index)
      assert.equal(
        g.index.array.findIndex((x) => x >= n),
        -1,
        label + ' triangle index',
      )
    if (node.isSkinnedMesh) {
      const w = g.attributes.skinWeight
      const j = g.attributes.skinIndex
      assert.ok(
        j.array.every((i) => i < node.skeleton.bones.length),
        label + ' joint',
      )
      for (let i = 0; i < n; i += 23)
        assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-6, label + ' weights')
    }
    for (const attrs of Object.values(g.morphAttributes))
      for (const target of attrs) {
        assert.equal(target.count, n, label + ' morph count')
        assert.ok(target.array.every(Number.isFinite), label + ' morph finite')
      }
  }
  world.traverse(geometryCheck)
  // Sample the actual animated surface at the two feather pads. Interpolate
  // between the four adjacent vertices before comparing to the metal frame.
  const u = (69 * 9) / 11,
    v = 54 * 0.419
  function wrist(mesh) {
    const vertex = (i, j) => mesh.getVertexPosition((Math.floor(u) + i) * 55 + Math.floor(v) + j, V())
    const edge = (i) => vertex(i, 0).lerp(vertex(i, 1), v % 1)
    return mesh.localToWorld(edge(0).lerp(edge(1), u % 1))
  }
  let worst = 0
  for (let k = 0; k < 41; k++) {
    const steering = 0.178 * Math.sin(k * 0.213),
      braking = 0.5 + 0.5 * Math.sin(k * 0.578)
    actor.animate(k * 0.088, k * 0.31, {
      speed: 33,
      effort: 1.279,
      steering,
      braking,
      bank: 0.58 * Math.cos(0.196 * k),
    })
    world.updateMatrixWorld(true)
    for (const s of [-1, 1]) {
      const joint = animal.root.getObjectByName(s > 0 ? 'Right shoulder' : 'Left shoulder')
      const actual = wrist(joint.getObjectByName('Scapular contour'))
      const target = bike.steer.assembly.localToWorld(contactPatch(s, 0, braking))
      worst = Math.max(worst, actual.distanceTo(target))
    }
  }
  console.log('Maximum folded wing gap in mm:', (worst * 1000).toFixed(3))
  assert.ok(worst < 0.0024)
  for (const side of [-1, 1]) {
    for (const room of [0.53, 0.72, 1.111, 1.355, 1.626, 1.803]) {
      const pose = {
        speed: 35,
        flight: 1,
        effort: 0.1,
        leftLimit: side < 0 ? spanLimit(room) : 1,
        rightLimit: side > 0 ? spanLimit(room) : 1,
      }
      let furthest = 0
      for (let j = 0; j < 14; j++) {
        actor.animate(j * 0.171, 0.11 * j, pose)
        world.updateMatrixWorld(true)
        const read = (s) =>
          animal.root
            .getObjectByName(s > 0 ? 'Right shoulder' : 'Left shoulder')
            .getObjectByName('Primaries · dark trailing edge')
        const wing = read(side)
        const free = read(-side)
        assert.equal(free.morphTargetInfluences[0], 1)
        assert.ok(wing.morphTargetInfluences[0] < 1)
        const v = V()
        for (let k = 0; k < wing.geometry.attributes.position.count; k += 3) {
          wing.getVertexPosition(k, v).applyMatrix4(wing.matrixWorld)
          furthest = Math.max(furthest, v.z * side)
        }
      }
      assert.ok(furthest <= room, 'primary tip ' + furthest + ' m in ' + room + ' m clearance')
    }
  }
  for (let i = 0; i < 64; i++) {
    const t = (i * TAU) / 64,
      d = i === 63 ? 69120 : 0.033 * t + 0.56 * i
    const phase = crankAngle(d)
    const state = {
      speed: i % 11 === 0 ? 0 : 5.21,
      braking: 0.16,
      steering: 0.041 * Math.sin(t),
      bank: 0.19 * Math.cos(t),
      attitude: 0.15 * Math.sin(t),
      flight: 0.5 + 0.5 * Math.cos(t),
      nod: 0.52,
      dispatch: i % 2 === 1,
    }
    actor.animate(t, d, state)
    actor.root.position.set(5 * t, 1 + 0.4 * Math.sin(t), -1)
    actor.root.rotation.set(0.21, 0.89, t + PI / 3)
    world.updateMatrixWorld(true)
    const inv = actor.root.matrixWorld.clone().invert()
    for (const leg of animal.feet.pair) {
      const actual = leg.foot.getWorldPosition(V()).applyMatrix4(inv)
      assert.ok(actual.distanceTo(spindle(phase, leg.s)) < 1e-10)
      assert.equal(leg.foot.rotation.z, pedalPitch(phase, leg.s))
      const pedal = bike.engine.pedals.find((p) => p.s === leg.s)
      const seat = pedal.mesh.localToWorld(V(0, deck, 0))
      const foot = leg.foot.localToWorld(V(0, deck, 0))
      assert.ok(seat.distanceTo(foot) < 1e-9, 'foot on pedal')
    }
    assert.equal(bike.bags.letter.visible, !state.dispatch)
    world.traverseVisible((node) => {
      assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name + ' matrix')
      if (node.isSkinnedMesh) {
        node.skeleton.update()
        const here = node.getVertexPosition((i * 219) % node.geometry.attributes.position.count, V())
        assert.ok(Number.isFinite(here.lengthSq()), node.name + ' skin')
      }
      if (node.morphTargetInfluences)
        assert.ok(node.morphTargetInfluences.every(Number.isFinite), node.name + ' blend')
    })
  }
})
