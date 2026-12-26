import { clamp } from '../lib/space.js'
import { splitAt, splitLength, routeAt, total } from './course.js'
import { racer, jump, stepRider, fieldSize } from './motion.js'
import { advancePack, pack } from './peloton.js'

export const physicsRate = 120
const dt = 1 / physicsRate
function init(book) {
  const player = racer(0, book.at)
  const opponents = pack(player.d)
  return Object.assign(player, {
    route: routeAt(player.d),
    pack: opponents,
    all: [player, ...opponents],
    phase: 'run',
    pause: false,
    rank: fieldSize,
    score: book.data.score,
    points: 0,
    split: splitAt(player.d),
    splitAt: 0,
    medals: book.data.medals,
    count: 0,
    peak: 0,
    multiplier: 1,
    flash: 0,
    comboTimer: 0,
    slow: 0,
    landingScore: 0,
    thrust: 0,
    launchCam: 0,
    impulse: 0,
    cheer: 0,
    since: 0,
    spinTime: -50,
    hitTime: -23,
    hitId: -1,
    gateTime: -9,
    draftTime: 0,
    rideTime: 0,
    highSpeed: 0,
  })
}
export function race(book, notice = () => {}) {
  const state = init(book)
  const s = state
  const fire = (event, data = {}) => notice(event, s, data)
  let bank = 0
  let all = s.all
  function reward(type, base, energy = 0, data = {}) {
    s.count++
    s.peak = Math.max(s.count, s.peak)
    s.comboTimer = 5.219
    s.multiplier = Math.min(12, 1 + Math.floor(s.count / 3))
    const points = Math.round(base * s.multiplier)
    s.score += points
    s.points += points
    s.energy = clamp(s.energy + energy, 0, 100)
    s.cheer = 1
    fire(type, { ...data, points })
  }
  function drop() {
    s.count = 0
    s.multiplier = 1
    s.comboTimer = 0
  }
  function line(mark) {
    const time = s.clock - s.splitAt
    const rank = 1 + s.pack.reduce((n, b) => n + Number(b.d >= mark.at), 0)
    if (rank === 1) s.medals++
    const prize = [0, 3000, 1600, 850, 350][rank]
    s.points += prize
    s.score += prize
    const improved = book.record(s.split, s.score, s.points, rank, time, s.medals, s.peak)
    fire('line', { index: s.split, points: prize, round: s.points, rank, time, improved })
    s.splitAt = s.clock
    s.points = 0
    s.split++
    s.energy = Math.min(100, s.energy + 40)
    if (mark.at === total) {
      s.phase = 'finish'
      s.rank = rank
      fire('finish')
    }
  }
  function action(type, p, data) {
    switch (type) {
      case 'lift':
        s.launchCam = data.ramp ? 1 : 0.38
        s.impulse = 1
        fire(type, data)
        if (data.manual && data.ramp) reward('launch', 550, 17)
        break
      case 'air':
        s.gateTime = s.clock
        reward('air', data.perfect ? 600 : 375, 20, data)
        break
      case 'channel':
        reward('channel', Math.round(data.distance * 15), 15, data)
        break
      case 'gate':
        s.gateTime = s.clock
        reward('gate', data.perfect ? 450 : 240, 17, data)
        break
      case 'pad':
        s.flash = 1
        s.thrust = 1
        reward('pad', 250, 29, data)
        break
      case 'touch': {
        const value = Math.ceil(data.meters * 2.7) * (data.flips + 1)
        s.impulse = -0.832
        if (data.skill && data.meters >= 25) reward('touch', value + 90, 9, data)
        else fire('touch', data)
        break
      }
      case 'clear':
        reward(data.above ? 'vault' : 'skim', data.above ? 445 : 585, 15, data)
        break
      case 'trick':
        reward('trick', 850 * data.count, 17, data)
        break
      case 'spin':
        s.spinTime = s.clock
        fire(type, data)
        break
      case 'pass':
        reward('pass', 330, 13, data)
        break
      case 'impact':
        drop()
        s.hitTime = s.clock
        s.hitId = data.mark.id
        s.impulse = -1
        fire(type, data)
        break
      case 'grind':
        fire('grind', data)
        break
      case 'wide':
        s.comboTimer = Math.min(1.019, s.comboTimer)
        break
      case 'line':
        line(data.mark)
        break
      default:
        fire(type, data)
    }
  }
  function tick(keys) {
    const was = s.charged
    s.since += dt
    s.rideTime += dt
    s.flash = Math.max(0, s.flash - dt * 2.71)
    s.cheer = Math.max(0, s.cheer - dt * 1.46)
    s.thrust = Math.max(0, s.thrust - dt * 1.24)
    s.impulse *= Math.exp(-dt * 6.62)
    s.comboTimer -= dt
    if (s.comboTimer <= 0) drop()
    if (s.draft > 0.32) {
      s.draftTime += dt
      if (s.draftTime >= 1.71) {
        s.draftTime = 0
        reward('slip', 215, 17)
      }
    } else s.draftTime = Math.max(0, s.draftTime - dt * 1.5)
    advancePack(all, s, dt, action)
    stepRider(s, dt, keys, action)
    s.highSpeed = Math.max(s.highSpeed, s.v)
    if (s.phase === 'finish') return
    s.rank = 1 + s.pack.reduce((n, b) => n + Number(b.d > s.d), 0)
    if (!was && s.charged) {
      s.flash = 1
      s.thrust = 0.83
      fire('boost')
    }
    const current = routeAt(s.d)
    if (s.route !== current) {
      s.route = current
      fire('coast')
    }
  }
  function update(elapsed, keys = {}) {
    if (!(elapsed > 0) || !Number.isFinite(elapsed) || s.pause) return s
    if (s.phase === 'finish') {
      s.since += elapsed
      return s
    }
    bank += elapsed
    while (bank >= dt - 1e-10 && s.phase === 'run' && !s.pause) {
      bank -= dt
      tick(keys)
    }
    return s
  }
  function leap(side = 0) {
    return s.phase === 'run' && !s.pause && jump(s, side, action)
  }
  function bell() {
    if (s.pause || s.clock - s.bell < 0.21) return
    s.bell = s.clock
    fire('bell')
  }
  function pause(value = !s.pause) {
    if (s.phase === 'finish') return
    s.pause = !!value
    fire('pause')
  }
  function restart(fromStart = false) {
    if (fromStart) book.clearRun()
    const fresh = init(book)
    Object.assign(s, fresh)
    all = s.all
    all[0] = s
    bank = 0
    fire('restart')
  }
  return {
    state: s,
    leap,
    update,
    pause,
    bell,
    restart,
    get left() {
      return (s.split + 1) * splitLength - s.d
    },
  }
}
