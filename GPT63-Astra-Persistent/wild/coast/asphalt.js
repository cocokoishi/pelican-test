import { T, V, lerp, wrap, sin, cos, grid, attr, part, group } from '../lib/space.js'
import { materialPair, packedMaps } from '../lib/pbr.js'
import { curvePaint } from '../race/bends.js'
import { inChannel } from '../race/lines.js'
import { grain } from '../lib/grain.js'
import { wheelprints, wheelShader } from './wheelprints.js'
import { centre, track, shoulder, inland } from './track.js'

export const roadAssets = [...materialPair('land/asphalt_02'), ...materialPair('land/worn_asphalt')]
export const sectionLength = 48

const field = `
varying vec2 vRoad;
varying vec3 vRoadWorld;
varying float vApex;
uniform float cornerLoad;
uniform sampler2D gravel;
uniform sampler2D gravelN;
uniform sampler2D gradeNoise;
uniform sampler2D reflector;
uniform mat4 wetCamera;
uniform vec4 wetWindow;
uniform float hasFilm;
uniform float tideTime;
uniform float wet;
uniform float flakes;
uniform float rainfall;
uniform float sandWear;
uniform vec3 frontAxle;
uniform vec3 rearAxle;
uniform vec3 ahead;
uniform vec3 across;
uniform float contact;
${wheelShader}
vec2 ring(vec2 coords,float scale,float tempo){
  vec2 local=coords*scale;
  vec2 key=(floor(local)+.5)/256.;
  vec4 drop=textureLod(gradeNoise,key,0.);
  float elapsed=fract(tideTime*tempo+drop.w);
  vec2 center=fract(local)-(.344+.312*drop.xy);
  float distanceToDrop=length(center);
  float radius=.308*elapsed+.017;
  float d=distanceToDrop-radius;
  float pulse=(1.-smoothstep(.0,.147,abs(d)))*sin(d*73.);
  float weight=smoothstep(.0,.107,elapsed)*(1.-smoothstep(.33,.94,elapsed));
  return center/max(.001,distanceToDrop)*weight*pulse;
}
float paintLine(float offset,float width){
 float edge=max(.00091,fwidth(offset)*.512);
 return 1.-smoothstep(width-edge,width+edge,abs(offset));
}
float footprint(vec3 wheel){
 vec3 d=vRoadWorld-wheel;
 vec2 r=vec2(dot(ahead,d),dot(across,d));
 vec2 area=r*r;
 return .784*exp(-dot(area,vec2(215.,1933.)))+.278*exp(-dot(area,vec2(34.,94.)));
}
`
const paving = `
 #include <map_fragment>
 // The sampling domain repeats after 384 m, well outside the view.
 vec2 p=vRoad;
 vec4 cloud=texture2D(gradeNoise,p*vec2(1./384.,.0069));
 vec4 patchy=texture2D(gradeNoise,p*vec2(4./384.,.01359)+cloud.zy*.00214);
 vec4 rock=texture2D(gradeNoise,p*vec2(27./384.,.1077)+patchy.yx*.00531);
 vec4 grains=texture2D(gradeNoise,p*vec2(121./384.,.3381));
 vec2 gravelUV=vec2(p.x*.25+p.y*.024,p.y*.25)+.032*cloud.xw;
 vec3 secondColor=texture2D(gravel,gravelUV).rgb;
 vec3 coarse=texture2D(gravelN,gravelUV).xyz;
 float stripeShift=(rock.r-.5)*.0071+(patchy.z-.5)*.0082;
 float curb=5.12-abs(p.y);
 float verge=1.-smoothstep(.05,.389,curb+.134*(rock.z-.5)+.057*cloud.w);
 float edgeBlend=clamp(.157+.174*cloud.x+.41*verge+(.165+.32*sandWear)*patchy.r,.03,.947);
 vec3 micro=mix(texture2D(normalMap,vNormalMapUv).xyz,coarse,edgeBlend);
 vec3 base=mix(diffuseColor.rgb,secondColor*vec3(1.19,1.325,1.54),edgeBlend);
 float faded=smoothstep(.1,.9,cloud.x*.463+cloud.g*.182+patchy.w*.355);
 float bitumen=mix(.739,1.24,faded);
 // Fine tar seams wind through the aggregate. The derivative guard fades
 // subpixel fissures in the distance.
 float joint=cloud.z+.146*(patchy.x-.5)+.027*(rock.x-.5);
 float e=max(.00072,fwidth(joint));
 float fissure=(1.-smoothstep(.002,.004+e*.5,abs(joint-.512)))*min(1.,.012/e);
 fissure*=smoothstep(.412,.688,patchy.b);
 vec2 rolling=vec2(p.y+.452,p.y-.611);
 float rubber=exp(-7.1*rolling.x*rolling.x)+exp(-9.5*rolling.y*rolling.y);
 bitumen*=1.-.489*fissure-.102*rubber;
 vec3 aggregate=base*vec3(.931,.992,1.057)*bitumen;
 aggregate=mix(aggregate,secondColor*vec3(1.48,1.22,1.03),verge*.61+sandWear*.137);
 // Weathered, warm white shoulders and the old broken centre marking.
 float axis=p.y+stripeShift;
 float edge=paintLine(curb-.339+stripeShift,.0413);
 float dash=paintLine(axis,.0472);
 float stripe=abs(fract(p.x/8.+.156)-.5);
 float fade=max(.00036,.5*fwidth(stripe));
 dash*=1.-smoothstep(.247-fade,.247+fade,stripe);
 float porous=.41*micro.b+.28*grains.x+.18*rock.r+.13*patchy.y;
 float flecks=smoothstep(.327,.621,porous)*(.49+.351*patchy.x+.209*cloud.z);
 float mark=clamp(max(edge,dash)*flecks*(1.-.821*fissure),0.,1.);
 vec3 latex=mix(vec3(.684,.647,.501),vec3(.702,.476,.136),dash);
 aggregate=mix(aggregate,latex*(.69+.27*rock.y+.14*grains.g),mark);
 // Painted aqua and ivory blocks follow the *inside* edge. Three
 // scratched strokes mark the clip, while both racing lanes stay open.
 float bankSide=sign(vApex)*p.y;
 float visibleBend=smoothstep(.017,.927,abs(vApex));
 float railPaint=paintLine(bankSide-4.428+stripeShift,.293);
 float chevronPhase=abs(fract(p.x/3.+bankSide*.26)-.5);
 float alternation=smoothstep(.231,.278,chevronPhase);
 float pinstripe=paintLine(bankSide-2.167+stripeShift,.031);
 float curveDash=abs(fract(p.x/6.+.238*abs(bankSide-3.071))-.5);
 float tip=paintLine(curveDash,.063)*paintLine(bankSide-3.071,.438);
 float lineInk=visibleBend*(railPaint+.791*pinstripe+tip)*(.722+.236*patchy.y)*(1.-.68*fissure);
 vec3 whiteInk=vec3(.682,.703,.562);
 vec3 seaInk=vec3(.022,.493,.383);
 vec3 curveInk=mix(seaInk,whiteInk,alternation*railPaint);
 aggregate=mix(aggregate,curveInk*(.712+.276*grains.y+.128*rock.z),clamp(lineInk,0.,1.));
 // Patches of rain collect in the low spots and at the repaired edge.
 float runoff=cloud.y*.347+patchy.x*.241+cloud.w*.224+.115*rock.a+.073*grains.b;
 runoff+=.055*verge-.038*rubber;
 float depth=runoff+.477*wet;
 float puddle=smoothstep(.914,.986,depth)*smoothstep(.06,.737,wet);
 float damp=smoothstep(.47,.988,depth)*smoothstep(.02,.67,wet);
 vec2 swept=wakeLines(p,length(vRoadWorld));
 float waterFilm=puddle;
 puddle*=1.-.613*swept.x;
 damp*=1.-.143*swept.x;
 float deposited=swept.y*(1.-.673*wet);
 aggregate*=1.-damp*.367-puddle*.29-.39*deposited;
 aggregate*=1.-.184*swept.x*sandWear;
 float snow=smoothstep(.316,.593,cloud.z*.366+.317*patchy.z+.237*rock.g+.28*verge-.297*rubber)*flakes;
 snow*=1.-.794*swept.x;
 diffuseColor.rgb=mix(aggregate,vec3(.57,.63,.691)*(.783+.231*grains.w),snow);
`
const polish = `
 float roughnessFactor=mix(.327+.534*micro.b,.281+.24*micro.b,damp);
 roughnessFactor=mix(roughnessFactor,.087+.054*micro.b,puddle);
 roughnessFactor=mix(roughnessFactor,.799,snow);
`
const pebble = `
 vec2 slope=(micro.xy*2.-1.)*normalScale;
 vec2 wave=texture2D(gradeNoise,p*vec2(48./384.,.049)+tideTime*.0024).xy-.5;
 slope=mix(slope,.027*slope+wave*.015,puddle);
 float impactTaper=1.-smoothstep(6.3,24.78,length(vRoadWorld.xz));
 if(rainfall>.001 && impactTaper>0.){
   vec2 ripples=ring(p,2.,1.625)+.763*ring(p+vec2(.12,26.4),4.,2.25);
   slope+=.049*rainfall*waterFilm*impactTaper*ripples;
 }
 slope*=1.-.167*deposited;
 normal=normalize(tbn*normalize(vec3(slope,1.)));
`
const reflected = `
 vec4 q=wetCamera*vec4(vRoadWorld,1.);
 vec2 st=q.xy/max(.0001,q.w)*.5+.5;
 float rim=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
 float clip=smoothstep(.0,.043,rim)*step(.0,q.w)*hasFilm;
 if(clip>.0001&&damp>.014){
   vec2 error=slope*(.034+.077*damp)*mix(.47,1.39,puddle);
   // Preserve the blur's angular radius at every render scale. Only
   // the right and top edges border inactive texels of the mip pyramid.
   float ratio=min(wetWindow.x,wetWindow.y);
   float lodWet=max(0.,mix(3.95,.62,puddle)+log2(ratio));
   vec2 sampleWet=(st+error)*wetWindow.xy;
   if(ratio<.99999){
      vec2 guardWet=(1.+1.5*exp2(ceil(lodWet)))*wetWindow.zw;
      sampleWet=min(sampleWet,max(.5*wetWindow.xy,wetWindow.xy-guardWet));
   }
   vec3 mirror=textureLod(reflector,sampleWet,lodWet).rgb;
   float nv=max(0.,dot(normal,normalize(vViewPosition)));
   float fresnel=.027+.973*pow(1.-min(1.,nv),4.461);
   float gain=(.237*damp+.747*puddle)*fresnel*clip*(1.-snow);
   outgoingLight=mix(outgoingLight,min(mirror,vec3(12.)),gain);
 }
 vec3 vf=vRoadWorld-.5*(rearAxle+frontAxle);
 vec2 footprintPlane=vec2(dot(vf,ahead),dot(vf,across));
 float body=.261*exp(-dot(footprintPlane*footprintPlane,vec2(1.923,6.14)));
 float shade=clamp(footprint(frontAxle)+footprint(rearAxle)+body,0.,.941);
 outgoingLight+=curveInk*lineInk*(.124+.43*cornerLoad)*(1.-snow*.92);
 outgoingLight*=1.-shade*contact;
 #include <opaque_fragment>
`
export function roadSurface(mirror) {
  const alt = packedMaps('land/worn_asphalt')
  const prints = wheelprints()
  const uniforms = {
    ...mirror.uniforms,
    contacts: { value: prints.ink },
    nowAt: { value: 0 },
    rainfall: { value: 0 },
    gradeNoise: { value: grain() },
    gravel: { value: alt.map },
    gravelN: { value: alt.normalMap },
    tideTime: { value: 0 },
    wet: { value: 0.76 },
    sandWear: { value: 0 },
    flakes: { value: 0 },
    frontAxle: { value: V() },
    rearAxle: { value: V() },
    ahead: { value: V(1, 0, 0) },
    across: { value: V(0, 0, 1) },
    contact: { value: 1 },
    cornerLoad: { value: 0 },
  }
  const coating = new T.MeshStandardMaterial({
    name: 'Worn sealed asphalt',
    ...packedMaps('land/asphalt_02', [1, 1], { anisotropy: 16 }),
    normalScale: new T.Vector2(0.835, -0.835),
    roughness: 0.797,
  })
  coating.customProgramCacheKey = () => 'rain-on-asphalt'
  coating.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'attribute vec2 carriageway;attribute float apex;varying float vApex;varying vec2 vRoad;varying vec3 vRoadWorld;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    vRoad=carriageway;
    vApex=apex;
    vRoadWorld=(modelMatrix*vec4(transformed,1.)).xyz;
  `,
      )
    shader.fragmentShader =
      field +
      shader.fragmentShader
        .replace('#include <map_fragment>', paving)
        .replace('#include <roughnessmap_fragment>', polish)
        .replace('#include <normal_fragment_maps>', pebble)
        .replace('#include <opaque_fragment>', reflected)
  }
  function set(pose, time, { wet = 0.78, ice = 0, desert = 0, lift = 0, rain = 0 } = {}, riders) {
    prints.draw(riders, time)
    uniforms.nowAt.value = time
    uniforms.cornerLoad.value = riders?.[0]?.corner?.loaded || 0
    uniforms.rainfall.value = rain
    uniforms.tideTime.value = time % 8192
    uniforms.wet.value = wet
    uniforms.sandWear.value = desert
    uniforms.flakes.value = ice
    uniforms.frontAxle.value.copy(pose.front)
    uniforms.rearAxle.value.copy(pose.rear)
    uniforms.ahead.value.copy(pose.forward)
    uniforms.across.value.copy(pose.right)
    uniforms.contact.value = Math.exp(-Math.abs(lift) * 8)
  }
  return { coating, set, uniforms, prints }
}
export function stripGeometry(start, origin) {
  const n = 112,
    q = 12
  const uv = [],
    apex = [],
    surfaceNormals = [],
    coords = []
  const line = Array.from({ length: n + 1 }, (_, i) => track(start + (i * sectionLength) / n))
  const turn = line.map((_, i) => curvePaint(start + (i * sectionLength) / n))
  const g = grid(
    (u, v) => {
      const x = u * sectionLength
      const segment = wrap(start, 384) + x
      const border = sin((start + x) * 1.86) * 0.0118 + 0.00657 * cos((start + x) * 4.91)
      const z = lerp(shoulder, inland, v) + border * (2 * v - 1)
      const basis = line[Math.round(u * n)]
      const point = basis.locate(z, -0.00128 * z * z)
      const normal = basis.up
        .clone()
        .addScaledVector(basis.right, 0.00256 * z)
        .normalize()
      surfaceNormals.push(...normal)
      uv.push(segment / 3, z / 3)
      coords.push(segment, z)
      apex.push(turn[Math.round(u * n)])
      return point.sub(origin)
    },
    n,
    q,
    { flip: true },
  )
  g.setAttribute('uv', attr(uv, 2))
  g.setAttribute('normal', attr(surfaceNormals))
  g.setAttribute('carriageway', attr(coords, 2))
  g.setAttribute('apex', attr(apex, 1))
  const source = g.index.array
  let tail = 0
  for (let j = 0; j < n; j++) {
    if (inChannel(start + (sectionLength * (j + 0.5)) / n)) continue
    const a = j * q * 6,
      b = a + q * 6
    if (tail !== a) source.copyWithin(tail, a, b)
    tail += b - a
  }
  if (tail !== source.length) g.setIndex(new T.BufferAttribute(source.slice(0, tail), 1))
  return g
}
export function pavingRing(parent, material, reach = 5, survey) {
  const root = group(parent, 'Asphalt and lane markings')
  const pieces = new Map()
  let last = Infinity
  function place(distance, origin) {
    const tile = Math.floor(distance / sectionLength)
    if (last !== tile) {
      for (const [i, mesh] of pieces) {
        if (Math.abs(i - tile) > reach) {
          mesh.removeFromParent()
          mesh.geometry.dispose()
          pieces.delete(i)
        }
      }
      for (let i = tile - reach; i <= tile + reach; i++) {
        if (pieces.has(i)) continue
        const start = i * sectionLength
        const anchor = centre(start)
        const g = survey?.take(i, 0) ?? stripGeometry(start, anchor)
        const mesh = part(root, 'Highway ' + i, g, material, ...anchor, false)
        pieces.set(i, mesh)
      }
      last = tile
    }
    root.position.copy(origin).negate()
  }
  return { root, place, pieces }
}
