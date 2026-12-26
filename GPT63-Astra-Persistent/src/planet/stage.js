import { T, group, instanceDetails, mesh, box } from '../shape.js'
import { batch, rand, seeded, round } from '../scenery.js'
import { bicycle } from '../bike.js'
import { pelican } from '../bird.js'
import { wardrobe } from '../colors.js'
import { geography } from './shore.js'
import { universe, ocean } from './sky.js'
import { viaduct, flagPosts } from './road.js'
import { transit, tau, arc, place, seatHeight, seaLevel, count } from './orbit.js'

const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const ivory = 0xfff2c5
function compass(root) {
  const cap = group(root, 0, 0, seaLevel + 0.017)
  const center = new T.MeshLambertMaterial({ color: 0x135c89 })
  const cog = mesh(cap, new T.CircleGeometry(1.563, 64), center)
  cog.castShadow = false
  const geo = new T.BufferGeometry()
  const positions = [],
    colors = []
  function point(a, r, c) {
    const color = new T.Color(c)
    positions.push(Math.cos(a) * r, Math.sin(a) * r, 0.047)
    colors.push(color.r, color.g, color.b)
  }
  for (let i = 0; i < 16; i++) {
    const angle = (i * tau) / 16
    const r = i % 2 ? 0.788 : i % 4 ? 0.986 : 1.33
    for (const s of [-1, 1]) {
      const c = s > 0 ? (i === 4 ? 0xf04528 : ivory) : i === 4 ? 0xfe9d42 : 0xffbd37
      point(angle, r, c)
      point(angle + (s * tau) / 32, 0.266, c)
      point(angle, 0, c)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const rose = mesh(cap, geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  rose.castShadow = false
  for (const r of [1.59, 1.76, 2.686]) {
    const ring = mesh(
      root,
      new T.RingGeometry(r - 0.026, r, 160),
      new T.MeshBasicMaterial({ color: ivory }),
      0,
      0,
      Math.sqrt((seaLevel + 0.02) ** 2 - r * r),
    )
    ring.castShadow = false
  }
  const ticks = group(root)
  for (let j = 0; j < 96; j++) {
    const g = place(group(ticks), (j * tau) / 96, 1.296, seaLevel + 0.019)
    box(
      g,
      ivory,
      0,
      0,
      j % 4 === 0 ? 0.084 : 0.045,
      j % 4 === 0 ? 0.039 : 0.025,
      0.018,
      j % 4 === 0 ? 0.193 : 0.073,
    )
  }
  batch(ticks)
  return cap
}

function clouds(scene) {
  const puffs = []
  for (let j = 0; j < 32; j++) {
    const p = group(scene)
    const radius = 12.1 + rand() * 4.7
    const angle = (j * tau) / 32
    const lat = -0.12 - rand() * 0.87
    const h = 0.22 + rand() * 0.357
    for (let i = 0; i < 5; i++) {
      const f = 1 - Math.abs((i - 2) / 4)
      const tall = h * (0.97 + 0.43 * rand()) * f
      round(
        p,
        i % 2 ? 0xb1cceb : 0xffefe1,
        (i - 2) * h * 0.722,
        0.515 * tall,
        i % 2 ? 0.19 : 0.05,
        h * 0.88,
        tall,
        h * 0.71,
      )
    }
    round(p, 0xd4e5fc, 0, 0, 0.063, h * 2.371, 0.351 * h, 0.981 * h)
    batch(p)
    puffs.push({ p, radius, angle, lat })
  }
  return (t) => {
    for (const { p, radius, angle, lat } of puffs) {
      const a = angle - 0.0251 * t
      place(p, a, lat, radius + 0.19 * Math.cos(a * 5 + 0.56 * t))
      // Avoid cutting into the silhouette of the rider.
      const f = smooth(0.217, 0.536, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))))
      p.scale.setScalar(Math.max(0.001, f))
      p.visible = f > 0.014
    }
  }
}
function markers(root) {
  const pins = group(root)
  const result = []
  for (let i = 0; i < count; i++) {
    const center = place(group(pins), arc * i, 0.99, seaLevel + 0.29)
    result.push(center)
  }
  return result
}
function courier(scene, j) {
  const track = group(scene)
  track.rotation.set(0.35 + j * 0.29, 0.339 + 0.512 * j, j * 0.932, 'XYZ')
  const groupPath = group(track)
  const nodes = []
  const r = 13.33 + j * 2.741
  const color = [0xffc571, 0xa3cfff][j]
  for (let k = 0; k <= 256; k++) {
    const a = (k * tau) / 256
    nodes.push(r * Math.cos(a), r * Math.sin(a), 0)
  }
  const pathGeo = new T.BufferGeometry()
  pathGeo.setAttribute('position', new T.Float32BufferAttribute(nodes, 3))
  const path = new T.Line(
    pathGeo,
    new T.LineDashedMaterial({
      color,
      dashSize: 0.264,
      gapSize: 0.169,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    }),
  )
  path.computeLineDistances()
  track.add(path)
  const envelope = group(groupPath, 0, r)
  const paper = group(envelope)
  box(paper, ivory, 0, 0, 0, 0.973, 0.592, 0.086)
  for (const side of [-1, 1]) {
    for (const d of [-1, 1])
      box(paper, 0xdd8355, d * 0.233, 0.09, side * 0.052, 0.609, 0.025, 0.019).rotation.z = d * 0.664
    round(paper, 0xef4129, 0, -0.068, side * 0.079, 0.082, 0.082, 0.027)
  }
  batch(paper)
  const wings = [-1, 1].map((side) => {
    const g = group(envelope, side * 0.476)
    for (let k = 0; k < 3; k++)
      round(
        g,
        k === 0 ? 0xffc663 : ivory,
        side * (0.242 - 0.062 * k),
        0.174 - 0.14 * k,
        0,
        0.324 - 0.064 * k,
        0.113,
        0.046,
      )
    batch(g)
    return g
  })
  return (t) => {
    groupPath.rotation.z = t * (0.238 + j * 0.061) + 2.5 + 1.47 * j
    envelope.rotation.y = Math.sin(t * 2.1) * 0.265
    wings[0].rotation.z = -0.322 - 0.44 * Math.sin(t * 7)
    wings[1].rotation.z = -wings[0].rotation.z
  }
}

