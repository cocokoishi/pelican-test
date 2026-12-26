import { T, group, mesh, box, rod } from '../shape.js'
import { batch, round, cone } from '../scenery.js'
import { axle } from './road.js'

export const ink = 0x153551,
  scarlet = 0xf44521,
  parchment = 0xfff7d3
export const pigments = { J: 0x00af96, W: 0x6551d8, T: 0xe77918 }
const varnish = [0x06988e, 0x225db4, 0xeb5536, 0x286681, 0xd24524, 0xba569b, 0x3a6894, 0x15557b]
const plank = [0xefb374, 0xffc06b, 0xe69c56, 0xd99164, 0xdd884b, 0xf9c48c, 0xaed7de, 0xe69e6c]
const wood = 0x98472f
const butter = 0xffb32e

// A continuous hilly deck with sharp, separately shaded fascia and beams.
// Tiles share their end sections. The upper surface and the contact solver
// sample the same function, including at tile boundaries.
function deck(course, start, end) {
  const region = course.route.region
  const trim = varnish[region]
  const sand = plank[region]
  const section = [
    [-1.922, -0.399, -1.922, -0.132, trim],
    [-1.922, -0.132, -1.87, -0.025, parchment],
    [-1.87, -0.025, -1.82, 0, trim],
    [-1.82, 0, -1.56, 0, trim],
    [-1.56, 0, -1.489, 0, parchment],
    [-1.489, 0, 1.489, 0, sand],
    [1.489, 0, 1.56, 0, parchment],
    [1.56, 0, 1.82, 0, trim],
    [1.82, 0, 1.895, -0.043, parchment],
    [1.895, -0.043, 1.895, -0.155, trim],
    [1.895, -0.155, 1.894, -0.193, butter],
    [1.894, -0.193, 1.89, -0.358, wood],
    [1.89, -0.358, 1.84, -0.408, 0x783c30],
    [1.84, -0.408, -1.922, -0.399, 0x632d28],
  ]
  const pts = [],
    colors = [],
    normals = [],
    idx = []
  // Five samples per metre resolve the tightest roller to sub-pixel accuracy.
  for (let k = 0; k <= (end - start) * 5; k++) {
    const x = start + k * 0.2,
      { h, m } = course.road.point(x)
    for (let j = 0; j < section.length; j++) {
      const [z, y, z1, y1, c] = section[j]
      const col = new T.Color(c)
      const from = pts.length / 3
      pts.push(x, h + y, z, x, h + y1, z1)
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b)
      const dz = z1 - z,
        dy = y1 - y
      const norm = Math.hypot(m * dz, dz, dy)
      for (let side = 0; side < 2; side++) normals.push((-m * dz) / norm, dz / norm, -dy / norm)
      if (k) {
        const back = from - 2 * section.length
        idx.push(back, back + 1, from, from, back + 1, from + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setIndex(idx)
  return geo
}
export function curve(d) {
  return 0.171 * Math.sin(0.011 * d) + 0.093 * Math.sin(0.023 * d)
}
export function offsetZ(x, bend) {
  const distance = Math.max(0, Math.abs(x) - 3)
  return (bend * distance * distance) / Math.sqrt(364 + distance * distance)
}
function surface(bend, paint) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.customProgramCacheKey = () => (paint ? 'trailDeck' : 'piers')
  mat.onBeforeCompile = (program) => {
    program.uniforms.trailBend = bend
    program.vertexShader =
      'uniform float trailBend;varying vec3 deckCoord;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   deckCoord=position;
   float u=max(abs((modelMatrix*vec4(position,1.)).x)-3.,0.);
   transformed.z+=trailBend*u*u*inversesqrt(364.+u*u);
  `,
      )
    if (!paint) return
    program.fragmentShader =
      'varying vec3 deckCoord;\n' +
      program.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float q=deckCoord.x;
   float z=abs(deckCoord.z);
   if(z<1.4889){
    float line=abs(fract(1.32*q)-.5);
    float plank=floor(q*1.32);
    float a=sin(33.1*plank);
    diffuseColor.rgb*=.975+a*.027;
    float w=max(.008,fwidth(q)*.71);
    diffuseColor.rgb*=1.-.25*smoothstep(.486-w,.497+w,line);
    diffuseColor.rgb*=1.+.018*sin(51.*q+sin(z*7.+q*1.125)*2.);
    float bolt=length(vec2(line-.371,(z-1.315)*1.32));
    diffuseColor.rgb*=1.-.45*(1.-smoothstep(.018,.055,bolt));
   }else if(z>1.56&&z<1.82){
    float q2=abs(fract(q*.5)-.5);
    if(q2>.43)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.85,.6),.96);
   }
  `,
      )
  }
  return mat
}
function structures(g, c, start, end) {
  const paint = varnish[c.route.region]
  for (let j = start; j < end; j += 4) {
    const h = c.road.point(j).h - 0.331
    const y = (h - 1.57) / 2
    box(g, wood, j, h - 0.046, 0, 0.38, 0.244, 3.77)
    box(g, paint, j, h - 0.176, 0, 0.434, 0.088, 3.5)
    for (const side of [-1, 1]) {
      const z = side * 1.122
      box(g, 0xaf5736, j, y, z, 0.295, h + 1.58, 0.331)
      box(g, 0x71382d, j, -0.76, z, 0.385, 1.01, 0.43)
      box(g, paint, j, h - 0.892, z, 0.39, 0.167, 0.428)
      box(g, butter, j, h - 1.061, z, 0.369, 0.062, 0.41)
      for (const dir of [-1, 1]) {
        rod(g, wood, [j, h - 1.221, z], [j + dir * 0.932, h - 0.242, z], 0.078)
        rod(g, 0x833727, [j, h - 1.347, z], [j, h - 0.248, z + side * 0.599], 0.072)
      }
    }
    const x = j + 2
    const { h: high } = c.road.point(x)
    const z = -1.79
    cone(g, parchment, x, high + 0.351, z, 0.061, 0.091, 0.701, 10)
    cone(g, paint, x, high + 0.517, z, 0.072, 0.087, 0.137, 10)
    round(g, butter, x, high + 0.701, z, 0.089, 0.069, 0.089)
    for (let n = 0; n < 4; n++) {
      const a = n * 0.25,
        b = a + 0.25
      const point = (k) => [x + 4 * k, c.road.point(x + 4 * k).h + 0.552 - 0.25 * Math.sin(Math.PI * k), z]
      rod(g, parchment, point(a), point(b), 0.025)
    }
    // Signal pennants flutter above the side of the pier, well behind the line.
    if (j % 24 === 0) {
      const pole = high + 1.53
      cone(g, parchment, x, pole, z - 0.3, 0.036, 0.065, 3.06, 10)
      round(g, butter, x, pole + 1.53, z - 0.3, 0.089, 0.089, 0.089)
      const geom = new T.BufferGeometry()
      geom.setAttribute(
        'position',
        new T.Float32BufferAttribute([0, 0, 0, -1.112, -0.282, -0.061, 0, -0.64, 0], 3),
      )
      geom.computeVertexNormals()
      mesh(g, geom, j % 48 === 0 ? scarlet : paint, x, pole + 1.421, z - 0.3)
      for (let n = 0; n < 2; n++)
        box(g, parchment, x - 0.127 - n * 0.149, pole + 1.104, z - 0.284, 0.068, 0.417 - 0.098 * n, 0.017)
    }
  }
}
function floorContact(scene) {
  const pads = [-axle, axle, 0].map((x) => {
    const pad = new T.Mesh(
      new T.PlaneGeometry(x ? 1.712 : 5.92, x ? 0.617 : 2.34),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: 0 } },
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;uniform float strength;void main(){float a=1.-smoothstep(.0,.5,length(v-.5));gl_FragColor=vec4(.19,.057,.046,a*a*strength);}',
      }),
    )
    scene.add(pad)
    return { x, pad }
  })
  return (s) => {
    for (const { x, pad } of pads) {
      const local = x * Math.cos(s.pitch)
      const { h, m } = s.course.road.point(s.x + local)
      pad.position.set(local, h + 0.022, 0)
      pad.rotation.set(-Math.PI / 2, 0, Math.atan(m), 'ZXY')
      pad.material.uniforms.strength.value = x
        ? 0.672 * Math.max(0, 1 - s.altitude * 2)
        : 0.193 / (1 + s.altitude)
    }
  }
}
export function pier(root) {
  const bend = { value: 0 }
  const dir = group(root)
  const top = surface(bend, true),
    legs = surface(bend, false)
  let course = null
  const shadows = floorContact(root)
  let tiles = []
  function clear() {
    for (const tile of tiles)
      tile.g.traverse((o) => {
        if (o.isMesh) o.geometry.dispose()
      })
    tiles = []
    dir.clear()
  }
  function tile(c, k) {
    const start = k * 32,
      end = start + 32
    const g = group(dir)
    const bridge = mesh(g, deck(c, start, end), top)
    bridge.castShadow = false
    const base = group(g)
    structures(base, c, start, end)
    batch(base, legs)
    return { g, k }
  }
  return {
    clear,
    draw(s) {
      if (course !== s.course) {
        course = s.course
        clear()
      }
      dir.position.x = -s.x
      bend.value = curve(s.x)
      const first = Math.floor(s.x / 32)
      // Keep only the neighbouring spans resident. Build the next span
      // outside the frustum, then recycle geometry behind the camera.
      for (let k = first - 2; k <= first + 3; k++)
        if (!tiles.some((tile) => tile.k === k)) tiles.push(tile(course, k))
      for (let i = tiles.length - 1; i >= 0; i--) {
        const { g, k } = tiles[i]
        if (k >= first - 2 && k <= first + 3) continue
        dir.remove(g)
        g.traverse((o) => {
          if (o.isMesh) o.geometry.dispose()
        })
        tiles.splice(i, 1)
      }
      shadows(s)
    },
  }
}
