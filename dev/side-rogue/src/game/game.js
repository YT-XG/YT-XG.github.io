import { T, W, H, GRAV, MAXFALL, JUMPV, PSPD, DAY_LEN, NIGHT_AT, WEATHER_MIN, WEATHER_MAX, K, AIR, LAVA, TORCH, DIRT, STONE, ROD, ALTAR, EGG, HEART, CHEST, METEOR, TILES, solidT, biomeAt, ITEM_COL, RECIPES, MOBS, BOSS_DEFS, PICK_ID, HOTBAR_SIZE, DEFAULT_BAR, PLACE_TILE, WEATHERS, EQUIP, EQUIP_BY_ID, SETS, SHOP, MOB_LV_WEIGHTS, MOB_LV_HP, MOB_LV_ATK, MOB_LV_POISE, ELITE_MUL, WEAPON_DROP_CHANCE, WEAPON_POOL, xpNeed, lvCap, xpOf, equipQ, registerSavedWeapons, QUALITY, PICK_NAMES } from './constants.js'
import { clamp, lerp, dist, sign, makeRng } from './rng.js'
import { world, surf, getT, setT, solidAt, rectSolid, POI, genWorld, meteorCrater, beginEditLog, infuseHardmode } from './world.js'
import { sfx, setRain } from './audio.js'

export const hooks = { toast: () => {}, fx: () => {}, tileChanged: () => {}, gameOver: () => {}, summon: () => {}, save: () => {} }
export const input = { keys: {}, lmb: false, rmb: false, mwx: 0, mwy: 0, joyX: 0, joyActive: false, touchUse: false, touchPlace: false, touchJump: false, isTouch: false }
// 击退持续时间（秒）：期间压住怪物 AI 的自主移动，冲量按 sqrt 曲线衰减
const KB_TIME = .3

const urlSeed = parseInt(new URLSearchParams(location.search).get('seed'))
export const SEED = Number.isFinite(urlSeed) ? urlSeed : (Math.random() * 1e9) | 0
let rng = makeRng(SEED ^ 0x9e37)
const R = () => rng()

export const G = {
  started: false, over: false, win: false, t: 0,
  tod: 60, day: 1, blood: false, bloodRolled: false,
  weather: { type: 'CLEAR', t: 50, lastBliz: -999, lastStorm: -999 },
  stage: 0, quest: 0, kills: 0, hard: false, wallAwoken: false,
  eggs: 0, hearts: 0, rodTimer: 0,
  player: null, mobs: [], projs: [], drops: [], parts: [], rings: [], floats: [], hazards: [], torches: [], minions: [],
  shake: 0, flash: 0, flashCol: '#ffffff', slowAura: false, god: false,
  spawnT: 0, ambientBolt: 0, fps: 60,
  spawnX: 350, downT: 0, downLost: 0, deaths: 0, seed: 0
}

export function newPlayer(sx) {
  // 开局只给：随机品质木剑×1 + 随机品质木镐×1 + 火把×10，其余皆无
  const sq = 1 + (R() * 5 | 0), pq = 1 + (R() * 5 | 0)
  const sword = equipQ('木剑', sq)
  return {
    x: sx + .5, y: surf[sx] - 1.2, vx: 0, vy: 0, w: .72, h: 1.6, face: 1, onGround: false, coyote: 0,
    hp: 1000, hpMax: 1000, atk: 100, def: 20, iframe: 0, regenT: 0,
    mana: 100, manaMax: 100, manaRegen: 3,
    lv: 1, xp: 0,
    baseAtk: 100, baseDef: 20, baseHpMax: 1000, pickTier: 1, pickQ: pq,
    equip: { head: null, armor: null, pants: null, boots: null, acc: [null, null, null, null, null] },
    spdBonus: 0, mineMul: 1, lightR: 110, regenBonus: 0, pickR: 2.2, stormMul: 1, resist: 0, cold: false, luck: 0,
    dmgMul: 1, lifesteal: 0, thorns: 0, guard: 0, xpMul: 1, goldMul: 1, maxAirJumps: 0, airJumps: 0, prevJump: false,
    meleeMul: 1, rangedMul: 1, magicMul: 1, summonMul: 1, minions: 0, sets: [],
    swingRange: 2.5, swingMult: 1, swingAtk: 0, swingPoise: 26, swingWeak: false,
    sel: 0, swing: 0, swingId: 0, cd: 0, mineT: null, mineP: 0, placeCd: 0,
    inv: { [sword]: 1, 火把: 10 }, owned: {}, unlock: { bow: false, staff: false },
    coins: 0, bar: [PICK_ID, sword, '火把', null, null, null, null, null, null],
    walkT: 0, dead: false, lavaT: 0
  }
}

export function initGame(seed) {
  const s = Number.isFinite(seed) ? seed : SEED
  G.seed = s
  const sx = genWorld(s)
  beginEditLog()
  G.spawnX = sx
  G.player = newPlayer(sx)
  recalcStats()
  return sx
}

// ---------- 快捷栏（9 个自由格：放什么用什么）----------
export function ensureBar(p = G.player) {
  if (!p) return []
  if (!Array.isArray(p.bar) || p.bar.length !== HOTBAR_SIZE) p.bar = [...DEFAULT_BAR]
  return p.bar
}
/** 快捷栏第 i 格放的是什么（物品 id / '镐' / null） */
export function barItemAt(i, p = G.player) {
  const b = ensureBar(p)
  return (i >= 0 && i < b.length) ? (b[i] || null) : null
}
/** 当前手持 */
export function heldItem(p = G.player) { return barItemAt(p.sel, p) }
/** 手持武器定义（不是武器就 null） */
export function heldWeapon(p = G.player) {
  const e = EQUIP_BY_ID[heldItem(p)]
  return e && e.slot === 'weapon' ? e : null
}
/** 拖物品进快捷栏；id 传 null = 清空该格；'镐' 是常驻工具格子 */
export function setBarItem(i, id) {
  const p = G.player; ensureBar(p)
  if (i < 0 || i >= HOTBAR_SIZE) return false
  if (id && id !== PICK_ID && !(p.inv[id] > 0)) { hooks.toast('背包里没有 ' + id); return false }
  p.bar[i] = id || null
  p.mineT = null; p.mineP = 0
  recalcStats()
  sfx('pickup'); hooks.save()
  return true
}
/** 一键恢复默认快捷栏布局（DEFAULT_BAR + 保留额外放过的武器等），不消耗物品 */
export function resetBar() {
  const p = G.player; ensureBar(p)
  const cur = p.bar.filter(id => id && id !== PICK_ID)
  const bar = [...DEFAULT_BAR]
  for (const id of cur) if (!bar.includes(id)) { const i = bar.indexOf(null); if (i >= 0) bar[i] = id }
  p.bar = bar; p.mineT = null; p.mineP = 0
  recalcStats()
  sfx('pickup'); hooks.toast('快捷栏已恢复默认布局'); hooks.save()
}
export function moveSlot(from, to) {
  const p = G.player; ensureBar(p)
  if (from === to || from < 0 || to < 0 || from >= HOTBAR_SIZE || to >= HOTBAR_SIZE) return
  const t = p.bar[from]; p.bar[from] = p.bar[to]; p.bar[to] = t
  if (p.sel === from) p.sel = to
  else if (p.sel === to) p.sel = from
  p.mineT = null; p.mineP = 0
  recalcStats()
  sfx('pickup'); hooks.save()
}
/** 背包里有没有某类武器（弓/法杖…）：手持格或背包里都算 */
export function hasKind(kind, p = G.player) {
  if (!p) return false
  const held = heldWeapon(p)
  if (held && held.kind === kind) return true
  for (const id of ensureBar(p)) { const e = EQUIP_BY_ID[id]; if (e && e.slot === 'weapon' && e.kind === kind && p.inv[id] > 0) return true }
  return Object.keys(p.inv).some(k => p.inv[k] > 0 && EQUIP_BY_ID[k] && EQUIP_BY_ID[k].kind === kind)
}
/** 快捷栏某格可用：空格子也算可用（只是没东西），有物品则要求数量 > 0 */
export function slotAvail(id, p = G.player) {
  if (!id) return true
  if (id === PICK_ID) return true
  return (p.inv[id] || 0) > 0
}

// ---------- 金币 / 商店 ----------
export function addCoins(n, x, y) {
  const p = G.player; if (!p || n <= 0) return
  n = Math.max(1, Math.round(n * (p.goldMul || 1)))
  p.coins += n
  if (x !== undefined) addFloat(x, y, '+' + n + ' 金', '#ffd23a')
}
export function buy(id) {
  const p = G.player, g = SHOP.find(s => s.id === id); if (!g) return false
  if (p.coins < g.price) { hooks.toast('金币不足：还差 ' + (g.price - p.coins) + ' 金'); return false }
  p.coins -= g.price
  for (const [k, v] of Object.entries(g.give)) p.inv[k] = (p.inv[k] || 0) + v
  hooks.toast('购买 ' + g.name + '（-' + g.price + ' 金）', true)
  sfx('craft'); hooks.save()
  return true
}

// ---------- 装备 / 属性重算 ----------
export function recalcStats() {
  const p = G.player
  let atk = p.baseAtk, def = p.baseDef, hp = p.baseHpMax, spd = 0, mine = 0, light = 0, regen = 0, mag = 0, storm = 0, resist = 0, cold = false, luck = 0
  let dmg = 0, lifesteal = 0, thorns = 0, guard = 0, xp = 1, gold = 1, jumps = 0
  // 四类伤害乘区 + 法力（装备 / 套装 / 词条共用同一套 key）
  let melee = 0, ranged = 0, magic = 0, sumn = 0, manaB = 0, manaReg = 0, minions = 0
  const eat = e => {
    if (!e) return
    def += e.def || 0; hp += e.hp || 0; spd += e.spd || 0; mine += e.mine || 0
    light += e.light || 0; regen += e.regen || 0; mag += e.magnet || 0; storm += e.storm || 0
    resist += e.resist || 0; cold = cold || !!e.cold; luck += e.luck || 0
    dmg += e.dmg || 0; lifesteal += e.lifesteal || 0; thorns += e.thorns || 0; guard += e.guard || 0
    xp *= 1 + (e.xp || 0); gold *= 1 + (e.gold || 0); jumps += e.jumps || 0
    melee += e.melee || 0; ranged += e.ranged || 0; magic += e.magic || 0; sumn += e.summon || 0
    manaB += e.mana || 0; manaReg += e.manaRegen || 0; minions += e.minions || 0
  }
  const slots = [p.equip.head, p.equip.armor, p.equip.pants, p.equip.boots]
  for (const id of [...slots, ...p.equip.acc]) eat(EQUIP_BY_ID[id])
  // 手持武器：拿在手上才吃词条（生命词条不给武器，避免切枪刷血）
  const held = p.bar && p.bar[p.sel]
  const he = held && held !== PICK_ID ? EQUIP_BY_ID[held] : null
  if (he && he.slot === 'weapon') eat(he)
  // 套装：只看 头/甲/裤/鞋 四件（饰品不算），2/3/4 件档逐档累计
  const baseOf = id => (id ? id.split('@')[0] : '')
  const worn = slots.filter(Boolean).map(baseOf)
  p.sets = []
  for (const s of SETS) {
    const have = s.pieces.filter(pid => worn.includes(pid)).length
    if (!have) continue
    const on = s.tiers.filter(t => have >= t.n)
    for (const t of on) eat(t.add)
    p.sets.push({ id: s.id, name: s.name, col: s.col, role: s.role, have, need: s.pieces.length, tiers: s.tiers.map(t => ({ n: t.n, desc: t.desc, on: have >= t.n })) })
  }
  p.atk = atk; p.def = def
  const oldMax = p.hpMax
  p.hpMax = hp
  if (hp > oldMax) p.hp += hp - oldMax
  p.hp = Math.min(p.hp, p.hpMax)
  p.spdBonus = spd; p.mineMul = (1 + mine) * QUALITY[(p.pickQ || 1) - 1].atkMul; p.lightR = 110 + light; p.regenBonus = regen
  p.pickR = 2.2 + mag; p.stormMul = 1 + storm; p.resist = Math.min(.95, resist); p.cold = cold; p.luck = luck
  p.dmgMul = 1 + dmg; p.lifesteal = lifesteal; p.thorns = thorns; p.guard = Math.min(.8, guard); p.xpMul = xp; p.goldMul = gold
  p.maxAirJumps = jumps
  // 分类伤害乘区：四类各自独立，普通"增伤"仍然对全部生效
  p.meleeMul = 1 + melee; p.rangedMul = 1 + ranged; p.magicMul = 1 + magic; p.summonMul = 1 + sumn
  // 法力：基础 100 + 装备/套装；回蓝：基础 3/s
  const oldMM = p.manaMax || 100
  p.manaMax = 100 + Math.round(manaB)
  const curMana = Number.isFinite(p.mana) ? p.mana : p.manaMax   // 旧档没有法力字段：直接满蓝
  p.mana = Math.min(p.manaMax, curMana + Math.max(0, p.manaMax - oldMM))
  p.manaRegen = 3 + manaReg
  p.minions = Math.min(3, Math.round(minions))
}
export function equip(id) {
  const p = G.player, e = EQUIP_BY_ID[id]
  if (!e) return false
  if (e.slot === 'weapon') { hooks.toast('武器放进快捷栏使用，不需要装备'); return false }
  if (!(p.inv[id] > 0)) { hooks.toast('背包里没有 ' + id); return false }
  let idx = -1
  if (e.slot === 'acc') { idx = p.equip.acc.indexOf(null); if (idx < 0) idx = 0 }
  const cur = e.slot === 'acc' ? p.equip.acc[idx] : p.equip[e.slot]
  if (cur === id) return false
  p.inv[id]--
  if (cur) p.inv[cur] = (p.inv[cur] || 0) + 1
  if (e.slot === 'acc') p.equip.acc[idx] = id; else p.equip[e.slot] = id
  recalcStats(); sfx('craft'); hooks.toast('装备 ' + id + '（' + e.desc + '）', true); hooks.save()
  return true
}
export function unequip(slot) {
  const p = G.player
  let id
  if (slot.startsWith('acc')) { const i = +slot.slice(3); id = p.equip.acc[i]; p.equip.acc[i] = null }
  else { id = p.equip[slot]; p.equip[slot] = null }
  if (!id) return false
  p.inv[id] = (p.inv[id] || 0) + 1
  recalcStats(); hooks.toast('卸下 ' + id); hooks.save()
  return true
}