function create() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(30, 1, 0.08, 450)
  scene.add(camera)
  const planet = group(scene)
  const key = new T.DirectionalLight(0xffedcc, 2.232)
  key.position.set(9, 21, 15)
  key.target.position.set(0, 9, 0)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -11, near: 0.2, far: 46 })
  key.shadow.bias = -0.00029
  key.shadow.normalBias = 0.011
  key.shadow.intensity = 0.712
  const edge = new T.DirectionalLight(0xffdc92, 2.113)
  edge.position.set(-7, 6, -7)
  const cool = new T.DirectionalLight(0xb5bdff, 1.227)
  cool.position.set(-10, -4, 6)
  const ambient = new T.HemisphereLight(0xebf5ff, 0xffd0ce, 1.43)
  scene.add(key, key.target, edge, cool, ambient)

  const rider = group(scene, 0, seatHeight)
  const ride = bicycle(rider)
  instanceDetails(rider)
  const pedal = pelican(rider)
  instanceDetails(rider, false)
  const dress = wardrobe(rider)
  const sky = universe(camera)
  const waves = ocean(planet)
  const towns = geography(planet)
  viaduct(planet)
  const flags = flagPosts(planet)
  const compassCard = compass(planet)
  const pins = markers(planet)
  const weather = clouds(scene)
  const postcards = [courier(scene, 0), courier(scene, 1)]

  function draw({
    position = 0,
    time = 0,
    aspect = 16 / 9,
    view = 0,
    zoom = 1,
    outfit = 0,
    delivered = 0,
    nod = 0,
    pan = 0,
    elevation = 0,
  }) {
    const { angle, distance, phase } = transit(position)
    planet.rotation.z = angle
    compassCard.rotation.z = -angle + 0.04 * Math.sin(time * 0.72)
    dress(outfit)
    rider.rotation.x = 0.021 * Math.sin(phase * 2)
    ride(distance, phase)
    pedal(time, phase, nod)
    waves(time)
    flags(delivered, time)
    towns(time)
    weather(time)
    for (const mail of postcards) mail(time)

    const close = smooth(1, 2, view)
    const wide = smooth(0, 1, view) * (1 - close)
    const middle = 1 - wide - close
    const h =
      (middle * 15.81 * Math.max(1, 0.893 / aspect) +
        wide * 35.93 * Math.max(1, 0.711 / aspect) +
        close * 9.16 * Math.max(1, 0.79 / aspect)) *
      zoom
    const targetY = middle * 9.38 + wide * 0.62 + close * 12.72
    const yaw =
      middle * (0.26 + 0.16 * Math.sin(time * 0.18)) +
      close * (0.445 + 0.231 * Math.sin(time * 0.234)) +
      pan
    const slope =
      middle * 0.254 + close * (0.095 + 0.073 * Math.sin(time * 0.19)) + wide * 0.035 + elevation
    const distanceToTarget = (0.5 * h) / Math.tan((camera.fov * Math.PI) / 360)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.position.set(
      Math.sin(yaw) * Math.cos(slope) * distanceToTarget,
      targetY + Math.sin(slope) * distanceToTarget,
      Math.cos(yaw) * Math.cos(slope) * distanceToTarget,
    )
    camera.lookAt(0, targetY, 0)
    sky(time, wide)
    camera.updateMatrixWorld()
    planet.updateMatrixWorld()
  }
  return { scene, camera, draw, pins }
}
export function littlePlanet() {
  return seeded(7463, create)
}
