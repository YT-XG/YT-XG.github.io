export const T = 16, W = 960, H = 200
export const GRAV = 32, MAXFALL = 26, JUMPV = 13.6, PSPD = 6.4
// 时间是线性流动的：现实 30 分钟 = 游戏 1 天（1800s），白天 20 分钟 + 夜晚 10 分钟
export const DAY_LEN = 1800, NIGHT_AT = 1200
// 天气按天长度派生：一天约换 7–12 次
export const WEATHER_MIN = DAY_LEN / 12, WEATHER_MAX = DAY_LEN / 7
export const K = 200

// 群系按世界宽度的比例划分，改 W 时不用再手改边界
const BIOME_DEF = [
  { name: '雪原', a: 0, b: 220 / 1200, top: 5 },
  { name: '草原', a: 220 / 1200, b: 480 / 1200, top: 1 },
  { name: '密林', a: 480 / 1200, b: 720 / 1200, top: 1 },
  { name: '荒漠', a: 720 / 1200, b: 960 / 1200, top: 4 },
  { name: '腐化', a: 960 / 1200, b: 1, top: 20 }
]
export const BIOMES = BIOME_DEF.map(d => ({ name: d.name, x0: Math.round(d.a * W), x1: Math.round(d.b * W), top: d.top }))
export const BIOME_ORDER = ['雪原', '草原', '密林', '荒漠', '腐化']
export function biomeAt(x) { for (const b of BIOMES) if (x >= b.x0 && x < b.x1) return b; return BIOMES[1] }

export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, SNOW = 5, ICE = 6, WOOD = 7, LEAF = 8, COPPER = 9, IRON = 10, GOLD = 11, CRYSTAL = 12, LAVA = 13, TORCH = 14, EGG = 15, HEART = 16, ALTAR = 17, ROD = 18, CHEST = 19, CORRUPT = 20, BONE = 21, THORN = 22, CACTUS = 23, SILVER = 24, FROST = 25, CORRUPT_ORE = 26, METEOR = 27
export const TILES = {
  [GRASS]: { solid: 1, hard: .35, drop: '土', col: '#7a5230', top: '#7fae5c' },
  [DIRT]: { solid: 1, hard: .3, drop: '土', col: '#7a5230' },
  [STONE]: { solid: 1, hard: .8, drop: '石', col: '#6d6d78' },
  [SAND]: { solid: 1, hard: .25, drop: '沙', col: '#d8b56a' },
  [SNOW]: { solid: 1, hard: .3, drop: '雪', col: '#dceaf2', top: '#f4fafd' },
  [ICE]: { solid: 1, hard: .55, drop: '雪', col: '#9fd4e8' },
  [WOOD]: { solid: 0, hard: .25, drop: '木', col: '#6b4a2a' },
  [LEAF]: { solid: 0, hard: .06, drop: null, col: '#4a8a3a' },
  [COPPER]: { solid: 1, hard: 1.0, drop: '铜', col: '#6d6d78', ore: '#c96f3a', minTier: 1 },
  [IRON]: { solid: 1, hard: 1.4, drop: '铁', col: '#6d6d78', ore: '#c8c8d4', minTier: 2 },
  [GOLD]: { solid: 1, hard: 1.8, drop: '金', col: '#6d6d78', ore: '#e8c04a', minTier: 3 },
  [CRYSTAL]: { solid: 1, hard: 2.2, drop: '魔晶', col: '#5a5a68', ore: '#a06ae8', minTier: 3 },
  [SILVER]: { solid: 1, hard: 1.5, drop: '银', col: '#6d6d78', ore: '#d8dce8', minTier: 2 },
  [FROST]: { solid: 1, hard: 1.3, drop: '霜晶', col: '#7fb2d8', ore: '#bfe8fa', minTier: 2 },
  [CORRUPT_ORE]: { solid: 1, hard: 1.6, drop: '腐化矿', col: '#4a3a5a', ore: '#c05a8b', minTier: 2 },
  [METEOR]: { solid: 1, hard: 2.6, drop: '陨铁', col: '#5a4a4a', ore: '#e8a06a', minTier: 4 },
  [LAVA]: { solid: 0, hard: 99, drop: null, col: '#e85d2a' },
  [TORCH]: { solid: 0, hard: .05, drop: '火把', col: '#e8a03a' },
  [EGG]: { solid: 1, hard: .6, drop: '虫壳', col: '#d8cf9a' },
  [HEART]: { solid: 1, hard: .8, drop: '腐化组织', col: '#a03a6b' },
  [ALTAR]: { solid: 1, hard: 99, drop: null, col: '#7fd4f0' },
  [ROD]: { solid: 1, hard: .3, drop: '引雷针', col: '#e8e8f0' },
  [CHEST]: { solid: 1, hard: .4, drop: null, col: '#a8763a' },
  [CORRUPT]: { solid: 1, hard: .4, drop: '土', col: '#4a3a5a', top: '#7a4a9a' },
  [BONE]: { solid: 0, hard: .05, drop: null, col: '#e8e4d8' },
  [THORN]: { solid: 0, hard: .05, drop: null, col: '#8a3a9a' },
  [CACTUS]: { solid: 0, hard: .15, drop: '木', col: '#4a8a3a' }
}
export const solidT = t => !!(TILES[t] && TILES[t].solid)