// ---------- 伤害 ----------
export function calcDmg(atk, mult, def, vuln) {
  let d = atk * mult * K / (def + K)
  if (vuln) d *= 1.35
  return Math.max(1, Math.round(d * (0.9 + R() * .2)))
}
// ---------- 粒子 helpers ----------
// pt 字段：x/y/vx/vy/life/col/sz/g；可选 shape:'rect'|'circle'|'streak'、add(加色发光)、
// shrink(随生命缩小)、grow(随生命膨胀,烟雾)、bounce(落地反弹一次)、sway(横向摆动频率)、a0(基础透明度)
export function addPart(pt) {
  if (G.parts.length > 420) G.parts.shift()
  pt.maxLife = pt.life
  G.parts.push(pt)
}
/** 碎块：受重力、可反弹、随生命缩小 */
export function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) {
    addPart({ x, y, vx: (R() - .5) * 8, vy: (R() - .7) * 8, life: .4 + R() * .4, col, sz: .12 + R() * .12, g: 14, bounce: true, shrink: true })
  }
}
/** 方向性火花：加色发光拖尾线条，dir>0 向右 / <0 向左 / 0 全向 */
export function sparks(x, y, col, n, dir = 0, spd = 9) {
  for (let i = 0; i < n; i++) {
    const a = dir ? (dir > 0 ? 0 : Math.PI) + (R() - .5) * 1.6 : R() * 6.283
    const v = spd * (.5 + R() * .8)
    addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: .18 + R() * .22, col, sz: .07 + R() * .06, g: 6, add: true, shape: 'streak', shrink: true })
  }
}
/** 上升光点（灵魂/治疗/魔法余辉） */
export function glowPuff(x, y, col, n, rise = 2) {
  for (let i = 0; i < n; i++) {
    addPart({ x: x + (R() - .5) * .6, y: y + (R() - .5) * .4, vx: (R() - .5) * 1.5, vy: -rise * (.6 + R() * .8), life: .5 + R() * .6, col, sz: .1 + R() * .12, g: 0, add: true, shape: 'circle', shrink: true })
  }
}
/** 烟雾：膨胀 + 淡出 */
export function smoke(x, y, n, col = '#9a9aa4') {
  for (let i = 0; i < n; i++) {
    addPart({ x: x + (R() - .5) * .5, y, vx: (R() - .5) * 1.2, vy: -1 - R() * 1.5, life: .6 + R() * .5, col, sz: .12 + R() * .1, g: -1, shape: 'circle', grow: true, a0: .35 })
  }
}
/** 冲击波圆环 */
export function ring(x, y, col, r0 = .3, vr = 10, life = .38, w = 2.5) {
  if (G.rings.length > 24) G.rings.shift()
  G.rings.push({ x, y, r: r0, vr, life, maxLife: life, col, w })
}
export function flash(col, a) { G.flashCol = col; G.flash = Math.max(G.flash, a) }
export function addFloat(x, y, txt, col) { G.floats.push({ x, y, txt, col, t: 1 }) }
export function spawnDrop(x, y, item, n, noPick, vx) {
  if (!item || n <= 0) return
  if (G.drops.length > 80) G.drops.shift()
  G.drops.push({ x, y, vx: vx === undefined ? (R() - .5) * 4 : vx, vy: -4 - R() * 3, item, n, t: 0, noPick: noPick || 0 })
}
/** 背包丢弃：朝面朝方向抛出，1.6 秒内不会被吸取/拾取（走过去能捡回） */
export function dropItem(id, n = 1) {
  const p = G.player
  if (!p || !id) return 0
  const have = p.inv[id] || 0
  const num = Math.min(n > 0 ? n : have, have)
  if (num <= 0) { hooks.toast('背包里没有 ' + id); return 0 }
  p.inv[id] -= num
  if (p.inv[id] <= 0) delete p.inv[id]
  // 背包里已清空 → 快捷栏同名格一并移除
  if (!(p.inv[id] > 0)) {
    for (let i = 0; i < (p.bar || []).length; i++) if (p.bar[i] === id) { p.bar[i] = null; if (p.sel === i) { p.mineT = null; p.mineP = 0 } }
    recalcStats()
  }
  const dir = p.face || 1
  spawnDrop(p.x + dir * .5, p.y - p.h / 2, id, num, 1.6, dir * 5.2)
  const nm = dispItem(id)
  hooks.toast('丢弃 ' + nm + ' ×' + num + '（可走过去捡回）')
  addFloat(p.x, p.y - p.h / 2 - .6, '-' + num + ' ' + nm, '#9aa4b4')
  smoke(p.x + dir * .5, p.y - .4, 2, '#8a8a96')
  sfx('pickup')
  hooks.save()
  return num
}
/** 显示名：带品质后缀（保留 @ 前的本体名） */
export function dispItem(id) {
  const e = EQUIP_BY_ID[id]
  if (e && e.q) return id.split('@')[0] + '·' + ['普通', '精良', '稀有', '史诗', '传说'][e.q - 1]
  return id
}
export function giveItem(item, n) { const p = G.player; p.inv[item] = (p.inv[item] || 0) + n }

export function hurtMob(m, raw, poiseDmg, dir, kb) {
  if (m.dead) return
  const d = calcDmg(raw, 1, m.def, m.vuln > 0)
  m.hp -= d; m.hurtT = .15; m.poise -= poiseDmg
  // 吸血饰品：命中按实际伤害回血
  const pl = G.player
  if (pl && pl.lifesteal > 0 && !pl.dead) {
    const heal = Math.max(1, Math.round(d * pl.lifesteal))
    if (pl.hp < pl.hpMax) { pl.hp = Math.min(pl.hpMax, pl.hp + heal); addFloat(pl.x, pl.y - pl.h / 2 - .3, '+' + heal, '#8aff9a') }
  }
  // 击退：按武器基础击退冲量，玩家侧持续 0.18s（期间压住 AI 的自主移动）
  const imp = (kb === undefined ? 3 : kb) / (m.boss ? 3 : 1)
  if (imp > 0) { m.kbVx = dir * imp; m.kbT = m.boss ? .15 : KB_TIME }
  m.vx += dir * imp
  addFloat(m.x, m.y - m.h / 2, '-' + d, m.boss ? '#ffd76a' : '#fff')
  burst(m.x, m.y, m.col, 4)
  sparks(m.x, m.y, '#fff2c8', 6, dir)
  hooks.fx('impacts/blunt-hit', m.x, m.y, { scale: .5 })
  sfx('hit')
  if (m.poise <= 0) {
    m.poise = m.poiseMax
    if (m.boss) { m.vuln = 2.5 } else { m.stun = 1.1; m.vuln = 4 }
    sfx('poise'); addFloat(m.x, m.y - m.h / 2 - .6, '破韧!', '#ffd76a')
    hooks.fx('impacts/crit-hit', m.x, m.y, { scale: .6 })
    ring(m.x, m.y, '#ffd76a', .4, 12, .4)
    sparks(m.x, m.y, '#ffd76a', 10, 0, 11)
  }
  if (m.hp <= 0) killMob(m)
}
export function killMob(m) {
  m.dead = true; G.kills++
  burst(m.x, m.y, m.col, 14)
  glowPuff(m.x, m.y, m.col, 3, 2.5)
  hooks.fx('spawn/poof', m.x, m.y, { scale: .6 })
  if (m.boss) { onBossDead(m); return }
  addCoins(1 + (R() * 3 | 0), m.x, m.y - 1)
  if (m.drop) { const [it, a, b] = m.drop; spawnDrop(m.x, m.y, it, a + (R() * (b - a + 1) | 0)) }
  if (R() < .12) spawnDrop(m.x, m.y, '凝胶', 1)
  if (R() < G.player.luck) spawnDrop(m.x, m.y, m.drop ? m.drop[0] : '凝胶', 1)
  // 经验：等级越高越多，精英×3；满瓶颈后溢出转金币
  gainXp(xpOf(m.lv || 1, m.elite), m.x, m.y)
  // 武器掉落：等级越高概率与品质越高，5级精英大概率掉武器
  const lv = m.lv || 1
  if (R() < WEAPON_DROP_CHANCE[lv - 1] + G.player.luck * .5) {
    const pool = WEAPON_POOL[lv - 1]
    const base = pool[Math.floor(R() * pool.length)]
    let q = lv + (R() < .25 ? 1 : 0) - (R() < .2 ? 1 : 0)
    q = Math.min(5, Math.max(1, q))
    const id = equipQ(base, q)
    spawnDrop(m.x, m.y, id, 1)
    hooks.toast((m.elite ? '精英掉落 ' : '掉落 ') + base + '·' + ['普通', '精良', '稀有', '史诗', '传说'][q - 1], !!m.elite)
    if (m.elite) { ring(m.x, m.y, '#ffb02a', .3, 14, .6); sparks(m.x, m.y, '#ffd76a', 12, 7) }
  }
}

