// Hand-set 400 m sequences. The horizontal sign can be reversed, but
// pitches and gaps belong to the location. The full-width launch sites
// are reserved separately because bridges and harbours depend on them.
import { clamp, seed, signed } from '../lib/space.js'
import { curvature } from '../coast/track.js'
import { routeAt, splitLength, splitsPerLeg } from './course.js'

const gate = (at, z, w) => [at, 'gate', z, w]
const launch = (at, z, w, rise = 1.79, span = 13.19) => [at, 'ramp', z, w, rise, span]
const fly = (at, z, w = 3.873) => [at, 'air', z, w]
const pad = (at, z, w) => [at, 'pad', z, w]
const jump = (at, z, w) => [at, 'hurdle', z, w]
export const features = {
  // A late jump after an outside weave.
  beacon: [
    pad(39, -0.84),
    gate(99, -2.87),
    gate(164, -0.57),
    gate(224, 2.33),
    launch(291, 1.26, 5.13),
    fly(336, 0.64),
  ],
  // Three tacks progressively closer to shore.
  regatta: [
    gate(33, -1.27),
    pad(97, 1.11),
    gate(165, 2.61),
    pad(221, 0.41),
    gate(284, -2.63),
    gate(353, -0.31),
  ],
  // Two connected flights, with an optional landing in between.
  whale: [
    launch(46, -1.71, 4.94, 2.168, 15.18),
    fly(91, -1.16),
    pad(185, 0.497),
    launch(259, 1.117, 6.083, 2.28, 15.6),
    fly(309, 0.58),
  ],
  citrus: [
    gate(39, 1.98),
    jump(98, -1.687),
    pad(141, 1.692),
    gate(200, -1.307),
    jump(272, 2.43),
    pad(327, -2.082),
  ],
  village: [
    pad(54, -1.836),
    gate(113, -2.829, 2.464),
    jump(174, 1.72, 3.23),
    gate(224, -0.654),
    pad(278, 1.851),
    gate(333, 2.924, 2.354),
  ],
  arches: [
    jump(44, -0.339, 3.016),
    pad(111, 2.319),
    launch(175, 1.436, 5.32, 2.31, 15.63),
    fly(217, 0.948),
    gate(299, -1.47),
    gate(365, -2.697),
  ],
  farm: [
    gate(37, -2.382),
    pad(98, -1.475),
    pad(157, 0.623),
    pad(218, 2.649),
    jump(271, -1.477),
    gate(329, 0.348),
  ],
  mill: [
    pad(41, 1.231),
    gate(92, 2.96),
    gate(154, 0.672),
    gate(225, -2.536),
    gate(288, -1.151),
    pad(346, 1.886),
  ],
  balloon: [
    gate(39, -2.282),
    launch(113, -1.177, 5.41, 2.06),
    fly(161, -0.747),
    gate(233, 1.161),
    launch(312, 2.06, 4.314, 2.097),
    fly(361, 1.804),
  ],
  cactus: [
    jump(43, 1.93),
    jump(96, 1.617),
    pad(159, -1.728),
    jump(218, -1.593),
    jump(277, -2.471),
    pad(344, 1.344),
  ],
  mesa: [
    launch(41, -1.68, 4.61),
    fly(91, -1.412),
    gate(182, 1.315),
    gate(248, 2.996),
    jump(293, -0.227, 2.855),
    pad(345, -2.643),
  ],
  train: [
    gate(37, 0.151),
    pad(93, 1.196),
    gate(155, 2.474),
    pad(212, 1.141),
    gate(271, -0.752),
    pad(328, -2.786),
  ],
  maple: [
    pad(43, 1.488),
    gate(107, 2.375),
    jump(153, -1.215),
    launch(203, 1.751, 4.103, 1.598),
    fly(246, 0.796),
    pad(348, -1.437),
  ],
  tent: [
    gate(39, -1.787),
    jump(103, 1.892),
    gate(141, -1.027),
    gate(201, 1.953),
    jump(277, -1.87),
    gate(336, 0.256),
  ],
  falls: [
    pad(44, 0.372),
    launch(114, 1.261, 5.94, 2.31, 15.961),
    fly(167, 0.517),
    gate(243, -2.497),
    pad(299, -0.414),
    gate(351, 2.162),
  ],
  sakura: [
    gate(34, -2.518),
    gate(87, -0.734),
    gate(149, 2.136),
    gate(206, 2.877),
    gate(268, 0.242),
    gate(324, -1.837),
    pad(366, -0.249),
  ],
  pagoda: [
    pad(38, -1.79),
    launch(92, -2.108, 3.844, 1.573),
    gate(184, -1.603),
    pad(247, 1.113),
    launch(315, 2.137, 4.307, 1.698),
    fly(356, 1.111),
  ],
  dome: [
    pad(51, -2.417),
    pad(115, 0.277),
    gate(173, 2.719),
    launch(245, 1.237, 5.433, 2.391, 16.144),
    fly(301, -0.473),
  ],
  pine: [
    jump(42, 2.243),
    gate(94, -0.648),
    jump(157, -1.89),
    pad(208, 2.024),
    jump(282, 0.213, 2.916),
    gate(342, -2.226),
  ],
  ice: [
    gate(37, -2.431),
    gate(91, -1.524),
    pad(152, 0.594),
    gate(203, 2.726),
    pad(259, 1.246),
    gate(328, -2.11),
  ],
  aurora: [
    launch(47, 1.56, 4.874, 2.031),
    fly(101, 0.701),
    gate(177, -1.49),
    gate(229, -2.846),
    launch(308, -1.383, 5.719, 2.063),
    fly(351, -1.407),
  ],
  moon: [
    pad(37, -0.817),
    gate(87, -2.712),
    gate(158, -1.277),
    gate(212, 0.966),
    gate(282, 2.906),
    pad(348, 0.18),
  ],
  lantern: [
    pad(46, 1.211),
    gate(99, 2.861),
    gate(153, 1.892),
    gate(213, -0.568),
    gate(262, -2.49),
    gate(316, -0.834),
    pad(369, 1.513),
  ],
  // The last cape recalls the lighthouse sequence in reverse order.
  home: [
    launch(53, 1.436, 5.917, 2.047),
    fly(98, 0.69),
    gate(184, -1.924),
    pad(251, -0.06),
    gate(325, 2.042),
  ],
}

