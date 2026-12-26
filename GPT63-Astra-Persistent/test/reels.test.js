import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  roadTake,
  flightTake,
  screening,
  projection,
  normalLens,
  airFrames,
  coastFrames,
} from '../src/encounters/reels.js'
import { mailTime } from '../src/delivery.js'
import { moment } from '../src/routes.js'
import { fps } from '../src/encounters/timeline.js'

function rig(aspect) {
  const camera = new PerspectiveCamera(30, aspect, 0.1, 220)
  const state = { frames: 0 }
  const draw = projection({
    camera,
    pose(s, t, phase, outfit, blink, flight) {
      state.elevation = flight?.y ?? 0
      state.side = flight?.z ?? 0
      state.outfit = outfit
      state.position = s.d
      state.phase = phase
      state.t = t
    },
    scene: {},
    landscape(s) {
      state.i = s.route.i
    },
    renderer: {
      render() {
        camera.updateMatrixWorld(true)
        state.frames++
        const center = new Vector3(0, 2.12 + state.elevation, state.side).project(camera)
        state.center = center
        assert.ok([...center.toArray(), state.position, state.phase, state.t].every(Number.isFinite))
      },
    },
  })
  return { draw, camera, state }
}

test('All three reels keep their own local playhead and link all 42 cuts in sequence', () => {
  assert.equal(coastFrames, 1170)
  assert.equal(airFrames, 840)
  const all = screening('reels')
  assert.deepEqual(
    all.clips.map((c) => [c.id, c.start, c.seconds]),
    [
      ['coast', 0, 39],
      ['air', 39, 28],
      ['trailer', 67, 60],
    ],
  )
  assert.equal(all.duration, 127)
  assert.equal(all.chapters.length, 42)
  for (const c of all.chapters) {
    const one = screening(c.clip.id)
    assert.equal(one.duration, c.clip.seconds)
    assert.equal(one.chapter(c.at - c.clip.start).label, c.label)
    assert.ok(c.label.length > 0)
    assert.equal(all.chapter(c.at), c)
    assert.equal(all.shift(c.at, -1), all.chapters[Math.max(0, c.number - 2)].at)
    assert.equal(all.shift(c.at + 0.01, 1), all.chapters[Math.min(41, c.number)].at)
    if (c.at > 0) assert.equal(all.chapter(c.at - 0.001).number, c.number - 1)
  }
  assert.equal(all.chapter(126.9999).label, '最后一封信')
  assert.equal(all.chapter(-1).number, 1)
  assert.equal(all.chapter(Infinity).number, 42)
  assert.equal(roadTake(coastFrames).state.route.i, 23)
  assert.equal(flightTake(airFrames).route, 23)
})

test('Every one of the 3,810 source frames projects in order, including both film changes on a phone', () => {
  const program = screening('reels')
  for (const aspect of [16 / 9, 390 / 844, 1]) {
    const { draw, camera, state } = rig(aspect)
    let distance = 0
    for (let n = 0; n < program.duration * fps; n++) {
      const seconds = n / fps
      const c = program.chapter(seconds)
      const index = draw(c.clip.id, seconds - c.clip.start, 7)
      assert.equal(index, c.index, 'wrong camera at frame ' + n)
      assert.equal(state.outfit, 7)
      if (c.clip.id !== 'air') assert.equal(camera.fov, 30)
      assert.ok(Math.abs(state.center.z) < 1)
      if (c.clip.id === 'air') {
        distance = Math.max(distance, Math.abs(state.center.x), Math.abs(state.center.y))
      }
    }
    assert.ok(distance < 0.9, 'pilot center ' + distance + ' at aspect ' + aspect)
    assert.equal(state.frames, 3810)
    assert.equal(state.i, 23)
    assert.ok(mailTime(moment(state.position)) > 0 && mailTime(moment(state.position)) < 2.17)
  }
})
test('Seeking between films restores the same camera, bicycle and flight positions', () => {
  for (const aspect of [16 / 9, 9 / 16]) {
    const a = rig(aspect)
    for (const [id, at] of [
      ['air', 13.17],
      ['coast', 5.78],
      ['trailer', 36],
      ['air', 22.16],
      ['air', 15.4],
      ['trailer', 59.6],
      ['coast', 37],
      ['air', 0.022],
    ]) {
      const b = rig(aspect)
      assert.equal(a.draw(id, at), b.draw(id, at))
      assert.equal(a.state.i, b.state.i)
      assert.equal(a.state.position, b.state.position)
      assert.ok(a.camera.position.distanceTo(b.camera.position) < 1e-8)
      assert.ok(a.camera.quaternion.angleTo(b.camera.quaternion) < 1e-6)
    }
    normalLens(a.camera)
    assert.equal(a.camera.fov, 30)
  }
})
