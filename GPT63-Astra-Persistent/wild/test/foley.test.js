import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { seed, TAU } from '../lib/space.js'
import { race } from '../race/run.js'
import { archive } from '../race/archive.js'
import { rotationBeat, beatSlope, strokePhase } from '../animal/stroke.js'
import { featherAir, tyreSound, noiseBank } from '../sound/field.js'

test('Foley tracks the analytic wing velocity and follows an independently folded wing', () => {
  const s = race(archive()).state
  assert.equal(featherAir(s, -1), 0)
  s.flight = 1
  s.leftLimit = 0.23
  let down = 0,
    up = 0
  for (let i = 0; i < 511; i++) {
    const phase = (TAU * i) / 510
    const delta = 0.00001
    const measure = (rotationBeat(phase + delta) - rotationBeat(phase - delta)) / (2 * delta)
    assert.ok(Math.abs(measure - beatSlope(phase)) < 1e-8)
    s.clock = i * 0.025
    const signal = featherAir(s, 1)
    const other = featherAir(s, -1)
    assert.ok(signal >= 0 && signal < 1.65)
    assert.ok(other < 0.074)
    if (beatSlope(strokePhase(s.clock, 1)) < 0) down += signal
    else up += signal
  }
  assert.ok(down > 2 * up)
})
test('A rider passing on either side has a matching bearing, contact and Doppler shift', () => {
  const s = race(archive()).state,
    p = s.pack[0]
  s.d = 35
  p.d = s.d - 2.3
  p.lane = -1.6
  p.v = 34
  const left = tyreSound(s, p)
  assert.ok(left.shift > 1 && left.pan < -0.43)
  p.lane = 1.6
  const right = tyreSound(s, p)
  assert.equal(right.pan, -left.pan)
  assert.equal(right.tyre, left.tyre)
  assert.ok(tyreSound(s, p, 1).hz > right.hz)
  p.d = s.d + 2.3
  assert.ok(tyreSound(s, p).shift < 1)
  p.air = true
  p.flight = 1
  assert.equal(tyreSound(s, p).tyre, 0)
  assert.ok(tyreSound(s, p).wing > 0)
  p.air = false
  p.flight = 0
  p.v = 26
  p.rpm = 0
  p.effort = 0
  p.braking = 1
  assert.ok(tyreSound(s, p).chain > right.chain)
  p.d = s.d + 14.33
  assert.equal(tyreSound(s, p), null)
})
test('Pawl transients stay bounded and die down before the next tooth at different sample rates', () => {
  for (const sampleRate of [32000, 44100, 48000]) {
    const ctx = {
      sampleRate,
      createBuffer(n, size) {
        const array = Array.from({ length: n }, () => new Float32Array(size))
        return { getChannelData: (i) => array[i], length: size }
      },
    }
    const { rustle, teeth } = noiseBank(ctx, null, seed(1448))
    assert.equal(teeth.length, sampleRate * 4)
    assert.equal(rustle.length, teeth.length)
    const data = teeth.getChannelData(0)
    let early = 0,
      late = 0
    for (let j = 0; j < data.length; j++) {
      const t = ((j * 948) / data.length) % 1
      if (t < 0.27) early += data[j] ** 2
      if (t > 0.73) late += data[j] ** 2
    }
    assert.ok(early > late * 81)
    assert.equal(data.at(-1), 0)
  }
})
