// Each island post office cuts a different block for its cancellation.
// These paths are confined to the letter paper and the little delivery slip.
import { number } from '../trail/atlas.js'

const shore = 'M8 35q4-2 8 0t8 0t8 0t8 0t8 0 M11 39q3-2 7 0t7 0t7 0t7 0t7 0'
const range = 'M5 29 16 18l5 6 9-13 8 12 3-3 10 9M25 19l5-1 4 1M10 32q18-2 36 0'
const light =
  'M21 33l2-17h10l2 17M22 26h12M22 21h12M20 16h16M24 16v-6h8v6M22 10l6-5 6 5M28 10v6M17 12 6 9M17 14 7 17M39 12l11-3M39 14l10 3'
const punch = {
  beacon: light + ' ' + shore,
  regatta: 'M6 30l43-3-9 7H12zM28 7v22M26 8 11 27l15-2zM31 11l11 14H31zM22 21l4-4M31 15h3 ' + shore,
  whale:
    'M12 35q18-5 16-15C19 23 15 14 8 13q12-4 21 2c5-5 12-5 19-4-7 2-10 9-15 9q1 10 10 15M18 28q-6-7-9-3M19 28q0-6 4-6 ' +
    shore,
  citrus:
    'M12 26a14 13 0 1 0 28 0 14 13 0 1 0-28 0M27 15l3-9M28 11Q18 3 15 9q6 6 13 2M30 12Q42 1 46 8q-9 7-16 4M17 23q1-4 5-5M31 33l1 0m2-4 1 0m-8 3 1 0',
  village:
    'M12 33V22h15v11m-18-11 10-8 11 8M18 26v7M34 34V15h8v19M32 15l6-9 6 9M36 22a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 32h44 ' +
    shore,
  arches:
    'M4 24q23-6 48-3M4 19q23-6 48-3M9 19v4m7-6v4m8-7v6m8-5v5m8-5v5m8-4v4M9 32q0-9 7-9t7 9m5 0q0-10 7-10t7 10 ' +
    shore,
  farm: 'M26 41q2-19-3-31M27 34q-10-4-14-11 8 0 14 11m0-8Q16 21 17 16q8 2 10 10m-1-7q-6-6-5-11 6 3 5 11m1 14q9-3 11-12-7 1-11 12m0-8q7-5 8-11-7 2-8 11m12 6 6-13M13 36l-4-9',
  mill: 'M26 35l2-16 1 16M25 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0M28 13l3-8-1 9M25 17 7 14l18-1m5 5 8 14-12-13M7 35q14-4 41 1M10 39q16-3 34 0',
  balloon:
    'M28 6c-15 0-17 13-5 24h10C45 19 43 6 28 6M28 6c-6 1-8 14-3 24M28 6c6 1 8 14 3 24M28 6v24M24 30l2 5h4l2-5M25 35h6v4h-6zM8 27h6M41 22h7M10 17h3',
  cactus:
    'M21 36v-9q-9 0-9-6v-6q1-4 4 0v6q0 2 5 2V10q3-6 6 0v16q8 0 8-5v-2q2-6 4 0v5q0 6-12 7v5M7 37q19-3 40-1M35 11a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  mesa: 'M5 35l8-15 9-5 6-5 10 2 4 4 8 19M15 35q6-17 14-17T41 35M16 25l-6 10m19-21 6 1M7 36h41M12 39h31',
  train:
    'M8 32v-9h14v-7h8v8h4V13h9v19zM21 16h10M34 12h11M37 17h3v4h-3zM15 36a4 4 0 1 0 0-8 4 4 0 1 0 0 8M36 36a4 4 0 1 0 0-8 4 4 0 1 0 0 8M14 32h23M8 38h41M24 12Q8 8 15 5',
  maple:
    'M27 39v-8l-12 2 2-4-9-9 5-1-2-6 8 2 1-5 4 4 4-9 4 10 5-5-1 7 7-3-1 6 5 2-10 8 2 4-10-3M28 30V16m0 12 8-6m-8 6-8-6',
  tent: 'M6 35 24 14l13 21zM25 14h14l11 21H37M21 10l3 4 4-5M16 35l8-14 5 14M20 35l4-10 1 10M8 38h37M35 8l1 4m-2-2h4',
  falls:
    'M6 27l4-10 11-3 8-5 15 3 5 9M18 15q8 4-1 17M23 14q6 7-1 18M28 13q6 7 1 15M35 14q5 9 1 18M43 14q-4 5 2 14 ' +
    shore,
  sakura:
    'M28 12q4-12 10-3l-2 7q17-3 10 9l-8 2q8 8-4 12l-6-7-4 6q-13-1-6-11Q4 29 8 17l11-1Q13 4 23 7zM28 23l1-8m-1 8 7-3m-7 3 5 6m-5-6-4 6m4-6-8-3M26 23a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  pagoda:
    'M10 21q13-2 18-9 5 7 18 9Q28 26 10 21M15 15q10-3 13-9 4 6 13 9Q28 18 15 15M8 27q10 2 13-4m14 0q4 6 13 4Q28 33 8 27M15 29v7h26v-7M23 30v6m10-6v6M11 37h34',
  dome: 'M10 36h36V25a18 17 0 0 0-36 0zM11 25h35M17 26q0-13 7-17M28 8l4 4 8-6 3 4-9 9-5-4M26 36v-7h5v7M10 13v-6m-3 3h6',
  pine: 'M28 5 17 19h5L12 29h7L9 35h37l-9-6h6l-9-10h4zM26 35v5h3v-5M28 13v20M20 23l8 4 7-5M12 11l-2 2m0-2 2 2',
  ice: range + 'M14 20l3 8 5-4M36 20l-3 4 3 4 ' + shore,
  aurora:
    'M6 18C13 7 22 23 29 12s9 7 20 3M6 13C18 1 24 19 30 8s8 5 18 2M10 16v7m6-8v6m6-3v8m6-11v6m6-10v7m6-3v8M5 35l10-9 6 5 8-4 5 4 5-6 10 10M11 38h35',
  moon: 'M33 7a13 13 0 1 0 9 20Q24 29 33 7M42 12v6m-3-3h6M12 16v5m-2-2h4 ' + shore,
  lantern:
    'M28 4v5M19 10h18v3H19zM18 13C8 18 13 32 21 32h14c8 0 13-14 3-19zM23 13q-7 10 0 19M33 13q7 10 0 19M28 13v19M20 32h16v3H20zM27 35v5m3-5v4',
  home: light + ' M8 32h8v-8H8zM6 24l6-5 6 5M39 28h6v4h4M8 37h39M16 40h24',
}
export function seal(route, variant = '') {
  return (
    '<svg aria-hidden="true" class="seal ' +
    variant +
    '" viewBox="0 0 82 82" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="currentColor"><circle cx="41" cy="41" r="39" stroke-width="1.8" stroke-dasharray="131 .8 41 .7 4 .7 12 1.1"/><circle cx="41" cy="41" r="36.4" stroke-width=".8"/><path d="M7 50h68m-65 6h62" stroke-width=".75"/><path d="' +
    punch[route.kind] +
    '" transform="translate(13 10)" stroke-width="1.51" stroke-linejoin="round" stroke-linecap="round"/></g><g fill="currentColor" text-anchor="middle" font-weight="700"><text x="41" y="66" font-family="Astra Serif,serif" font-size="8.6" letter-spacing="1">' +
    route.area.name +
    '</text><text x="41" y="55" font-family="Arial,sans-serif" font-size="5" letter-spacing="2">0 7 2  ·  ' +
    number(route.i + 1) +
    '</text></g></svg>'
  )
}
