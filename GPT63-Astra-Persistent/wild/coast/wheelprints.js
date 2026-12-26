import { T, lerp, wrap, clamp, smooth } from '../lib/space.js'
import { fieldSize } from '../race/motion.js'
import { axle } from '../cycle/fit.js'

// Road UVs wrap at 384 m. A column stores the point where the rear tyre
// crossed each half metre, and a row belongs to one bib. Timestamps stop
// a print repeating further down the course when the coordinates wrap.
const rate = 2
export const lengthMetres = 384
const columns = lengthMetres * rate
export function wheelprints() {
  const raw = new Float32Array(columns * fieldSize * 4)
  const ink = new T.DataTexture(raw, columns, fieldSize, T.RGBAFormat, T.FloatType)
  ink.name = 'Breakwater tyre contacts'
  ink.wrapS = T.RepeatWrapping
  ink.minFilter = ink.magFilter = T.NearestFilter
  ink.generateMipmaps = false
  ink.needsUpdate = true
  let time = -1
  const last = Array(fieldSize).fill(null)
  function clear() {
    last.fill(null)
    raw.fill(0)
    ink.needsUpdate = true
  }
  function stamp(id, index, lane, weight, stamp, slip) {
    const cell = id * columns + wrap(index, columns)
    const j = 4 * cell
    raw[j] = lane
    raw[j + 1] = weight
    raw[j + 2] = stamp
    raw[j + 3] = slip
  }
  function draw(riders, t) {
    if (!riders) return
    if (t < time || t - time > 1.08 || (last[0] && Math.abs(riders[0].d - last[0].d) > 56)) clear()
    if (time === t && last[0]) return
    let dirty = false
    for (const r of riders) {
      const id = r.id
      const lane = r.lane - axle * Math.sin(r.heading)
      const d = r.d - axle * Math.cos(r.heading)
      const fit = 1 - smooth(0.042, 0.279, r.lift)
      const weight = r.air || r.ramp ? 0 : fit
      const smear = clamp(r.slide * 1.22 + r.braking * 0.49 + r.damage * 0.75 + (r.rail ? 0.196 : 0))
      const current = { d, lane, weight, smear, t }
      const prev = last[id]
      last[id] = current
      const now = Math.floor(d * rate)
      if (!prev || d < prev.d || d - prev.d > 31) {
        stamp(id, now, lane, weight, t, smear)
        dirty = true
        continue
      }
      // Sample every crossed station, even across an unusually long
      // frame. The number of writes is independent of presentation rate.
      for (let n = Math.floor(prev.d * rate) + 1; n <= now; n++) {
        const u = clamp((n / rate - prev.d) / (d - prev.d))
        stamp(
          id,
          n,
          lerp(prev.lane, lane, u),
          lerp(prev.weight, weight, u),
          lerp(prev.t, t, u),
          lerp(prev.smear, smear, u),
        )
        dirty = true
      }
    }
    time = t
    if (dirty) ink.needsUpdate = true
  }
  return { draw, ink, clear, last }
}

export const wheelShader = `
 uniform sampler2D contacts;
 uniform float nowAt;
 // Never use hardware filtering at a recycled cell or over a jump.
 vec2 tyre(float row,vec2 uv,float pixel) {
    vec2 st=vec2((floor(uv.x*2.)+.5)/768.,(row+.5)/4.);
    vec4 left=texture2D(contacts,st);
    vec4 right=texture2D(contacts,st+vec2(1./768.,0.));
    float t=fract(uv.x*2.);
    if(abs(left.b-right.b)>.246||right.g<.001)right=left;
    vec4 stamp=mix(left,right,t);
    float timeAway=nowAt-stamp.b;
    float strength=stamp.g*(1.-smoothstep(1.13,5.12,timeAway))*step(-.01,timeAway);
    float footprint=abs(uv.y-stamp.r);
    float width=.0197+.0297*stamp.a;
    float tread=1.-smoothstep(width*.57,width*1.17+pixel,footprint);
    float whisker=1.-smoothstep(.031+width,width+.088+pixel,footprint);
    float cut=clamp(width*1.8/max(.0001,pixel),0.,1.);
    return vec2(tread+.496*whisker,tread*stamp.a)*strength*cut;
 }
 vec2 wakeLines(vec2 road,float lensRange){
   float aa=max(.0004,.566*fwidth(road.y));
   if(lensRange>70.||aa>.237)return vec2(0.);
   vec2 tracks=max(tyre(0.,road,aa),tyre(1.,road,aa));
   tracks=max(tracks,max(tyre(2.,road,aa),tyre(3.,road,aa)));
   return min(vec2(1.),tracks)*(1.-smoothstep(34.,70.,lensRange));
 }
`
