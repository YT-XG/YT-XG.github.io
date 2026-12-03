// 实时存档：localStorage 保存一次「快照」，世界靠种子 + 瓦片差分重建
import { G, recalcStats, summonBoss } from './game.js'
import { POI, getT, surf, editList, applyEdits } from './world.js'
import { clamp } from './rng.js'
import { TORCH, W, H, HOTBAR_SIZE, DEFAULT_BAR, registerSavedWeapons, EQUIP_BY_ID } from './constants.js'

const KEY = 'side-rogue-save-v1'
export const SAVE_KEY = KEY
const HB = 2   // 快捷栏结构版本：2 = 9 个自由格（旧版固定功能槽读档时迁移）

export function hasSave() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return !!(s && s.v === 1 && s.w === W) } catch { return false }
}
export function readSave() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 && s.w === W ? s : null } catch { return null }
}
export function clearSave() { try { localStorage.removeItem(KEY) } catch {} }

export function snapshot() {
  const p = G.player
  if (!p) return null
  const boss = G.mobs.find(m => m.boss && !m.dead)
  return {
    v: 1, w: W, hb: HB, ts: Date.now(), seed: G.seed,
    t: G.t, tod: G.tod, day: G.day, stage: G.stage, kills: G.kills, quest: G.quest,
    eggs: G.eggs, hearts: G.hearts, blood: G.blood, weather: G.weather.type,
    hard: !!G.hard, wall: !!G.wallAwoken,
    boss: boss ? { idx: boss.bossIdx, hp: Math.round(boss.hp), hpMax: boss.hpMax } : null,
    p: {
      x: +p.x.toFixed(2), y: +p.y.toFixed(2), hp: Math.round(p.hp),
      lv: p.lv || 1, xp: p.xp || 0,
      baseAtk: p.baseAtk, baseDef: p.baseDef, baseHpMax: p.baseHpMax, pickTier: p.pickTier, pickQ: p.pickQ || 1,
      coins: p.coins,
      inv: { ...p.inv }, owned: { ...p.owned }, unlock: { ...p.unlock },
      equip: { head: p.equip.head, armor: p.equip.armor, pants: p.equip.pants, boots: p.equip.boots, acc: [...p.equip.acc] },
      bar: [...p.bar], sel: p.sel
    },
    poi: {
      eggs: POI.eggs.map(o => !!o.broken),
      hearts: POI.hearts.map(o => !!o.broken),
      chests: POI.chests.filter(o => o.opened).map(o => [o.x, o.y]),
      altar: !!(POI.altar && POI.altar.thawed)
    },
    tiles: editList()
  }
}

export function writeSave() {
  if (!G.started || G.over) return false
  const s = snapshot(); if (!s) return false
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false }
}

