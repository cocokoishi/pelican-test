import { giveRoom } from './clearance.js'
import { clamp } from '../lib/space.js'
import { splitAt, splitLength, routeAt, total } from './course.js'
import { racer, jump, stepRider, fieldSize } from './motion.js'
import { completePass } from './wake.js'
import { classification, raceTiming } from './league.js'
import { runout, finishDuration } from './runout.js'
import { advancePack, pack } from './peloton.js'

export const physicsRate = 120
const dt = 1 / physicsRate
function init(book) {
  const player = racer(0, book.at)
  const opponents = pack(player.d)
  for (const rider of opponents) rider.wrecks = player.wrecks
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
    peak: book.data.peak,
    results: book.data.results,
    cup: classification(book.data.results),
    timing: raceTiming(book.data.results),
    earlierBest: book.data.fastest,
    latest: null,
    salvo: null,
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
    gateTime: -9,
    draftTime: 0,
    wheel: 0,
    grace: 0,
    rushed: 0,
    passedAt: -100,
    passSide: 0,
    rideTime: 0,
    highSpeed: 0,
    lastFree: -500,
    lastFlipDir: null,
    gateStreak: 0,
  })
}
export function race(book, notice = () => {}) {
  const state = init(book)
  const s = state
  const fire = (event, data = {}) => notice(event, s, data)
  let bank = 0
  let all = s.all
  let finale = null,
    ceremony = false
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
  function line(mark, at) {
    const time = at - s.splitAt
    if (s.salvo && s.salvo.at === mark.at) s.salvo.line = at
    const rank =
      1 +
      s.pack.reduce(
        (n, b) => n + Number(b.lastLine > mark.at || (b.lastLine === mark.at && b.lineTime < at)),
        0,
      )
    if (rank === 1) s.medals++
    const prize = [0, 3000, 1600, 850, 350][rank]
    s.points += prize
    s.score += prize
    const best = book.data.times[s.split]
    s.latest = s.timing.player(s.split, mark.at, at, rank, time, s.points, s.pack)
    const previous = s.cup
    s.cup = classification(s.results)
    const improved = book.record(s.split, s.score, s.points, rank, time, s.medals, s.peak)
    fire('line', {
      index: s.split,
      points: prize,
      round: s.points,
      rank,
      time,
      improved,
      best,
      entry: s.latest,
      leaderChanged: previous.count > 0 && previous.table[0].id !== s.cup.table[0].id,
    })
    s.splitAt = at
    s.points = 0
    s.split++
    s.energy = Math.min(100, s.energy + 40)
    if (mark.at === total) {
      s.phase = 'finish'
      s.rank = rank
      finale = runout(s, action)
      ceremony = true
      fire('finish')
    }
  }
  function action(type, p, data) {
    switch (type) {
      case 'arrival': {
        const lead = s.timing.arrival(data.at, p.id, data.clock)
        if (lead) {
          book.save()
          if (lead.entry.gap < 0.377) fire('photo', { ...lead, who: p.id })
        }
        break
      }
      case 'lift':
        s.launchCam = data.ramp ? 1 : 0.38
        s.impulse = 1
        fire(type, data)
        if (data.manual && data.ramp) reward('launch', data.perfect ? 925 : 550, data.perfect ? 20 : 17, data)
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
        s.gateStreak = data.perfect ? s.gateStreak + 1 : 0
        reward(
          'gate',
          data.perfect ? 450 + Math.min(5, s.gateStreak - 1) * 75 : 240,
          data.perfect ? 18 : 14,
          { ...data, streak: s.gateStreak },
        )
        break
      case 'corner':
        s.flash = Math.max(s.flash, data.perfect ? 0.709 : 0.386)
        s.thrust = Math.max(s.thrust, data.perfect ? 0.821 : 0.579)
        reward('corner', data.perfect ? 740 : 453, data.perfect ? 14 : 9, data)
        break
      case 'pad':
        s.flash = 1
        s.thrust = 1
        reward('pad', data.level && data.perfect ? 375 : 250, data.level ? 22 : 29, data)
        break
      case 'touch': {
        const value = Math.ceil(data.meters * 2.7) * (data.flips + 1)
        s.impulse = -0.832
        if (data.skill && data.linked && data.meters >= 25) {
          if (data.perfect) s.flash = Math.max(s.flash, 0.436)
          reward('touch', value + (data.perfect ? 325 : 90), data.perfect ? 13 : 8, data)
        } else fire('touch', data)
        break
      }
      case 'clear':
        reward(data.above ? 'vault' : 'skim', data.above ? 445 : 585, 15, data)
        break
      case 'trick': {
        // A line through a jump or obstacle can be chained and refuels the
        // sprint. Repeated ground hops never provide unlimited boost.
        const fresh = s.d - s.lastFree >= 127
        const varied = s.lastFlipDir != null && s.lastFlipDir !== data.dir
        if (data.linked) reward('trick', 850 * data.count + (varied ? 310 : 0), 17, { ...data, varied })
        else if (fresh) {
          s.lastFree = s.d
          reward('trick', varied ? 390 : 295, 4, data)
        } else {
          const points = varied ? 95 : 45
          s.score += points
          s.points += points
          fire('trick', { ...data, points })
        }
        s.lastFlipDir = data.dir
        break
      }
      case 'spin':
        s.spinTime = s.clock
        fire(type, data)
        break
      case 'pass': {
        const { count, value } = completePass(s, data)
        reward('pass', value, 13, { ...data, count })
        break
      }
      case 'impact':
        drop()
        s.gateStreak = 0
        s.rushed = 0
        s.passedAt = -100
        s.wheel = s.grace = 0
        for (const rival of s.pack) rival.wheel = rival.grace = 0
        s.impulse = -1
        fire(type, data)
        break
      case 'grind':
        fire('grind', data)
        break
      case 'wide':
        s.comboTimer = Math.min(1.019, s.comboTimer)
        s.gateStreak = 0
        break
      case 'line':
        line(data.mark, data.at)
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
    if (s.wrecks.size) {
      let rear = s.d
      for (const rival of s.pack) rear = Math.min(rear, rival.d)
      for (const [id, crash] of s.wrecks) if (rear - crash.at > 92) s.wrecks.delete(id)
    }
    if (s.salvo && s.d - s.salvo.at > 119) s.salvo = null
    if (!s.salvo && s.route.end - s.d < 0.761 * s.v) {
      s.salvo = { at: s.route.end, start: s.clock, line: null }
      fire('salvo')
    }
    advancePack(all, s, dt, action)
    stepRider(s, dt, keys, action)
    giveRoom(all, dt)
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
      if (ceremony && finale.update(elapsed)) {
        ceremony = false
        fire('report')
      }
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
    finale = null
    ceremony = false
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
    get frame() {
      return finale?.picture ?? s
    },
    get celebrating() {
      return ceremony
    },
    skip() {
      if (ceremony) update(finishDuration)
    },
    get left() {
      return (s.split + 1) * splitLength - s.d
    },
  }
}