/** 经验入账：升级 +40血/+4攻；达到 Boss 瓶颈后溢出经验 1:1 转金币 */
export function gainXp(n, x, y) {
  const p = G.player
  n = Math.max(1, Math.round(n * (p.xpMul || 1)))
  const cap = lvCap(G.stage)
  if (p.lv >= cap) { addCoins(n, x, y); return }
  p.xp += n
  addFloat(x, y - 1.5, '+' + n + ' 经验', '#9ad4ff')
  while (p.lv < cap && p.xp >= xpNeed(p.lv)) {
    p.xp -= xpNeed(p.lv); p.lv++
    p.baseHpMax += 40; p.baseAtk += 4; recalcStats()
    p.hp = Math.min(p.hpMax, p.hp + Math.round(p.hpMax * .2))
    hooks.toast('升级！Lv' + p.lv + ' · 生命+40 攻击+4', true)
    ring(p.x, p.y, '#9ad4ff', .4, 12, .5); glowPuff(p.x, p.y, '#9ad4ff', 8, 3); sparks(p.x, p.y - .5, '#cfe8ff', 10, 5)
    sfx('craft')
  }
  if (p.lv >= cap && p.xp > 0) { const over = p.xp; p.xp = 0; addCoins(over, p.x, p.y - 1); hooks.toast('等级达到瓶颈 Lv' + cap + '，溢出经验转为金币', false) }
}
export function hurtPlayer(raw, dir, noKb) {
  const p = G.player
  if (G.god) return
  if (p.iframe > 0 || p.dead) return
  let d = calcDmg(raw, 1, p.def, false)
  if (p.guard > 0) d = Math.max(1, Math.round(d * (1 - p.guard)))
  p.hp -= d; p.iframe = .6; p.regenT = 0
  // 荆棘饰品：受击时对身边 2.2 格内的怪反弹伤害
  if (p.thorns > 0) {
    for (const m of G.mobs) {
      if (m.dead) continue
      if (dist(p.x, p.y, m.x, m.y) > 2.2) continue
      hurtMob(m, p.atk * p.thorns, 2, sign(m.x - p.x) || 1)
      sparks(m.x, m.y - .2, '#9be86b', 6, 0, 9)
    }
    ring(p.x, p.y, '#9be86b', .3, 10, .35)
  }
  if (!noKb) { p.vx = dir * 7; p.vy = -4 }
  addFloat(p.x, p.y - p.h / 2, '-' + d, '#ff8a8a')
  burst(p.x, p.y, '#e85d5d', 6)
  sparks(p.x, p.y, '#ff9a9a', 8, dir)
  flash('#ff5a4a', .12)
  G.shake = Math.max(G.shake, .25)
  sfx('hurt')
  if (p.hp <= 0) { p.hp = 0; playerDown() }
}

// 倒地 → 出生点复活（不重开），扣金币
export function playerDown() {
  const p = G.player
  if (p.dead || G.over) return
  p.dead = true; G.deaths++
  G.downT = 2.4
  G.downLost = Math.min(p.coins, Math.max(5, Math.round(p.coins * .2)))
  G.shake = .5
  burst(p.x, p.y, '#e85d5d', 16)
  ring(p.x, p.y, '#ff5a4a', .4, 11, .5)
  flash('#ff3a2a', .3)
  hooks.fx('impacts/crit-hit', p.x, p.y, { scale: .8 })
  hooks.toast('你倒下了 · 2 秒后在出生点复活（损失 ' + G.downLost + ' 金）', true)
  sfx('death')
}
export function revive() {
  const p = G.player
  p.x = G.spawnX + .5; p.y = surf[G.spawnX] - 1.6
  p.vx = 0; p.vy = 0; p.dead = false; p.hp = Math.round(p.hpMax * .6); p.iframe = 2.5
  p.mana = p.manaMax
  p.mineT = null; p.mineP = 0; p.lavaT = 0
  p.coins = Math.max(0, p.coins - G.downLost)
  // 清场：小怪 / 弹体 / 地面危害；Boss 保留但回满血（避免进度卡死）
  const boss = G.mobs.find(m => m.boss && !m.dead)
  G.mobs = boss ? [boss] : []
  if (boss) { boss.hp = boss.hpMax; boss.vuln = 0; boss.stun = 0; boss.enrage = false; boss.pat = 0; boss.patT = 0 }
  G.projs = []; G.hazards = []
  G.spawnT = 3
  G.downT = 0
  hooks.toast('在出生点复活 · 损失 ' + G.downLost + ' 金 · 生命恢复 60%', true)
  hooks.fx('holy/heal', p.x, p.y + .8, { scale: .9 })
  ring(p.x, p.y, '#bfe8ff', .3, 10, .5)
  glowPuff(p.x, p.y, '#dff4ff', 6, 2.5)
  hooks.save()
}
// ---------- 终局：血腥娃娃召唤血肉之墙 ----------
export const VOODOO_Y = 140
export function useVoodoo() {
  const p = G.player
  if (!(p.inv['血腥娃娃'] > 0)) return
  if (p.y < VOODOO_Y) {
    p.cd = .6
    hooks.toast(`血腥娃娃吸取不到地底的怨气 · 需要下到 y>${VOODOO_Y} 深处（当前 ${Math.round(p.y)}）`, true)
    return
  }
  if (G.mobs.some(m => m.boss && !m.dead)) { p.cd = .6; hooks.toast('已有 Boss 在场，先解决它'); return }
  // 消耗一个
  p.inv['血腥娃娃']--
  if (p.inv['血腥娃娃'] <= 0) {
    delete p.inv['血腥娃娃']
    const i = p.bar.indexOf('血腥娃娃'); if (i >= 0) p.bar[i] = null
  }
  p.cd = 1
  G.wallAwoken = true
  const bx = clamp(p.x - p.face * 13, 3, W - 4)
  summonBoss(4, bx, clamp(p.y, 20, H - 6))
}

// ---------- 困难模式 ----------
export function enterHardmode() {
  if (G.hard) return
  G.hard = true
  G.flash = .9; G.flashCol = '#ff3a2a'; G.shake = 1.2
  sfx('roar')
  flash('#ff3a2a', .8)
  // 世界重生矿（走差分，可存档）
  let ore = { hell: 0, blood: 0, hellCells: 0, bloodCells: 0 }
  try { ore = infuseHardmode(G.seed + G.stage) } catch (e) { console.error('infuseHardmode', e) }
  hooks.toast('血肉之墙崩塌 · 世界进入【困难模式】', true)
  setTimeout(() => hooks.toast(`地底生成 ${ore.hellCells} 格狱炎矿 / ${ore.bloodCells} 格血晶 · 魔晶镐可挖`, true), 1500)
  setTimeout(() => hooks.toast('怪物等级整体上调 · 白天也会出没 · 精英更常见', true), 3000)
  setTimeout(() => hooks.toast('新装备解锁：狱炎剑 / 狱炎弓 / 狱焰法杖 / 狱炎套 / 狱炎之心', true), 4500)
  hooks.save()
}
export function onBossDead(m) {
  burst(m.x, m.y, '#ffd76a', 30)
  sparks(m.x, m.y, '#ffe9a0', 24, 0, 13)
  ring(m.x, m.y, '#ffd76a', .6, 15, .55, 3.5)
  smoke(m.x, m.y, 5)
  hooks.fx('explosions/small-explosion', m.x, m.y, { scale: 1.1 })
  hooks.fx('impacts/crit-hit', m.x, m.y, { scale: 1.4 })
  flash('#ffd76a', .5)
  if (m.twins) {
    const o = G.mobs.find(x => x.twins && !x.dead)
    if (o) { o.enrage = true; o.spd *= 1.4; o.atk = Math.round(o.atk * 1.3); hooks.toast('双子之一陨落，另一位狂暴了！', true); sfx('roar'); return }
  }
  G.stage++
  const p = G.player
  p.baseHpMax += 100; p.baseAtk += 8; recalcStats(); p.hp = Math.min(p.hpMax, p.hp + 300)
  gainXp(150 * ((m.bossIdx || 0) + 1), m.x, m.y)
  G.flash = .5; G.shake = .6
  hooks.toast('击败 ' + m.name + '！生命上限+100 攻击+8', true)
  sfx('roar')
  addCoins(40, m.x, m.y)
  spawnDrop(m.x, m.y, '魔晶', 4); spawnDrop(m.x, m.y, '金', 3); spawnDrop(m.x, m.y, '药水', 2)
  if (m.bossIdx === 4) {
    // 终局 Boss：不掉通关，直接开门进入困难模式继续玩
    spawnDrop(m.x, m.y, '狱炎矿', 6); spawnDrop(m.x, m.y, '血晶', 4)
    enterHardmode()
  } else if (G.stage === 4 && !G.hard) {
    setTimeout(() => hooks.toast('雷暴之眼陨落 · 地底深处传来血肉的脉动（可合成 血腥娃娃）', true), 1600)
  }
}
export function endGame(win) {
  if (G.over) return
  G.over = true; G.win = win
  setRain(false)
  hooks.gameOver(win, `存活 ${(G.t / 60).toFixed(1)} 分钟 · 第 ${G.day} 天 · 击杀 ${G.kills} · 讨伐 Boss ${G.stage}/5${G.hard ? ' · 困难模式' : ''}`)
}

// ---------- 物理 ----------
export function moveBody(b, dt, noGrav) {
  if (!noGrav) { b.vy += GRAV * dt; if (b.vy > MAXFALL) b.vy = MAXFALL }
  b.blocked = false
  let nx = b.x + b.vx * dt
  if (b.vx > 0) {
    const tx = Math.floor(nx + b.w / 2)
    if (rectSolid(tx, b.y - b.h / 2 + .02, tx + 1, b.y + b.h / 2 - .02)) { nx = tx - b.w / 2 - .001; b.vx = 0; b.blocked = true }
  } else if (b.vx < 0) {
    const tx = Math.floor(nx - b.w / 2)
    if (rectSolid(tx, b.y - b.h / 2 + .02, tx + 1, b.y + b.h / 2 - .02)) { nx = tx + 1 + b.w / 2 + .001; b.vx = 0; b.blocked = true }
  }
  b.x = clamp(nx, b.w / 2, W - b.w / 2)
  let ny = b.y + b.vy * dt; b.onGround = false
  if (b.vy > 0) {
    const ty = Math.floor(ny + b.h / 2)
    if (rectSolid(b.x - b.w / 2 + .02, ty, b.x + b.w / 2 - .02, ty + 1)) {
      if (b.vy > 21 && b === G.player) hurtPlayer((b.vy - 21) * 14, 0, true)
      ny = ty - b.h / 2 - .001; b.vy = 0; b.onGround = true
    }
  } else if (b.vy < 0) {
    const ty = Math.floor(ny - b.h / 2)
    if (rectSolid(b.x - b.w / 2 + .02, ty, b.x + b.w / 2 - .02, ty + 1)) { ny = ty + 1 + b.h / 2 + .001; b.vy = 0 }
  }
  b.y = ny
}
export function overlap(a, b) { return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 }

