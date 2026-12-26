// Compact drilled sprint fork for the other three entrants. The steering
// bearing, wheel, grip and carpal pad use the same geometry as number 072.
import { T, V, group, wire, bar, solid, ellipsoid, smooth } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { reflected } from '../coast/reflection.js'
import { steering } from './frame.js'
import { radius, axle, handleAxis, headLow, headTop, steerAxis } from './fit.js'

export function racingFork(root, m, id) {
  const fork = steering(root)
  const fixed = group(fork.assembly, 'Chromoly fork')
  const rise = headTop.clone().addScaledVector(steerAxis, 0.127)
  const cap = V(0.378, 0.9998, 0)
  bar(fixed, 'Quill', m.metal, headTop, rise, 0.0148)
  bar(fixed, 'Stem', m.black, rise, cap, 0.0156)
  bar(fixed, 'Sweep', m.metal, [cap.x, cap.y, -0.135], [cap.x, cap.y, 0.135], 0.011)
  bar(fixed, 'Steering collar', m.black, [cap.x, cap.y, -0.033], [cap.x, cap.y, 0.033], 0.0183)
  bar(fixed, 'Lower headset', m.metal, headLow, headLow.clone().addScaledVector(steerAxis, -0.019), 0.0283)
  const controls = []
  for (const s of [-1, 1]) {
    const { start, axis } = handleAxis(s)
    const at = (d) => start.clone().addScaledVector(axis, d)
    const spur = [axle, radius, s * 0.058]
    wire(
      fixed,
      'Tapered blade',
      m.paint,
      [headLow, [0.412, 0.673, 0.036 * s], [0.477, 0.434, s * 0.058], spur],
      0.0149,
      12,
      27,
    )
    bar(fixed, 'Dropout', m.metal, [axle, radius, 0.051 * s], [axle, radius, 0.071 * s], 0.022)
    wire(
      fixed,
      'Sweep',
      m.metal,
      [[cap.x, cap.y, s * 0.129], [0.361, 0.998, s * 0.179], [0.309, 0.997, s * 0.205], at(-0.027), start],
      0.0118,
      11,
      24,
    )
    bar(fixed, 'Lever collar', m.metal, at(-0.022), at(0.0023), 0.0166)
    bar(fixed, 'Bar tape', m.black, at(0), at(0.152), 0.0162)
    bar(fixed, 'Tip', m.metal, at(0.151), at(0.157), 0.0168)
    for (let d = 0.013; d < 0.149; d += 0.0111)
      bar(fixed, 'Overlapping wrap', m.black, at(d - 0.003), at(d + 0.003), 0.01677)
    const pivot = group(fork.assembly, 'Brake lever mount', ...at(-0.012))
    wire(
      pivot,
      'Brake lever',
      m.metal,
      [
        [0, 0, 0],
        [0.011, -0.034, 0.014 * s],
        [-0.054, -0.048, 0.012 * s],
        [-0.091, -0.041, 0.007 * s],
      ],
      0.005,
      8,
      15,
    )
    controls.push(pivot)
    wire(
      fixed,
      'Braided housing',
      m.black,
      [at(-0.018), [0.321, 0.915, 0.227 * s], [0.517, 0.842, 0.119 * s], [0.435, 0.759, 0.041 * s], headLow],
      0.00232,
      6,
      19,
    )
  }

  // Keep the three sources in the scene even when a rider goes out of
  // range. Shader variants and visible light count stay fixed for the race.
  const tone = [0, 0xffdeaf, 0xffe7cc, 0xe4f4ff][id]
  const lens = solid(0xedf1dd, 0.238, { emissive: tone, emissiveIntensity: 0.19, metalness: 0.423 })
  bar(fixed, 'Light bracket', m.black, [0.374, 0.864, 0], [0.458, 0.826, 0], 0.0072)
  bar(fixed, 'Dynamo case', m.black, [0.433, 0.827, 0], [0.507, 0.814, 0], 0.0348)
  bar(fixed, 'Chrome bezel', m.metal, [0.496, 0.816, 0], [0.509, 0.814, 0], 0.0353)
  const capGlass = ellipsoid(fixed, 'Fresnel optic', lens, 0.51, 0.814, 0, 0.0068, 0.031, 0.031)
  capGlass.rotation.z = -0.176
  capGlass.castShadow = false
  batch(fixed)
  const beam = new T.SpotLight(tone, 0, 16.4, 0.346, 0.653, 1.978)
  beam.name = 'Dynamo beam ' + id
  root.parent.add(beam, beam.target)
  reflected(beam)
  const lensAxis = V(1, -0.176, 0).normalize()
  function steer(angle, brake, level, range) {
    fork.turn(angle)
    for (const grip of controls) grip.rotation.z = -0.285 * brake
    lens.emissiveIntensity = 0.113 + 6.02 * level
    beam.intensity = level * 56.7 * smooth(113, 64, range)
    if (beam.intensity <= 0) return
    fork.assembly.updateWorldMatrix(true, false)
    beam.position.set(0.53, 0.811, 0).applyMatrix4(fork.assembly.matrixWorld)
    beam.target.position
      .copy(lensAxis)
      .transformDirection(fork.assembly.matrixWorld)
      .multiplyScalar(8)
      .add(beam.position)
    if (!root.parent.isScene) {
      root.parent.worldToLocal(beam.position)
      root.parent.worldToLocal(beam.target.position)
    }
  }
  return { ...fork, steer, beam, controls }
}
