import { T, W, H, AIR, GRASS, DIRT, STONE, SAND, SNOW, ICE, WOOD, LEAF, COPPER, IRON, GOLD, CRYSTAL, SILVER, FROST, CORRUPT_ORE, METEOR, LAVA, EGG, HEART, ALTAR, CHEST, CORRUPT, BONE, THORN, CACTUS, TILES, solidT, biomeAt, BIOMES } from './constants.js'
import { makeRng, noise1, noise2, clamp } from './rng.js'

export const world = new Uint8Array(W * H)
export const surf = new Int16Array(W)
export const idx = (x, y) => x + y * W
export function getT(x, y) { if (y < 0) return AIR; if (x < 0 || x >= W || y >= H) return STONE; return world[idx(x, y)] }
// 挖掘 / 放置产生的瓦片改动（存档只存差分，世界本身由种子重建）
export const edits = new Map()
let recordEdits = false
export function beginEditLog() { recordEdits = true }
export function editList() { return [...edits.entries()].map(([k, v]) => [k, v]) }
export function applyEdits(list) {
  for (const [k, t] of list) {
    const [x, y] = k.split(',').map(Number)
    if (x < 0 || x >= W || y < 0 || y >= H) continue
    world[idx(x, y)] = t; edits.set(k, t)
  }
}
export function setT(x, y, t) {
  if (x < 0 || x >= W || y < 0 || y >= H) return
  world[idx(x, y)] = t
  if (recordEdits) edits.set(x + ',' + y, t)
}
export function solidAt(x, y) { return solidT(getT(x, y)) }
export function rectSolid(x0, y0, x1, y1) {
  const a = Math.floor(x0), b = Math.floor(x1 - 1e-6), c = Math.floor(y0), d = Math.floor(y1 - 1e-6)
  for (let ty = c; ty <= d; ty++) for (let tx = a; tx <= b; tx++) if (solidAt(tx, ty)) return true
  return false
}
export const POI = { eggs: [], hearts: [], altar: null, chests: [], shop: null }
// 关卡原来是按 1200 宽设计的，缩图时 POI 坐标按比例跟着缩
const S = W / 1200
const sc = v => Math.round(v * S)

