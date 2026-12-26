// The whole competition is a single point-to-point run. Crossing a time
// line never pauses physics. Absolute metre posts also seed the scenery.
export const splitLength = 1600
export const splitsPerLeg = 12
export const LEG = splitLength * splitsPerLeg
const groups = [
  ['晴湾海岸', 0x103e55, 0x34817c, 0.829, 1],
  ['南风群岛', 0x104d68, 0x209793, 0.384, 0.813],
  ['西岸麦田', 0x305962, 0x517672, 0.166, 1.116],
  ['赤砂半岛', 0x384851, 0x6d6961, 0.038, 0.861],
  ['松溪谷地', 0x17353d, 0x2c584e, 0.944, 1.184],
  ['东岭云海', 0x31435b, 0x58707d, 0.513, 0.71],
  ['北部峡湾', 0x234355, 0x487581, 0.361, 1.301],
  ['归航水道', 0x0e2338, 0x254360, 0.871, 0.832],
]
export const districts = groups.map(([name, deep, shallow, wet, wind], id) => ({
  id,
  name,
  deep,
  shallow,
  wet,
  wind,
}))
const roster = [
  ['破浪灯塔', 'beacon', 'surf'],
  ['白帆海峡', 'regatta', 'shore'],
  ['观鲸岬', 'whale', 'amber'],
  ['南风果园', 'citrus', 'morning'],
  ['蓝顶渔村', 'village', 'shore'],
  ['潟湖石桥', 'arches', 'surf'],
  ['西岸麦浪', 'farm', 'morning'],
  ['风车丘陵', 'mill', 'surf'],
  ['热气球山谷', 'balloon', 'dusk'],
  ['仙人掌公路', 'cactus', 'amber'],
  ['赤砂拱门', 'mesa', 'shore'],
  ['落日列车', 'train', 'amber'],
  ['枫叶渡口', 'maple', 'surf'],
  ['冷杉营地', 'tent', 'overcast'],
  ['千尺瀑布', 'falls', 'overcast'],
  ['樱花岭', 'sakura', 'dusk'],
  ['云海茶山', 'pagoda', 'morning'],
  ['高山天文台', 'dome', 'stars'],
  ['雪松隘口', 'pine', 'overcast'],
  ['冰川港口', 'ice', 'shore'],
  ['极光观测站', 'aurora', 'stars'],
  ['月牙海湾', 'moon', 'dusk'],
  ['万灯渔港', 'lantern', 'stars'],
  ['归航海岬', 'home', 'surf'],
]
export const routes = roster.map(([name, kind, sky], i) => {
  const region = Math.floor(i / 3)
  return { name, kind, sky, i, region, area: districts[region], start: i * LEG, end: (i + 1) * LEG }
})
export const total = LEG * routes.length
export const splits = splitsPerLeg * routes.length
export const routeAt = (d) => routes[Math.max(0, Math.min(routes.length - 1, Math.floor(d / LEG)))]
export const splitAt = (d) => Math.max(0, Math.min(splits - 1, Math.floor(d / splitLength)))
export const digits = (n, w = 2) => String(n).padStart(w, '0')
// Lighting and surface wetness ramp over the last part of the road
// before each timing line. The course and scoring change at the line.
export const skyStretch = 571
const regional = routes.map((route) => {
  const region = route.area
  const { sky } = route
  const ice = region.id === 6 ? 0.926 : 0
  const overcast = sky === 'overcast'
  return {
    wet: overcast ? 0.941 : region.wet,
    dark: sky === 'stars' ? 1 : sky === 'dusk' ? 0.646 : 0.013,
    energy: overcast ? 1.441 : region.wind,
    ice,
    desert: region.id === 3 ? 0.852 : 0,
  }
})
export function locationAt(d) {
  const route = routeAt(d)
  const next = routes[route.i + 1] || route
  const remaining = route.end - d
  const h = Math.min(1, Math.max(0, 1 - remaining / skyStretch))
  const change = next === route ? 0 : h * h * (3 - 2 * h)
  const here = regional[route.i],
    there = regional[next.i]
  const state = {
    ...route.area,
    ...here,
    route,
    sky: route.sky,
    nextSky: next.sky,
    change,
    deepAfter: next.area.deep,
    shallowAfter: next.area.shallow,
  }
  if (change > 0) {
    for (const key in here) state[key] += change * (there[key] - here[key])
  }
  return state
}
