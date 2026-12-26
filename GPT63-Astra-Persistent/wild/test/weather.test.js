import test from 'node:test'
import assert from 'node:assert/strict'
import { T, V, wrap } from '../lib/space.js'
import { routes, locationAt } from '../race/course.js'
import { track } from '../coast/track.js'
import { daylightSpec } from '../lib/daylight.js'
import { weatherAt, setWeather, wrappedPhase, weather } from '../effects/weather.js'

test('Passing fronts move continuously between districts, including the quiet opening and home straight', () => {
  const peak = { rain: 0, snow: 0, maple: 0, petals: 0 }
  for (const leg of routes) {
    for (let d = leg.start; d < leg.end; d += 77) {
      const conditions = weatherAt(d, locationAt(d))
      for (const [key, value] of Object.entries(conditions)) {
        assert.ok(value >= 0 && value <= 1, key)
        peak[key] = Math.max(peak[key], value)
        if (d < 1200 || (d > leg.end - 1741 && leg.kind === 'home')) assert.equal(value, 0)
      }
    }
    if (leg.i === 23) continue
    const from = leg.end - 0.001
    const a = weatherAt(from, locationAt(from))
    const b = weatherAt(leg.end, locationAt(leg.end))
    for (const key of Object.keys(a)) assert.ok(Math.abs(a[key] - b[key]) < 0.0005)
  }
  for (const value of Object.values(peak)) assert.ok(value > 0.83)
})
test('The same travelling drops remain registered between distant camera origins', () => {
  for (const d of [52, 201808, 451142]) {
    const from = track(d),
      to = track(d + 4.166)
    const move = V(2.61, -9.53, 3.017)
    const span = V(46, 26, 46)
    const time = 12467.52
    const a = wrappedPhase(from.origin, move, span, time)
    const b = wrappedPhase(to.origin, move, span, time + 0.01)
    const intended = from.origin.clone().sub(to.origin).addScaledVector(move, 0.01)
    for (const key of ['x', 'y', 'z'])
      assert.ok(Math.abs((wrap(b[key] - a[key] + 0.5) - 0.5) * span[key] - intended[key]) < 1e-7)
  }
})
test('Rain, frost, petals and leaf meshes remain bounded after returning to the start', () => {
  const scene = new T.Scene()
  const air = weather(scene)
  const view = new T.PerspectiveCamera()
  const visit = (d) => {
    const spec = setWeather(d, locationAt(d))
    air.update({ clock: d / 27, v: 27, d }, track(d), view, spec, daylightSpec(spec.sky), 1200)
  }
  visit(0)
  assert.equal(air.root.children.length, 0)
  for (const i of [13, 15, 12, 18]) {
    visit(routes[i].start + 401)
  }
  assert.equal(air.root.children.length, 4)
  for (const obj of air.root.children) {
    assert.ok(obj.geometry.isInstancedBufferGeometry)
    assert.ok(obj.geometry.instanceCount > 500)
    for (const attr of Object.values(obj.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
  }
  visit(0)
  assert.ok(!air.root.children.some((n) => n.visible))
})
