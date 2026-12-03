import { T, W, H, AIR, GRASS, DIRT, STONE, SAND, SNOW, ICE, WOOD, LEAF, TORCH, COPPER, IRON, GOLD, CRYSTAL, SILVER, FROST, CORRUPT_ORE, METEOR, LAVA, EGG, HEART, ALTAR, CHEST, CORRUPT, BONE, THORN, CACTUS, HELL_ORE, BLOOD_SHARD, TILES, solidT, biomeAt, BIOMES } from './constants.js'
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
  veins(COPPER, Math.round(165 * S), 68, 122); veins(IRON, Math.round(135 * S), 86, 152); veins(SILVER, Math.round(105 * S), 98, 164); veins(GOLD, Math.round(88 * S), 112, 176); veins(CRYSTAL, Math.round(62 * S), 140, 190); veins(METEOR, Math.round(20 * S), 165, 190)
  veinsIn(FROST, Math.round(46 * S), 68, 112, 0, Math.round(220 * S))
  veinsIn(CORRUPT_ORE, Math.round(52 * S), 68, 152, Math.round(960 * S), W)
  // 晶洞：小型空心囊，内壁镶满同一种矿（深层居多）
  function geode(type, n, y0, y1, x0, x1) {
    for (let i = 0; i < n; i++) {
      const cx = ((x0 === undefined ? 4 : x0) + rng() * ((x1 === undefined ? W - 4 : x1) - (x0 === undefined ? 4 : x0))) | 0
      const cy = (y0 + rng() * (y1 - y0)) | 0
      const r = 1.6 + rng() * 1.8
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d > r) continue
        const x = cx + dx, y = cy + dy
        if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1) continue
        const cur = getT(x, y)
        if (cur !== STONE && cur !== DIRT && cur !== CORRUPT) continue
        setT(x, y, d > r - 1.1 ? type : AIR)
      }
    }
  }
  geode(CRYSTAL, Math.round(10 * S), 148, 186)
  geode(GOLD, Math.round(8 * S), 120, 175)
  geode(FROST, Math.round(6 * S), 80, 150, 0, Math.round(220 * S))
  geode(CORRUPT_ORE, Math.round(6 * S), 80, 160, Math.round(960 * S), W)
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
  // ---------- 宝箱 ----------
  function addChest(cx, cy) {
    if (cx < 2 || cx >= W - 2 || cy < 2 || cy >= H - 3) return
    for (let dx = -1; dx <= 1; dx++) for (let dy = -2; dy <= 0; dy++) setT(cx + dx, cy + dy, AIR)
    for (let dx = -1; dx <= 1; dx++) setT(cx + dx, cy + 1, STONE)
    setT(cx, cy, CHEST); POI.chests.push({ x: cx, y: cy, opened: false })
  }
  // 平整一小段地形，返回该段地面高度
  function flatten(cx, half) {
    const s = surf[clamp(cx, 1, W - 2)]
    for (let x = cx - half; x <= cx + half; x++) {
      if (x < 1 || x >= W - 1) continue
      surf[x] = s
      const top = biomeAt(x).top
      for (let y = s - 9; y < s; y++) setT(x, y, AIR)
      setT(x, s, top)
    }
    return s
  }
  // ① 废弃小屋：木墙木顶，屋里有火把与宝箱
  function buildHouse(cx) {
    const s = flatten(cx, 4), y0 = s - 5
    addChest(cx + 1, s - 2)
    for (let x = cx - 3; x <= cx + 3; x++) { setT(x, y0, WOOD); setT(x, s - 1, WOOD) }
    for (let y = y0; y < s; y++) { setT(cx - 3, y, WOOD); setT(cx + 3, y, WOOD) }
    for (let y = s - 3; y < s; y++) setT(cx + 3, y, AIR)  // 门洞
    setT(cx - 1, s - 3, TORCH)
  }
  // ② 矿洞入口：木支架 + 竖井下探，井底放宝箱与矿
  function buildMine(cx) {
    const s = surf[clamp(cx, 1, W - 2)], deep = Math.min(H - 12, s + 22 + ((rng() * 10) | 0))
    for (let y = s - 2; y < deep; y++) { setT(cx, y, AIR); setT(cx + 1, y, AIR) }
    for (let y = s - 4; y < deep; y += 6) { setT(cx - 1, y, WOOD); setT(cx + 2, y, WOOD); setT(cx - 1, y + 1, WOOD); setT(cx + 2, y + 1, WOOD) }
    // 井底小厅
    for (let x = cx - 2; x <= cx + 3; x++) for (let y = deep - 3; y <= deep; y++) setT(x, y, AIR)
    for (let x = cx - 2; x <= cx + 3; x++) setT(x, deep + 1, STONE)
    setT(cx - 1, deep - 2, TORCH)
    addChest(cx + 2, deep)
    // 井壁嵌矿
    const ore = [COPPER, IRON, SILVER, GOLD, CRYSTAL][(rng() * 5) | 0]
    for (let y = s + 3; y < deep - 2; y++) { if (rng() < .35) setT(cx - 1, y, ore); if (rng() < .35) setT(cx + 2, y, ore) }
  }
  // ③ 营地：木板地基 + 帐篷 + 双火把 + 宝箱
  function buildCamp(cx) {
    const s = flatten(cx, 4)
    for (let x = cx - 3; x <= cx + 3; x++) setT(x, s - 1, WOOD)
    for (let dx = -2; dx <= 2; dx++) { const h = 3 - Math.abs(dx); for (let y = 1; y <= h; y++) setT(cx + dx, s - 1 - y, WOOD) }
    setT(cx - 3, s - 2, TORCH); setT(cx + 3, s - 2, TORCH)
    addChest(cx + 2, s - 2)
  }
  // ④ 遗迹塔：石柱 + 悬空平台 + 宝箱，塔顶藏魔晶
  function buildRuin(cx) {
    const s = flatten(cx, 5)
    for (let y = s - 9; y < s; y++) setT(cx - 3, y, STONE)
    for (let y = s - 6; y < s; y++) setT(cx + 3, y, STONE)
    for (let x = cx - 3; x <= cx + 3; x++) setT(x, s - 6, STONE)
    for (let x = cx - 1; x <= cx + 1; x++) setT(x, s - 9, STONE)
    addChest(cx, s - 7)
    if (rng() < .7) addChest(cx - 1, s - 10)
    setT(cx + 3, s - 9, CRYSTAL); setT(cx - 3, s - 10, CRYSTAL)
    for (let y = s - 5; y < s; y += 2) setT(cx - 4, y, BONE)
  }
  // ⑤ 地下石室：砖石房间，宝箱 1–2 个，中间一汪岩浆
  function buildDungeon(cx) {
    const cy = 120 + ((rng() * 55) | 0)
    for (let x = cx - 4; x <= cx + 4; x++) for (let y = cy - 3; y <= cy; y++) setT(x, y, AIR)
    for (let x = cx - 5; x <= cx + 5; x++) { setT(x, cy + 1, STONE); setT(x, cy - 4, STONE) }
    for (let y = cy - 4; y <= cy + 1; y++) { setT(cx - 5, y, STONE); setT(cx + 5, y, STONE) }
    setT(cx, cy + 1, LAVA)
    setT(cx - 4, cy - 1, TORCH); setT(cx + 4, cy - 1, TORCH)
    addChest(cx - 3, cy)
    if (rng() < .65) addChest(cx + 3, cy)
    // 从地表挖竖井进厅
    const top = surf[clamp(cx, 1, W - 2)]
    for (let y = top; y > cy - 3; y--) setT(cx + 1, y, AIR)
    for (let y = top + 2; y < cy - 4; y += 7) setT(cx, y, WOOD)
  }
  // ⑥ 腐化神龛：黑石台 + 荆棘 + 宝箱
  function buildShrine(cx) {
    const s = flatten(cx, 3)
    addChest(cx + 1, s - 2)
    for (let x = cx - 2; x <= cx + 2; x++) { setT(x, s, CORRUPT); setT(x, s - 1, CORRUPT) }
    setT(cx, s - 2, ALTAR); setT(cx - 2, s - 2, THORN); setT(cx + 2, s - 2, THORN)
  }
  // 出生区附近的建筑按固定点排布，其余按 rng 撒点
  buildHouse(sc(250)); buildHouse(sc(600)); buildHouse(sc(150))
  buildCamp(sc(430)); buildCamp(sc(1040))
  buildRuin(sc(320)); buildRuin(sc(1120))
  buildShrine(sc(980)); buildShrine(sc(1180))
  buildMine(sc(200)); buildMine(sc(700)); buildMine(sc(900)); buildMine(sc(520))
  buildDungeon(sc(400)); buildDungeon(sc(800)); buildDungeon(sc(1100)); buildDungeon(sc(640))
  // 地下散落宝箱：地表下 8–45 格随机，各自挖 3×3 空腔
  for (let i = 0; i < Math.round(16 * S); i++) {
    const cx = (20 + rng() * (W - 40)) | 0
    const cy = Math.min(H - 8, surf[cx] + 8 + ((rng() * 40) | 0))
    addChest(cx, cy)
  }
  // 少量地表宝箱：藏在浮空/树后
  for (const [cx, cy] of [[sc(560), surf[sc(560)] + 5], [sc(300), 120], [sc(650), 150], [sc(880), 130]]) addChest(cx, cy)
  return SX
}

