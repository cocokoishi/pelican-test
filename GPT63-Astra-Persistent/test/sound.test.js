import test from 'node:test'
import assert from 'node:assert/strict'
import { spliceLoop } from '../src/sound/loop.js'
const ctx = {
  createBuffer(n, size, sampleRate) {
    const channels = Array.from({ length: n }, () => new Float32Array(size))
    return { numberOfChannels: n, length: size, sampleRate, getChannelData: (ch) => channels[ch] }
  },
}
test('Stereo ambience loops at the browser sample rate, without a boundary discontinuity', () => {
  for (const rate of [32000, 44100, 48000]) {
    const clip = ctx.createBuffer(2, rate * 13, rate)
    for (const ch of [0, 1]) {
      let i = 0
      const values = clip.getChannelData(ch)
      while (i < clip.length) {
        values[i] = 0.28 * Math.sin(0.05675 * i + ch * 2.73)
        i++
      }
    }
    const loop = spliceLoop(ctx, clip)
    assert.equal(loop.numberOfChannels, 2)
    assert.equal(loop.length, rate * 11.75)
    for (const ch of [0, 1]) {
      const wave = loop.getChannelData(ch)
      assert.equal(wave[0], clip.getChannelData(ch)[loop.length])
      assert.ok(Math.abs(wave[0] - wave.at(-1)) < 0.016)
      assert.equal(wave[rate * 2], clip.getChannelData(ch)[rate * 2])
    }
  }
})
