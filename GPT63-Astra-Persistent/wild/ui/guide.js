const keyboard = [
  ['← → / A D', '转向'],
  ['↑ / W', '按住冲刺'],
  ['空格', '起跳 · 按住展翼'],
  ['空中再按', '后空翻 · 转向时侧滚'],
  ['↓ / S', '刹车 · 俯冲'],
  ['Q / C', '回头 · 切换镜头'],
  ['B / M / N', '车铃 · 声音 · 配乐'],
  ['H / P', '隐藏仪表 · 存照片'],
]
const pad = [
  ['左摇杆', '转向'],
  ['RT / X', '按住冲刺'],
  ['A', '起跳 · 按住展翼'],
  ['空中再按 A', '后空翻 · 转向时侧滚'],
  ['LT', '刹车 · 俯冲'],
  ['LB', '回头看'],
  ['Y', '切换镜头'],
  ['菜单键', '暂停 · 继续'],
]
const touch = [
  ['转向', '点左右键，或在路面滑动'],
  ['冲刺', '按住右下方的冲刺键'],
  ['起跳', '轻点路面或起跳键'],
  ['滑翔', '按住起跳键展翼'],
  ['空中翻转', '松开再点，转向时侧滚'],
  ['刹车', '按住刹车，空中俯冲'],
  ['换视角', '点右侧的摄像机'],
  ['存照片', '暂停后点下方的存照片'],
]
export function listControls(target, mode) {
  const list = mode === 'pad' ? pad : mode === 'touch' ? touch : keyboard
  if (target.dataset.device === mode) return
  target.dataset.device = mode
  const fragment = document.createDocumentFragment()
  for (const [key, description] of list) {
    const pair = document.createElement('div')
    const control = document.createElement('dt')
    const action = document.createElement('dd')
    control.textContent = key
    action.textContent = description
    pair.append(control, action)
    fragment.append(pair)
  }
  target.replaceChildren(fragment)
}
export function timecode(elapsed) {
  const units = Math.max(0, Math.floor(elapsed * 10 + 1e-7))
  return (
    Math.floor(units / 600) + ':' + String(Math.floor(units / 10) % 60).padStart(2, '0') + '.' + (units % 10)
  )
}
export function gap(s) {
  let best = -Infinity
  for (const opponent of s.pack) best = Math.max(best, opponent.d)
  const metres = s.d - best
  return Math.abs(metres) < 0.27
    ? '并排冲刺'
    : (metres > 0 ? '领先 ' : '落后 ') + Math.abs(metres).toFixed(1) + ' m'
}
const formatter = new Intl.NumberFormat('en-US')
export function shortScore(points, compact) {
  if (!compact || points < 1000000) return formatter.format(Math.round(points))
  return (points / 10000).toFixed(points < 10000000 ? 1 : 0) + '万'
}
