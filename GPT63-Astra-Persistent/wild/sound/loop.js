// Fold the final 1.25 s of each field into its opening with an equal-power
// crossfade. Work at the decoder's native rate, including on 44.1 kHz phones.
export function spliceLoop(ctx, source, overlap = 1.25) {
  const n = Math.min(Math.floor(source.length / 3), Math.round(overlap * source.sampleRate))
  const count = source.length - n
  const loop = ctx.createBuffer(source.numberOfChannels, count, source.sampleRate)
  for (let ch = 0; ch < source.numberOfChannels; ch++) {
    const x = source.getChannelData(ch)
    const y = loop.getChannelData(ch)
    y.set(x.subarray(0, count))
    for (let i = 0; i < n; i++) {
      const phase = (Math.PI * 0.5 * i) / Math.max(1, n - 1)
      y[i] = x[count + i] * Math.cos(phase) + x[i] * Math.sin(phase)
    }
  }
  return loop
}