export function applySave(s) {
  if (!s || !G.player) return false
  const p = G.player
  G.t = s.t || 0; G.tod = s.tod ?? 60; G.day = s.day || 1
  G.stage = s.stage || 0; G.kills = s.kills || 0; G.quest = s.quest || 0
  G.eggs = s.eggs || 0; G.hearts = s.hearts || 0; G.blood = !!s.blood
  G.hard = !!s.hard; G.wallAwoken = !!s.wall
  if (s.weather) { G.weather.type = s.weather; G.weather.t = 60 }
  const d = s.p || {}
  // 旧档（固定功能槽）迁移：快捷栏重置为 9 自由格，原武器槽里的武器挪进快捷栏
  const oldBar = s.hb !== HB
  Object.assign(p, {
    x: clamp(d.x ?? p.x, 2, W - 3), y: clamp(d.y ?? p.y, 1, H - 3),
    baseAtk: d.baseAtk ?? p.baseAtk, baseDef: d.baseDef ?? p.baseDef, baseHpMax: d.baseHpMax ?? p.baseHpMax,
    pickTier: d.pickTier || 1, pickQ: d.pickQ || 1, coins: d.coins ?? p.coins,
    inv: { ...(d.inv || {}) }, owned: { ...(d.owned || {}) }, unlock: { ...(d.unlock || {}) },
    sel: oldBar ? 0 : (d.sel || 0),
    bar: oldBar
      ? [...DEFAULT_BAR]
      : (Array.isArray(d.bar) ? Array.from({ length: HOTBAR_SIZE }, (_, i) => (typeof d.bar[i] === 'string' && d.bar[i]) ? d.bar[i] : null) : p.bar)
  })
  if (oldBar && d.equip && d.equip.weapon) {
    const w = d.equip.weapon
    p.inv[w] = (p.inv[w] || 0) + 1
    const empty = p.bar.indexOf(null)
    if (empty >= 0) p.bar[empty] = w
  }
  if (d.equip) {
    // 旧档迁移：单甲槽 + 双饰品 → 头/甲/裤/鞋 + 5 饰品；旧饰品里的头盔/靴子归位到对应装备槽
    registerSavedWeapons({ inv: d.inv, bar: d.bar, equip: d.equip })   // 先注册旧档里的品质 id，归位时才能读到 slot
    const eq = { head: null, armor: null, pants: null, boots: null, acc: [null, null, null, null, null] }
    for (const k of ['head', 'armor', 'pants', 'boots']) if (d.equip[k]) eq[k] = d.equip[k]
    for (const id of (d.equip.acc || [])) {
      if (!id) continue
      const e = EQUIP_BY_ID[id]
      if (e && (e.slot === 'head' || e.slot === 'boots') && !eq[e.slot]) eq[e.slot] = id
      else { const i = eq.acc.indexOf(null); if (i >= 0) eq.acc[i] = id }
    }
    p.equip = eq
  }
  p.lv = d.lv || 1; p.xp = d.xp || 0
  registerSavedWeapons(p)
  p.vx = 0; p.vy = 0; p.dead = false; p.mineT = null; p.mineP = 0; p.iframe = 1.5
  recalcStats()
  p.hp = clamp(d.hp ?? p.hpMax, 1, p.hpMax)
  // POI 状态
  const poi = s.poi || {}
  if (Array.isArray(poi.eggs)) POI.eggs.forEach((o, i) => { if (poi.eggs[i]) o.broken = true })
  if (Array.isArray(poi.hearts)) POI.hearts.forEach((o, i) => { if (poi.hearts[i]) o.broken = true })
  // 宝箱：新存档按坐标记录已开箱（旧档是索引布尔数组，回退按索引匹配）
  if (Array.isArray(poi.chests)) {
    if (poi.chests.length && Array.isArray(poi.chests[0])) {
      const set = new Set(poi.chests.map(([x, y]) => x + ',' + y))
      POI.chests.forEach(o => { if (set.has(o.x + ',' + o.y)) o.opened = true })
    } else POI.chests.forEach((o, i) => { if (poi.chests[i]) o.opened = true })
  }
  if (POI.altar && poi.altar) POI.altar.thawed = true
  // 瓦片差分
  if (Array.isArray(s.tiles)) applyEdits(s.tiles)
  // 火把列表重建（从差分里找还立着的火把）
  G.torches = G.torches.filter(t => getT(t.x, t.y) === TORCH)
  if (Array.isArray(s.tiles)) for (const [k, t] of s.tiles) {
    if (t !== TORCH) continue
    const [x, y] = k.split(',').map(Number)
    if (getT(x, y) === TORCH && !G.torches.some(o => o.x === x && o.y === y)) G.torches.push({ x, y })
  }
  // Boss 接着打：重生一次并恢复血量（肉山在玩家所处深度重新立起来）
  if (s.boss && s.boss.idx !== undefined && s.boss.idx !== null && G.stage < 5) {
    const idx = s.boss.idx | 0
    if (idx === 4) summonBoss(4, clamp(p.x + (p.face > 0 ? -13 : 13), 3, W - 4), clamp(p.y, 10, H - 10))
    else { const sx = clamp(Math.round(p.x) + 8, 3, W - 4); summonBoss(idx, sx + .5, surf[sx] - 1) }
    const m = G.mobs.find(o => o.boss && !o.dead)
    if (m && s.boss.hpMax) { m.hp = m.hpMax = s.boss.hpMax; m.hp = Math.max(1, Math.min(m.hpMax, s.boss.hp)) }
  }
  G.spawnT = 3
  return true
}

// ---- 存档调度（Scene 调用） ----
let timer = 0
export function startAutoSave(ms = 4000) {
  stopAutoSave()
  timer = setInterval(() => { if (G.started && !G.over && !G.player.dead) writeSave() }, ms)
  window.addEventListener('pagehide', writeSave)
  window.addEventListener('beforeunload', writeSave)
  return timer
}
export function stopAutoSave() { if (timer) clearInterval(timer); timer = 0 }