// ---------- 玩家 ----------
export function selectSlot(i) {
  const p = G.player
  if (i < 0 || i >= HOTBAR_SIZE) return
  p.sel = i; p.mineT = null; p.mineP = 0
  recalcStats()   // 手持武器换了 → 它的词条跟着生效/失效
}
export function craft(id) {
  const p = G.player, rc = RECIPES.find(r => r.id === id); if (!rc) return
  if (!rc.repeat && p.owned[id]) return
  if (rc.pickTier && p.pickTier >= rc.pickTier) { hooks.toast('已有同级或更高的镐'); return }
  if (rc.gate && G.stage < rc.gate) { hooks.toast('击败 ' + (BOSS_DEFS[rc.gate - 1] || { name: '前置 Boss' }).name + ' 后才能合成'); return }
  if (rc.hard && !G.hard) { hooks.toast('需要先击败血肉之墙（困难模式）'); return }
  if (!Object.entries(rc.cost).every(([k, v]) => (p.inv[k] || 0) >= v)) { hooks.toast('材料不足'); return }
  for (const [k, v] of Object.entries(rc.cost)) p.inv[k] -= v
  // 合成装备随机品质（武器/头/甲/裤/鞋/饰品通用）
  let madeId = null
  if (rc.give) for (const [k, v] of Object.entries(rc.give)) {
    let id = k
    if (EQUIP_BY_ID[k]) {
      const q = 1 + (R() * 5 | 0)
      id = equipQ(k, q)
      if (q > 1) {
        const e = EQUIP_BY_ID[id]
        const af = e.affix && e.affix.length ? '（' + e.affix.slice(0, 2).join(' · ') + (e.affix.length > 2 ? '…' : '') + '）' : ''
        hooks.toast('合成 ' + k + '·' + QUALITY[q - 1].name + af + '！', true)
      }
    }
    if (!madeId) madeId = id
    p.inv[id] = (p.inv[id] || 0) + v
  }
  if (rc.unlock) { p.unlock[rc.unlock] = true; hooks.toast('解锁 ' + rc.name, true) }
  if (rc.pickTier) { p.pickTier = rc.pickTier; hooks.toast('镐升级至 ' + PICK_NAMES[rc.pickTier - 1], true) }
  if (rc.atk) { p.baseAtk += rc.atk; recalcStats(); hooks.toast('攻击 +' + rc.atk, true) }
  if (rc.def) { p.baseDef += rc.def; recalcStats(); hooks.toast('防御 +' + rc.def, true) }
  p.owned[id] = true
  sfx('craft')
  // 造出武器 / 可放置物时，若快捷栏还有空格，自动塞进去（不用手动拖也能立刻用）
  const madeEq = madeId && EQUIP_BY_ID[madeId]
  const usable = madeEq && madeEq.slot === 'weapon' || (madeId && PLACE_TILE[madeId]) || madeId === '药水' || madeId === '血腥娃娃'
  if (usable && (p.inv[madeId] || 0) > 0) {
    ensureBar(p)
    if (!p.bar.includes(madeId)) {
      const empty = p.bar.indexOf(null)
      if (empty >= 0) {
        p.bar[empty] = madeId
        if (p.sel === empty) p.mineT = null
        hooks.toast('已放入快捷栏 ' + (empty + 1) + ' 号格', true)
      }
    }
  }
  hooks.save()
}
export function aimDir() {
  if (input.isTouch && !input.lmb) return { x: G.player.face, y: 0 }
  const p = G.player, dx = input.mwx - p.x, dy = input.mwy - p.y, l = Math.hypot(dx, dy) || 1
  return { x: dx / l, y: dy / l }
}
function doSword(w) {
  const p = G.player; p.cd = .42; p.swing = .22; p.swingId++
  // 近战乘区：所有增伤 × 近战伤害加成
  p.swingRange = w.range || 2.5; p.swingMult = (w.mult || 1) * (p.dmgMul || 1) * (p.meleeMul || 1); p.swingAtk = p.atk + (w.atk || 0); p.swingPoise = 26 + (w.poiseBonus || 0); p.swingKb = w.kb || 3; p.swingWeak = false
  const a = aimDir(); p.face = a.x >= 0 ? 1 : -1; sfx('swing')
}
/** 徒手 / 非武器：指向无等级门槛的方块则慢速徒手挖，否则挥击造成 5% 攻击力伤害 */
function doBare(dt) {
  const p = G.player
  let tx, ty
  if (input.isTouch && !input.lmb) {
    tx = Math.floor(p.x + p.face * 1.2); ty = Math.floor(p.y)
    if (!solidAt(tx, ty)) ty = Math.floor(p.y + p.h / 2 - .2)
    if (!solidAt(tx, ty) && !solidAt(tx, ty - 1)) { tx = -1; ty = -1 }
    else if (!solidAt(tx, ty)) ty -= 1
  } else { tx = Math.floor(input.mwx); ty = Math.floor(input.mwy) }
  const t = tx >= 0 ? getT(tx, ty) : 0
  const def = t ? TILES[t] : null
  if (def && def.hard < 99 && !def.minTier && reachOK(tx, ty)) {
    const key = tx + ',' + ty
    if (p.mineT !== key) { p.mineT = key; p.mineP = 0 }
    p.mineP += dt * .3 / def.hard
    p.face = tx + .5 > p.x ? 1 : -1
    if (R() < .2) sfx('mine')
    if (R() < .3) addPart({ x: tx + .5, y: ty + .4, vx: (p.x > tx + .5 ? 1 : -1) * (1 + R() * 2), vy: -2 - R() * 2, life: .3 + R() * .2, col: def.col, sz: .07, g: 16, bounce: true, shrink: true })
    if (p.mineP >= 1) { breakTile(tx, ty); p.mineT = null; p.mineP = 0 }
    return
  }
  p.mineT = null; p.mineP = 0
  if (p.cd <= 0) {
    p.cd = .5; p.swing = .22; p.swingId++
    p.swingRange = 1.9; p.swingMult = 1 * (p.dmgMul || 1) * (p.meleeMul || 1); p.swingAtk = p.atk * .05; p.swingPoise = 4; p.swingWeak = true
    const a = aimDir(); p.face = a.x >= 0 ? 1 : -1; sfx('swing')
  }
}
function doBow(w) {
  const p = G.player; p.cd = .55; const a = aimDir(); p.face = a.x >= 0 ? 1 : -1
  // 远程乘区：所有增伤 × 远程伤害加成
  const dmg = (p.atk + (w.atk || 0)) * .8 * (w.mult || 1) * (p.dmgMul || 1) * (p.rangedMul || 1)
  G.projs.push({ x: p.x + a.x * .6, y: p.y - .2 + a.y * .6, vx: a.x * 22, vy: a.y * 22, g: 6, dmg, poise: 12, kb: w.kb || 3, from: 'p', type: 'arrow', mt: 'ranged', life: 2.2 })
  sfx('shoot'); sparks(p.x + a.x * .7, p.y - .2 + a.y * .7, '#e8d8b0', 3, a.x >= 0 ? 1 : -1, 5)
}
function doStaff(w) {
  const p = G.player
  const cost = w.manaCost || 14
  if (p.mana < cost) {
    // 空蓝不至于没法还手：退化成"杖击"，弱近战（吃近战乘区）
    hooks.toast('法力不足（' + Math.floor(p.mana) + '/' + cost + '）· 改用杖击')
    p.cd = .45; p.swing = .22; p.swingId++
    p.swingRange = 2.0; p.swingMult = .6 * (p.dmgMul || 1) * (p.meleeMul || 1)
    p.swingAtk = p.atk + (w.atk || 0) * .3; p.swingPoise = 8; p.swingKb = 2; p.swingWeak = true
    const a0 = aimDir(); p.face = a0.x >= 0 ? 1 : -1
    sfx('swing'); return
  }
  p.cd = .9
  p.mana -= cost
  const a = aimDir(); p.face = a.x >= 0 ? 1 : -1
  // 法术乘区：所有增伤 × 法术伤害加成 × 雷系天气修正
  let mult = 1.35 * (w.mult || 1) * p.stormMul * (p.dmgMul || 1) * (p.magicMul || 1)
  if (G.weather.type === 'STORM') mult *= 1.15; if (G.weather.type === 'RAIN') mult *= .9
  G.projs.push({ x: p.x + a.x * .6, y: p.y - .2 + a.y * .6, vx: a.x * 16, vy: a.y * 16, g: 0, dmg: (p.atk + (w.atk || 0)) * mult, poise: 8, kb: w.kb || 3, from: 'p', type: 'bolt', mt: 'magic', life: 2.6, aoe: 1.3 })
  sfx('shoot'); glowPuff(p.x + a.x * .7, p.y - .2 + a.y * .7, '#b08aff', 4, 1)
}
function doPotion() {
  const p = G.player
  if (!(p.inv['药水'] > 0)) { hooks.toast('没有药水'); p.cd = .5; return }
  if (p.hp >= p.hpMax) { hooks.toast('生命已满'); p.cd = .5; return }
  p.inv['药水']--; p.hp = Math.min(p.hpMax, p.hp + 400); p.cd = 1
  addFloat(p.x, p.y - 1, '+400', '#8fd48a'); sfx('potion'); hooks.fx('holy/heal', p.x, p.y + .8, { scale: .6 })
  glowPuff(p.x, p.y, '#8fd48a', 8, 2.5)
}
export function reachOK(tx, ty) { const p = G.player; return dist(tx + .5, ty + .5, p.x, p.y) <= 4.6 }
function doMine(dt) {
  const p = G.player
  let tx, ty
  if (input.isTouch && !input.lmb) {
    tx = Math.floor(p.x + p.face * 1.2); ty = Math.floor(p.y)
    if (!solidAt(tx, ty)) ty = Math.floor(p.y + p.h / 2 - .2)
    if (!solidAt(tx, ty) && !solidAt(tx, ty - 1)) { p.mineT = null; return }
    if (!solidAt(tx, ty)) ty = ty - 1
  } else { tx = Math.floor(input.mwx); ty = Math.floor(input.mwy) }
  const t = getT(tx, ty)
  if (!t || t === LAVA || !reachOK(tx, ty)) { p.mineT = null; p.mineP = 0; return }
  const def = TILES[t]; if (!def) return
  if (def.hard >= 99) { hooks.toast(t === ALTAR ? '冰封祭坛：暴雪天在旁插 3 支火把解冻' : '基岩无法挖掘'); p.mineT = null; return }
  if ((def.minTier || 0) > p.pickTier) { hooks.toast('需要 T' + def.minTier + ' 镐（当前 T' + p.pickTier + '）· 背包合成升级'); p.mineT = null; return }
  const key = tx + ',' + ty
  if (p.mineT !== key) { p.mineT = key; p.mineP = 0 }
  p.mineP += dt * p.mineMul / def.hard
  p.face = tx + .5 > p.x ? 1 : -1
  if (R() < .3) sfx('mine')
  // 挖掘碎屑：从目标格朝玩家方向崩落
  if (R() < .45) {
    const dir = p.x > tx + .5 ? 1 : -1
    addPart({ x: tx + .5 + (R() - .5) * .4, y: ty + .4 + R() * .4, vx: dir * (1 + R() * 3), vy: -2 - R() * 3, life: .35 + R() * .3, col: def.col, sz: .08 + R() * .07, g: 16, bounce: true, shrink: true })
  }
  if (p.mineP >= 1) { breakTile(tx, ty); p.mineT = null; p.mineP = 0 }
}
export function breakTile(tx, ty) {
  const t = getT(tx, ty), def = TILES[t]; if (!def) return
  setT(tx, ty, AIR); hooks.tileChanged(tx, ty, AIR)
  burst(tx + .5, ty + .5, def.col, 10); smoke(tx + .5, ty + .5, 2); sfx('break')
  if (def.minTier) sparks(tx + .5, ty + .5, '#ffe9a0', 6, 0, 6)
  if (def.drop) spawnDrop(tx + .5, ty + .5, def.drop, 1)
  if (t === TORCH) G.torches = G.torches.filter(o => o.x !== tx || o.y !== ty)
  if (t === EGG) {
    const e = POI.eggs.find(o => o.x === tx && o.y === ty); if (e) e.broken = true
    G.eggs++; hooks.toast('虫卵破碎 ' + G.eggs + '/3', true)
    ring(tx + .5, ty + .5, '#c9a05a', .3, 10, .4)
    glowPuff(tx + .5, ty + .5, '#e0c088', 5)
    spawnDrop(tx + .5, ty + .5, '虫壳', 2)
    if (G.eggs >= 3 && G.stage === 0) summonBoss(0, tx, ty)
    else if (G.eggs >= 3) hooks.toast('虫卵已碎，但蠕王已被讨伐')
  }
  if (t === HEART) {
    const h = POI.hearts.find(o => o.x === tx && o.y === ty); if (h) h.broken = true
    G.hearts++; hooks.toast('腐化之心破碎 ' + G.hearts + '/3', true)
    ring(tx + .5, ty + .5, '#a06ae8', .3, 11, .45)
    glowPuff(tx + .5, ty + .5, '#b06ae8', 7)
    spawnDrop(tx + .5, ty + .5, '腐化组织', 3)
    const ss = surf[clamp(tx, 0, W - 1)]
    for (let i = 0; i < 2; i++) spawnMobAt('crawler', tx + (i ? 3 : -3), ss - 2, 1)
    if (G.hearts >= 3) {
      if (G.stage === 2) summonBoss(2, tx, ty)
      else hooks.toast('心脏已碎，但双子尚未到降临之时')
    }
  }
  if (t === CHEST) { const c = POI.chests.find(o => o.x === tx && o.y === ty); if (c) openChest(c, true) }
  if (t === ROD) { giveItem('引雷针', 1); hooks.toast('收回引雷针') }
}
/** 身边 2.9 格内最近一个未开启的宝箱 */
export function chestNear() {
  const p = G.player; let best = null, bd = 2.9
  for (const c of POI.chests) {
    if (c.opened) continue
    const d = dist(p.x, p.y, c.x + .5, c.y + .5)
    if (d < bd) { bd = d; best = c }
  }
  return best
}
/** 开箱：F 键走这里（fromMine 由 breakTile 调用时跳过重复的瓦片清理） */
export function openChest(c, fromMine) {
  if (!c || c.opened) return false
  c.opened = true
  if (!fromMine) {
    setT(c.x, c.y, AIR); hooks.tileChanged(c.x, c.y, AIR)
    burst(c.x + .5, c.y + .5, '#ffd23a', 12); sfx('break')
  }
  sparks(c.x + .5, c.y + .3, '#ffe9a0', 12, 0, 7)
  ring(c.x + .5, c.y + .5, '#ffd23a', .3, 9, .4)
  glowPuff(c.x + .5, c.y + .3, '#ffd23a', 5, 2.5)
  const loot = [['铜', 4], ['铁', 3], ['银', 3], ['金', 2], ['凝胶', 4], ['药水', 1], ['火把', 3], ['霜晶', 2]]
  for (const [it, n] of loot) if (R() < .7) spawnDrop(c.x + .5, c.y + .5, it, n)
  // 宝箱专属：22% 掉一件随机饰品 / 鞋子（品质 1–3）
  if (R() < .22) {
    const pool = EQUIP.filter(e => e.slot === 'acc' || e.slot === 'boots')
    const base = pool[(R() * pool.length) | 0].id
    const q = 1 + ((R() * 3) | 0)
    const id = equipQ(base, q)
    spawnDrop(c.x + .5, c.y + .3, id, 1)
    hooks.toast('宝箱里有一件饰品：' + id.split('@')[0], true)
  } else if (R() < .12) {
    const pool = EQUIP.filter(e => e.slot === 'head' || e.slot === 'pants' || e.slot === 'armor')
    const base = pool[(R() * pool.length) | 0].id
    spawnDrop(c.x + .5, c.y + .3, equipQ(base, 1 + ((R() * 3) | 0)), 1)
  }
  addCoins(15 + (R() * 11 | 0), c.x + .5, c.y)
  hooks.toast('宝箱开启！', true)
  hooks.save()
  return true
}
export function openNearChest() { return openChest(chestNear()) }
export function canPlaceAt(tx, ty) {
  if (getT(tx, ty) !== AIR) return false
  if (!reachOK(tx, ty)) return false
  if (!(solidAt(tx - 1, ty) || solidAt(tx + 1, ty) || solidAt(tx, ty - 1) || solidAt(tx, ty + 1))) return false
  return true
}
function doPlace(item) {
  const p = G.player
  if (!(p.inv[item] > 0)) { hooks.toast('没有' + item); p.placeCd = .4; return }
  let tx, ty
  if (input.isTouch && !input.lmb) { tx = Math.floor(p.x + p.face * 1.3); ty = Math.floor(p.y + p.h / 2 - .2); if (getT(tx, ty) !== AIR) ty = Math.floor(p.y) }
  else { tx = Math.floor(input.mwx); ty = Math.floor(input.mwy) }
  if (!canPlaceAt(tx, ty)) { p.placeCd = .15; return }
  const tileOf = PLACE_TILE
  const t = tileOf[item]; if (!t) return
  if (solidT(t)) {
    const box = { x: tx + .5, y: ty + .5, w: 1, h: 1 }
    if (overlap(box, p)) return
    for (const m of G.mobs) if (!m.dead && overlap(box, m)) return
  }
  setT(tx, ty, t); hooks.tileChanged(tx, ty, t); p.inv[item]--; p.placeCd = .18
  if (t === TORCH) G.torches.push({ x: tx, y: ty })
  if (t === ROD) hooks.toast('引雷针已立起 · 等待雷暴', true)
  burst(tx + .5, ty + .5, TILES[t].col, 4)
}
export function quickPlace() {
  const id = heldItem()
  if (id && PLACE_TILE[id]) { doPlace(id); return }
  if (G.player.inv['火把'] > 0) doPlace('火把')
}
export function playerUpdate(dt) {
  const p = G.player; if (p.dead) return
  let mx = 0
  if (input.keys.KeyA || input.keys.ArrowLeft) mx -= 1
  if (input.keys.KeyD || input.keys.ArrowRight) mx += 1
  if (input.joyActive) mx = input.joyX
  let spd = PSPD + p.spdBonus
  const b = biomeAt(p.x)
  if (G.weather.type === 'BLIZZARD' && b.name === '雪原' && !p.cold) spd *= .8
  if (G.slowAura) spd *= .7
  p.vx = lerp(p.vx, mx * spd, p.onGround ? .35 : .12)
  if (mx !== 0) p.face = sign(mx)
  p.walkT += Math.abs(p.vx) * dt
  const wantJump = input.keys.Space || input.keys.KeyW || input.keys.ArrowUp || input.touchJump
  const jumpPress = wantJump && !p.prevJump
  if (jumpPress) {
    if (p.onGround || p.coyote > 0) {
      p.vy = -JUMPV; p.coyote = 0; p.airJumps = p.maxAirJumps
      sfx('jump'); input.touchJump = false; smoke(p.x, p.y + p.h / 2, 2, '#c8b898')
    } else if (p.airJumps > 0) {
      // 二段跳：轻羽靴等饰品提供
      p.airJumps--; p.vy = -JUMPV * .94; p.coyote = 0
      sfx('jump'); input.touchJump = false
      ring(p.x, p.y + p.h * .3, '#cfe8ff', .25, 9, .3)
      glowPuff(p.x, p.y + p.h * .35, '#cfe8ff', 4, 1.8)
      sparks(p.x, p.y + p.h * .3, '#e8f4ff', 8, 0, 6)
    }
  }
  if (wantJump) input.touchJump = false
  p.prevJump = wantJump
  if (p.onGround) { p.coyote = .1; p.airJumps = p.maxAirJumps } else p.coyote -= dt
  const wasAir = !p.onGround, fallV = p.vy
  moveBody(p, dt)
  // 落地扬尘（按落地速度分档）
  if (wasAir && p.onGround && fallV > 8) {
    smoke(p.x, p.y + p.h / 2, fallV > 16 ? 4 : 2, '#c8b898')
    if (fallV > 16) burst(p.x, p.y + p.h / 2, '#b8a888', 4)
  }
  // 脚步微尘
  if (p.onGround && Math.abs(p.vx) > 2 && R() < dt * 5) {
    addPart({ x: p.x - p.face * .3, y: p.y + p.h / 2 - .05, vx: -p.face * .8, vy: -.8 - R(), life: .3 + R() * .2, col: '#c8b898', sz: .07, g: -1, shape: 'circle', grow: true, a0: .3 })
  }
  const ft = getT(Math.floor(p.x), Math.floor(p.y + p.h / 2 - .1))
  const mt = getT(Math.floor(p.x), Math.floor(p.y))
  if (ft === LAVA || mt === LAVA) { p.lavaT -= dt; if (p.lavaT <= 0) { p.lavaT = .5; hurtPlayer(G.weather.type === 'RAIN' ? 55 : 80, 0, true); burst(p.x, p.y, '#e8763a', 4) } }
  p.iframe -= dt; p.cd -= dt; p.placeCd -= dt; p.swing -= dt
  p.regenT += dt
  if (p.regenT > 5 && p.hp < p.hpMax) p.hp = Math.min(p.hpMax, p.hp + (12 + p.regenBonus) * dt)
  // 回蓝：脱战不回、站着一直回（法力是法术职业的主要资源，回得比生命快）
  if (p.mana < p.manaMax) p.mana = Math.min(p.manaMax, p.mana + p.manaRegen * dt)
  const held = heldItem(p), wep = heldWeapon(p)
  const using = input.lmb || input.touchUse
  if (using) {
    if (held === PICK_ID) doMine(dt)
    else if (!held) doBare(dt)
    else if (held === '药水') { if (p.cd <= 0) doPotion() }
    else if (held === '血腥娃娃') { if (p.cd <= 0) useVoodoo() }
    else if (PLACE_TILE[held]) { if (p.placeCd <= 0) doPlace(held) }
    else if (wep) {
      if (!(p.inv[held] > 0)) { p.mineT = null }
      else if (p.cd <= 0) { if (wep.kind === 'sword') doSword(wep); else if (wep.kind === 'bow') doBow(wep); else doStaff(wep) }
    } else doBare(dt)
  } else { p.mineT = null; p.mineP = 0 }
  if (input.touchPlace) { input.touchPlace = false; quickPlace() }
  if (input.rmb) { input.rmb = false; quickPlace() }
  if (p.swing > 0) {
    const id = p.swingId
    for (const m of G.mobs) {
      if (m.dead || m.lastSwing === id) continue
      const dx = m.x - p.x, dy = m.y - p.y
      if (Math.hypot(dx, dy) < p.swingRange && dx * p.face > -.4) { m.lastSwing = id; hurtMob(m, p.swingAtk * p.swingMult, p.swingPoise || 26, p.face, p.swingKb === undefined ? 3 : p.swingKb) }
    }
  }
}

