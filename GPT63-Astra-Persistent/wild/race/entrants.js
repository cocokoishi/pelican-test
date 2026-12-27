import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {
  T,
  V,
  PI,
  TAU,
  sin,
  cos,
  group,
  bar,
  torus,
  metal,
  solid,
  block,
  part,
  ellipsoid,
  smooth,
  clamp,
} from '../lib/space.js'
import { illustrated, type } from '../lib/lettering.js'
import { batch } from '../lib/batch.js'
import { preparePlumage } from '../animal/palette.js'
import { birdTime } from '../animal/stroke.js'
import { courier } from '../trail/rider.js'
import { reflected } from '../coast/reflection.js'
import { roadPose } from '../coast/track.js'
import { racingFork } from '../cycle/race-fork.js'
import {
  axle,
  radius,
  center,
  bottom,
  headTop,
  headLow,
  crankAngle,
  spindle,
  pedalPitch,
} from '../cycle/fit.js'
import { rotation, airborneLift, fieldSize } from './motion.js'
import { colors, jersey } from './peloton.js'

function plate(id) {
  const image = illustrated('Competition plate ' + id, 692, 360, (ctx, w, h) => {
    const tone = ['#c43915', '#955310', '#8d2316', '#185380'][id]
    ctx.fillStyle = '#f6efd9'
    ctx.fillRect(0, 0, w, h)
    ctx.lineWidth = 9
    ctx.strokeStyle = '#1e2524'
    ctx.strokeRect(8, 8, w - 16, h - 16)
    ctx.fillStyle = tone
    ctx.fillRect(16, 14, w - 32, 65)
    type(ctx, 'COASTAL   GRAND   PRIX', w / 2, 47, 35, '#fff6e0', 'sans-serif', 700, 3, w * 0.802)
    ctx.save()
    ctx.transform(1, 0, -0.138, 1, 29, 0)
    type(ctx, jersey(id), w / 2, 222, 295, '#142125', 'Arial,sans-serif', 900, -7, w * 0.877)
    ctx.restore()
    for (const x of [29, w - 29])
      for (const y of [34, h - 33]) {
        ctx.fillStyle = '#333'
        ctx.beginPath()
        ctx.arc(x, y, 12, 0, TAU)
        ctx.fill()
        ctx.fillStyle = '#c4c2b5'
        ctx.beginPath()
        ctx.arc(x - 1, y - 1, 8, 0, TAU)
        ctx.fill()
      }
  })
  return new T.MeshStandardMaterial({
    name: 'Competition number',
    roughness: 0.562,
    map: image,
    side: T.DoubleSide,
  })
}
export function raceTag(parent, m, id = 0) {
  const brace = group(parent, 'Transponder stay')
  const silver = m.alloy || m.metal
  for (const sign of [-1, 1]) {
    bar(brace, 'Mount', silver, [-0.55, 0.349, 0.081 * sign], [-0.91, 0.708, 0.082 * sign], 0.00411)
    bar(brace, 'Clamp', silver, [-0.205, 0.663, 0.026 * sign], [-0.895, 0.702, 0.077 * sign], 0.00341)
    bar(brace, 'Stiffener', silver, [-0.51, 0.534, 0.044 * sign], [-0.774, 0.71, 0.076 * sign], 0.00346)
  }
  bar(brace, 'Crossbar', silver, [-0.922, 0.705, -0.112], [-0.922, 0.705, 0.112], 0.00619)
  const tag = group(brace, 'Number board', -0.933, 0.657, 0)
  tag.rotation.set(0, -PI / 2, 0)
  tag.rotateX(-0.114)
  block(tag, 'Board', m.black, 0, 0, 0, 0.246, 0.126, 0.004)
  const mat = plate(id)
  part(tag, 'Bib', new T.PlaneGeometry(0.244, 0.125), mat, 0, 0, 0.0022)
  const ruby = solid(0xa9130c, 0.27, { emissive: 0xff2806, emissiveIntensity: 1.68 })
  const flare = block(tag, 'Tail strip', ruby, 0, -0.069, 0.004, 0.194, 0.007, 0.009)
  const fittings = group(brace, 'Timing chip', -0.291, 0.545, 0)
  for (const sign of [-1, 1]) {
    const side = part(fittings, 'Side plate', new T.PlaneGeometry(0.147, 0.079), mat, 0, 0, sign * 0.058)
    if (sign < 0) side.rotation.y = PI
    bar(fittings, 'Casing', silver, [0, 0, 0.026 * sign], [0, 0, 0.057 * sign], 0.0148)
  }
  bar(fittings, 'Stay', silver, [0, 0, 0], [0.049, 0.053, 0], 0.00844)
  batch(brace, { accept: (o) => o !== flare })
  return {
    update(t, speed, braking) {
      ruby.emissiveIntensity = 0.926 + 2.56 * braking + 0.146 * sin(t * 4.8) + speed * 0.021
    },
  }
}

