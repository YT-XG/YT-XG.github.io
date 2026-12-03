import { reactive } from 'vue'
import { G, QUESTS, bossPos, ensureBar, slotAvail } from './game/game.js'
import { PICK_ID, WEATHERS, NIGHT_AT, DAY_LEN, RECIPES, EQUIP, EQUIP_BY_ID, ITEM_CAT, PSPD, SHOP, icOf } from './game/constants.js'
import { POI } from './game/world.js'
import { dist } from './game/rng.js'

export const store = reactive({
  menu: true, invOpen: false, over: false, win: false, stats: '', overTxt: '',
  hp: 1000, hpMax: 1000, atk: 100, def: 20,
  day: 1, tod: 60, night: false, blood: false, weather: 'CLEAR', weatherName: '晴朗',
  stage: 0, kills: 0, quest: 0, questTxt: '', poiDist: 0, poiDir: 0,
  sel: 0, slots: [], inv: {}, unlock: {}, owned: {},
  coins: 60, downT: 0, downLost: 0, nearShop: false, shopOpen: false, shop: SHOP, nearChest: false,
  hasSave: false, saveInfo: '',
  equip: { armor: null, acc: [null, null] }, equipOwned: [], weaponOwned: [], invGroups: [], pickTier: 1,
  stats: { atk: 100, def: 20, hpMax: 1000, spd: '6.4', mine: '100%', pick: '2.2', light: 110, regen: 12 },
  boss: null, toasts: [], muted: false, isTouch: false, fps: 60, portrait: false, narrow: false, fs: false
})
let tid = 0
export function toast(msg, big) {
  const t = { id: ++tid, msg, big: !!big }
  store.toasts.push(t)
  if (store.toasts.length > 4) store.toasts.shift()
  setTimeout(() => { const i = store.toasts.indexOf(t); if (i >= 0) store.toasts.splice(i, 1) }, big ? 4200 : 2600)
}
function nearestPOI(list) {
  const p = G.player; let best = null, bd = 1e9
  for (const o of list) { if (o.broken) continue; const d = dist(o.x, o.y, p.x, p.y); if (d < bd) { bd = d; best = o } }
  return best || list[0]
}
export function pushHud() {
  const p = G.player
  store.hp = Math.round(p.hp); store.hpMax = p.hpMax; store.atk = p.atk; store.def = p.def
  store.day = G.day; store.tod = G.tod; store.night = G.tod >= NIGHT_AT; store.blood = G.blood
  store.weather = G.weather.type; store.weatherName = WEATHERS[G.weather.type]
  store.stage = G.stage; store.kills = G.kills; store.sel = p.sel
  store.inv = { ...p.inv }; store.unlock = { ...p.unlock }; store.owned = { ...p.owned }
  store.equip = { armor: p.equip.armor, acc: [...p.equip.acc] }
  store.pickTier = p.pickTier
  store.equipOwned = Object.keys(p.inv).filter(k => { const e = EQUIP_BY_ID[k]; return e && e.slot !== 'weapon' && p.inv[k] > 0 })
  // 武器不占装备位：单独给一个列表，点一下直接放进快捷栏空格
  store.weaponOwned = Object.keys(p.inv).filter(k => { const e = EQUIP_BY_ID[k]; return e && e.slot === 'weapon' && p.inv[k] > 0 })
  const groups = {}
  for (const [k, v] of Object.entries(p.inv)) { if (v <= 0) continue; const c = ITEM_CAT(k); (groups[c] = groups[c] || []).push({ k, v }) }
  store.invGroups = ['矿物', '装备', '材料', '消耗'].filter(c => groups[c]).map(c => ({ cat: c, items: groups[c] }))
  store.stats = { atk: p.atk, def: p.def, hpMax: p.hpMax, spd: (PSPD + p.spdBonus).toFixed(1), mine: Math.round(p.mineMul * 100) + '%', pick: p.pickR.toFixed(1), light: p.lightR, regen: 12 + p.regenBonus }
  store.coins = p.coins
  store.downT = G.downT; store.downLost = G.downLost
  // 快捷栏：9 个自由格，每格是物品 id（'镐' 是常驻工具格）或空格
  const bar = ensureBar(p)
  store.slots = bar.map((id, i) => {
    const e = id && EQUIP_BY_ID[id]
    const isPick = id === PICK_ID
    const count = (id && !isPick) ? (p.inv[id] || 0) : null
    return {
      i, id: id || '', name: id ? (isPick ? '镐 T' + p.pickTier : id) : '空',
      icon: id ? (isPick ? '⛏' : icOf(id)) : '',
      count,
      empty: !id,
      avail: slotAvail(id, p),
      weapon: !!(e && e.slot === 'weapon'),
      sel: i === p.sel
    }
  })
  const q = QUESTS[G.quest]
  if (q) {
    let txt = q.txt.replace('{eggs}', G.eggs).replace('{hearts}', G.hearts).replace('{thaw}', Math.round((POI.altar.thaw || 0) * 100) + '%')
    store.questTxt = txt
    const tg = q.target && q.target()
    if (tg) { store.poiDist = Math.round(dist(tg.x, tg.y, p.x, p.y)); store.poiDir = tg.x > p.x ? 1 : -1 }
    else { store.poiDist = 0; store.poiDir = 0 }
  } else { store.questTxt = '全部 Boss 已讨伐！'; store.poiDist = 0 }
  const b = bossPos()
  store.boss = b ? { name: b.name, hp: Math.round(b.hp), hpMax: b.hpMax, p2: !!b.p2, p3: !!b.p3 } : null
}
export { RECIPES, EQUIP, EQUIP_BY_ID }
if (typeof window !== 'undefined') window.__store = store