// ---------- 召唤物：漂浮在玩家身边，自动打最近的敌人 ----------
const MINION_SIDE = [-.95, .95, 0]
const MINION_CD = 1.15, MINION_RANGE = 9
export function updateMinions(dt) {
  const p = G.player
  if (!Array.isArray(G.minions)) G.minions = []
  if (!p || p.dead) { G.minions.length = 0; return }
  const want = Math.max(0, Math.min(3, p.minions | 0))
  while (G.minions.length < want) {
    const i = G.minions.length
    G.minions.push({ x: p.x + MINION_SIDE[i], y: p.y - 1.1, cd: .7 + i * .35, ph: i * 2.1, side: MINION_SIDE[i] })
  }
  while (G.minions.length > want) G.minions.pop()
  for (const mn of G.minions) {
    // 跟随：贴着玩家斜上方浮着，带一点上下呼吸
    const tx = p.x + mn.side, ty = p.y - 1.45 + Math.sin(G.t * 2.4 + mn.ph) * .14
    mn.x = lerp(mn.x, tx, Math.min(1, dt * 7)); mn.y = lerp(mn.y, ty, Math.min(1, dt * 7))
    mn.cd -= dt
    if (mn.cd > 0) continue
    let best = null, bd = MINION_RANGE * MINION_RANGE
    for (const m of G.mobs) {
      if (m.dead || m.state === 'buried' || m.state === 'tele') continue
      const dx = m.x - mn.x, dy = m.y - mn.y, d = dx * dx + dy * dy
      if (d < bd) { bd = d; best = m }
    }
    if (!best) continue
    mn.cd = MINION_CD
    const dx = best.x - mn.x, dy = best.y - mn.y, l = Math.hypot(dx, dy) || 1
    // 召唤伤害：基准半攻 + 固定值，再乘召唤乘区（不吃近战/远程/法术加成）
    const dmg = (p.atk * .42 + 20) * (p.summonMul || 1)
    G.projs.push({ x: mn.x, y: mn.y, vx: dx / l * 13, vy: dy / l * 13, g: 0, dmg, poise: 7, kb: 1.2, from: 'p', type: 'spirit', mt: 'summon', life: 1.6 })
    addPart({ x: mn.x, y: mn.y, vx: 0, vy: 0, life: .22, col: '#8fd4f0', sz: .22, add: true, grow: true })
    sfx('shoot')
  }
}