function raceWheel(parent, m, x) {
  const wheel = group(parent, 'Racing wheel', x, radius)
  torus(wheel, 'Casing', m.gum, 0, 0, 0, 0.3244, 0.0186, 96, 16)
  torus(wheel, 'Bead', m.sidewall, 0, 0, 0, 0.311, 0.0158, 84, 12)
  torus(wheel, 'Aero rim', m.black, 0, 0, 0, 0.285, 0.019, 96, 10)
  torus(wheel, 'Brake track', m.metal, 0, 0, 0, 0.299, 0.0139, 96, 8)
  bar(wheel, 'Alloy hub', m.metal, [0, 0, -0.068], [0, 0, 0.068], 0.024)
  for (let i = 0; i < 22; i++) {
    const q = (i * TAU) / 22
    const arm = block(
      wheel,
      'Aero spoke',
      m.black,
      0.15 * cos(q),
      0.15 * sin(q),
      0.011 * ((i % 2) - 0.5),
      0.273,
      0.0028,
      0.00193,
    )
    arm.rotation.z = q
    arm.rotation.y = ((i % 2) - 0.5) * 0.102
  }
  batch(wheel)
  return wheel
}
function roadBike(root, id) {
  const m = {
    metal: metal(0xc9c4b7, 0.298, 0.843),
    black: metal(0x25232a, 0.403, 0.283),
    gum: solid(0x181715, 0.872),
    sidewall: solid(0x9f754d, 0.776),
    paint: metal(colors[id], 0.257, 0.473),
  }
  const frame = group(root, 'Competition frame')
  const post = [-0.224, 0.692, 0],
    base = [center, bottom, 0],
    stem = headTop,
    neck = headLow
  const tube = (a, b, r = 0.0187, mix = m.paint) => bar(frame, 'Reynolds tube', mix, a, b, r)
  tube(base, post)
  tube(post, stem, 0.021)
  tube(base, neck, 0.026)
  tube(neck, stem, 0.027)
  tube(post, [-0.23, 0.756, 0], 0.014, m.metal)
  const fork = racingFork(root, m, id)
  ellipsoid(frame, 'Saddle', m.black, -0.205, 0.747, 0, 0.126, 0.033, 0.063)
  for (const s of [-1, 1]) {
    const aft = [-axle, radius, 0.064 * s]
    tube(post, aft, 0.0114)
    tube(aft, base, 0.0131)
    tube([-0.554, 0.35 + 0.039 * s, 0.079], [center, 0.344 + 0.095 * s, 0.079], 0.0051, m.metal)
  }
  torus(frame, 'Chainwheel', m.metal, center, bottom, 0.08, 0.092, 0.0086, 56, 8)
  bar(frame, 'Bottom bracket', m.black, [center, bottom, -0.116], [center, bottom, 0.116], 0.0267)
  batch(frame)
  const tag = raceTag(root, m, id)
  const cranks = group(root, 'Transmission', center, bottom)
  const front = raceWheel(fork.assembly, m, axle),
    back = raceWheel(root, m, -axle)
  const pedals = []
  for (const sign of [-1, 1]) {
    const g = group(root, 'Pedal')
    bar(cranks, 'Crank arm', m.black, [0, 0, 0.108 * sign], [0.139 * sign, 0, 0.108 * sign], 0.0145)
    block(g, 'Pedal', m.black, 0, 0, 0, 0.101, 0.019, 0.11)
    block(g, 'Reflector', m.sidewall, -0.051, 0, 0, 0.002, 0.007, 0.086)
    pedals.push({ sign, g })
  }
  batch(cranks)
  function update(p, phase, lamps, range) {
    fork.steer(p.steer, p.braking, lamps, range)
    front.rotation.z = back.rotation.z = -(p.odometer % (radius * TAU)) / radius
    cranks.rotation.z = phase
    for (const { sign, g } of pedals) {
      g.position.copy(spindle(phase, sign))
      g.rotation.z = pedalPitch(phase, sign)
    }
    tag.update(p.clock, p.v, p.braking)
  }
  return { update, fork }
}

