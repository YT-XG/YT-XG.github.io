export const clamp = (v, a, b) => v < a ? a : (v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by)
export const sign = v => v < 0 ? -1 : 1
export function makeRng(seed) {
  let a = seed >>> 0
  return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
  return (h >>> 0) / 4294967295
}
export function noise1(x, s) { const xi = Math.floor(x), xf = x - xi, u = xf * xf * (3 - 2 * xf); return lerp(hash2(xi, 0, s), hash2(xi + 1, 0, s), u) }
export function noise2(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v)
}