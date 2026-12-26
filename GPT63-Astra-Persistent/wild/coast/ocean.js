import { T, C, TAU, cos, sin, sqrt, wrap, part, group } from '../lib/space.js'
import { imageMap } from '../lib/stock.js'
import { skyGLSL } from '../lib/daylight.js'

export const waterAssets = ['land/swell.webp']
// Wavelength in metres, height of one side, direction, phase and steepness.
const spectrum = [
  [37, 0.273, 0.456, 2.941],
  [22, 0.194, 0.823, 5.34],
  [17.194, 0.149, 0.13, 0.83],
  [13.41, 0.108, 1.33, 0.41],
  [10.97, 0.081, -0.183, 4.93],
  [8.813, 0.061, 0.634, 1.68],
  [7.036, 0.056, 0.184, 1.31],
  [5.72, 0.047, 1.101, 1.31],
  [4.579, 0.036, 0.324, 0.961],
  [3.791, 0.028, -0.409, 0.148],
]
const waveField = `
 uniform vec4 swell[${spectrum.length}];
 uniform vec2 origin;
 uniform float oceanEnergy;
 varying vec3 seaPoint;
 varying vec2 farSlope;
 varying vec2 anchor;
 varying float elevation;
 void main(){
   vec2 xz=position.xz;
   float distanceOut=length(xz);
   vec2 drift=vec2(0.);
   vec2 slope=vec2(0.);
   float h=0.;
   for(int i=0;i<${spectrum.length};i++){
     vec4 wave=swell[i];
     float w=length(wave.xy);
     float phase=dot(wave.xy,xz)+wave.z;
     float amount=wave.w*oceanEnergy*(1.-smoothstep(157.,417.,distanceOut*w));
     h+=amount*sin(phase);
     slope+=wave.xy*amount*cos(phase);
     drift+=wave.xy*(amount/w)*cos(phase)*.623;
   }
   elevation=h;
   anchor=xz+origin;
   farSlope=slope;
   seaPoint=(modelMatrix*vec4(xz.x+drift.x,h,xz.y+drift.y,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(seaPoint,1.);
 }
`
const waterField = `
 ${skyGLSL}
 uniform vec3 deepWater;
 uniform vec3 shoalWater;
 uniform vec3 marineAir;
 uniform float oceanEnergy;
 uniform float waterTime;
 uniform sampler2D spectrumMap;
 uniform vec2 landSide;
 uniform float seaLevel;
 uniform vec4 shelves[10];
 uniform vec4 lampRefl;
 uniform vec4 upwelling;
 varying vec3 seaPoint;
 varying vec2 farSlope;
 varying vec2 anchor;
 varying float elevation;
 float reefDistance(vec4 islet,vec2 p){
   vec2 dim=max(islet.zw,vec2(.01));
   return (length((p-islet.xy)/dim)-1.)*min(dim.x,dim.y);
 }
 void main(){
   vec3 ray=normalize(seaPoint-cameraPosition);
   float d=length(seaPoint-cameraPosition);
   vec2 tile=anchor/32.;
   // Four differently directed wave trains move at their own velocities.
   // Separate domains for long swell, capillary waves and breaking crests.
   float t=waterTime;
   vec3 a=texture2D(spectrumMap,tile-t*vec2(.0121,.0291)).rgb-.5;
   vec3 b=texture2D(spectrumMap,tile.yx*2.+t*vec2(.0394,-.0211)+a.xy*.0079).rgb-.5;
   vec3 c=texture2D(spectrumMap,tile*4.+t*vec2(-.0544,.00891)).rgb-.5;
   vec3 ripples=texture2D(spectrumMap,tile.yx*8.+t*vec2(.00967,-.048)).rgb-.5;
   vec2 fine=a.xy*.258+b.yx*.176+c.xy*.126+ripples.yx*.093;
   float distanceFade=1.-smoothstep(51.,276.,d);
   vec2 slope=farSlope+fine*oceanEnergy*(.671+.329*distanceFade);
   vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
   float nv=clamp(dot(-ray,N),.0,1.);
   vec3 reflected=reflect(ray,N);
   reflected.y=max(.003,reflected.y*.913);
   reflected=normalize(reflected);
   float edge=1.-nv;
   float fresnel=.025+.936*pow(edge,4.65);
   // A shallow breaker follows each exposed stack, including the island
   // under the lighthouse. Persistent whitewater trails the advancing foam.
   vec2 p=seaPoint.xz;
   float bed=-dot(landSide,p)-13.77;
   for(int i=0;i<10;i++)bed=min(bed,reefDistance(shelves[i],p));
   float nearLedge=1.-smoothstep(1.,21.,bed+elevation*3.);
   float crest=.78*elevation+.29*a.z+.167*b.z+.15*c.z+.085*ripples.z;
   float ridge=sin(bed*1.55+t*1.771+crest*4.42);
   float wash=(1.-smoothstep(-1.,6.1,abs(bed)+2.41*a.y+1.436*ridge+elevation));
   float bubbles=clamp(.47+.411*b.z+.48*c.y+.42*a.x+.36*ripples.z+.151*ridge,.0,1.);
   float breakwater=wash*smoothstep(.236,.74,bubbles+wash*.15);
   float seaFoam=smoothstep(.271,.583,crest-.084*farSlope.x)*smoothstep(.434,.83,bubbles)*.483;
   float white=clamp(breakwater+.74*seaFoam,0.,1.);
   if(upwelling.w>.001){
     float fall=smoothstep(-.111,.91,upwelling.z);
     float clock=max(.0,upwelling.z+mix(1.15,-.72,fall));
     float d0=length(p-upwelling.xy+vec2(.51,.317)*elevation+.37*farSlope);
     float r=1.86+clock*4.16;
     float swell=1.-smoothstep(.28*r,r+1.41,d0+3.4*a.y-.6*b.z);
     float ring=1.-smoothstep(.71,2.74,abs(d0-r+elevation*.88+b.z*.86));
     float force=mix(1.,.38,smoothstep(.38,1.62,clock));
     white=clamp(white+upwelling.w*(.78*force*swell+.71*ring)*(.36+1.05*bubbles+.336*c.z),.0,1.);
   }
   float scattered=mix(1.,.117,nightTime);
   float sunSide=clamp(dot(solarDir,N),.0,1.);
   vec3 water=mix(deepWater,shoalWater,nearLedge*.834);
   water*=scattered*(.491+.49*sunSide+.277*max(-.54,crest)+.211*max(.0,-ray.y));
   float forwardLens=pow(max(0.,dot(ray,solarDir)),8.);
   water+=vec3(.018,.114,.117)*forwardLens*(.49+crest)*scattered;
   vec3 reflection=min(skyRadiance(reflected),vec3(4.71));
   float glint=max(0.,1.-dot(reflected,solarDir));
   float blur=1.+12.*smoothstep(49.,321.,d);
   float ping=exp(-4217.*glint/blur)*18.79/blur+exp(-411.*glint)*1.173;
   vec3 sun=solarColor*ping*solarFlux;
   vec3 color=mix(water,reflection*.728,fresnel)+sun*(.128+.896*fresnel);
   vec3 foam=mix(vec3(.573,.638,.641),vec3(.914,.941,.902),bubbles);
   color=mix(color,foam*scattered*(.657+.53*sunSide)+.29*sun,.829*white);
   vec3 beacon=vec3(lampRefl.x,seaLevel+lampRefl.z,lampRefl.y)-seaPoint;
   float beam=pow(max(.0,dot(reflected,normalize(beacon))),181.);
   color+=vec3(1.,.629,.227)*lampRefl.w*beam*fresnel/(1.+dot(beacon,beacon)*.0009);
   float haze=1.-exp(-max(.0,d-26.)*.00371);
   vec3 mist=mix(marineAir,min(skyRadiance(normalize(vec3(ray.x,.002,ray.z))),vec3(1.5)),.35);
   mist+=solarColor*solarFlux*forwardLens*.109;
   color=mix(color,mist,haze*.919);
   gl_FragColor=vec4(max(vec3(.0002),color),1.);
   #include <colorspace_fragment>
 }
`
function oceanMesh() {
  const n = 246,
    m = 288
  const p = [],
    idx = []
  for (let i = 0; i <= n; i++) {
    const r = 9.6 * (Math.exp((i / n) * 5.352) - 1)
    for (let j = 0; j < m; j++) {
      const angle = (j * TAU) / m
      p.push(r * cos(angle), 0, r * sin(angle))
      if (i < n) {
        const a = i * m + j,
          b = i * m + ((j + 1) % m)
        idx.push(a, b, a + m, a + m, b, b + m)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  return g
}
export function ocean(parent, daylight) {
  const root = group(parent, 'Tidal shelf')
  const phases = spectrum.map(([wavelength, amp, theta]) => {
    const k = TAU / wavelength
    return new T.Vector4(k * sin(theta), k * cos(theta), 0, amp)
  })
  const charts = Array.from({ length: 10 }, () => new T.Vector4(10000, 10000, 1, 1))
  const uniforms = {
    ...daylight.sky,
    spectrumMap: { value: imageMap(waterAssets[0], [1, 1], { anisotropy: 16 }) },
    swell: { value: phases },
    shelves: { value: charts },
    origin: { value: new T.Vector2() },
    deepWater: { value: C(0x145469) },
    shoalWater: { value: C(0x318888) },
    upwelling: { value: new T.Vector4(0, 0, 0, 0) },
    lampRefl: { value: new T.Vector4(1000, 1000, 1, 0) },
    seaLevel: { value: 0 },
    oceanEnergy: { value: 1 },
    waterTime: { value: 0 },
    landSide: { value: new T.Vector2() },
    marineAir: { value: C(0xc6d2d6) },
  }
  const material = new T.ShaderMaterial({
    name: 'Swell and whitewater',
    uniforms,
    vertexShader: waveField,
    fragmentShader: waterField,
    side: T.DoubleSide,
  })
  const water = part(root, 'Wind over water', oceanMesh(), material, 0, 0, 0, false)
  water.receiveShadow = false
  water.frustumCulled = false
  water.renderOrder = 7
  function move(t, pose, look = {}, reefs = [], beacon) {
    const { origin, right } = pose
    const { energy = 1, deep = 0x145469, shallow = 0x438e8a } = look
    uniforms.waterTime.value = t % 8192
    uniforms.shoalWater.value.set(shallow)
    uniforms.deepWater.value.set(deep)
    uniforms.oceanEnergy.value = energy
    uniforms.marineAir.value.set(daylight.current.fog)
    uniforms.landSide.value.set(right.x, right.z).normalize()
    uniforms.origin.value.set(wrap(origin.x, 512), wrap(origin.z, 512))
    uniforms.seaLevel.value = -origin.y
    root.position.y = -origin.y
    for (let i = 0; i < phases.length; i++) {
      const [wl, , , phase] = spectrum[i],
        k = TAU / wl
      const q = phases[i]
      q.z = wrap(origin.x * q.x + origin.z * q.y - t * sqrt(9.81 * k) + phase, TAU)
    }
    for (let i = 0; i < charts.length; i++) {
      const ledge = reefs[i]
      if (!ledge) charts[i].set(10000, 10000, 1, 1)
      else charts[i].set(ledge.x - origin.x, ledge.z - origin.z, ledge.rx, ledge.rz)
    }
    if (beacon) uniforms.lampRefl.value.set(beacon.x - origin.x, beacon.z - origin.z, beacon.y, beacon.glow)
    else uniforms.lampRefl.value.w = 0
  }
  return { root, move, uniforms }
}
