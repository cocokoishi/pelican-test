import { T, mesh } from './shape.js'
// Individual leaves tumble in local wind. Distant movement is slower in screen space.
export function weather(scene) {
  const snow = new T.IcosahedronGeometry(1),
    petal = new T.SphereGeometry(1, 7, 5),
    tmp = new T.Object3D()
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const flakes = new T.InstancedMesh(snow, material, 560)
  const petals = new T.InstancedMesh(petal, material, 130)
  for (const obj of [flakes, petals]) {
    scene.add(obj)
    obj.frustumCulled = false
  }
  const c = new T.Color()
  let last = -1
  const lamp = new T.SpotLight(0xffdb87, 0, 10, 0.315, 0.69, 1.47)
  lamp.position.set(1.37, 1.774, 0)
  lamp.target.position.set(5.6, 0.05, 0)
  scene.add(lamp, lamp.target)
  const cone = mesh(
    scene,
    new T.ConeGeometry(1.23, 4.87, 32, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { intensity: { value: 0 } },
      vertexShader:
        'varying float level;void main(){level=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying float level;uniform float intensity;void main(){gl_FragColor=vec4(1.,.77,.3,pow(level,2.)*intensity*.223);}',
    }),
    3.587,
    0.808,
    0,
  )
  cone.rotation.z = 1.174
  cone.castShadow = cone.receiveShadow = false
  const colorSets = [
    [0xf9feff, 0xfff2ad],
    [0xfffcde, 0xffc139],
    [0xffc317, 0xffe564],
    [0xfbda86, 0xfeae56],
    [0xff641c, 0xea3021, 0xffb532],
    [0xffc2dc, 0xff76b7, 0xffeded],
    [0xffffff, 0xd4f3ff],
    [0xffc856, 0xff721b],
  ]
  return (s, t, night) => {
    const halfAir = s.altitude > 0.1
    lamp.intensity = halfAir ? 0 : night * 34
    cone.visible = !halfAir && night > 0.04
    cone.material.uniforms.intensity.value = night
    const r = s.route.region,
      winter = r === 6
    const m = winter ? flakes : petals
    m.position.set(0, s.altitude || 0, s.lateral || 0)
    flakes.visible = winter
    petals.visible = !winter
    const cycle = Math.sin(t * 0.153 + r * 1.6)
    const amount = [0, 12, 43, 47, 85, 103, 510, 52][r]
    m.count = Math.floor(amount * (0.69 + 0.31 * cycle))
    if (last !== r) {
      const colors = colorSets[r]
      for (let j = 0; j < (winter ? 560 : 130); j++) m.setColorAt(j, c.set(colors[j % colors.length]))
      m.instanceColor.needsUpdate = true
      last = r
    }
    for (let j = 0; j < m.count; j++) {
      const depth = ((j * 17.551) % 15) - 13.5
      const x = 11 - ((j * 7.853 + t * (winter ? 3.6 : 2.85)) % 22)
      const y = 7.5 - ((j * 6.24 + t * (winter ? 1.38 : 0.67)) % 8.4)
      const size = (winter ? 0.016 : 0.051) * (0.7 + ((j * 3.651) % 1))
      tmp.position.set(
        x + 0.65 * Math.sin(y + j),
        r === 7 ? 7.5 - y : y,
        depth + 0.41 * Math.cos(j * 32 + t),
      )
      tmp.scale.set(size, size * (winter ? 1 : 0.36), size * (winter ? 1 : 0.59))
      tmp.rotation.set(j + t * 2, Math.sin(t + j) * 2, t * 1.673 + j)
      tmp.updateMatrix()
      m.setMatrixAt(j, tmp.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }
}