export const ITEM_COL = { '土': '#7a5230', '石': '#8a8a96', '沙': '#d8b56a', '雪': '#eef6fa', '木': '#8a6238', '凝胶': '#5ad46a', '铜': '#c96f3a', '铁': '#c8c8d4', '银': '#d8dce8', '金': '#e8c04a', '魔晶': '#a06ae8', '霜晶': '#bfe8fa', '腐化矿': '#c05a8b', '陨铁': '#e8a06a', '虫壳': '#d8cf9a', '腐化组织': '#c05a8b', '冰核': '#8fd4f0', '兽皮': '#b08a5a', '火把': '#e8a03a', '药水': '#e85d8a', '引雷针': '#f0f0ff' }
export const ITEM_IC = { '土': '🟫', '石': '⬜', '沙': '🟨', '雪': '❄', '木': '🪵', '凝胶': '🟢', '铜': '🟠', '铁': '⚙', '银': '⚪', '金': '🟡', '魔晶': '🔮', '霜晶': '💎', '腐化矿': '🟣', '陨铁': '☄', '虫壳': '🥚', '腐化组织': '🧠', '冰核': '🧊', '兽皮': '🟤', '火把': '🔥', '药水': '🧪', '引雷针': '🗼', '木弓': '🏹', '铜剑': '🗡', '铁剑': '🗡', '银剑': '🗡', '魔晶剑': '🗡', '陨铁剑': '🗡', '铁弓': '🏹', '魔晶弓': '🏹', '霜晶法杖': '🔮', '魔晶法杖': '🔮', '铜甲': '🛡', '皮甲': '🛡', '铁甲': '🛡', '银甲': '🛡', '魔晶甲': '🛡', '陨铁甲': '🛡', '疾风靴': '👢', '矿工头盔': '⛑', '磁力戒指': '💍', '再生护符': '📿', '雷霆徽章': '⚡', '冰抗披风': '🧣', '幸运币': '🪙' }
export const icOf = it => ITEM_IC[it] || '📦'
export const ORES = ['铜', '铁', '银', '金', '魔晶', '霜晶', '腐化矿', '陨铁']
export const ITEM_CAT = it => ORES.includes(it) ? '矿物' : (EQUIP_BY_ID[it] ? '装备' : (['火把', '药水', '引雷针'].includes(it) ? '消耗' : '材料'))

