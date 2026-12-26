import { readFileSync, readdirSync } from 'node:fs'
import { join, extname, relative } from 'node:path'
export function assetTable(folder = 'wild/assets', select = () => true) {
  const mime = {
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.mp3': 'audio/mpeg',
    '.woff2': 'font/woff2',
    '.bin': 'application/octet-stream',
  }
  const table = {}
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name, 'en'),
    )) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(path)
        continue
      }
      const key = relative(folder, path).replaceAll('\\', '/')
      const type = mime[extname(entry.name)]
      if (!type || !select(key)) continue
      table[key] = 'data:' + type + ';base64,' + readFileSync(path).toString('base64')
    }
  }
  walk(folder)
  return table
}
