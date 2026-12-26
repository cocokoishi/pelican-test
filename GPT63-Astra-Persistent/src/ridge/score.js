export const letterCount = 24
export const maxPoints = 100 * letterCount
export const stars = (n) => (n >= 2100 ? 3 : n >= 1600 ? 2 : n >= 1000 ? 1 : 0)
const possible = new Set()
for (let n = 1; n <= letterCount; n++)
  for (let center = 0; center <= n; center++) possible.add(100 * center + 60 * (n - center))
export const validResult = (n) => possible.has(n)