// ---------- 怪物 ----------
/** 按 50/30/10/8/5 权重掷怪物等级（1-5，5=精英）；困难模式整体上调一档（精英 20%） */
const HARD_LV_WEIGHTS = [22, 26, 20, 15, 17]
export function rollMobLv() {
  const W8 = G.hard ? HARD_LV_WEIGHTS : MOB_LV_WEIGHTS
  const total = W8.reduce((a, b) => a + b, 0)
  let r = R() * total
  for (let i = 0; i < W8.length; i++) { r -= W8[i]; if (r < 0) return i + 1 }
  return 1
}
export function spawnMobAt(type, x, y, lvForce) {
  const d = MOBS[type]; if (!d) return null
  const lv = lvForce || rollMobLv()
  const elite = lv === 5
  const em = elite ? ELITE_MUL : 1
  const hp = Math.round(d.hp * MOB_LV_HP[lv - 1] * em)
  const m = {
    type, name: (elite ? '精英·' : '') + d.name, x, y, vx: 0, vy: 0, w: d.w, h: d.h,
    lv, elite,
    hp, hpMax: hp, atk: Math.round(d.atk * MOB_LV_ATK[lv - 1] * em), def: d.def,
    spd: d.spd, ai: d.ai, poise: Math.round(d.poise * MOB_LV_POISE[lv - 1] * em), poiseMax: Math.round(d.poise * MOB_LV_POISE[lv - 1] * em),
    stun: 0, vuln: 0, hurtT: 0, cd: R() * 2, cd2: R() * 2, col: d.col, drop: d.drop,
    lunge: d.lunge, swoop: d.swoop, proj: d.proj, fire: d.fire,
    phase: R() * 6.28, state: d.ai === 'burrow' ? 'buried' : '', tele: 0, dead: false, boss: false
  }
  if (G.blood && (type === 'wolf' || type === 'crawler')) { m.atk = Math.round(m.atk * 1.3); m.spd *= 1.15 }
  // 困难模式：所有怪额外 15% 生命 / 攻击
  if (G.hard) { m.hp = Math.round(m.hp * 1.15); m.hpMax = m.hp; m.atk = Math.round(m.atk * 1.15) }
  G.mobs.push(m); return m
}
function surfaceSpawnPos(px) {
  const dir = R() < .5 ? -1 : 1
  const x = clamp(Math.round(px + dir * (24 + R() * 12)), 3, W - 4)
  return { x: x + .5, y: surf[x] - 1.5 }
}
function trySpawn(dt) {
  G.spawnT -= dt; if (G.spawnT > 0) return
  const night = G.tod >= NIGHT_AT
  const p = G.player
  const underground = p.y > surf[clamp(Math.floor(p.x), 0, W - 1)] + 10
  // 地表白天不刷怪（血月/困难模式除外），夜里才出怪
  if (!underground && !night && !G.blood && !G.hard) { G.spawnT = .6; return }
  G.spawnT = G.hard ? (G.blood ? .9 : 1.5) : (G.blood ? 1.2 : (night ? 2.0 : 2.6))
  const cap = (G.blood ? 11 : (night ? 8 : 9)) + (G.hard ? 2 : 0)
  const alive = G.mobs.filter(m => !m.dead && !m.boss).length
  if (alive >= cap) return
  let type = null, pos = null
  if (underground) {
    const deep = p.y > 140
    type = deep ? (R() < .5 ? 'lavaslime' : 'skeleton') : (R() < .55 ? 'bat' : 'skeleton')
    for (let i = 0; i < 12; i++) {
      const tx = clamp(Math.floor(p.x + (R() - .5) * 40), 2, W - 3), ty = clamp(Math.floor(p.y + (R() - .5) * 24), 2, H - 4)
      if (getT(tx, ty) === AIR && getT(tx, ty - 1) === AIR) { pos = { x: tx + .5, y: ty + .5 }; break }
    }
  } else {
    const b = biomeAt(p.x)
    const table = { '雪原': ['icebat', 'snowgolem'], '草原': ['slime', 'slime'], '密林': ['slime', 'wolf'], '荒漠': ['vulture'], '腐化': ['crawler', 'crawler'] }[b.name]
    type = table[(R() * table.length) | 0]
    if (b.name === '荒漠' && G.weather.type === 'SAND' && R() < .5) type = 'sandworm'
    if (night && R() < .45) type = R() < .5 ? 'wolf' : 'bat'
    if (G.blood && R() < .35) type = 'wolf'
    pos = surfaceSpawnPos(p.x)
    if (type === 'bat' || type === 'icebat' || type === 'vulture') pos.y -= 4
  }
  if (pos) spawnMobAt(type, pos.x, pos.y)
}
export function mobUpdate(m, dt) {
  if (m.dead) return
  m.hurtT -= dt; m.vuln -= dt; m.cd -= dt; m.cd2 -= dt; m.phase += dt
  const p = G.player
  const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy)
  if (d > 70 && !m.boss) { m.dead = true; return }
  if (m.stun > 0) { m.stun -= dt; if (m.ai !== 'fly' && m.ai !== 'burrow') moveBody(m, dt); return }
  // 击退窗口：期间压制 AI 的自主移动，只保留冲量（随时间线性衰减）
  if (m.kbT > 0) {
    m.kbT -= dt
    m.vx = (m.kbVx || 0) * Math.sqrt(Math.max(0, m.kbT / KB_TIME))
    if (m.ai === 'fly' || m.ai === 'burrow') moveBody(m, dt, true); else moveBody(m, dt)
    return
  }
  if (m.boss) { bossUpdate(m, dt, d, dx, dy); return }
  switch (m.ai) {
    case 'hop': {
      if (m.onGround) {
        m.vx *= .8
        if (m.cd <= 0 && d < 32) { m.vx = sign(dx) * m.spd * (1 + R() * .5); m.vy = -8.5; m.cd = 1.1 + R() * .9 }
      }
      moveBody(m, dt)
      if (m.fire && m.onGround && R() < .15) G.parts.push({ x: m.x, y: m.y + m.h / 2, vx: 0, vy: -1, life: .6, col: '#e8763a', sz: .15, g: 0 })
      break
    }
    case 'walk': {
      m.vx = sign(dx) * m.spd
      if (m.blocked && m.onGround) m.vy = -11
      if (m.lunge && d < 5 && m.cd <= 0 && m.onGround) { m.vx = sign(dx) * m.spd * 2.2; m.vy = -6; m.cd = 2.4 }
      if (m.proj && d < 13 && m.cd2 <= 0) {
        m.cd2 = 3
        G.projs.push({ x: m.x, y: m.y - .4, vx: clamp(dx * .9, -9, 9), vy: -7, g: 16, dmg: m.atk, from: 'm', type: m.proj, life: 3 })
      }
      moveBody(m, dt)
      break
    }
    case 'fly': {
      let tx = p.x, ty = p.y - 1
      if (m.swoop) {
        if (m.state === 'dive') { ty = p.y; tx = p.x; if (m.cd <= 0) { m.state = 'hover'; m.cd = 2.5 } }
        else { ty = p.y - 6; if (m.cd <= 0 && Math.abs(dx) < 3) { m.state = 'dive'; m.cd = .8 } }
      }
      const ax = tx - m.x, ay = ty - m.y + Math.sin(m.phase * 3) * 1.5, l = Math.hypot(ax, ay) || 1
      m.vx = lerp(m.vx, ax / l * m.spd * (m.state === 'dive' ? 2 : 1), .06)
      m.vy = lerp(m.vy, ay / l * m.spd * (m.state === 'dive' ? 2 : 1), .06)
      moveBody(m, dt, true)
      if (m.blocked) m.vy -= 2
      break
    }
    case 'burrow': {
      if (m.state === 'buried') {
        const tx = p.x, ty = p.y + 2.5, ax = tx - m.x, ay = ty - m.y, l = Math.hypot(ax, ay) || 1
        m.x += ax / l * m.spd * dt; m.y += ay / l * m.spd * dt
        if (Math.abs(dx) < 2.5 && m.cd <= 0) { m.state = 'tele'; m.tele = .7 }
        if (R() < .3) { const sx = Math.floor(m.x), sy = surf[clamp(sx, 0, W - 1)]; if (Math.abs(m.y - sy) < 4) burst(m.x, sy, '#c9a05a', 1) }
      } else if (m.state === 'tele') {
        m.tele -= dt; burst(m.x, p.y + 1, '#c9a05a', 2)
        if (m.tele <= 0) { m.state = 'air'; m.vy = -16; m.vx = sign(dx) * 3; m.y = p.y + 1.5; sfx('break') }
      } else {
        moveBody(m, dt)
        if (m.onGround) { m.state = 'buried'; m.cd = 2 + R() * 1.5; burst(m.x, m.y, '#c9a05a', 8) }
      }
      break
    }
    case 'thrower': {
      if (d < 5) m.vx = -sign(dx) * m.spd
      else if (d > 10) m.vx = sign(dx) * m.spd
      else m.vx = 0
      if (m.blocked && m.onGround) m.vy = -10
      if (m.cd <= 0 && d < 15) {
        m.cd = 2.6
        G.projs.push({ x: m.x, y: m.y - .6, vx: clamp(dx * .85, -10, 10), vy: -7.5, g: 16, dmg: m.atk, from: 'm', type: 'snow', life: 3 })
      }
      moveBody(m, dt)
      break
    }
  }
  if (m.state !== 'buried' && m.state !== 'tele' && overlap(m, p)) hurtPlayer(m.atk, sign(p.x - m.x))
  if (getT(Math.floor(m.x), Math.floor(m.y)) === LAVA && !m.fire) { m.hp -= 60 * dt; if (m.hp <= 0) killMob(m) }
}

