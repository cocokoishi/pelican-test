import { test } from 'node:test'
import assert from 'node:assert/strict'
import { routes, locationAt } from '../race/course.js'
import { daylightSpec } from '../lib/daylight.js'
import { nightUniforms, nightOver, moonFiles } from '../lib/celestial.js'
import { readFileSync } from 'node:fs'

test('The Moon and key light occupy the same direction on the night coast', () => {
  const sky = nightUniforms()
  assert.ok(sky.lunarAxis.value.distanceTo(daylightSpec('stars').sun) < 1e-9)
  for (const key of moonFiles) {
    const image = readFileSync(new URL('../assets/' + key, import.meta.url))
    assert.ok(image.byteLength > 80000)
    assert.equal(image.readUInt16BE(0), 0xffd8)
    assert.equal(image.readUInt16BE(image.length - 2), 0xffd9)
  }
})
test('The lights and phase angle remain continuous at every district crossing', () => {
  const sky = nightUniforms()
  function sample(d) {
    nightOver(sky, d / 30, locationAt(d))
    return [sky.lunarLight.value, sky.phaseAngle.value, sky.polar.value]
  }
  for (const route of routes) {
    const a = sample(route.end - 0.001),
      b = sample(route.end)
    assert.ok(a.every((v, k) => Math.abs(v - b[k]) < 1e-6))
    const [light, angle, curtain] = sample(route.start + 646)
    if (route.kind === 'moon') assert.ok(angle > 2 && light > 0.89)
    if (route.kind === 'aurora') assert.equal(curtain, 1)
    if (route.sky === 'stars') assert.equal(light, 1)
    assert.ok([light, curtain].every((v) => v >= 0 && v <= 1))
  }
})
