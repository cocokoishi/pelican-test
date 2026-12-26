// Join any of the three in-engine shorts. Each completed camera take can be
// cached independently, so restarting the CPU encoder doesn't lose earlier work.
import { existsSync, mkdirSync, statSync, writeFileSync, renameSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import { fps } from '../src/encounters/timeline.js'
import { screening } from '../src/encounters/reels.js'

const choice = process.argv.includes('--air')
  ? 'air'
  : process.argv.includes('--coast')
    ? 'coast'
    : 'trailer'
const [folder, filename, sound, title] = {
  air: ['air-film', 'flight', 'flight', '飞邮挑战'],
  coast: ['frames', 'preview', 'coast', '环岛骑行'],
  trailer: ['story-film', 'storybook', 'story', '一分钟环岛奇遇'],
}[choice]
const { duration, chapters } = screening(choice)
const frames = duration * fps
const shots = chapters.map((chapter, i) => {
  const offset = Math.round(chapter.at * fps)
  return { offset, length: Math.round((chapters[i + 1]?.at ?? duration) * fps) - offset }
})
const root = resolve(process.env.FILM_DIR || 'checks/' + folder)
const out = join(root, 'encoded')
const track = resolve(process.env.AUDIO_TRACK || 'src/encounters/' + sound + '.mp3')
const framePath = (n) => join(root, String(n).padStart(5, '0') + '.jpg')
const partial = process.argv.includes('--partial')
const destination = join(root, filename + '.mp4')
mkdirSync(out, { recursive: true })
function ffmpeg(args) {
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-y', ...args], { stdio: 'inherit' })
}
function inspect(file, n, hasSound = false) {
  const data = JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-of',
      'json',
      '-show_entries',
      'format=duration,size:stream=codec_type,r_frame_rate,width,height,duration,codec_name,nb_frames,sample_rate,channels',
      file,
    ]),
  )
  const video = data.streams.find((s) => s.codec_type === 'video')
  assert.equal(video.codec_name, 'h264')
  assert.equal(video.width, 1280)
  assert.equal(video.height, 720)
  assert.equal(video.r_frame_rate, fps + '/1')
  assert.equal(+video.nb_frames, n)
  assert.ok(Math.abs(+video.duration - n / fps) < 0.0001)
  if (hasSound) {
    const audio = data.streams.find((s) => s.codec_type === 'audio')
    assert.equal(audio.codec_name, 'aac')
    assert.equal(audio.channels, 2)
    assert.equal(+audio.sample_rate, 48000)
    assert.ok(Math.abs(+audio.duration - n / fps) < 0.026)
  }
}
const entries = []
for (const [id, shot] of shots.entries()) {
  const first = shot.offset,
    n = shot.length
  let time = 0
  for (let i = first; i < first + n; i++) {
    const input = framePath(i)
    if (!existsSync(input)) {
      if (partial) {
        console.log('Waiting for frame', i)
        process.exit(0)
      }
      throw Error('Missing frame ' + i)
    }
    const stat = statSync(input)
    assert.ok(stat.size > 8000, 'Short frame ' + i)
    time = Math.max(time, stat.mtimeMs)
  }
  const name = 'shot-' + String(id).padStart(2, '0') + '.mp4'
  const file = join(out, name)
  entries.push("file '" + name + "'")
  if (existsSync(file) && statSync(file).mtimeMs >= time) {
    inspect(file, n)
    continue
  }
  const tmp = join(out, 'working-' + name)
  ffmpeg([
    '-framerate',
    String(fps),
    '-start_number',
    String(first),
    '-i',
    join(root, '%05d.jpg'),
    '-frames:v',
    String(n),
    '-an',
    '-map_metadata',
    '-1',
    '-vf',
    'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setsar=1',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-colorspace',
    'bt709',
    '-c:v',
    'libx264',
    '-threads',
    '2',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-tune',
    'animation',
    '-g',
    '60',
    '-video_track_timescale',
    '30000',
    tmp,
  ])
  inspect(tmp, n)
  renameSync(tmp, file)
  console.log('Encoded shot', id + 1, 'of', shots.length, n, 'frames')
}
const list = join(out, 'cuts.txt')
writeFileSync(list, entries.join('\n') + '\n')
const tmp = join(out, 'mux.mp4')
ffmpeg([
  '-f',
  'concat',
  '-safe',
  '1',
  '-i',
  list,
  '-i',
  track,
  '-map',
  '0:v:0',
  '-map',
  '1:a:0',
  '-map_metadata',
  '-1',
  '-c:v',
  'copy',
  '-af',
  'atrim=end=' + frames / fps + ',asetpts=PTS-STARTPTS',
  '-c:a',
  'aac',
  '-ar',
  '48000',
  '-b:a',
  '192k',
  '-movflags',
  '+faststart',
  '-metadata',
  'title=Pelican · ' + title,
  tmp,
])
inspect(tmp, frames, true)
renameSync(tmp, destination)
console.log('Delivered', destination)
