import { writeFileSync, renameSync } from 'node:fs'
import { bundle } from './wild/tools/bundle.mjs'
const page = await bundle()
const size = Buffer.byteLength(page)
if (size > 98 * 1024 * 1024) throw Error('Single file is too large for this repository')
writeFileSync('index.html.next', page)
renameSync('index.html.next', 'index.html')
console.log('index.html  ' + (size / 1048576).toFixed(2) + ' MiB · offline WebGL 2')
