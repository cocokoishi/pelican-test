import { trailRaces } from './ridge/controller.js'
import { atlasPlanet } from './planet/controller.js'
import { keepsake } from './folio/book.js'
import { cinema } from './encounters/cinema.js'
import { fallback } from './encounters/gallery.js'
import { encounterAt } from './encounters/schedule.js'
import { mailFraming } from './delivery.js'
import { flightDeck } from './flight/controller.js'
import { createScene } from './scene.js'
import { T } from './shape.js'
import { photograph } from './souvenir.js'
import { journey } from './journey.js'
import { ui } from './ui.js'
import { rig } from './camera.js'
import { audio } from './audio.js'
const cover = document.querySelector('#cover')
const canvas = document.createElement('canvas')
const context = canvas.getContext('webgl2', {
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
})
if (context) {
  start(new T.WebGLRenderer({ canvas, context, antialias: true }))
} else {
  fallback(cover, cinema())
}
function start(renderer) {
  const { scene, camera, pose, landscape } = createScene(renderer, { instanceRider: true })
  document.body.appendChild(canvas)
  const trip = journey(),
    sound = audio(),
    cam = rig(camera, renderer.domElement)
  let invalidated = true
  const theater = cinema({ renderer, scene, camera, pose, landscape }, trip, () => {
    invalidated = true
  })
  const book = keepsake(renderer, trip, () => {
    invalidated = true
  })
  const options = {
    book,
    cinema: theater,
    paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: 1,
    light: 0,
    changeView: cam.next,
    resetView: cam.reset,
    chirp: () => (nod = 1),
    changeRoute: () => {
      options.paused = trip.state().finished
    },
    photo: () => {
      const s = trip.state()
      const image = photograph(renderer, scene, camera, s)
      image.discovered = options.inFrame && trip.photograph(s.route.i, image.small)
      return image
    },
  }
  const hud = ui(trip, options, sound)
  const planet = atlasPlanet(renderer, trip, sound, options, hud, () => {
    invalidated = true
  })
  options.planet = planet
  const ridge = trailRaces({ scene, camera, pose, landscape, renderer }, trip, sound, options, hud, () => {
    invalidated = true
  })
  options.ridge = ridge
  const air = flightDeck({ canvas, camera, renderer, scene, sound, trip, hud, options, pose, landscape })
  let pendingResize = false
  function resize() {
    invalidated = true
    // Changing a canvas's backing dimensions clears its frame. Keep the
    // exposed image behind the viewfinder while the user turns the phone.
    if (document.querySelector('dialog[open] .printActions')) {
      pendingResize = true
      Object.assign(canvas.style, {
        width: innerWidth + 'px',
        height: innerHeight + 'px',
        objectFit: 'cover',
      })
      return
    }
    pendingResize = false
    canvas.style.objectFit = ''
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(innerWidth, innerHeight)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)
  let last = 0,
    nod = 0,
    stillTime = 0,
    lost = false
  function draw(now) {
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000))
    last = now
    if (lost || document.hidden) {
      requestAnimationFrame(draw)
      return
    }
    if (hud.open && document.querySelector('dialog .printActions')) {
      // Keep the exact pose and lighting of the exposed frame while a high-resolution copy is prepared.
      sound.tick(0, false, false)
      requestAnimationFrame(draw)
      return
    }
    if (pendingResize) resize()
    if (ridge.active) {
      ridge.draw(dt, invalidated)
      invalidated = false
      requestAnimationFrame(draw)
      return
    }
    if (planet.active) {
      planet.draw(dt, invalidated)
      invalidated = false
      requestAnimationFrame(draw)
      return
    }
    if (book.active) {
      sound.tick(0, false, false)
      book.draw(dt, invalidated)
      invalidated = false
      requestAnimationFrame(draw)
      return
    }
    if (theater.active) {
      sound.tick(0, false, false)
      theater.draw(invalidated)
      invalidated = false
      requestAnimationFrame(draw)
      return
    }
    if (air.active) {
      air.draw(dt, invalidated)
      invalidated = false
      requestAnimationFrame(draw)
      return
    }
    const old = trip.state()
    const moving = !options.paused && !hud.open && !document.hidden && !old.finished
    // While reading a letter or taking a break, retain the last rendered frame.
    if (moving || invalidated || nod > 0) stillTime = 0
    else stillTime += dt
    if (!moving && !invalidated && (hud.open || stillTime > 2.1)) {
      sound.tick(0, false, false)
      requestAnimationFrame(draw)
      return
    }
    invalidated = false
    const s = moving ? trip.advance(dt * options.speed) : old
    if (s.showEnded) hud.endShow(s.showEnded)
    else if (s.replayed !== undefined) hud.returnLetter(s.replayed)
    else if (s.finished && !old.finished) {
      options.paused = true
      hud.finish()
    } else if (!s.show && old.route !== s.route) hud.arrived(old.route, s.route)
    const t = s.d / 6,
      phase = (-s.d / 0.8) * 0.5 - 0.9
    nod = Math.max(0, nod - dt * 1.7)
    pose(s, t, phase, trip.outfit, Math.sin(nod * Math.PI))
    s.encounter = encounterAt(s)
    cam.update(dt, t, mailFraming(s), s.encounter)
    const { night, inFrame } = landscape(s, t, options.light)
    options.inFrame = s.inFrame = inFrame
    document.body.classList.toggle('night', night > 0.55)
    hud.draw(s)
    sound.tick(t, moving, ![2, 3, 5].includes(s.route.region), 0, s.route.region)
    renderer.render(scene, camera)
    if (!lost && !cover.hidden) cover.hidden = true
    requestAnimationFrame(draw)
  }
  for (const event of ['pointermove', 'pointerdown', 'wheel', 'dblclick', 'click', 'keydown', 'close']) {
    document.addEventListener(
      event,
      () => {
        invalidated = true
      },
      { capture: true, passive: true },
    )
  }
  document.addEventListener('visibilitychange', () => {
    invalidated = true
    if (document.hidden) {
      trip.save()
      sound.tick(0, false, false)
    }
    last = performance.now()
  })
  addEventListener('pagehide', trip.save)
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    lost = true
    trip.save()
    sound.tick(0, false, false)
    cover.hidden = false
    cover.querySelector('span').textContent = '正在恢复 3D 画面…'
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  draw(0)
}
