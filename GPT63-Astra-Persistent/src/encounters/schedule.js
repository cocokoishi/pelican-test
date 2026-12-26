import { LEG, SPEED, routes } from '../routes.js'
import { ease } from '../flight/course.js'

// Three open stretches between mail birds, photo opportunities and the parade.
// The local attraction goes first, followed by its two neighbours.
export const intervals = [111, 229, 349]
export const duration = 34
export const stories = [
  ['海豚领航', '追上那朵在浪尖蹦跳的白花。'],
  ['顺风杯', '风把一条小船也吹进了自行车赛道。'],
  ['鲸的彩虹', '小鲸在等妈妈用彩虹给它量身高。'],
  ['蜜柑特快', '有一颗橘子，一心想去天上当太阳。'],
  ['屋顶探戈', '看见那条尾巴了吗？再过一个烟囱，它又会冒出来。'],
  ['水道钟声', '木轮的一百个小水桶轮流把海水送给花园。'],
  ['蝴蝶花房', '向日葵开到最灿烂的时候，花瓣就会飞走。'],
  ['风的调色盘', '把八种颜色交给风，让它猜猜第九种。'],
  ['游龙乘风', '一根丝线，把原野和云层缝在了一起。'],
  ['沙丘邮队', '驼铃响过的地方，都是沙漠中的驿站。'],
  ['赤砂回廊', '穿过一座又一座岩门，跟上鹰的影子。'],
  ['蒸汽来信', '赶上最后一节车厢，车长在等你按铃。'],
  ['枫叶渡船', '今年秋天最大的那片叶子，被做成了船帆。'],
  ['林间的角', '两丛小树枝一路跟着我跑出了森林。'],
  ['飞瀑长桥', '山谷吞下一片云，吐出一整条银河。'],
  ['云海锦鲤', '鱼儿游出池塘，去吃半空的樱花。'],
  ['空中茶会', '接住这一滴云做的茶，别让它落回海里。'],
  ['行星钟楼', '这里的钟用月亮做指针，绕一圈就过了一个春天。'],
  ['雪山缆车', '车厢装满了从山顶寄出来的第一场雪。'],
  ['冰面接力', '有时候，肚皮比两只脚跑得还快。'],
  ['极光鲸歌', '星光把海里的老朋友送到了天上。'],
  ['月亮秋千', '月兔在等浪花把秋千推高一点。'],
  ['万灯升空', '每一盏灯都知道一条回家的路。'],
  ['一起回家', '最后几公里，所有收到信的朋友都来陪骑。'],
].map(([name, note], i) => ({ i, name, note, route: routes[i] }))

export function encounterAt(s) {
  if (s.flight || s.retry) return null
  const local = s.local / SPEED
  const act = intervals.findIndex((start) => local >= start && local < start + duration)
  if (act < 0) return null
  const t = local - intervals[act]
  const id = s.route.region * 3 + ((s.route.i + act) % 3)
  return { id, act, t, focus: ease(0, 4, t) * ease(duration, duration - 4, t) }
}
export function reelStart(i) {
  return i * LEG + intervals[0] * SPEED
}
export const reelLength = duration * SPEED