// 陨石坑：血月/雷暴夜坠落，地表嵌入陨铁
export function meteorCrater(cx) {  cx = clamp(cx, 3, W - 4)
  const s = surf[cx]
  for (let dx = -2; dx <= 2; dx++) for (let y = s - 4; y < s - 1; y++) setT(cx + dx, y, AIR)
  for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (Math.abs(dx) + Math.abs(dy) <= 3) setT(cx + dx, s + dy, METEOR)
  }
  return { x: cx, y: s }
}

/**
 * 困难模式：世界重生矿。击败血肉之墙后调用一次。
 * 把地底深处已有石头按随机采样替换成狱炎矿 / 血晶（2×2 小簇，70% 概率成矿斑）。
 * 走 setT → 记入 edits 差分，存档 / 读档都能还原（每格一条，总量 ~1100 条）。
 */
export function infuseHardmode(seed) {
  const rng = makeRng((seed | 0) ^ 0x9e3779b9)
  const HELL_N = 760, BLOOD_N = 380
  let hell = 0, blood = 0, guard = 0, hellCells = 0, bloodCells = 0
  while ((hell < HELL_N || blood < BLOOD_N) && guard++ < 120000) {
    const x = 2 + ((rng() * (W - 4)) | 0)
    const s = surf[x]
    const top = s + 24
    if (top >= H - 6) continue
    const y = top + ((rng() * (H - 5 - top)) | 0)
    if (getT(x, y) !== STONE) continue
    const isBlood = blood < BLOOD_N && (y > 140 || hell >= HELL_N)
    if (isBlood) { blood++ } else if (hell < HELL_N) { hell++ } else continue
    const t = isBlood ? BLOOD_SHARD : HELL_ORE
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      if (getT(x + dx, y + dy) === STONE && rng() < .72) { setT(x + dx, y + dy, t); if (t === HELL_ORE) hellCells++; else bloodCells++ }
    }
  }
  return { hell, blood, hellCells, bloodCells }
}