export function genWorld(SEED) {
  const rng = makeRng(SEED)
  // 群系交界的过渡带宽度（格）：高度按滑动平均过渡、地表材质按权重抖动，避免出现一刀切的垂直分界
  const BLEED = 16
  const rawOff = new Float32Array(W)
  for (let x = 0; x < W; x++) {
    const b = biomeAt(x)
    let o = 0
    if (b.name === '雪原') o = 5
    if (b.name === '荒漠') o = Math.sin(x * .15) * 2.5
    if (b.name === '腐化') o = noise1(x * .12, SEED + 13) * 6
    rawOff[x] = o
  }
  const off = new Float32Array(W)
  for (let x = 0; x < W; x++) {
    let sum = 0, n = 0
    for (let d = -BLEED; d <= BLEED; d++) { const i = x + d; if (i < 0 || i >= W) continue; sum += rawOff[i]; n++ }
    off[x] = sum / n
  }
  for (let x = 0; x < W; x++) {
    const h = 62 + noise1(x * .015, SEED) * 9 + noise1(x * .06, SEED + 7) * 3 + off[x]
    surf[x] = clamp(Math.round(h), 40, 92)
  }
  // 每列的地表/次表层材质：交界带在地表做"斑块"抖动；次表层只用薄壳（沙 6 格 / 雪 4 格，下面都是土），
  // 这样两种群系贴着时也不会出现"白雪壁 vs 棕土壁"那种竖直分界线
  const subAt = (b, dy) => b.name === '荒漠' ? (dy < 6 ? SAND : DIRT) : b.name === '雪原' ? (dy < 4 ? SNOW : DIRT) : DIRT
  function colMix(x) {
    const cur = biomeAt(x), i = BIOMES.indexOf(cur)
    let other = cur, w = 1
    const dL = x - cur.x0, dR = cur.x1 - x
    if (i > 0 && dL < BLEED) { other = BIOMES[i - 1]; w = .5 + .5 * (dL / BLEED) }
    else if (i < BIOMES.length - 1 && dR < BLEED) { other = BIOMES[i + 1]; w = .5 + .5 * (dR / BLEED) }
    return { cur, other, w }
  }
  for (let x = 0; x < W; x++) {
    const { cur, other, w } = colMix(x), s = surf[x]
    const depth = cur.name === '荒漠' ? 14 : 16
    for (let y = s; y < H; y++) {
      const dy = y - s
      let t
      if (dy === 0) t = (w >= .999 || noise1(x * .3, SEED + 91) < w) ? cur.top : other.top
      else if (dy < depth) {
        // 越往下越纯：交界带 4–8 格内过渡干净，不会拖出贯穿的竖条
        const ww = w + (1 - w) * Math.min(1, dy / 7)
        t = noise2(x * .55, y * .55, SEED + 71) < ww ? subAt(cur, dy) : subAt(other, dy)
      } else t = STONE
      if (y >= H - 3) t = STONE
      if (y > s + 5 && y < H - 3) {
        const c = noise2(x * .06, y * .06, SEED + 21)
        const c2 = noise2(x * .03 + 99, y * .03, SEED + 33)
        if (c > .62 || (y > 110 && c2 > .66)) t = AIR
      }
      if (y > 185 && t === AIR) t = LAVA
      world[idx(x, y)] = t
    }
  }
  function veins(type, n, y0, y1) {
    for (let i = 0; i < n; i++) {
      let x = (rng() * W) | 0, y = (y0 + rng() * (y1 - y0)) | 0
      const len = 3 + (rng() * 5 | 0)
      for (let j = 0; j < len; j++) {
        const cur = getT(x, y)
        if (cur === STONE || cur === DIRT || cur === SAND) setT(x, y, type)
        x += (rng() * 3 | 0) - 1; y += (rng() * 3 | 0) - 1
        x = clamp(x, 1, W - 2); y = clamp(y, surf[clamp(x, 0, W - 1)] + 4, H - 5)
      }
    }
  }
  function veinsIn(type, n, y0, y1, x0, x1) {
    for (let i = 0; i < n; i++) {
      let x = (x0 + rng() * (x1 - x0)) | 0, y = (y0 + rng() * (y1 - y0)) | 0
      const len = 3 + (rng() * 5 | 0)
      for (let j = 0; j < len; j++) {
        const cur = getT(x, y)
        if (cur === STONE || cur === DIRT || cur === SAND || cur === SNOW || cur === CORRUPT) setT(x, y, type)
        x += (rng() * 3 | 0) - 1; y += (rng() * 3 | 0) - 1
        x = clamp(x, x0, x1 - 1); y = clamp(y, surf[clamp(x, 0, W - 1)] + 4, H - 5)
      }
    }
  }
  veins(COPPER, Math.round(95 * S), 70, 120); veins(IRON, Math.round(75 * S), 90, 150); veins(SILVER, Math.round(60 * S), 100, 160); veins(GOLD, Math.round(48 * S), 115, 175); veins(CRYSTAL, Math.round(32 * S), 150, 190); veins(METEOR, Math.round(10 * S), 170, 190)
  veinsIn(FROST, Math.round(26 * S), 70, 110, 0, Math.round(220 * S))
  veinsIn(CORRUPT_ORE, Math.round(30 * S), 70, 150, Math.round(960 * S), W)
  for (let x = 4; x < W - 4; x += 2) {
    const b = biomeAt(x), s = surf[x], r = rng()
    if (getT(x, s) !== b.top) continue
    if (b.name === '草原' || b.name === '密林') {
      if (r < (b.name === '密林' ? .5 : .28)) {
        const h = 4 + (rng() * 3 | 0)
        for (let j = 1; j <= h; j++) setT(x, s - j, WOOD)
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
          if (dx * dx + dy * dy <= 5 && getT(x + dx, s - h + dy) === AIR) setT(x + dx, s - h + dy, LEAF)
        }
        x += 3
      }
    } else if (b.name === '雪原') {
      if (r < .3) {
        const h = 4 + (rng() * 3 | 0)
        for (let j = 1; j <= h; j++) setT(x, s - j, WOOD)
        for (let j = 0; j < 3; j++) { const wdt = 2 - j; for (let dx = -wdt; dx <= wdt; dx++) if (getT(x + dx, s - h + j) === AIR) setT(x + dx, s - h + j, LEAF) }
        x += 3
      }
    } else if (b.name === '荒漠') {
      if (r < .14) { const h = 2 + (rng() * 2 | 0); for (let j = 1; j <= h; j++) setT(x, s - j, CACTUS); x += 2 }
    } else if (b.name === '腐化') {
      if (r < .22) { const h = 3 + (rng() * 3 | 0); for (let j = 1; j <= h; j++) setT(x, s - j, WOOD); x += 3 }
    }
  }
  const SX = sc(350)
  for (let x = SX - 6; x <= SX + 6; x++) { surf[x] = surf[SX]; for (let y = surf[SX] - 6; y < surf[SX]; y++) setT(x, y, AIR); setT(x, surf[x], GRASS) }
  // 出生点旁的商人（NPC 商店）
  POI.shop = { x: SX + 5, y: surf[SX + 5] - 1 }
  for (const ex of [sc(770), sc(850), sc(930)]) {
    const s = surf[ex], ey = s + 6 + ((rng() * 4) | 0)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) setT(ex + dx, ey + dy, SAND)
    setT(ex, ey, EGG); setT(ex, s - 1, BONE)
    POI.eggs.push({ x: ex, y: ey, broken: false })
  }
  {
    const ax = sc(110), s = surf[ax]
    for (let x = ax - 5; x <= ax + 5; x++) { surf[x] = s; for (let y = s - 7; y < s; y++) setT(x, y, AIR); setT(x, s, SNOW) }
    for (let dx = -3; dx <= 3; dx++) setT(ax + dx, s - 1, ICE)
    setT(ax, s - 2, ALTAR)
    setT(ax - 3, s - 2, ICE); setT(ax - 3, s - 3, ICE); setT(ax + 3, s - 2, ICE); setT(ax + 3, s - 3, ICE)
    POI.altar = { x: ax, y: s - 2, thawed: false }
  }
  for (const hx of [sc(1000), sc(1080), sc(1160)]) {
    const s = surf[hx], hy = s + 8 + ((rng() * 6) | 0)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) setT(hx + dx, hy + dy, STONE)
    setT(hx, hy, HEART); setT(hx, s - 1, THORN)
    POI.hearts.push({ x: hx, y: hy, broken: false })
  }
  const chestSpots = [[sc(560), surf[sc(560)] + 5], [sc(300), 120], [sc(650), 150], [sc(880), 130]]
  for (const [cx, cy] of chestSpots) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -2; dy <= 0; dy++) setT(cx + dx, cy + dy, AIR)
    for (let dx = -1; dx <= 1; dx++) setT(cx + dx, cy + 1, STONE)
    setT(cx, cy, CHEST); POI.chests.push({ x: cx, y: cy, opened: false })
  }
  return SX
}

// 陨石坑：血月/雷暴夜坠落，地表嵌入陨铁
export function meteorCrater(cx) {
  cx = clamp(cx, 3, W - 4)
  const s = surf[cx]
  for (let dx = -2; dx <= 2; dx++) for (let y = s - 4; y < s - 1; y++) setT(cx + dx, y, AIR)
  for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (Math.abs(dx) + Math.abs(dy) <= 3) setT(cx + dx, s + dy, METEOR)
  }
  return { x: cx, y: s }
}