// ---------- Boss ----------
export function summonBoss(n, x, y) {
  const d = BOSS_DEFS[n]
  hooks.toast(d.name + ' 降临！', true); sfx('roar'); G.flash = .4; G.shake = .7
  hooks.summon(n, x, y)
  if (n === 2) {
    for (const off of [-4, 4]) {
      const m = makeBoss(n, d, x + off, y - 4); m.twins = true; m.role = off < 0 ? 'dash' : 'shoot'
      G.mobs.push(m)
    }
  } else if (n === 4) {
    // 血肉之墙：整面肉墙从玩家背后碾过来，出生即贴地跟随
    const m = makeBoss(4, d, x, clamp(y, 10, H - 10))
    m.dir = sign(x - G.player.x) || 1
    G.mobs.push(m)
    G.shake = 1; flash('#ff3a2a', .5)
    setTimeout(() => hooks.toast('血肉之墙开始推进 · 撞上就是重伤，边退边打！', true), 900)
  } else {
    const m = makeBoss(n, d, x, y - (n === 0 ? 0 : 6))
    if (n === 0) { m.ai = 'burrow'; m.state = 'buried'; m.y = y + 3 }
    G.mobs.push(m)
  }
}
const BOSS_SIZE = {
  0: [1.6, 1.6, 8, 'burrow'],
  1: [2.4, 3.0, 1.8, 'walk'],
  2: [1.6, 1.6, 4.5, 'fly'],
  3: [2.6, 2.6, 4.5, 'fly'],
  4: [5, 11, 2.2, 'wall']
}
function makeBoss(n, d, x, y) {
  const [w, h, spd, ai] = BOSS_SIZE[n]
  return {
    type: 'boss' + n, name: d.name, boss: true, bossIdx: n, x, y, vx: 0, vy: 0,
    w, h, hp: d.hp, hpMax: d.hp, atk: d.atk, def: d.def, spd, ai,
    poise: n === 4 ? 900 : 400, poiseMax: n === 4 ? 900 : 400, stun: 0, vuln: 0, hurtT: 0, cd: 2, cd2: 3, cd3: 5,
    col: d.col, phase: 0, state: n === 0 ? 'buried' : '', tele: 0, pat: 0, patT: 0, hist: [], dead: false, drop: null
  }
}
function bossUpdate(m, dt, d, dx, dy) {
  const p = G.player, frac = m.hp / m.hpMax
  if (frac < .5 && !m.p2) {
    m.p2 = true; hooks.toast(m.name + ' 进入第二阶段！', true); sfx('roar')
    if (m.bossIdx === 0) { spawnMobAt('sandworm', m.x - 4, m.y, 1); spawnMobAt('sandworm', m.x + 4, m.y, 1) }
    if (m.bossIdx === 3) m.spd *= 1.2
  }
  if (frac < .25 && !m.p3) { m.p3 = true; hooks.toast(m.name + ' 狂暴！', true); sfx('roar'); m.spd *= 1.25; m.atk = Math.round(m.atk * 1.2) }
  switch (m.bossIdx) {
    case 0: {
      if (m.state === 'buried') {
        const tx = p.x, ty = p.y + 3, ax = tx - m.x, ay = ty - m.y, l = Math.hypot(ax, ay) || 1
        m.x += ax / l * m.spd * dt; m.y += ay / l * m.spd * dt
        m.hist.unshift({ x: m.x, y: m.y }); if (m.hist.length > 10) m.hist.pop()
        if (Math.abs(dx) < 3 && m.cd <= 0) { m.state = 'tele'; m.tele = m.p3 ? .45 : .7 }
        if (R() < .4) burst(m.x, surf[clamp(Math.floor(m.x), 0, W - 1)], '#c9a05a', 1)
      } else if (m.state === 'tele') {
        m.tele -= dt; burst(m.x, p.y + 1, '#c9a05a', 3); G.shake = Math.max(G.shake, .1)
        if (m.tele <= 0) {
          m.state = 'air'; m.vy = -19; m.vx = sign(dx) * 4; m.y = p.y + 2; sfx('roar')
          for (const s of [-1, 1]) G.projs.push({ x: m.x, y: p.y, vx: s * 8, vy: -3, g: 14, dmg: m.atk * .6, from: 'm', type: 'sand', life: 2 })
        }
      } else {
        moveBody(m, dt)
        m.hist.unshift({ x: m.x, y: m.y }); if (m.hist.length > 10) m.hist.pop()
        if (m.onGround) { m.state = 'buried'; m.cd = m.p3 ? 1.2 : 2.2; burst(m.x, m.y, '#c9a05a', 14); G.shake = .4 }
      }
      break
    }
    case 1: {
      G.slowAura = d < 6
      m.vx = sign(dx) * m.spd * (m.state === 'slam' ? 3 : 1)
      if (m.blocked && m.onGround) m.vy = -11
      if (m.cd <= 0 && d < 12 && m.onGround) { m.state = 'slam'; m.vy = -15; m.vx = sign(dx) * 6; m.cd = m.p2 ? 4 : 6; sfx('jump') }
      if (m.state === 'slam' && m.onGround) {
        m.state = ''; G.shake = .5; sfx('break'); burst(m.x, m.y + m.h / 2, '#8fd4f0', 16)
        hooks.fx('ice/frost-nova', m.x, m.y + m.h / 2, { scale: .7 })
        for (let i = 0; i < 6; i++) { const a = Math.PI * (i / 5); G.projs.push({ x: m.x, y: m.y, vx: Math.cos(a) * 9, vy: -Math.sin(a) * 7, g: 14, dmg: m.atk * .7, from: 'm', type: 'shard', life: 2.5 }) }
        if (d < 4) hurtPlayer(m.atk, sign(dx))
      }
      if (m.cd2 <= 0) {
        m.cd2 = m.p2 ? 5 : 7
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; G.projs.push({ x: m.x, y: m.y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, g: 0, dmg: m.atk * .55, from: 'm', type: 'shard', life: 3 }) }
      }
      if (m.p2 && m.cd3 <= 0) { m.cd3 = 9; spawnMobAt('icebat', m.x - 3, m.y - 4, 1); spawnMobAt('icebat', m.x + 3, m.y - 4, 1) }
      moveBody(m, dt)
      break
    }
    case 2: {
      const orbR = 7, ang = m.phase * (m.enrage ? 1.6 : 1) + (m.role === 'dash' ? 0 : Math.PI)
      const tx = p.x + Math.cos(ang) * orbR, ty = p.y - 3 + Math.sin(ang) * orbR * .5
      if (m.role === 'dash' && m.cd <= 0) { m.state = 'dash'; m.cd = m.enrage ? 1.6 : 2.6; m.dashT = .5 }
      if (m.state === 'dash') {
        m.dashT -= dt
        m.vx = lerp(m.vx, dx / (d || 1) * m.spd * 2.6, .2); m.vy = lerp(m.vy, dy / (d || 1) * m.spd * 2.6, .2)
        if (m.dashT <= 0) m.state = ''
      } else {
        m.vx = lerp(m.vx, (tx - m.x) * 2, .08); m.vy = lerp(m.vy, (ty - m.y) * 2, .08)
      }
      if (m.role === 'shoot' && m.cd2 <= 0) {
        m.cd2 = m.enrage ? 1.4 : 2.2
        const l = d || 1
        G.projs.push({ x: m.x, y: m.y, vx: dx / l * 11, vy: dy / l * 11, g: 0, dmg: m.atk * .7, from: 'm', type: 'corrupt', life: 3 })
      }
      moveBody(m, dt, true)
      break
    }
    case 3: {
      m.patT -= dt
      const hoverY = p.y - 8
      if (m.state === 'dash') {
        m.dashT -= dt
        m.vx = lerp(m.vx, dx / (d || 1) * m.spd * 3, .15); m.vy = lerp(m.vy, dy / (d || 1) * m.spd * 3, .15)
        if (m.dashT <= 0) m.state = ''
      } else {
        m.vx = lerp(m.vx, (p.x - m.x) * 1.5, .05); m.vy = lerp(m.vy, (hoverY - m.y) * 2, .06)
      }
      if (m.patT <= 0) {
        m.pat = (m.pat + 1) % 3; m.patT = m.p3 ? 2.2 : (m.p2 ? 3 : 4)
        if (m.pat === 0) {
          const n = m.p3 ? 4 : 3
          for (let i = 0; i < n; i++) G.hazards.push({ x: p.x + (i - (n - 1) / 2) * 3 + (R() - .5), t: 0, dur: 1.1, from: 'boss' })
          sfx('thunder')
        } else if (m.pat === 1) { m.state = 'dash'; m.dashT = .6 }
        else {
          const n = m.p2 ? 14 : 9
          for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + m.phase; G.projs.push({ x: m.x, y: m.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, g: 0, dmg: m.atk * .5, from: 'm', type: 'storm', life: 3 }) }
          if (m.p2 && G.mobs.filter(x => !x.dead && !x.boss).length < 8) { spawnMobAt('icebat', m.x - 3, m.y, 1); spawnMobAt('bat', m.x + 3, m.y, 1) }
        }
      }
      moveBody(m, dt, true)
      break
    }
    case 4: {
      // 血肉之墙：不走路、无视地形，整面墙以固定方向横推；垂直方向缓慢贴着玩家
      if (Math.abs(dx) > 2.5) m.dir = sign(dx)
      // 拉开太远就加速碾上来（防止无限放风筝，但不会瞬移穿过玩家）
      const gap = Math.abs(dx)
      const rush = gap > 26 ? 2.6 : (gap > 16 ? 1.6 : 1)
      // 推进上限：贴到玩家身体（半宽之和）就停，靠 overlap 咬住并把人推走
      const stopGap = (m.w + p.w) / 2 - .1
      const stepX = Math.min(m.spd * rush * dt, Math.max(0, gap - stopGap))
      m.x = clamp(m.x + m.dir * stepX, m.w / 2 + .4, W - m.w / 2 - .4)
      m.y = lerp(m.y, clamp(p.y - 1, 8, H - 8), Math.min(1, dt * (m.p2 ? 1.5 : .85)))
      m.atEdge = (m.dir > 0 && m.x >= W - m.w / 2 - .5) || (m.dir < 0 && m.x <= m.w / 2 + .5)
      // 三连血肉弹（朝玩家预瞄）
      if (m.cd <= 0) {
        m.cd = m.p2 ? .95 : 1.65
        const sx0 = m.x + m.dir * (m.w / 2 + .4)
        for (const k of [-2.4, 0, 2.4]) {
          const sy0 = clamp(m.y + k, 3, H - 4)
          const ax = p.x - sx0, ay = (p.y - .3) - sy0, l = Math.hypot(ax, ay) || 1
          G.projs.push({ x: sx0, y: sy0, vx: ax / l * 8.5, vy: ay / l * 8.5, g: 0, dmg: m.atk * .32, from: 'm', type: 'blood', col: '#ff4a6a', life: 3.6 })
        }
        sfx('shoot')
      }
      // 撕开躯体放爬行者
      if (m.cd2 <= 0) {
        m.cd2 = m.p2 ? 6.5 : 10
        if (G.mobs.filter(x => !x.dead && !x.boss).length < 10) {
          spawnMobAt('crawler', m.x + m.dir * 2, m.y - 4, 5)
          spawnMobAt('crawler', m.x - m.dir * 2, m.y + 4, 5)
          burst(m.x, m.y - 4, '#a03a6a', 8)
        }
      }
      // 残血：墙底滴岩浆
      if (m.p3) {
        m.cd3 -= dt
        if (m.cd3 <= 0) {
          m.cd3 = .5
          G.projs.push({ x: m.x + (R() - .5) * m.w, y: m.y + m.h / 2 - 2, vx: (R() - .5) * 3, vy: 1.5, g: 16, dmg: m.atk * .3, from: 'm', type: 'blood', col: '#ff8a3a', life: 2.6 })
        }
      }
      // 碾到玩家：重伤 + 强推
      if (overlap(m, p)) {
        hurtPlayer(m.atk * .55, m.dir)
        p.vx = m.dir * 12; p.vy = -7
      }
      if (R() < dt * 10) burst(m.x + (R() - .5) * m.w, m.y + (R() - .5) * m.h * .85, m.p2 ? '#ff4a6a' : '#c04a5a', 1)
      break
    }
  }
  // 肉山（4）的碾压判定在自己的分支里按 55% 攻击结算，这里跳过，避免双倍伤害
  if (m.bossIdx !== 4 && m.state !== 'buried' && m.state !== 'tele' && overlap(m, p)) hurtPlayer(m.atk, sign(p.x - m.x))
}

// ---------- 弹体 / 雷柱 ----------
function aoeHit(pr, skip) {
  for (const m of G.mobs) {
    if (m.dead || m === skip || m.state === 'buried') continue
    if (dist(m.x, m.y, pr.x, pr.y) < pr.aoe) hurtMob(m, pr.dmg * .6, 4, sign(m.x - pr.x), (pr.kb || 3) * .6)
  }
  burst(pr.x, pr.y, '#a06ae8', 10)
  ring(pr.x, pr.y, '#b08aff', .3, 11, .4)
  sparks(pr.x, pr.y, '#d0b0ff', 10, 0, 10)
  hooks.fx('explosions/small-explosion', pr.x, pr.y, { scale: .5, tint: 0xb08aff })
}
const TRAIL_COL = { bolt: '#a06ae8', shard: '#8fd4f0', corrupt: '#b06ae8', storm: '#ffe9a0', snow: '#ffffff', sand: '#d8b06a', arrow: '#d8c8a0', spirit: '#8fd4f0' }
function projUpdate(pr, dt) {
  pr.life -= dt; if (pr.life <= 0) { pr.dead = true; return }
  pr.vy += (pr.g || 0) * dt
  pr.x += pr.vx * dt; pr.y += pr.vy * dt
  // 弹体拖尾
  const tc = TRAIL_COL[pr.type]
  if (tc && G.parts.length < 380 && R() < .65) {
    if (pr.type === 'arrow' || pr.type === 'sand' || pr.type === 'snow') {
      addPart({ x: pr.x, y: pr.y, vx: (R() - .5) * .8, vy: (R() - .5) * .8, life: .18 + R() * .12, col: tc, sz: .05 + R() * .04, g: 0, shrink: true })
    } else {
      addPart({ x: pr.x, y: pr.y, vx: (R() - .5), vy: (R() - .5), life: .22 + R() * .15, col: tc, sz: .09 + R() * .07, g: 0, add: true, shape: 'circle', shrink: true })
    }
  }
  const tx = Math.floor(pr.x), ty = Math.floor(pr.y)
  if (solidAt(tx, ty)) {
    pr.dead = true; burst(pr.x, pr.y, pr.from === 'p' ? '#ffd76a' : '#c8c8d4', 4)
    sparks(pr.x, pr.y, tc || '#fff2c8', 4, 0, 5)
    if (pr.aoe) aoeHit(pr)
    return
  }
  if (pr.from === 'p') {
    for (const m of G.mobs) {
      if (m.dead || m.state === 'buried' || m.state === 'tele') continue
      if (Math.abs(m.x - pr.x) < m.w / 2 + .2 && Math.abs(m.y - pr.y) < m.h / 2 + .2) {
        hurtMob(m, pr.dmg, pr.poise, sign(pr.vx), pr.kb || 3)
        if (pr.aoe) aoeHit(pr, m)
        pr.dead = true; return
      }
    }
  } else {
    const p = G.player
    if (Math.abs(p.x - pr.x) < p.w / 2 + .2 && Math.abs(p.y - pr.y) < p.h / 2 + .2) { hurtPlayer(pr.dmg, sign(pr.vx)); pr.dead = true }
  }
}
function hazardUpdate(h, dt) {
  h.t += dt
  if (h.t >= h.dur && !h.struck) {
    h.struck = true; G.shake = Math.max(G.shake, .3); sfx('thunder')
    const sx = clamp(Math.floor(h.x), 0, W - 1), sy = surf[sx]
    flash('#cfe4ff', .3)
    hooks.fx('lightning/lightning-strike', h.x, sy, { scale: .8 })
    sparks(h.x, sy - .2, '#ffe9a0', 12, 0, 10)
    ring(h.x, sy - .2, '#cfe4ff', .3, 12, .4)
    smoke(h.x, sy - .2, 2)
    const p = G.player
    if (Math.abs(p.x - h.x) < 1.3 && p.y < sy + 2) hurtPlayer(200 * (1 - p.resist), sign(p.x - h.x))
    for (const m of G.mobs) if (!m.dead && !m.boss && Math.abs(m.x - h.x) < 1.3) hurtMob(m, 300, 50, sign(m.x - h.x))
  }
  if (h.t > h.dur + .3) h.dead = true
}

