import { group, egg, rod, loft, ring, tube } from '../shape.js'
import { round, batch } from '../scenery.js'
import {
  cream,
  honey,
  navy,
  coral,
  ice,
  pass,
  sea,
  beat,
  phase,
  cloth,
  gaze,
  flag,
  particles,
  spray,
  rainbow,
} from './props.js'

// A porpoise and a humpback share the same jointed fluke. Positive X is the bow.
export function swimmer(root, large = false, blue = 0x2187bb, belly = cream) {
  const g = group(root),
    head = group(g),
    tail = group(g, -1.56, 0.02),
    fins = []
  const outline = large
    ? [
        [-1.71, 0.04, 0, 0.199, 0.191],
        [-1.21, 0, 0, 0.33, 0.425],
        [-0.38, 0, 0, 0.57, 0.66],
        [0.68, 0.016, 0, 0.764, 0.771],
        [1.52, 0.017, 0, 0.679, 0.661],
        [1.89, 0, 0, 0.348, 0.477],
        [1.98, -0.022, 0, 0.01, 0.014],
      ]
    : [
        [-1.73, 0.04, 0, 0.122, 0.109],
        [-0.76, 0.015, 0, 0.291, 0.282],
        [0.34, 0.075, 0, 0.459, 0.371],
        [0.96, 0.063, 0, 0.334, 0.252],
        [1.14, 0.012, 0, 0.162, 0.166],
        [1.43, 0, 0, 0.071, 0.076],
        [1.51, 0.013, 0, 0.013, 0.014],
      ]
  loft(head, blue, outline)
  loft(
    head,
    belly,
    outline.map(([x, y, z, h, w]) => [x, y - h * 0.391, z, h * 0.636, w * 0.945]),
  )
  // Dorsal fin, with a swept leading edge
  loft(head, blue, [
    [-0.92, large ? 0.79 : 0.88, 0, 0.002, 0.002],
    [-0.68, large ? 0.47 : 0.52, 0, 0.19, 0.071],
    [-0.33, large ? 0.49 : 0.38, 0, 0.15, 0.128],
    [0.04, 0.38, 0, 0.011, 0.024],
  ])
  gaze(head, large ? 1.139 : 0.832, large ? 0.02 : 0.052, large ? 0.735 : 0.293, large ? 0.81 : 0.495)
  for (let side of [-1, 1]) {
    const fin = group(g, large ? 0.335 : 0.12, large ? -0.33 : -0.118, (large ? 0.62 : 0.29) * side)
    loft(fin, blue, [
      [-0.958, -0.12, 0.926 * side, 0.008, 0.01],
      [-0.759, -0.106, 0.753 * side, 0.079, 0.154],
      [-0.287, -0.04, 0.329 * side, 0.086, 0.216],
      [0.096, 0, 0, 0.128, 0.126],
      [0.21, 0, 0, 0.02, 0.017],
    ])
    batch(fin)
    fins.push(fin)
    const lobe = group(tail, -0.486, 0, 0)
    lobe.rotation.y = side * 0.945
    egg(lobe, blue, -0.347, 0, 0, 0.638, 0.064, 0.216)
    if (large) {
      for (let i = 0; i < 11; i++)
        round(
          head,
          0x82d9e8,
          -0.933 + i * 0.177,
          0.25 + 0.133 * Math.sin(i * 1.57),
          (0.457 + i * 0.026) * side,
          0.048,
          0.028,
          0.044,
        )
      for (let i = 0; i < 4; i++)
        tube(
          head,
          0x62b2c2,
          [
            [0.37, -0.577 + i * 0.012, (0.17 + i * 0.095) * side],
            [1, -0.68 + i * 0.051, (0.17 + i * 0.112) * side],
            [1.62, -0.502 + i * 0.046, (0.121 + i * 0.106) * side],
            [1.872, -0.245 + i * 0.022, (0.075 + i * 0.088) * side],
          ],
          0.008,
        )
    }
    tube(
      head,
      navy,
      large
        ? [
            [1.255, -0.121, 0.695 * side],
            [1.56, -0.184, 0.629 * side],
            [1.848, -0.15, 0.468 * side],
            [1.959, -0.093, 0.191 * side],
            [1.975, -0.09, 0],
          ]
        : [
            [0.863, -0.08, 0.263 * side],
            [1.018, -0.119, 0.198 * side],
            [1.19, -0.047, 0.138 * side],
            [1.445, -0.037, 0.061 * side],
          ],
      0.012,
    )
  }
  loft(tail, blue, [
    [-0.66, 0, 0, 0.042, 0.087],
    [-0.395, 0, 0, 0.125, 0.167],
    [0, 0.016, 0, large ? 0.22 : 0.128, large ? 0.195 : 0.117],
    [0.213, -0.01, 0, 0.12, 0.108],
  ])
  batch(head)
  batch(tail)
  return {
    g,
    swing(t) {
      tail.rotation.z = 0.255 * Math.sin(t * 3.27)
      fins.forEach(
        (fin, j) => (fin.rotation.x = (j ? 1 : -1) * (0.12 + 0.339 * Math.cos(t * 1.89 + j * 0.16))),
      )
    },
  }
}
export function dolphins(root) {
  const pod = Array.from({ length: 6 }, (_, j) => {
    const body = swimmer(root, false, [0x239dba, 0x2876b1, 0x358bbb][j % 3])
    body.g.scale.setScalar(j === 0 ? 1.08 : 0.62 + 0.262 * phase(j * 0.667))
    const water = group(root)
    return { ...body, water, splash: spray(water, 66), wake: spray(water, 41) }
  })
  return (t, act) => {
    pod.forEach(({ g, swing, splash, wake, water }, j) => {
      water.visible = j < 4 + act
      if (j >= 4 + act) {
        g.visible = false
        return
      }
      const far = j % 2,
        lane = Math.floor(j / 2)
      const x = pass(t, 26) - 7.96 + Math.sin(0.61 * t + act) * 2.16 - lane * 3.43 + far * 6.4
      const u = phase((t - 1.2 - lane * 0.9 - far * 1.13) / (3.91 + act * 0.29))
      const a = (u - 0.5) * 2
      const peak = 4.83 - 0.87 * far - 0.364 * lane + act * 0.35
      const h = peak - (peak + 2.63) * a * a
      const z = -7.66 - far * 3.427 - lane * 0.948 + Math.sin(j + t * 0.69) * 0.615
      g.position.set(x + a * 2.364, sea + h, z)
      g.rotation.z = -Math.atan(a * 1.891)
      g.rotation.y = 0.174 * Math.sin(t * 0.78 + j)
      g.rotation.x = Math.sin(t * 1.08 + j * 0.6) * 0.434
      g.visible = h > -2.37
      swing(t * 1.56 + j)
      const speed = 3.91 + act * 0.29
      splash((u - 0.082) * speed, x - 1.89, z, 0.88)
      wake(phase(u + 0.15) * speed - 0.07, x + 1.89, z, 0.87)
    })
  }
}
export function regatta(root) {
  const palette = [coral, 0x009f99, 0xffac08, 0x4779cc]
  const fleet = Array.from({ length: 4 }, (_, i) => {
    const g = group(root),
      c = palette[i % 4]
    const hull = [
      [-2.31, 0.246, 0, 0.008, 0.019],
      [-1.854, 0.087, 0, 0.317, 0.541],
      [-0.92, 0.022, 0, 0.405, 0.875],
      [0.5, 0.033, 0, 0.43, 0.954],
      [1.66, 0.083, 0, 0.399, 0.617],
      [2.366, 0.326, 0, 0.019, 0.009],
    ]
    loft(g, cream, hull)
    loft(
      g,
      c,
      hull.map(([x, y, z, h, w]) => [x, y + h * 0.186, z, h * 0.665, w * 1.034]),
    )
    for (let side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.736
        const z = side * (0.948 - 0.11 * x * x)
        rod(g, navy, [x, 0.42, z * 0.798], [x, 0.884, z * 0.78], 0.028)
        ring(g, coral, x, 0.435, z, 0.139, 0.037)
      }
      tube(
        g,
        honey,
        [
          [-1.88, 0.789, side * 0.37],
          [-0.8, 0.887, side * 0.693],
          [0.373, 0.881, side * 0.724],
          [1.69, 0.792, side * 0.432],
        ],
        0.021,
      )
      rod(g, navy, [0, 4.74, 0], [1.57, 0.445, side * 0.52], 0.017)
    }
    flag(g, 0, 0.383, 0, 1.142, 5.226, c)
    rod(g, navy, [0, 0.883, 0], [-1.921, 0.883, 0], 0.038)
    for (const side of [-1, 1]) {
      const end = side > 0 ? 4.13 : 4.856
      for (let j = 0; j < 5; j++)
        cloth(g, j === 1 || j === 2 || j === 4 ? c : cream, (u, v) => {
          const y = (j + v) / 5
          return [
            side * (0.078 + u * (1 - y) * (side > 0 ? 1.85 : 1.996)),
            0.957 + y * (end - 0.957),
            Math.sin(u * Math.PI) * (1 - y) * 0.491,
          ]
        })
    }

    batch(g)
    const foam = particles(root, 58, [cream, ice])
    return { g, foam }
  })
  return (t, act) => {
    fleet.forEach(({ g, foam }, j) => {
      const x =
        pass(t, 50) -
        7.514 +
        act * 0.67 * Math.sin(0.67 * t + j) +
        (j === 0
          ? 1.392 * Math.sin(0.66 * t)
          : j === 1
            ? 4.135 + (t - 16) * 1.22
            : j === 2
              ? 1.7 * (t - 22)
              : -1.27 * (t - 9) + 2)
      const z = -7.7 - j * 3.697 + Math.sin(t * 0.36 + j) * 0.625
      g.position.set(x, sea + 0.202 + 0.098 * Math.sin(t * 1.783 + j * 2), z)
      g.rotation.set(
        0.156 * Math.sin(j + t * 1.48),
        -0.142 + 0.073 * Math.sin(t * 0.517 + j),
        0.046 + 0.056 * Math.cos(t * 1.66 + j),
      )
      g.scale.setScalar(j === 0 ? 1.25 : 1.034)
      for (let i = 0; i < 58; i++) {
        const u = phase(t * 1.28 + i * 0.624)
        const l = Math.sin(Math.PI * u) * 0.13
        foam.put(
          i,
          x + 2.345 - u * 8.532,
          sea + 0.047 + phase(i * 0.436) * 0.082,
          z + (i % 2 ? 1 : -1) * (0.46 + 0.816 * u + phase(i * 0.879) * 0.736),
          l * 2.39,
          l * 0.482,
          l * 1.157,
        )
      }
      foam.done()
    })
  }
}
export function whales(root) {
  const whale = swimmer(root, true, 0x176c9e)
  const baby = swimmer(root, true, 0x319dcd)
  const drops = particles(root, 244, [cream, 0x5bddfd, 0xaffbff, 0xbceeff])
  const arch = rainbow(root, -9.33, sea + 0.25, -11.08, 6.942)
  const breachs = [spray(root, 108), spray(root, 72)]
  const foam = particles(root, 108, [cream, ice])
  return (t, act) => {
    const x = pass(t, 31) - 10.403 + Math.sin(0.43 * t + act * 0.402) * 1.152
    const z = -9.145 + Math.sin(0.689 * t) * 0.412
    const b = beat(t, 4.3, 29.87, 2.495)
    const bounce = beat(t, 6, 10, 1.7) + beat(t, 22, 26.25, 2)
    const y = sea - 3.026 + 3.949 * b + 0.676 * Math.sin(t * 1.48) + 1.41 * bounce
    const g = whale.g
    g.position.set(x, y, z)
    g.scale.setScalar(1.875)
    g.rotation.set(0.073 * Math.sin(t * 1.47), -0.322, 0.159 * Math.cos(t * 1.459))
    whale.swing(t)
    const a = t * 1.436 + act
    baby.g.position.set(x + 6.51 + 2.078 * Math.cos(0.56 * t), sea + 0.374 + 2.261 * Math.sin(a), z + 2.24)
    baby.g.scale.setScalar(0.946)
    baby.g.rotation.set(0, -0.18, 0.818 * Math.cos(a))
    baby.swing(t * 1.54)
    const fountain = beat(t, 8.214, 23, 2.65)
    const startX = x + 0.924,
      startY = y + 1.249
    for (let j = 0; j < 244; j++) {
      const u = phase(t * 0.708 + j * 0.791)
      const height = (3.786 + 0.864 * Math.sin(j * 5)) * fountain
      const radius = 3.505 * u ** 1.56 * phase(0.514 * j + 0.4)
      const s = (0.039 + phase(j * 0.127) * 0.078) * (1 - 0.41 * u) * fountain
      drops.put(
        j,
        startX + Math.cos(j * 2.4) * radius,
        startY + 4 * u * (1 - u) * height - 3.85 * u * u,
        z + Math.sin(j * 2.4) * radius,
        s,
        s * (1.9 - u),
        s,
      )
    }
    drops.done()
    arch(beat(t, 11, 23, 3.75))
    for (let j = 0; j < 108; j++) {
      const u = phase(j * 0.693 + t * 0.79),
        r = 0.8 * phase(j * 0.717)
      const w = 0.216 * Math.sin(u * Math.PI) * b
      foam.put(
        j,
        x + 3.996 - 10 * u,
        sea + 0.043 + 0.08 * r,
        z + (j % 2 ? 1 : -1) * (r + 1.33 * Math.sin(u * Math.PI)),
        w * 2.182,
        w * 0.529,
        w,
      )
    }
    foam.done()
    breachs[0](t - 5.475, x + 1.51, z, 1.44)
    breachs[1](t - 24.822, x - 1.39, z, 1.42)
  }
}