// ---- 装备 / 饰品定义 ----
// slot: weapon/armor/acc；weapon.kind: sword/bow/staff；数值为加成词条
export const EQUIP = [
  { id: '木弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 12, mult: 1.0, cost: { 木: 8 }, desc: '攻+12 · 弓倍率1.0' },
  { id: '铜剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 25, mult: 1.0, range: 2.5, cost: { 铜: 6 }, desc: '攻+25' },
  { id: '铁剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 45, mult: 1.1, range: 2.7, cost: { 铁: 8 }, desc: '攻+45 · 倍率1.1' },
  { id: '银剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 65, mult: 1.15, range: 2.8, cost: { 银: 8 }, desc: '攻+65 · 倍率1.15' },
  { id: '魔晶剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 95, mult: 1.25, range: 3.0, cost: { 魔晶: 6, 金: 4 }, desc: '攻+95 · 倍率1.25' },
  { id: '陨铁剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 140, mult: 1.4, range: 3.2, cost: { 陨铁: 6, 魔晶: 4 }, desc: '攻+140 · 倍率1.4' },
  { id: '铁弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 30, mult: 1.1, cost: { 铁: 6 }, desc: '攻+30 · 弓倍率1.1' },
  { id: '魔晶弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 60, mult: 1.25, cost: { 魔晶: 4, 金: 3 }, desc: '攻+60 · 弓倍率1.25' },
  { id: '霜晶法杖', slot: 'weapon', kind: 'staff', ic: '🔮', atk: 40, mult: 1.2, cost: { 霜晶: 6, 冰核: 2 }, desc: '攻+40 · 法术倍率1.2' },
  { id: '魔晶法杖', slot: 'weapon', kind: 'staff', ic: '🔮', atk: 70, mult: 1.35, cost: { 魔晶: 5, 金: 3 }, desc: '攻+70 · 法术倍率1.35' },
  { id: '铜甲', slot: 'armor', ic: '🛡', def: 30, hp: 50, cost: { 铜: 8 }, desc: '防+30 · 生命+50' },
  { id: '皮甲', slot: 'armor', ic: '🛡', def: 45, hp: 80, spd: .4, cost: { 兽皮: 6 }, desc: '防+45 · 生命+80 · 移速+0.4' },
  { id: '铁甲', slot: 'armor', ic: '🛡', def: 65, hp: 120, cost: { 铁: 10 }, desc: '防+65 · 生命+120' },
  { id: '银甲', slot: 'armor', ic: '🛡', def: 85, hp: 160, cost: { 银: 10 }, desc: '防+85 · 生命+160' },
  { id: '魔晶甲', slot: 'armor', ic: '🛡', def: 120, hp: 220, cost: { 魔晶: 8, 金: 3 }, desc: '防+120 · 生命+220' },
  { id: '陨铁甲', slot: 'armor', ic: '🛡', def: 160, hp: 300, cost: { 陨铁: 8, 魔晶: 5 }, desc: '防+160 · 生命+300' },
  { id: '疾风靴', slot: 'acc', ic: '👢', spd: 1.2, cost: { 兽皮: 4, 凝胶: 6 }, desc: '移速+1.2' },
  { id: '矿工头盔', slot: 'acc', ic: '⛑', mine: .5, light: 40, cost: { 铜: 6, 火把: 4 }, desc: '挖掘+50% · 光照+40' },
  { id: '磁力戒指', slot: 'acc', ic: '💍', magnet: 1.6, cost: { 铁: 4, 金: 2 }, desc: '拾取范围+1.6' },
  { id: '再生护符', slot: 'acc', ic: '📿', regen: 18, cost: { 凝胶: 8, 冰核: 2 }, desc: '脱战回血+18/s' },
  { id: '雷霆徽章', slot: 'acc', ic: '⚡', storm: .25, resist: .5, cost: { 金: 4, 魔晶: 2 }, desc: '雷暴伤害+25% · 雷击减伤50%' },
  { id: '冰抗披风', slot: 'acc', ic: '🧣', cold: 1, def: 20, cost: { 霜晶: 6, 兽皮: 4 }, desc: '免疫暴雪减速 · 防+20' },
  { id: '幸运币', slot: 'acc', ic: '🪙', luck: .15, cost: { 金: 6, 银: 4 }, desc: '掉落率+15%' }
]
export const EQUIP_BY_ID = Object.fromEntries(EQUIP.map(e => [e.id, e]))

export const RECIPES = [
  { id: 'torch', name: '火把', ic: '🔥', cat: '消耗', cost: { 木: 1, 凝胶: 1 }, give: { 火把: 3 }, repeat: 1, desc: '×3 · 照亮洞穴' },
  { id: 'potion', name: '治疗药水', ic: '🧪', cat: '消耗', cost: { 凝胶: 4 }, give: { 药水: 1 }, repeat: 1, desc: '回复 400 生命' },
  { id: 'pick2', name: '铜镐', ic: '⛏', cat: '工具', cost: { 铜: 6 }, pickTier: 2, desc: '挖 铁/银/霜晶/腐化矿' },
  { id: 'pick3', name: '铁镐', ic: '⛏', cat: '工具', cost: { 铁: 8 }, pickTier: 3, desc: '挖 金/魔晶' },
  { id: 'pick4', name: '魔晶镐', ic: '⛏', cat: '工具', cost: { 魔晶: 6, 金: 3 }, pickTier: 4, desc: '挖 陨铁' },
  { id: 'rod', name: '引雷针', ic: '🗼', cat: '工具', cost: { 金: 6, 魔晶: 4 }, give: { 引雷针: 1 }, repeat: 1, desc: '雷暴天召唤 Boss' },
  ...EQUIP.map(e => ({ id: e.id, name: e.id, ic: e.ic, cat: e.slot === 'weapon' ? '武器' : (e.slot === 'armor' ? '护甲' : '饰品'), cost: e.cost, give: { [e.id]: 1 }, desc: e.desc }))
]

export const MOBS = {
  slime: { name: '绿史莱姆', hp: 260, atk: 60, def: 20, spd: 2.4, ai: 'hop', poise: 60, w: .9, h: .7, col: '#5ad46a', drop: ['凝胶', 1, 2] },
  wolf: { name: '夜狼', hp: 420, atk: 90, def: 30, spd: 5.0, ai: 'walk', poise: 90, w: 1.3, h: .8, col: '#8a8a96', drop: ['兽皮', 1, 2], lunge: 1 },
  vulture: { name: '秃鹫', hp: 300, atk: 70, def: 15, spd: 4.4, ai: 'fly', poise: 50, w: 1.1, h: .7, col: '#7a5a3a', drop: ['兽皮', 1, 1], swoop: 1 },
  sandworm: { name: '沙虫', hp: 520, atk: 110, def: 40, spd: 6, ai: 'burrow', poise: 110, w: 1.0, h: 1.0, col: '#c9a05a', drop: ['虫壳', 1, 2] },
  icebat: { name: '冰蝠', hp: 260, atk: 65, def: 15, spd: 4.8, ai: 'fly', poise: 45, w: .8, h: .6, col: '#8fd4f0', drop: ['冰核', 1, 1] },
  snowgolem: { name: '雪傀儡', hp: 700, atk: 100, def: 60, spd: 1.6, ai: 'thrower', poise: 140, w: 1.2, h: 1.6, col: '#eef6fa', drop: ['冰核', 1, 2], proj: 'snow' },
  crawler: { name: '腐化爬行者', hp: 380, atk: 95, def: 25, spd: 5.6, ai: 'walk', poise: 80, w: 1.2, h: .7, col: '#8a4aa0', drop: ['腐化组织', 1, 2] },
  bat: { name: '洞穴蝙蝠', hp: 200, atk: 55, def: 10, spd: 4.2, ai: 'fly', poise: 35, w: .7, h: .5, col: '#6a5a7a', drop: ['凝胶', 1, 1] },
  skeleton: { name: '骷髅矿工', hp: 550, atk: 100, def: 45, spd: 3.2, ai: 'walk', poise: 120, w: .8, h: 1.6, col: '#d8d4c8', drop: ['铁', 1, 2], proj: 'bone' },
  lavaslime: { name: '熔岩史莱姆', hp: 600, atk: 130, def: 50, spd: 2.6, ai: 'hop', poise: 130, w: 1.0, h: .8, col: '#e8763a', drop: ['魔晶', 1, 1], fire: 1 }
}

export const BOSS_DEFS = [
  { name: '沙暴蠕王', hp: 6000, atk: 180, def: 80, col: '#c9a05a' },
  { name: '霜核巨像', hp: 9500, atk: 220, def: 120, col: '#8fd4f0' },
  { name: '腐化双子', hp: 5500, atk: 160, def: 60, col: '#c05a8b' },
  { name: '雷暴之眼', hp: 15000, atk: 260, def: 100, col: '#e8d44a' }
]

// ---- 快捷栏：9 个自由格，放什么用什么（武器不占"装备栏"，都在快捷栏里）----
export const PICK_ID = '镐'
export const HOTBAR_SIZE = 9
export const DEFAULT_BAR = [PICK_ID, '火把', '药水', '土', '石', '引雷针', null, null, null]
// 可放置物品 → 瓦片
export const PLACE_TILE = { 火把: TORCH, 土: DIRT, 石: STONE, 引雷针: ROD }

export const WEATHERS = { CLEAR: '晴', RAIN: '雨', STORM: '雷暴', SAND: '沙暴', BLIZZARD: '暴雪' }

// ---- NPC 商店（金币购买）----
export const SHOP = [
  { id: 's_torch', name: '火把 ×5', ic: '🔥', price: 12, give: { 火把: 5 }, desc: '洞穴照明，一次 5 支' },
  { id: 's_potion', name: '治疗药水 ×2', ic: '🧪', price: 30, give: { 药水: 2 }, desc: '每瓶回复 400 生命' },
  { id: 's_copper', name: '铜矿 ×10', ic: '🟠', price: 25, give: { 铜: 10 }, desc: 'T1 就能挖，应急补料' },
  { id: 's_iron', name: '铁矿 ×10', ic: '⚙', price: 50, give: { 铁: 10 }, desc: '需要铜镐（T2）' },
  { id: 's_silver', name: '银矿 ×8', ic: '⚪', price: 80, give: { 银: 8 }, desc: '银装的主料' },
  { id: 's_frost', name: '霜晶 ×5', ic: '💎', price: 110, give: { 霜晶: 5 }, desc: '法杖 / 冰抗装' },
  { id: 's_crystal', name: '魔晶 ×3', ic: '🔮', price: 150, give: { 魔晶: 3 }, desc: '高阶装备的钥匙' },
  { id: 's_meteor', name: '陨铁 ×2', ic: '☄', price: 220, give: { 陨铁: 2 }, desc: '只有 T4 镐能挖，直接买更省事' },
  { id: 's_sword', name: '铁剑', ic: '🗡', price: 120, give: { 铁剑: 1 }, desc: '攻+45 · 倍率1.1' },
  { id: 's_armor', name: '铁甲', ic: '🛡', price: 150, give: { 铁甲: 1 }, desc: '防+65 · 生命+120' },
  { id: 's_boots', name: '疾风靴', ic: '👢', price: 180, give: { 疾风靴: 1 }, desc: '移速+1.2（饰品）' },
  { id: 's_helmet', name: '矿工头盔', ic: '⛑', price: 160, give: { 矿工头盔: 1 }, desc: '挖掘+50% · 光照+40（饰品）' },
  { id: 's_ring', name: '磁力戒指', ic: '💍', price: 140, give: { 磁力戒指: 1 }, desc: '拾取范围+1.6（饰品）' }
]