// ---------- 天气 / 昼夜 / 任务 ----------
export function spawnMeteor() {
  const p = G.player
  const x = clamp(Math.round(p.x + (R() < .5 ? -1 : 1) * (30 + R() * 40)), 5, W - 6)
  const pos = meteorCrater(x)
  for (let dx = -2; dx <= 2; dx++) for (let dy = -4; dy <= 1; dy++) hooks.tileChanged(x + dx, pos.y + dy, getT(x + dx, pos.y + dy))
  hooks.toast('陨石坠落！地表嵌入陨铁（需 T4 镐）', true)
  // 坠落拖尾：从右上斜砸向落点
  for (let i = 0; i < 10; i++) {
    addPart({ x: pos.x + 4 + R() * 6, y: pos.y - 8 - R() * 8, vx: -8 - R() * 5, vy: 10 + R() * 5, life: .25 + R() * .2, col: i % 2 ? '#ffb060' : '#ff7a3a', sz: .1 + R() * .08, g: 0, add: true, shape: 'streak' })
  }
  hooks.fx('explosions/small-explosion', pos.x, pos.y, { scale: 1 })
  hooks.fx('impacts/crit-hit', pos.x, pos.y, { scale: 1.2 })
  ring(pos.x, pos.y, '#ffb060', .5, 14, .5, 3)
  sparks(pos.x, pos.y, '#ffb060', 16, 0, 12)
  smoke(pos.x, pos.y, 5, '#7a6a5a')
  flash('#ffb060', .35)
  G.shake = .5; sfx('thunder')
  return pos
}
function weatherUpdate(dt) {
  const w = G.weather
  w.t -= dt
  if (w.t <= 0) {
    let next
    if (G.stage === 1 && G.t - w.lastBliz > 120) next = 'BLIZZARD'
    else if (G.stage === 3 && G.t - w.lastStorm > 120) next = 'STORM'
    else { const r = R(); next = r < .3 ? 'CLEAR' : r < .55 ? 'RAIN' : r < .7 ? 'STORM' : r < .85 ? 'SAND' : 'BLIZZARD' }
    if (next !== w.type) {
      w.type = next; hooks.toast('天气转变：' + WEATHERS[next])
      if (next === 'BLIZZARD') w.lastBliz = G.t
      if (next === 'STORM') { w.lastStorm = G.t; if (G.tod >= NIGHT_AT && R() < .5) spawnMeteor() }
    }
    w.t = WEATHER_MIN + R() * (WEATHER_MAX - WEATHER_MIN)
    setRain(next === 'RAIN' || next === 'STORM')
  }
  if (w.type === 'STORM') {
    G.ambientBolt -= dt
    if (G.ambientBolt <= 0) {
      G.ambientBolt = 6 + R() * 5
      // 环境雷全图随机落点，不朝主角劈（避开主角 8 格内），1.6s 提前预警
      let x = 4 + R() * (W - 9)
      for (let i = 0; i < 3 && Math.abs(x - G.player.x) < 8; i++) x = 4 + R() * (W - 9)
      G.hazards.push({ x, t: 0, dur: 1.6, from: 'env' })
    }
  }
  const rods = []
  const p = G.player, px = Math.floor(p.x)
  for (let x = Math.max(0, px - 40); x < Math.min(W, px + 40); x++) {
    for (let y = Math.max(0, surf[x] - 3); y < surf[x] + 1; y++) if (getT(x, y) === ROD) rods.push({ x, y })
  }
  if (rods.length && w.type === 'STORM' && G.stage >= 3) {
    G.rodTimer += dt
    if (G.rodTimer >= 4) {
      G.rodTimer = 0
      const rod = rods[0]
      setT(rod.x, rod.y, AIR); hooks.tileChanged(rod.x, rod.y, AIR)
      G.hazards.push({ x: rod.x + .5, t: 0, dur: .8, from: 'rod' })
      summonBoss(3, rod.x + .5, surf[rod.x] - 2)
    }
  } else G.rodTimer = 0
  const a = POI.altar
  if (a && !a.thawed && G.stage >= 1 && w.type === 'BLIZZARD') {
    let n = 0
    for (const t of G.torches) if (dist(t.x + .5, t.y + .5, a.x + .5, a.y + .5) < 4.2) n++
    if (n >= 3) {
      a.thaw = (a.thaw || 0) + dt / 8
      if (R() < .3) burst(a.x + .5, a.y + .5, '#8fd4f0', 2)
      if (a.thaw >= 1) {
        a.thawed = true
        setT(a.x, a.y, AIR); hooks.tileChanged(a.x, a.y, AIR)
        hooks.fx('ice/ice-shatter', a.x + .5, a.y + .5, { scale: .9 })
        glowPuff(a.x + .5, a.y + .5, '#bfe8ff', 8, 2.5)
        ring(a.x + .5, a.y + .5, '#8fd4f0', .4, 12, .5)
        smoke(a.x + .5, a.y + .5, 3, '#cfe4f0')
        for (let dx = -3; dx <= 3; dx++) if (getT(a.x + dx, a.y + 1) === 6) { setT(a.x + dx, a.y + 1, 5); hooks.tileChanged(a.x + dx, a.y + 1, 5) }
        summonBoss(1, a.x, a.y - 2)
      }
    } else a.thaw = Math.max(0, (a.thaw || 0) - dt / 4)
  }
}
function timeUpdate(dt) {
  G.tod += dt
  if (G.tod >= DAY_LEN) { G.tod -= DAY_LEN; G.day++; G.blood = false; hooks.toast('第 ' + G.day + ' 天黎明') }
  if (!G.bloodRolled && G.tod >= NIGHT_AT) {
    G.bloodRolled = true
    if (R() < .18) { G.blood = true; hooks.toast('血月升起！怪物躁动不安', true); sfx('roar'); spawnMeteor() }
  }
  if (G.tod < NIGHT_AT) G.bloodRolled = false
}
export const QUESTS = [
  { txt: '收集 木×8，按 E 打开背包合成木弓', check: () => hasKind('bow'), target: null },
  { txt: '前往荒漠 · 沿骨堆标记挖出并击碎虫卵 {eggs}/3', check: () => G.eggs >= 3, target: () => nearestPOI(POI.eggs) },
  { txt: '击败 沙暴蠕王', check: () => G.stage >= 1, target: () => bossPos() },
  { txt: '雪原冰封祭坛 · 暴雪天在旁插 3 支火把解冻 {thaw}', check: () => POI.altar.thawed, target: () => POI.altar },
  { txt: '击败 霜核巨像', check: () => G.stage >= 2, target: () => bossPos() },
  { txt: '腐化之地 · 击碎 3 颗腐化之心 {hearts}/3', check: () => G.hearts >= 3, target: () => nearestPOI(POI.hearts) },
  { txt: '击败 腐化双子', check: () => G.stage >= 3, target: () => bossPos() },
  { txt: '合成引雷针(金×6+魔晶×4) · 雷暴天立于地表', check: () => G.stage >= 4, target: () => null },
  { txt: '击败 雷暴之眼', check: () => G.stage >= 4, target: () => bossPos() },
  { txt: '合成 血腥娃娃(腐化组织×6+金×4+魔晶×4) · 下到地底 y>140 使用', check: () => !!G.wallAwoken, target: () => null },
  { txt: '击败 血肉之墙 · 开启困难模式', check: () => G.hard, target: () => bossPos() },
  { txt: '挖掘 狱炎矿/血晶 · 打造狱炎套（需魔晶镐）', check: () => G.hard && Object.keys(G.player.owned || {}).some(k => /^(狱炎|狱焰|血晶)/.test(k)), target: () => null }
]
function nearestPOI(list) {
  const p = G.player; let best = null, bd = 1e9
  for (const o of list) { if (o.broken) continue; const d = dist(o.x, o.y, p.x, p.y); if (d < bd) { bd = d; best = o } }
  return best || list[0]
}
export function bossPos() { return G.mobs.find(m => m.boss && !m.dead) || null }
function questUpdate() {
  if (G.quest >= QUESTS.length) return
  const q = QUESTS[G.quest]
  if (q.check()) { G.quest++; if (G.quest < QUESTS.length) hooks.toast('新目标：' + QUESTS[G.quest].txt.replace(/\{.*?\}/g, ''), true) }
}

// ---------- 主更新 ----------
export function update(dt) {
  // 时钟用真实墙钟推进（帧 dt 会被钳制，低帧率时游戏时间会变慢，时钟不能跟着慢）
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  if (G._lastWall === undefined) G._lastWall = now
  const rdt = Math.min(Math.max((now - G._lastWall) / 1000, 0), .5)
  G._lastWall = now
  if (!G.started || G.over) return
  G.t += dt
  G.shake = Math.max(0, G.shake - dt * 1.5)
  G.flash = Math.max(0, G.flash - dt * 2)
  G.slowAura = false
  timeUpdate(rdt)
  weatherUpdate(rdt)
  if (G.downT > 0) {
    G.downT -= dt
    if (G.downT <= 0) revive()
    else return
  }
  playerUpdate(dt)
  updateMinions(dt)
  trySpawn(dt)
  for (const m of G.mobs) mobUpdate(m, dt)
  G.mobs = G.mobs.filter(m => !m.dead)
  for (const pr of G.projs) projUpdate(pr, dt)
  G.projs = G.projs.filter(pr => !pr.dead)
  for (const h of G.hazards) hazardUpdate(h, dt)
  G.hazards = G.hazards.filter(h => !h.dead)
  const p = G.player
  for (const d of G.drops) {
    d.t += dt
    if (d.noPick > 0) d.noPick -= dt
    const canPick = !p.dead && !(d.noPick > 0)
    const dd = dist(d.x, d.y, p.x, p.y)
    if (dd < p.pickR && canPick) { d.x += (p.x - d.x) * 10 * dt; d.y += (p.y - d.y) * 10 * dt; d.vx = 0; d.vy = 0 }
    else {
      d.vy += GRAV * .6 * dt
      const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt
      if (!solidAt(Math.floor(nx), Math.floor(d.y))) d.x = nx; else d.vx *= -.4
      if (!solidAt(Math.floor(d.x), Math.floor(ny + .2))) d.y = ny; else { d.vy = 0; d.vx *= .7 }
    }
    if (dd < 1.2 && canPick) { d.dead = true; giveItem(d.item, d.n); addFloat(p.x, p.y - 1.2, '+' + d.n + ' ' + d.item, ITEM_COL[d.item]); sfx('pickup') }
    if (d.t > 60) d.dead = true
  }
  G.drops = G.drops.filter(d => !d.dead)
  for (const pt of G.parts) {
    pt.life -= dt
    pt.vy += (pt.g || 0) * dt
    if (pt.sway) pt.x += Math.sin((pt.maxLife - pt.life) * pt.sway) * dt * 2
    const nx = pt.x + pt.vx * dt, ny = pt.y + pt.vy * dt
    if (pt.bounce && solidAt(Math.floor(nx), Math.floor(ny))) { pt.vy *= -.45; pt.vx *= .6; pt.bounce = false }
    else { pt.x = nx; pt.y = ny }
  }
  G.parts = G.parts.filter(pt => pt.life > 0)
  for (const r of G.rings) { r.life -= dt; r.r += r.vr * dt }
  G.rings = G.rings.filter(r => r.life > 0)
  for (const f of G.floats) { f.t -= dt; f.y -= dt * 1.2 }
  G.floats = G.floats.filter(f => f.t > 0)
  questUpdate()
}