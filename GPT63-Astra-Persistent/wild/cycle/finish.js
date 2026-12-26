import { T, metal, solid } from '../lib/space.js'
import { mottled } from '../lib/grain.js'
import { imageMap } from '../lib/stock.js'

const linen = 'ride/linen-normal.jpg'
export const rideTextures = ['albedo', 'nor_gl', 'rough']
  .map((id) => 'ride/leather-' + id + '.jpg')
  .concat(linen)

function lacquer(label, colour, gloss = 0.181) {
  const base = new T.MeshPhysicalMaterial({
    name: label,
    color: colour,
    metalness: 0.496,
    roughness: 0.326,
    clearcoat: 0.928,
    clearcoatRoughness: gloss,
    specularIntensity: 1,
  })
  // A continuous top clearcoat over metallic flakes. Bright chips reveal
  // the copper-rich primer only in a few small islands of worn paint.
  return mottled(
    base,
    'lacquer',
    `
   float salt=smoothstep(.723,.841,.441*cloud.r+.317*cell.b+.242*pore.g);
   float fleck=smoothstep(.671,.856,pore.y*.723+cell.x*.277);
   float chip=salt*fleck;
   diffuseColor.rgb*=.898+.138*cloud.r+.086*cell.y;
   diffuseColor.rgb+=vec3(.018,.021,.016)*pow(pore.z,6.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.473,.296,.141),.53*chip);
 `,
    `
   roughnessFactor=clamp(roughnessFactor*(.761+.257*cell.r+.183*pore.w)+.39*chip,.097,.94);
 `,
  )
}
export function oxidized(m, amount = 0.128) {
  return mottled(
    m,
    'machined' + amount,
    `
   float stain=smoothstep(.512,.855,cell.z*.48+cloud.w*.32+pore.y*.20);
   float grime=smoothstep(.522,.926,cell.z*.274+cell.g*.671+pore.x*.055);
   float brushed=texture2D(tissueNoise,skin*vec2(.164,5.142)+cloud.bg*.013).a;
   float etch=${amount.toFixed(4)};
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.129,.082,.037),etch*stain);
   diffuseColor.rgb*=1.-etch*.73*(brushed*grime+.14*pore.b);
 `,
    `
   roughnessFactor=clamp(roughnessFactor*(.746+.231*brushed+.31*pore.r)+etch*.641*stain*grime,.074,.904);
 `,
  )
}
export function gum(color = 0x282726, rough = 0.768) {
  return mottled(
    solid(color, rough),
    'gum',
    `
    float dust=smoothstep(.52,.883,.552*cloud.z+.274*cell.w+.174*pore.x);
    diffuseColor.rgb*=.82+.176*cell.b+.17*pore.r;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.094,.061),.24*dust);
 `,
    `
    roughnessFactor*=.81+.274*pore.b+.139*cell.x;
 `,
  )
}
export function hide(color = 0xffd6ad, repeat = [0.901, 0.462], rough = 0.831) {
  const m = new T.MeshStandardMaterial({
    name: 'Oiled hide',
    color,
    roughness: rough,
    metalness: 0.021,
    map: imageMap(rideTextures[0], repeat, { srgb: true }),
    normalMap: imageMap(rideTextures[1], repeat),
    normalScale: new T.Vector2(0.513, -0.513),
    roughnessMap: imageMap(rideTextures[2], repeat),
    side: T.DoubleSide,
  })
  return mottled(
    m,
    'hide',
    `
   float abrasion=smoothstep(.647,.839,.63*cloud.r+.188*cell.y+.182*pore.w);
   diffuseColor.rgb*=.861+.11*pore.r+.183*cloud.x;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.491,.247,.112),.288*abrasion);
 `,
    `
   roughnessFactor=clamp(roughnessFactor+.21*abrasion,.161,.882);
 `,
  )
}
export function waxedCloth(color) {
  const m = solid(color, 0.812, { side: T.DoubleSide })
  m.name = 'Waxed canvas'
  m.normalMap = imageMap(linen, [1, 1])
  m.normalScale = new T.Vector2(0.383, -0.383)
  return mottled(
    m,
    'waxed',
    `
    vec2 warp=vec2(vAnatomical.x+vAnatomical.z*.731,vAnatomical.y)*1242.;
    vec2 a=sin(warp*6.283185);
    vec2 aa=1.-smoothstep(vec2(.08),vec2(.82),fwidth(warp));
    float weave=dot(aa,a)*.061;
    float faded=smoothstep(.578,.833,.49*cloud.w+.364*cell.z+.146*pore.w);
    diffuseColor.rgb*=.868+.147*cloud.g+.089*pore.b+weave;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.334,.252),.225*faded);
 `,
    `
    roughnessFactor=clamp(roughnessFactor*(.831+.163*cloud.b+.162*cell.w)+.2*weave,.32,.966);
 `,
  )
}
export function workshop() {
  const surfaces = {
    enamel: lacquer('Deep bottle green', 0x104439),
    panel: lacquer('Daybreak ivory', 0xead5a0, 0.23),
    claret: lacquer('Oxide marking', 0x942c1d),
    brass: oxidized(metal(0xe4aa57, 0.268, 0.931), 0.24),
    copper: oxidized(metal(0xd98759, 0.229, 0.91), 0.28),
    nickel: oxidized(metal(0xe8e8e0, 0.172, 0.972), 0.105),
    alloy: oxidized(metal(0xd0d0c8, 0.283, 0.921), 0.174),
    aged: oxidized(metal(0x77766d, 0.362, 0.896), 0.204),
    black: oxidized(metal(0x2f302e, 0.311, 0.82), 0.134),
    spokes: metal(0xe2e4e1, 0.217, 0.944),
    pinstripe: metal(0xe8c381, 0.267, 0.766),
    rubber: gum(),
    cork: gum(0x463027, 0.697),
    tread: gum(0x272623, 0.832),
    seal: solid(0x181914, 0.681),
    hide: hide(0xffd6ab),
    harness: hide(0xc79077, [0.64, 0.143], 0.918),
    barTape: hide(0xffc996, [0.34, 0.251], 0.836),
    canvas: waxedCloth(0xa88b54),
    thread: solid(0xcbac78, 0.921),
    maroon: solid(0x662519, 0.848),
    white: solid(0xe5e0ce, 0.744),
    reflector: new T.MeshPhysicalMaterial({
      color: 0xa91f0a,
      metalness: 0.45,
      roughness: 0.175,
      clearcoat: 0.97,
      emissive: 0x5a0601,
      emissiveIntensity: 0.481,
    }),
    amber: new T.MeshPhysicalMaterial({
      color: 0xc25704,
      metalness: 0.283,
      roughness: 0.181,
      clearcoat: 0.95,
      emissive: 0x873402,
      emissiveIntensity: 0.234,
    }),
  }
  for (const [id, m] of Object.entries(surfaces)) if (!m.name) m.name = id
  return surfaces
}