// Share immutable geometry, skin and feather textures. Each rival receives
// a separate skeleton, morph pose, cadence and paint, even mid-flight.
function secondBird(root, white, id) {
  const bird = clone(white.root)
  // SkeletonUtils duplicates a palette for each mesh even when the joints
  // coincide. Reunite those parts within this rider only.
  const skeletons = new Map()
  root.add(bird)
  const nodes = [],
    joints = [],
    morphs = [],
    details = [],
    colors = new Map()
  white.root.traverse((o) => nodes.push(o))
  let n = 0
  const tint = [0xffffff, 0xc3b3a3, 0xfff2dd, 0x9ba2a4][id]
  bird.traverse((o) => {
    const src = nodes[n++]
    if (o.isSkinnedMesh) {
      if (!skeletons.has(src.skeleton)) skeletons.set(src.skeleton, o.skeleton)
      o.skeleton = skeletons.get(src.skeleton)
    }
    if (o.isGroup || o.isBone || o.morphTargetInfluences || !o.isMesh) joints.push([o, src])
    if (o.morphTargetInfluences) morphs.push([o, src])
    if (!o.isMesh) return
    const m = o.material
    if (/Wisps|filaments/.test(m.name)) details.push([o, 7.91])
    if (/iris|glint|Limbal|iritis/i.test(o.name)) details.push([o, 19.29])
    if (/Wisps|filaments|barbs|body plumage|Steering feathers/.test(m.name)) {
      if (!colors.has(m)) {
        const alt = m.clone()
        alt.onBeforeCompile = m.onBeforeCompile
        alt.customProgramCacheKey = m.customProgramCacheKey
        alt.color.multiply(new T.Color(tint))
        colors.set(m, alt)
      }
      o.material = colors.get(m)
    }
  })
  return (t, phase, signals, range) => {
    white.pose(t, phase, signals)
    for (const [copy, src] of joints) {
      copy.position.copy(src.position)
      copy.quaternion.copy(src.quaternion)
      copy.scale.copy(src.scale)
    }
    for (const [copy, src] of morphs) {
      for (let i = 0; i < copy.morphTargetInfluences.length; i++)
        copy.morphTargetInfluences[i] = src.morphTargetInfluences[i]
    }
    for (const [o, limit] of details) o.visible = range < limit
  }
}