function slalom(base, r) {
  // Match the route's own curvature. A two-sided transition limits how
  // quickly the ideal line can move under a rider travelling at full speed.
  const plan = []
  let previous = 0
  for (let i = 0; i < 6; i++) {
    const at = 39 + 61 * i + Math.round(7 * signed(r))
    const k = curvature(base + at + 7.991)
    const target = clamp(k * 588 + signed(r) * 0.412, -2.95, 2.95)
    const z = clamp(target, previous - 2.759, previous + 2.759)
    const link = Math.abs(k) > 0.00479 || Math.abs(z - previous) > 1.957
    plan.push(link ? gate(at, z, 2.739) : pad(at, z, 2.344))
    previous = z
  }
  return plan
}
export function sectorPlan(index, j, wide) {
  const leg = routeAt(index * splitLength)
  const n = index % splitsPerLeg
  if (n === 0 || wide) return null
  const identity = index * 4 + j
  const r = seed(7625541 + identity * 13611)
  const at = index * splitLength + 400 * j
  const theme = n === 11 ? 1 : (n + leg.i) % 3
  if (j === theme) {
    const hand = curvature(at + 112) > 0 ? 1 : -1
    const side = r() < 0.321 ? -hand : hand
    const shift = 0.201 * signed(r)
    const plan = features[leg.kind].map(([d, t, lane, ...rest]) => [
      d + Math.round(4 * signed(r)),
      t,
      side * lane + shift,
      ...rest,
    ])
    return { kind: leg.kind, plan }
  }
  if (j < 3 && (identity % 7 === 3 || identity % 9 === 6)) return { kind: 'curvature', plan: slalom(at, r) }
  return null
}
