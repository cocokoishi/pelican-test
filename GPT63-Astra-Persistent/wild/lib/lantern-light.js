import { T, V, C, smooth } from './space.js'
// WebGL light counts are normally shader specializations. Push a bounded
// set of moving emitters into the existing physical material so approaching
// a festival row cannot invalidate the pelican, wheels or road programs.
export const lampCapacity = 8
export const lampDeclarations = `
 uniform vec4 lampFalloff[${lampCapacity}];
 uniform vec3 lampRadiance[${lampCapacity}];
 uniform int litSpans;
`
export const lamplight = `
 #if defined(RE_Direct)
 if(litSpans>0){
   for(int lightNo=0;lightNo<${lampCapacity};lightNo++){
     if(lightNo>=litSpans)break;
     vec4 emitter=lampFalloff[lightNo];
     vec3 displacement=(viewMatrix*vec4(emitter.xyz,1.)).xyz-geometryPosition;
     float distSq=dot(displacement,displacement);
     float cut=distSq*emitter.w;
     if(cut>=1.)continue;
     float inside=max(.0,1.-cut*cut);
     float energy=inside*inside/(distSq+.61);
     IncidentLight lanternInfo;
     lanternInfo.visible=true;
     lanternInfo.direction=displacement*inversesqrt(max(.0001,distSq));
     lanternInfo.color=lampRadiance[lightNo]*energy;
     RE_Direct(lanternInfo,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
   }
 }
 #endif
`
export function nightLights() {
  const location = Array.from({ length: lampCapacity }, () => new T.Vector4())
  const colors = Array.from({ length: lampCapacity }, () => C(0x000000))
  const uniforms = {
    lampFalloff: { value: location },
    lampRadiance: { value: colors },
    litSpans: { value: 0 },
  }
  const pool = [],
    active = []
  const ref = V()
  const target = V()
  function begin(pose) {
    ref.copy(pose.origin)
    target.copy(ref).addScaledVector(pose.forward, 7.17)
    active.length = 0
    uniforms.litSpans.value = 0
  }
  function emit(point, color, watts, radius) {
    const distance = target.distanceTo(point)
    if (distance > radius * 2.47 || watts < 0.001) return
    const n = active.length
    let lamp = pool[n]
    if (!lamp) {
      lamp = { color: C(0x000000), pos: V(), priority: 0, inverse: 1 }
      pool.push(lamp)
    }
    const influence = 1 - smooth(1.48 * radius, 2.47 * radius, distance)
    lamp.color.set(color).multiplyScalar(watts * influence)
    lamp.priority = (watts * influence) / (12.731 + distance * distance)
    lamp.pos.copy(point).sub(ref)
    lamp.inverse = 1 / (radius * radius)
    active.push(lamp)
  }
  function finish() {
    const n = Math.min(active.length, lampCapacity)
    uniforms.litSpans.value = n
    if (!n) return
    if (active.length > lampCapacity) active.sort((a, b) => b.priority - a.priority)
    for (let i = 0; i < n; i++) {
      const obj = active[i]
      location[i].set(obj.pos.x, obj.pos.y, obj.pos.z, obj.inverse)
      colors[i].copy(obj.color)
    }
  }
  return { begin, emit, finish, uniforms }
}
