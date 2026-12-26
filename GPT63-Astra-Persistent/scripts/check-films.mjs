// Acceptance checks for the three downloadable films. Run one by name
// (e.g. npm run movies -- flight) or check the entire release folder.
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { films } from '../src/encounters/reels.js'
import { fps } from '../src/encounters/timeline.js'
const directory = process.env.FILMS_DIR || '.'
const works = { coast: ['preview', 'coast'], air: ['flight', 'flight'], trailer: ['storybook', 'story'] }
const selection = process.argv.slice(2)
const requested = films.filter((f) => !selection.length || selection.includes(works[f.id][0]))
assert.ok(
  requested.length && (!selection.length || selection.length === requested.length),
  'Choose preview, flight or storybook',
)
const probe = (file, ...args) =>
  JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-of', 'json', ...args, file]))
function decode(file, ...args) {
  return execFileSync(
    'ffmpeg',
    ['-nostdin', '-v', 'error', '-xerror', '-threads', '2', '-i', file, ...args, 'pipe:1'],
    { maxBuffer: 24 * 1024 * 1024 },
  )
}
for (const { id, seconds, starts } of requested) {
  const [name, score] = works[id]
  const file = resolve(directory, name + '.mp4')
  const { streams, format } = probe(
    file,
    '-show_entries',
    'format=duration:stream=codec_name,codec_type,start_time,duration,width,height,r_frame_rate,nb_frames,channels,sample_rate,color_space,pix_fmt',
  )
  const v = streams.find((s) => s.codec_type === 'video')
  const a = streams.find((s) => s.codec_type === 'audio')
  const count = fps * seconds
  assert.equal(Number(v.nb_frames), count)
  assert.deepEqual(
    [v.codec_name, v.width, v.height, v.pix_fmt, v.color_space, v.r_frame_rate],
    ['h264', 1280, 720, 'yuv420p', 'bt709', fps + '/1'],
  )
  assert.deepEqual([a.codec_name, a.channels, Number(a.sample_rate)], ['aac', 2, 48000])
  for (const stream of [a, v]) assert.equal(+stream.start_time, 0)
  for (const part of [a, v, format]) assert.ok(Math.abs(Number(part.duration) - seconds) < 0.004)
  const pts = probe(file, '-select_streams', 'v:0', '-show_entries', 'packet=pts_time')
    .packets.map((p) => Number(p.pts_time))
    .sort((a, b) => a - b)
  assert.equal(pts.length, count)
  for (const [i, t] of pts.entries()) assert.ok(Math.abs(i / fps - t) < 1e-6, name + ' timecode ' + i)
  // Inspect every decoded frame for a blank raster or an unexpected hold.
  const video = decode(
    file,
    '-map',
    '0:v:0',
    '-vf',
    'scale=96:54:flags=area,format=gray',
    '-fps_mode',
    'passthrough',
    '-f',
    'rawvideo',
  )
  const pixels = 96 * 54
  assert.equal(video.length, pixels * count)
  let least = Infinity
  for (let n = 0; n < count; n++) {
    let sum = 0,
      square = 0,
      change = 0
    for (let j = n * pixels; j < (n + 1) * pixels; j++) {
      const level = video[j]
      sum += level
      square += level * level
      if (n) change += Math.abs(level - video[j - pixels])
    }
    const contrast = Math.sqrt(square / pixels - (sum / pixels) ** 2)
    least = Math.min(least, contrast)
    assert.ok(contrast > 12, name + ' blank frame ' + n)
    if (n) assert.ok(change > 0, name + ' repeated frame ' + n)
  }
  // Compare each decoded stereo channel with its in-engine soundtrack
  // second by second. Catch a swapped take, a mute section or AV offsets.
  function pcm(path) {
    const data = decode(
      path,
      '-map',
      '0:a:0',
      '-t',
      String(seconds),
      '-ac',
      '2',
      '-ar',
      '48000',
      '-f',
      's16le',
    )
    assert.equal(data.length, seconds * 48000 * 2 * 2)
    return new Int16Array(data.buffer, data.byteOffset, data.length / 2)
  }
  const sound = pcm(file)
  const reference = pcm('src/encounters/' + score + '.mp3')
  let weakest = 1,
    peak = 0
  for (let s = 0; s < seconds; s++)
    for (let c = 0; c < 2; c++) {
      let vv = 0,
        rr = 0,
        vr = 0
      for (let n = s * 96000 + c; n < (s + 1) * 96000; n += 2) {
        const v = sound[n],
          r = reference[n]
        peak = Math.max(peak, Math.abs(v))
        vv += v * v
        rr += r * r
        vr += v * r
      }
      const similarity = vr / Math.sqrt(vv * rr)
      assert.ok(
        similarity > 0.82,
        name + ' soundtrack at second ' + s + ', channel ' + c + ' similarity ' + similarity,
      )
      weakest = Math.min(weakest, similarity)
    }
  assert.ok(peak < 32767)
  console.log(
    name,
    starts.length,
    'cuts',
    count,
    'timestamps',
    seconds,
    's, minimum contrast',
    least.toFixed(1),
    'minimum channel correlation',
    weakest.toFixed(3),
    'peak dBFS',
    (20 * Math.log10(peak / 32768)).toFixed(2),
  )
}
