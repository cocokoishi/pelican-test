// A single set of outline marks keeps the controls readable on the moving image.
const paths = {
  wing: 'M2 13C9 15 12 13 15 8Q17 5 20 6L23 9L17 9C14 18 12 18 4 17M4 10C7 11 11 10 12 9M7 20C10 21 15 20 17 18',
  envelope: 'M2.4 5h19.2v14H2.4zM2.9 5.9 12 13 21.1 5.9M2.9 18.3 9.3 11.2M21.1 18.3 14.7 11.2',
  map: 'M2.8 5.5l6-3 6.4 3 6-3v16l-6 3-6.4-3-6 3zM8.8 2.5v16m6.4-13v16',
  book: 'M12 6Q7 2.5 2 4v15q5-1.5 10 2 5-3.5 10-2V4q-5-1.5-10 2v15',
  sound: 'M2.5 9H7l5-5v16l-5-5H2.5zM15.6 8.3c2 1.9 2 5.5 0 7.4M18.8 5.4a9.2 9.2 0 0 1 0 13.2',
  muted: 'M2.5 9H7l5-5v16l-5-5H2.5zM16 9l6 6m0-6-6 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8.7 9.2C8.7 5 15.4 5 15.4 9.1c0 2.1-3.4 2.1-3.4 4.9M12 17v.4',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  restore: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  play: 'M6 3.5v17L21 12z',
  pause: 'M6.7 4h2v16h-2zM15.3 4h2v16h-2z',
  camera: 'M2 5h20v14H2z',
  lens: 'M2 5h13v14H2zM15 10l7-4v12l-7-4',
  photo:
    'M3.5 7h3l2-3h7l2 3h3A1.5 1.5 0 0 1 22 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-10A1.5 1.5 0 0 1 3.5 7M16.2 13.15a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0',
  bell: 'M4 17c2-2 2-4 2-7a6 6 0 0 1 12 0c0 3 0 5 2 7zM10 20q2 3 4 0M12 2v2',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  back: 'M21 12H3m7-7-7 7 7 7',
  close: 'M5 5l14 14M19 5 5 19',
  reveal: 'M1.8 12Q12-5 22.2 12 12 29 1.8 12M15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0',
  automatic: 'M5 18a8.9 8.9 0 0 1 3-14M19 6a8.9 8.9 0 0 1-3 14M8 1v4H4m12 18v-4h4M10 8l6 4-6 4z',
  grid: 'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
  undo: 'M3 11a9 9 0 1 1 1 5M3 5v6h6',
  brake: 'M4 9l8 7 8-7M4 20h16',
  accelerate: 'M4 12l8-7 8 7M4 20l8-7 8 7',
  check: 'M3 12l6 6L21 5',
  lock: 'M5 10h14v11H5zM7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3',
  download: 'M12 2v13l-5-5m10 0-5 5M4 16v5h16v-5',
  upload: 'M12 16V3l-5 5m10 0-5-5M4 16v5h16v-5',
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