// Follow a nearby rival with a glance before turning the whole bicycle.
// The gaze is expressed in road space so looking back cannot swap sides.
export function glance(p, others) {
  let look = 0
  for (const q of others) {
    if (p === q) continue
    const dx = q.d - p.d,
      dz = q.lane - p.lane
    const attention =
      smooth(7.3, 1.17, Math.abs(dx - 0.31)) *
      smooth(4.54, 1.07, Math.abs(dz)) *
      smooth(1.86, 0.36, Math.abs(p.lift - q.lift))
    look -= attention * clamp(dz, -1, 1) * 0.296
  }
  return clamp(look, -0.321, 0.321) * smooth(0, 0.727, p.clock) * (1 - 0.81 * p.flight)
}
function cues(p, config, others) {
  const t = p.clock
  const dip = p.pump * 0.673 + (0.33 + 0.28 * p.boost) * p.effort
  return {
    speed: p.v,
    effort: p.effort,
    steering: p.steer,
    driveDistance: p.driveDistance,
    braking: p.braking,
    bellTime: t - p.bell,
    lamps: Math.max(0.119, config.dark),
    look: clamp(
      0.049 * sin(t * 1.71) - p.lean * 0.296 + 0.0178 * cos(t * 2.53) + glance(p, others),
      -0.387,
      0.387,
    ),
    tuck: clamp((p.boost * 0.777 + p.pump * 0.41 + 0.266 * smooth(0.1, 0.86, p.burst)) * (1 - p.flight)),
    squint: Math.max(
      smooth(0.432, 0.592, p.damage),
      0.251 * smooth(36, 42, p.v),
      0.314 * p.landing * Math.exp(-p.landed * 15.431),
    ),
    nod: clamp(dip + p.landing * 0.63 * Math.exp(-p.landed * 8.22), -0.123, 1),
    flight: Math.max(p.flight, p.salute || 0),
    leftLimit: p.leftLimit,
    rightLimit: p.rightLimit,
    attitude: p.pitch,
    bank: p.lean,
  }
}
export function positionRider(obj, p, road, origin) {
  const { roll, heading, pitch } = rotation(p)
  obj.quaternion.copy(road.rotation)
  obj.rotateY(heading)
  const y = airborneLift(p) + road.correction
  obj.position.copy(road.origin).sub(origin)
  obj.position.y += y
  // Keep a grounded turn on the tyre contact line. In mid-air, rotate
  // the chassis about its centre of mass just below the saddle.
  const offset = 0.768 * smooth(0.17, 0.867, p.lift)
  if (offset > 0) obj.position.add(V(0, offset, 0).applyQuaternion(obj.quaternion))
  obj.rotateZ(pitch)
  obj.rotateX(roll)
  if (offset > 0) obj.position.sub(V(0, offset, 0).applyQuaternion(obj.quaternion))
  if (!p.spin) obj.position.y += 0.035 * (1 - cos(roll))
}
export function entrants(parent) {
  const hero = courier(parent, { carrier: raceTag })
  hero.root.name = 'Number 072'
  reflected(hero.root)
  const rest = Array.from({ length: fieldSize - 1 }, (_, i) => {
    const root = group(parent, 'Number ' + jersey(i + 1))
    const ride = roadBike(root, i + 1),
      fly = secondBird(root, hero.animal, i + 1)
    reflected(root)
    return { root, ride, fly }
  })
  preparePlumage([hero.animal.root, ...rest.map((p) => p.root)])
  function pose(s, ground, camera, config) {
    for (let j = 0; j < s.pack.length; j++) {
      const p = s.pack[j]
      const { root, ride, fly } = rest[j]
      root.visible = Math.abs(p.d - s.d) < 145
      if (!root.visible) {
        ride.fork.beam.intensity = 0
        continue
      }
      const road = roadPose(p.d, p.lane, 0)
      positionRider(root, p, road, ground.origin)
      const distance = camera.position.distanceTo(root.position)
      const phase = crankAngle(p.driveDistance)
      const signals = cues(p, config, s.all)
      ride.update(p, phase, signals.lamps, distance)
      fly(birdTime(s.clock, p.id), phase, signals, distance)
    }
    positionRider(hero.root, s, ground, ground.origin)
    hero.animate(s.clock, s.odometer, cues(s, config, s.all))
  }
  return { hero, rest, pose }
}
