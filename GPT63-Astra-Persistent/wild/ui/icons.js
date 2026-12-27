const paths = {
  sliders: 'M3 5h10m4 0h4M3 12h4m4 0h10M3 19h11m4 0h3M13 3v4h4V3zM7 10v4h4v-4zM14 17v4h4v-4z',
  notes:
    'M9 17.5V6L21 3v12M9 10l12-3M9 17.5a3.6 2.7-15 1 1-7 1.8 3.6 2.7-15 1 1 7-1.8M21 15a3.6 2.7-15 1 1-7 1.8 3.6 2.7-15 1 1 7-1.8',
  noNotes:
    'M9 17.5V12M10 6l11-3v12M14 9l7-2M9 17.5a3.6 2.7-15 1 1-7 1.8 3.6 2.7-15 1 1 7-1.8M18 18a3.6 2.7-15 0 1-4-1.2M3 3l18 18',
  wing: 'M1.5 12C9 15 12 13 15 8Q17 4 20 6L23 9L17 9C14 18 12 18 4 17M4 9C7 11 11 10 12 9M7 20C10 21 15 20 17 18',
  sound: 'M2.5 9H7l5-5v16l-5-5H2.5zM15.6 8.3c2 1.9 2 5.5 0 7.4M18.8 5.4a9.2 9.2 0 0 1 0 13.2',
  muted: 'M2.5 9H7l5-5v16l-5-5H2.5zM16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  restore: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  play: 'M6 3.5v17L21 12z',
  pause: 'M6.7 4h2v16h-2zM15.3 4h2v16h-2z',
  lens: 'M2 5h13v14H2zM15 10l7-4v12l-7-4',
  photo:
    'M3.5 7h3l2-3h7l2 3h3A1.5 1.5 0 0 1 22 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-10A1.5 1.5 0 0 1 3.5 7M16.2 13.15a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0',
  reveal: 'M1.8 12Q12-5 22.2 12 12 29 1.8 12M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0',
  undo: 'M3 11a9 9 0 1 1 1 5M3 5v6h6',
  brake: 'M4 9l8 7 8-7M4 20h16',
  accelerate: 'M4 12l8-7 8 7M4 20l8-7 8 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
}
export const icon = (name) =>
  '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' +
  paths[name] +
  '"/></svg>'
export function setIcon(el, name) {
  if (el.dataset.icon !== name || !el.firstElementChild) {
    el.dataset.icon = name
    el.innerHTML = icon(name)
  }
}
export function engrave(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) setIcon(el, el.dataset.icon)
}
