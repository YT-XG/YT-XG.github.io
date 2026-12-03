export const T = 16, W = 960, H = 200
export const GRAV = 32, MAXFALL = 26, JUMPV = 13.6, PSPD = 6.4
// 时间是线性流动的：现实 10 分钟 = 游戏 1 天（600s），白天 6 分 40 秒 + 夜晚 3 分 20 秒
export const DAY_LEN = 600, NIGHT_AT = 400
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

export const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, SNOW = 5, ICE = 6, WOOD = 7, LEAF = 8, COPPER = 9, IRON = 10, GOLD = 11, CRYSTAL = 12, LAVA = 13, TORCH = 14, EGG = 15, HEART = 16, ALTAR = 17, ROD = 18, CHEST = 19, CORRUPT = 20, BONE = 21, THORN = 22, CACTUS = 23, SILVER = 24, FROST = 25, CORRUPT_ORE = 26, METEOR = 27, HELL_ORE = 28, BLOOD_SHARD = 29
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
  [CACTUS]: { solid: 0, hard: .15, drop: '木', col: '#4a8a3a' },
  // 困难模式才出现（击败血肉之墙后由 infuseHardmode 埋进地底）
  [HELL_ORE]: { solid: 1, hard: 3.4, drop: '狱炎矿', col: '#5a2a24', ore: '#ff7a3a', minTier: 4 },
  [BLOOD_SHARD]: { solid: 1, hard: 3.1, drop: '血晶', col: '#4a2038', ore: '#ff4a7a', minTier: 4 }
}
export const solidT = t => !!(TILES[t] && TILES[t].solid)

export const ITEM_COL = { '土': '#7a5230', '石': '#8a8a96', '沙': '#d8b56a', '雪': '#eef6fa', '木': '#8a6238', '凝胶': '#5ad46a', '铜': '#c96f3a', '铁': '#c8c8d4', '银': '#d8dce8', '金': '#e8c04a', '魔晶': '#a06ae8', '霜晶': '#bfe8fa', '腐化矿': '#c05a8b', '陨铁': '#e8a06a', '虫壳': '#d8cf9a', '腐化组织': '#c05a8b', '冰核': '#8fd4f0', '兽皮': '#b08a5a', '火把': '#e8a03a', '药水': '#e85d8a', '引雷针': '#f0f0ff',
  '轻羽靴': '#8fd4f0', '狂战项链': '#e8604a', '嗜血指环': '#d63a5a', '荆棘护腕': '#6eb84a', '守誓护符': '#e8c04a',
  '猎人之眼': '#ffb02a', '疾行腰带': '#e8a03a', '幸运四叶草': '#5ad46a', '学者吊坠': '#5a9ae8', '守财奴钱袋': '#e8c04a',
  '矿工手套': '#b08a5a', '磁力核心': '#a06ae8', '夜视护目镜': '#7ad4c8', '雷神之戒': '#c8a0ff', '冰霜之心': '#8fd4f0', '回复之泉': '#5ad4c8',
  '铜裤': '#c96f3a', '铜靴': '#c96f3a', '皮盔': '#b08a5a', '皮靴': '#b08a5a', '银盔': '#d8dce8', '银裤': '#d8dce8', '银靴': '#d8dce8',
  '陨铁盔': '#e8a06a', '陨铁裤': '#e8a06a', '陨铁靴': '#e8a06a',
  '巨力护手': '#e8604a', '猎手披风': '#8a6238', '法力水晶': '#5a9ae8', '咒术法典': '#a06ae8', '冥想念珠': '#8fd4f0', '灵能护符': '#c8a0ff',
  '唤灵铃': '#c05a8b', '巫毒图腾': '#8a3a9a', '兽群号角': '#e8c04a',
  '狱炎矿': '#ff7a3a', '血晶': '#ff4a7a', '血腥娃娃': '#c04a5a',
  '狱炎甲': '#ff7a3a', '狱炎盔': '#ff7a3a', '狱炎裤': '#ff7a3a', '狱炎靴': '#ff7a3a', '狱炎之心': '#ff5a2a', '血晶护符': '#ff4a7a' }
export const ITEM_IC = { '土': '🟫', '石': '⬜', '沙': '🟨', '雪': '❄', '木': '🪵', '凝胶': '🟢', '铜': '🟠', '铁': '⚙', '银': '⚪', '金': '🟡', '魔晶': '🔮', '霜晶': '💎', '腐化矿': '🟣', '陨铁': '☄', '虫壳': '🥚', '腐化组织': '🧠', '冰核': '🧊', '兽皮': '🟤', '火把': '🔥', '药水': '🧪', '引雷针': '🗼', '木弓': '🏹', '木剑': '🗡', '铜剑': '🗡', '铁剑': '🗡', '银剑': '🗡', '魔晶剑': '🗡', '陨铁剑': '🗡', '铁弓': '🏹', '魔晶弓': '🏹', '霜晶法杖': '🔮', '魔晶法杖': '🔮', '铜甲': '🛡', '皮甲': '🛡', '铁甲': '🛡', '银甲': '🛡', '魔晶甲': '🛡', '陨铁甲': '🛡', '铜盔': '⛑', '铁盔': '⛑', '魔晶盔': '⛑', '皮裤': '👖', '铁裤': '👖', '魔晶裤': '👖', '铁靴': '👢', '魔晶靴': '👢', '疾风靴': '👢', '矿工头盔': '⛑', '磁力戒指': '💍', '再生护符': '📿', '雷霆徽章': '⚡', '冰抗披风': '🧣', '幸运币': '🪙',
  '轻羽靴': '🪽', '狂战项链': '📿', '嗜血指环': '🩸', '荆棘护腕': '🌵', '守誓护符': '🛡', '猎人之眼': '👁', '疾行腰带': '🎗',
  '幸运四叶草': '🍀', '学者吊坠': '📘', '守财奴钱袋': '💰', '矿工手套': '🧤', '磁力核心': '🧲', '夜视护目镜': '🥽', '雷神之戒': '⚡', '冰霜之心': '❄', '回复之泉': '💧',
  '铜裤': '👖', '铜靴': '👢', '皮盔': '⛑', '皮靴': '👢', '银盔': '⛑', '银裤': '👖', '银靴': '👢',
  '陨铁盔': '⛑', '陨铁裤': '👖', '陨铁靴': '👢',
  '巨力护手': '🥊', '猎手披风': '🧥', '法力水晶': '🔷', '咒术法典': '📕', '冥想念珠': '📿', '灵能护符': '🔯',
  '唤灵铃': '🔔', '巫毒图腾': '🪶', '兽群号角': '📯',
  '狱炎矿': '🔥', '血晶': '🩸', '血腥娃娃': '🪆', '狱炎剑': '🗡', '狱炎弓': '🏹', '狱焰法杖': '🔥', '血晶法杖': '🩸',
  '狱炎甲': '🛡', '狱炎盔': '⛑', '狱炎裤': '👖', '狱炎靴': '👢', '狱炎之心': '❤', '血晶护符': '📿' }
export const icOf = it => ITEM_IC[it] || '📦'
export const ORES = ['铜', '铁', '银', '金', '魔晶', '霜晶', '腐化矿', '陨铁', '狱炎矿', '血晶']
export const ITEM_CAT = it => ORES.includes(it) ? '矿物' : (EQUIP_BY_ID[it] ? '装备' : (['火把', '药水', '引雷针'].includes(it) ? '消耗' : '材料'))

// ---- 装备 / 饰品定义 ----
// slot: weapon/armor/acc；weapon.kind: sword/bow/staff；数值为加成词条
export const EQUIP = [
  { id: '木剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 15, mult: 1.0, range: 2.4, kb: 2.4, cost: { 木: 6 }, desc: '攻+15 · 击退2.4' },
  { id: '木弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 12, mult: 1.0, kb: 2.0, cost: { 木: 8 }, desc: '攻+12 · 弓倍率1.0 · 击退2.0' },
  { id: '铜剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 25, mult: 1.0, range: 2.5, kb: 3.4, cost: { 铜: 6 }, desc: '攻+25 · 击退3.4' },
  { id: '铁剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 45, mult: 1.1, range: 2.7, kb: 4.2, cost: { 铁: 8 }, desc: '攻+45 · 倍率1.1 · 击退4.2' },
  { id: '银剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 65, mult: 1.15, range: 2.8, kb: 4.8, cost: { 银: 8 }, desc: '攻+65 · 倍率1.15 · 击退4.8' },
  { id: '魔晶剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 95, mult: 1.25, range: 3.0, kb: 5.6, cost: { 魔晶: 6, 金: 4 }, desc: '攻+95 · 倍率1.25 · 击退5.6' },
  { id: '陨铁剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 140, mult: 1.4, range: 3.2, kb: 6.8, cost: { 陨铁: 6, 魔晶: 4 }, desc: '攻+140 · 倍率1.4 · 击退6.8' },
  { id: '铁弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 30, mult: 1.1, kb: 2.6, cost: { 铁: 6 }, desc: '攻+30 · 弓倍率1.1 · 击退2.6' },
  { id: '魔晶弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 60, mult: 1.25, kb: 3.2, cost: { 魔晶: 4, 金: 3 }, desc: '攻+60 · 弓倍率1.25 · 击退3.2' },
  { id: '霜晶法杖', slot: 'weapon', kind: 'staff', ic: '🔮', atk: 40, mult: 1.2, kb: 1.6, manaCost: 12, cost: { 霜晶: 6, 冰核: 2 }, desc: '攻+40 · 法术倍率1.2 · 每发耗蓝12' },
  { id: '魔晶法杖', slot: 'weapon', kind: 'staff', ic: '🔮', atk: 70, mult: 1.35, kb: 2.0, manaCost: 18, cost: { 魔晶: 5, 金: 3 }, desc: '攻+70 · 法术倍率1.35 · 每发耗蓝18' },
  { id: '铜甲', slot: 'armor', ic: '🛡', def: 30, hp: 50, cost: { 铜: 8 }, desc: '防+30 · 生命+50' },
  { id: '皮甲', slot: 'armor', ic: '🛡', def: 45, hp: 80, spd: .4, cost: { 兽皮: 6 }, desc: '防+45 · 生命+80 · 移速+0.4' },
  { id: '铁甲', slot: 'armor', ic: '🛡', def: 65, hp: 120, cost: { 铁: 10 }, desc: '防+65 · 生命+120' },
  { id: '银甲', slot: 'armor', ic: '🛡', def: 85, hp: 160, cost: { 银: 10 }, desc: '防+85 · 生命+160' },
  { id: '魔晶甲', slot: 'armor', ic: '🛡', def: 120, hp: 220, cost: { 魔晶: 8, 金: 3 }, desc: '防+120 · 生命+220' },
  { id: '陨铁甲', slot: 'armor', ic: '🛡', def: 160, hp: 300, cost: { 陨铁: 8, 魔晶: 5 }, desc: '防+160 · 生命+300' },
  { id: '铜盔', slot: 'head', ic: '⛑', def: 18, hp: 30, cost: { 铜: 5 }, desc: '防+18 · 生命+30' },
  { id: '铁盔', slot: 'head', ic: '⛑', def: 35, hp: 60, cost: { 铁: 6 }, desc: '防+35 · 生命+60' },
  { id: '魔晶盔', slot: 'head', ic: '⛑', def: 60, hp: 110, light: 25, cost: { 魔晶: 5, 金: 2 }, desc: '防+60 · 生命+110 · 光照+25' },
  { id: '皮裤', slot: 'pants', ic: '👖', def: 22, hp: 40, spd: .2, cost: { 兽皮: 5 }, desc: '防+22 · 生命+40 · 移速+0.2' },
  { id: '铁裤', slot: 'pants', ic: '👖', def: 42, hp: 80, cost: { 铁: 7 }, desc: '防+42 · 生命+80' },
  { id: '魔晶裤', slot: 'pants', ic: '👖', def: 72, hp: 150, cost: { 魔晶: 6, 金: 2 }, desc: '防+72 · 生命+150' },
  { id: '铁靴', slot: 'boots', ic: '👢', def: 16, spd: .6, cost: { 铁: 5 }, desc: '防+16 · 移速+0.6' },
  { id: '魔晶靴', slot: 'boots', ic: '👢', def: 32, spd: 1.4, cost: { 魔晶: 4, 金: 2 }, desc: '防+32 · 移速+1.4' },
  { id: '疾风靴', slot: 'boots', ic: '👢', spd: 1.2, cost: { 兽皮: 4, 凝胶: 6 }, desc: '移速+1.2' },
  { id: '轻羽靴', slot: 'boots', ic: '🪽', spd: .3, jumps: 1, def: 5, cost: { 兽皮: 6, 凝胶: 10 }, desc: '二段跳（空中再跳一次） · 移速+0.3 · 防+5' },
  { id: '矿工头盔', slot: 'head', ic: '⛑', mine: .5, light: 40, cost: { 铜: 6, 火把: 4 }, desc: '挖掘+50% · 光照+40' },
  // ---- 凑套装用的补件（铜/皮/银/陨铁各补齐 4 件）----
  { id: '铜裤', slot: 'pants', ic: '👖', def: 16, hp: 25, cost: { 铜: 6 }, desc: '防+16 · 生命+25' },
  { id: '铜靴', slot: 'boots', ic: '👢', def: 10, spd: .3, cost: { 铜: 5 }, desc: '防+10 · 移速+0.3' },
  { id: '皮盔', slot: 'head', ic: '⛑', def: 12, hp: 20, spd: .15, cost: { 兽皮: 4 }, desc: '防+12 · 生命+20 · 移速+0.15' },
  { id: '皮靴', slot: 'boots', ic: '👢', def: 8, spd: .5, cost: { 兽皮: 3 }, desc: '防+8 · 移速+0.5' },
  { id: '银盔', slot: 'head', ic: '⛑', def: 48, hp: 85, cost: { 银: 6 }, desc: '防+48 · 生命+85' },
  { id: '银裤', slot: 'pants', ic: '👖', def: 58, hp: 110, cost: { 银: 7 }, desc: '防+58 · 生命+110' },
  { id: '银靴', slot: 'boots', ic: '👢', def: 26, spd: .9, cost: { 银: 5 }, desc: '防+26 · 移速+0.9' },
  { id: '陨铁盔', slot: 'head', ic: '⛑', def: 90, hp: 180, cost: { 陨铁: 4, 银: 4 }, desc: '防+90 · 生命+180' },
  { id: '陨铁裤', slot: 'pants', ic: '👖', def: 105, hp: 240, cost: { 陨铁: 5, 银: 5 }, desc: '防+105 · 生命+240' },
  { id: '陨铁靴', slot: 'boots', ic: '👢', def: 55, spd: 1.1, cost: { 陨铁: 4, 银: 3 }, desc: '防+55 · 移速+1.1' },
  // ---- 饰品：能力向 ----
  { id: '狂战项链', slot: 'acc', ic: '📿', dmg: .2, cost: { 铁: 5, 凝胶: 6 }, desc: '所有伤害+20%' },
  { id: '嗜血指环', slot: 'acc', ic: '🩸', lifesteal: .12, cost: { 腐化组织: 4, 银: 4 }, desc: '命中回复伤害 12% 生命' },
  { id: '荆棘护腕', slot: 'acc', ic: '🌵', thorns: .25, def: 15, cost: { 魔晶: 3, 铁: 5 }, desc: '受击反伤 25% · 防+15' },
  { id: '守誓护符', slot: 'acc', ic: '🛡', guard: .18, hp: 80, cost: { 银: 5, 冰核: 2 }, desc: '受到伤害-18% · 生命+80' },
  { id: '猎人之眼', slot: 'acc', ic: '👁', dmg: .1, luck: .1, cost: { 兽皮: 5, 金: 3 }, desc: '伤害+10% · 掉落率+10%' },
  { id: '疾行腰带', slot: 'acc', ic: '🎗', spd: 1.8, cost: { 兽皮: 6, 凝胶: 8 }, desc: '移速+1.8' },
  { id: '幸运四叶草', slot: 'acc', ic: '🍀', luck: .25, cost: { 凝胶: 10, 金: 2 }, desc: '掉落率+25%' },
  { id: '学者吊坠', slot: 'acc', ic: '📘', xp: .35, cost: { 魔晶: 2, 银: 3 }, desc: '获得经验+35%' },
  { id: '守财奴钱袋', slot: 'acc', ic: '💰', gold: .5, cost: { 金: 4, 银: 5 }, desc: '获得金币+50%' },
  { id: '矿工手套', slot: 'acc', ic: '🧤', mine: .8, cost: { 铁: 4, 铜: 8 }, desc: '挖掘速度+80%' },
  { id: '磁力核心', slot: 'acc', ic: '🧲', magnet: 3.2, cost: { 铁: 5, 魔晶: 2 }, desc: '拾取范围+3.2' },
  { id: '夜视护目镜', slot: 'acc', ic: '🥽', light: 120, cost: { 霜晶: 3, 铜: 6 }, desc: '光照+120 · 洞窟如白昼' },
  { id: '雷神之戒', slot: 'acc', ic: '⚡', storm: .5, resist: .8, cost: { 金: 5, 魔晶: 3 }, desc: '雷暴伤害+50% · 雷击减伤80%' },
  { id: '冰霜之心', slot: 'acc', ic: '❄', cold: 1, def: 25, cost: { 冰核: 3, 霜晶: 5 }, desc: '免疫暴雪减速 · 防+25' },
  { id: '回复之泉', slot: 'acc', ic: '💧', regen: 35, cost: { 冰核: 2, 凝胶: 10 }, desc: '脱战回血+35/s' },
  { id: '磁力戒指', slot: 'acc', ic: '💍', magnet: 1.6, cost: { 铁: 4, 金: 2 }, desc: '拾取范围+1.6' },
  { id: '再生护符', slot: 'acc', ic: '📿', regen: 18, cost: { 凝胶: 8, 冰核: 2 }, desc: '脱战回血+18/s' },
  { id: '雷霆徽章', slot: 'acc', ic: '⚡', storm: .25, resist: .5, cost: { 金: 4, 魔晶: 2 }, desc: '雷暴伤害+25% · 雷击减伤50%' },
  { id: '冰抗披风', slot: 'acc', ic: '🧣', cold: 1, def: 20, cost: { 霜晶: 6, 兽皮: 4 }, desc: '免疫暴雪减速 · 防+20' },
  { id: '幸运币', slot: 'acc', ic: '🪙', luck: .15, cost: { 金: 6, 银: 4 }, desc: '掉落率+15%' },
  // ---- 饰品：职业向（近战 / 远程 / 法术 / 召唤）----
  { id: '巨力护手', slot: 'acc', ic: '🥊', melee: .18, cost: { 铁: 8, 凝胶: 6 }, desc: '近战伤害+18%' },
  { id: '猎手披风', slot: 'acc', ic: '🧥', ranged: .18, spd: .3, cost: { 兽皮: 8, 银: 3 }, desc: '远程伤害+18% · 移速+0.3' },
  { id: '法力水晶', slot: 'acc', ic: '🔷', mana: 60, manaRegen: 2, cost: { 魔晶: 3, 银: 4 }, desc: '法力上限+60 · 回蓝+2/s' },
  { id: '咒术法典', slot: 'acc', ic: '📕', magic: .15, mana: 30, cost: { 魔晶: 3, 腐化组织: 3 }, desc: '法术伤害+15% · 法力+30' },
  { id: '冥想念珠', slot: 'acc', ic: '📿', manaRegen: 3, mana: 40, cost: { 冰核: 2, 魔晶: 2 }, desc: '回蓝+3/s · 法力+40' },
  { id: '灵能护符', slot: 'acc', ic: '🔯', magic: .1, mana: 50, manaRegen: 1, cost: { 霜晶: 4, 魔晶: 2 }, desc: '法术伤害+10% · 法力+50 · 回蓝+1/s' },
  { id: '唤灵铃', slot: 'acc', ic: '🔔', summon: .2, minions: 1, cost: { 腐化组织: 3, 银: 5 }, desc: '召唤灵体×1 · 召唤伤害+20%' },
  { id: '巫毒图腾', slot: 'acc', ic: '🪶', summon: .15, minions: 1, cost: { 兽皮: 6, 腐化组织: 3 }, desc: '召唤灵体×1 · 召唤伤害+15%' },
  { id: '兽群号角', slot: 'acc', ic: '📯', summon: .25, minions: 1, hp: 60, cost: { 兽皮: 8, 冰核: 2 }, desc: '召唤灵体×1 · 召唤伤害+25% · 生命+60' },

  // ---- 困难模式（击败血肉之墙后解锁）----
  { id: '狱炎剑', slot: 'weapon', kind: 'sword', ic: '🗡', atk: 220, mult: 1.6, range: 3.8, kb: 8, cost: { 狱炎矿: 10, 魔晶: 6 }, desc: '攻+220 · 近战倍率1.6 · 火刃', hardOnly: 1 },
  { id: '狱炎弓', slot: 'weapon', kind: 'bow', ic: '🏹', atk: 160, mult: 1.5, kb: 4, cost: { 狱炎矿: 8, 银: 8 }, desc: '攻+160 · 远程倍率1.5 · 爆裂箭', hardOnly: 1 },
  { id: '狱焰法杖', slot: 'weapon', kind: 'staff', ic: '🔥', atk: 170, mult: 1.6, kb: 2.4, manaCost: 26, cost: { 狱炎矿: 8, 血晶: 4 }, desc: '攻+170 · 法术倍率1.6 · 每发耗蓝26', hardOnly: 1 },
  { id: '血晶法杖', slot: 'weapon', kind: 'staff', ic: '🩸', atk: 130, mult: 1.45, kb: 2, manaCost: 16, cost: { 血晶: 8, 魔晶: 4 }, desc: '攻+130 · 法术倍率1.45 · 每发耗蓝16', hardOnly: 1 },
  { id: '狱炎甲', slot: 'armor', ic: '🛡', def: 210, hp: 420, cost: { 狱炎矿: 12 }, desc: '防+210 · 生命+420', hardOnly: 1 },
  { id: '狱炎盔', slot: 'head', ic: '⛑', def: 130, hp: 280, cost: { 狱炎矿: 8 }, desc: '防+130 · 生命+280', hardOnly: 1 },
  { id: '狱炎裤', slot: 'pants', ic: '👖', def: 155, hp: 340, cost: { 狱炎矿: 9 }, desc: '防+155 · 生命+340', hardOnly: 1 },
  { id: '狱炎靴', slot: 'boots', ic: '👢', def: 85, spd: 1.8, cost: { 狱炎矿: 7 }, desc: '防+85 · 移速+1.8', hardOnly: 1 },
  { id: '狱炎之心', slot: 'acc', ic: '❤', dmg: .12, hp: 220, cost: { 狱炎矿: 6, 血晶: 3 }, desc: '所有伤害+12% · 生命+220', hardOnly: 1 },
  { id: '血晶护符', slot: 'acc', ic: '📿', summon: .3, mana: 80, manaRegen: 2, cost: { 血晶: 5, 魔晶: 3 }, desc: '召唤伤害+30% · 法力+80 · 回蓝+2/s', hardOnly: 1 }
]
export const EQUIP_BY_ID = Object.fromEntries(EQUIP.map(e => [e.id, e]))

// ---- 套装：只统计 头/甲/裤/鞋 四件，按件数解锁档位（2/3/4 件，逐档累计）----
// add 里的 key 与装备词条同一套（def/hp/spd/… + melee/ranged/magic/summon/mana/manaRegen/minions）
export const SETS = [
  {
    id: 'copper', name: '铜卫', col: '#c96f3a', role: '近战·入门',
    pieces: ['铜甲', '铜盔', '铜裤', '铜靴'],
    tiers: [
      { n: 2, desc: '生命+80', add: { hp: 80 } },
      { n: 3, desc: '近战伤害+12%', add: { melee: .12 } },
      { n: 4, desc: '防御+20', add: { def: 20 } }
    ]
  },
  {
    id: 'hide', name: '猎手', col: '#b08a5a', role: '远程·轻装',
    pieces: ['皮甲', '皮裤', '皮盔', '皮靴'],
    tiers: [
      { n: 2, desc: '移速+0.4', add: { spd: .4 } },
      { n: 3, desc: '远程伤害+15%', add: { ranged: .15 } },
      { n: 4, desc: '远程伤害+10% · 掉落+15%', add: { ranged: .1, luck: .15 } }
    ]
  },
  {
    id: 'iron', name: '铁卫', col: '#c8c8d4', role: '近战·均衡',
    pieces: ['铁甲', '铁盔', '铁裤', '铁靴'],
    tiers: [
      { n: 2, desc: '防御+20', add: { def: 20 } },
      { n: 3, desc: '近战伤害+20%', add: { melee: .2 } },
      { n: 4, desc: '近战伤害+15% · 生命+80', add: { melee: .15, hp: 80 } }
    ]
  },
  {
    id: 'silver', name: '银誓', col: '#d8dce8', role: '召唤·续航',
    pieces: ['银甲', '银盔', '银裤', '银靴'],
    tiers: [
      { n: 2, desc: '生命+120', add: { hp: 120 } },
      { n: 3, desc: '召唤伤害+20%', add: { summon: .2 } },
      { n: 4, desc: '召唤灵体+1 · 召唤伤害+15%', add: { minions: 1, summon: .15 } }
    ]
  },
  {
    id: 'crystal', name: '魔晶', col: '#a06ae8', role: '法术·爆发',
    pieces: ['魔晶甲', '魔晶盔', '魔晶裤', '魔晶靴'],
    tiers: [
      { n: 2, desc: '法力上限+60', add: { mana: 60 } },
      { n: 3, desc: '法术伤害+25%', add: { magic: .25 } },
      { n: 4, desc: '法术伤害+20% · 回蓝+2/s', add: { magic: .2, manaRegen: 2 } }
    ]
  },
  {
    id: 'meteor', name: '陨铁', col: '#e8a06a', role: '近战·坦克',
    pieces: ['陨铁甲', '陨铁盔', '陨铁裤', '陨铁靴'],
    tiers: [
      { n: 2, desc: '防御+40', add: { def: 40 } },
      { n: 3, desc: '生命+250', add: { hp: 250 } },
      { n: 4, desc: '近战伤害+30% · 减伤8%', add: { melee: .3, guard: .08 } }
    ]
  },
  {
    id: 'hell', name: '狱炎', col: '#ff7a3a', role: '近战·终局',
    pieces: ['狱炎甲', '狱炎盔', '狱炎裤', '狱炎靴'],
    tiers: [
      { n: 2, desc: '防御+60', add: { def: 60 } },
      { n: 3, desc: '近战伤害+20% · 生命+300', add: { melee: .2, hp: 300 } },
      { n: 4, desc: '近战伤害+25% · 反伤15%', add: { melee: .25, thorns: .15 } }
    ]
  }
]
export const SET_BY_ID = Object.fromEntries(SETS.map(s => [s.id, s]))

export const RECIPES = [
  { id: 'torch', name: '火把', ic: '🔥', cat: '消耗', cost: { 木: 1, 凝胶: 1 }, give: { 火把: 3 }, repeat: 1, desc: '×3 · 照亮洞穴' },
  { id: 'potion', name: '治疗药水', ic: '🧪', cat: '消耗', cost: { 凝胶: 4 }, give: { 药水: 1 }, repeat: 1, desc: '回复 400 生命' },
  { id: 'pick2', name: '铜镐', ic: '⛏', cat: '工具', cost: { 铜: 6 }, pickTier: 2, desc: '挖 铁/银/霜晶/腐化矿' },
  { id: 'pick3', name: '铁镐', ic: '⛏', cat: '工具', cost: { 铁: 8 }, pickTier: 3, desc: '挖 金/魔晶' },
  { id: 'pick4', name: '魔晶镐', ic: '⛏', cat: '工具', cost: { 魔晶: 6, 金: 3 }, pickTier: 4, desc: '挖 陨铁/狱炎矿/血晶' },
  { id: 'rod', name: '引雷针', ic: '🗼', cat: '工具', cost: { 金: 6, 魔晶: 4 }, give: { 引雷针: 1 }, repeat: 1, desc: '雷暴天召唤 Boss' },
  // 终局召唤物：击败雷暴之眼（stage>=4）解锁；只能在地底深处使用
  { id: 'voodoo', name: '血腥娃娃', ic: '🪆', cat: '消耗', cost: { 腐化组织: 6, 金: 4, 魔晶: 4 }, give: { 血腥娃娃: 1 }, repeat: 1, gate: 4, desc: '地底深处(y>140)使用 · 唤醒血肉之墙' },
  // 装备类可重复打造（品质 + 随机词条每件不同，用材料刷装）
  ...EQUIP.map(e => ({ id: e.id, name: e.id, ic: e.ic, cat: e.slot === 'weapon' ? '武器' : (['armor', 'head', 'pants', 'boots'].includes(e.slot) ? '护甲' : '饰品'), cost: e.cost, give: { [e.id]: 1 }, repeat: 1, desc: e.desc, hard: e.hardOnly, set: (SETS.find(s => s.pieces.includes(e.id)) || {}).name }))
]

export const MOBS = {
  slime: { name: '绿史莱姆', hp: 200, atk: 100, def: 20, spd: 2.4, ai: 'hop', poise: 60, w: .9, h: .7, col: '#5ad46a', drop: ['凝胶', 1, 2] },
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
  { name: '雷暴之眼', hp: 15000, atk: 260, def: 100, col: '#e8d44a' },
  // 第 5 位：终局 Boss，击败后进入困难模式（世界重生矿、怪物强化）
  { name: '血肉之墙', hp: 26000, atk: 300, def: 140, col: '#c04a5a' }
]

// ---- 怪物等级 / 精英 / 掉落品质 / 主角经验 ----
// 大世界刷新概率：1级50% 2级30% 3级10% 4级8% 5级精英5%（按权重归一）
export const MOB_LV_WEIGHTS = [50, 30, 10, 8, 5]
export const MOB_LV_HP = [1, 1.45, 2.0, 2.7, 3.6]
export const MOB_LV_ATK = [1, 1.25, 1.55, 1.9, 2.3]
export const MOB_LV_POISE = [1, 1.3, 1.6, 2.0, 2.5]
export const ELITE_MUL = 1.25          // 5级精英在 L5 基础上再乘
export const WEAPON_DROP_CHANCE = [.03, .06, .12, .22, .65]  // 各等级怪掉武器概率，5级精英大概率
// 武器品质 1-5：攻击倍率 / 破韧加成 / 挥击范围加成（词条）
export const QUALITY = [
  { name: '普通', col: '#c8c8d4', atkMul: 1, poise: 0, range: 0 },
  { name: '精良', col: '#5ad46a', atkMul: 1.2, poise: 6, range: 0 },
  { name: '稀有', col: '#5ab4ff', atkMul: 1.45, poise: 12, range: .15 },
  { name: '史诗', col: '#b06ae8', atkMul: 1.75, poise: 20, range: .3 },
  { name: '传说', col: '#ffb02a', atkMul: 2.2, poise: 32, range: .5 }
]
// 各等级怪掉武器的基础池（等级越高底子越好）
export const WEAPON_POOL = [
  ['木剑', '木弓'],
  ['铜剑', '铁剑', '铁弓'],
  ['铁剑', '银剑', '魔晶弓'],
  ['银剑', '魔晶剑', '霜晶法杖', '魔晶法杖'],
  ['魔晶剑', '陨铁剑', '魔晶法杖']
]
export const xpNeed = lv => 30 + lv * 22
export const lvCap = stage => 20 + stage * 10   // Boss 进度瓶颈：一 Boss 前 20 级，二 30，三 40
export const xpOf = (lv, elite) => lv * 12 * (elite ? 3 : 1)

/** 生成带品质词条的装备 id（q=1 返回原 id）；武器/护甲/头/裤/鞋/饰品通用，动态注册 */
export const STAT_LABEL = { atk: '攻', def: '防', hp: '生命', spd: '移速', mine: '挖掘', magnet: '拾取', regen: '回血', light: '光照', storm: '雷伤', resist: '雷抗', luck: '掉落', dmg: '增伤', lifesteal: '吸血', thorns: '反伤', guard: '减伤', xp: '经验', gold: '金币', melee: '近战', ranged: '远程', magic: '法术', summon: '召唤', mana: '法力', manaRegen: '回蓝' }
const PCT_KEYS = ['mine', 'dmg', 'lifesteal', 'thorns', 'guard', 'xp', 'gold', 'luck', 'storm', 'resist', 'melee', 'ranged', 'magic', 'summon']
const NUM_KEYS = ['atk', 'def', 'hp', 'spd', 'magnet', 'regen', 'light', 'mana', 'manaRegen']

// ---- 随机词条池：品质 2 起，每级 +1 条（最多 4 条），全部真实参与 recalcStats ----
// pct=按百分比显示，dec=保留 1 位，其余取整
export const AFFIXES = [
  { key: 'atk', name: '攻击', lo: 6, hi: 16, int: 1 },
  { key: 'def', name: '防御', lo: 5, hi: 14, int: 1 },
  { key: 'hp', name: '生命', lo: 25, hi: 70, int: 1 },
  { key: 'spd', name: '移速', lo: .2, hi: .8, dec: 1 },
  { key: 'mine', name: '挖掘', lo: .06, hi: .2, pct: 1 },
  { key: 'magnet', name: '拾取', lo: .5, hi: 1.6, dec: 1 },
  { key: 'regen', name: '回血', lo: 4, hi: 14, int: 1 },
  { key: 'light', name: '光照', lo: 12, hi: 40, int: 1 },
  { key: 'dmg', name: '增伤', lo: .04, hi: .14, pct: 1 },
  { key: 'lifesteal', name: '吸血', lo: .03, hi: .09, pct: 1 },
  { key: 'thorns', name: '反伤', lo: .05, hi: .15, pct: 1 },
  { key: 'guard', name: '减伤', lo: .03, hi: .09, pct: 1 },
  { key: 'xp', name: '经验', lo: .08, hi: .22, pct: 1 },
  { key: 'gold', name: '金币', lo: .1, hi: .3, pct: 1 },
  { key: 'luck', name: '掉落', lo: .05, hi: .15, pct: 1 },
  { key: 'storm', name: '雷伤', lo: .1, hi: .3, pct: 1 },
  { key: 'resist', name: '雷抗', lo: .05, hi: .15, pct: 1 },
  { key: 'melee', name: '近战', lo: .05, hi: .16, pct: 1 },
  { key: 'ranged', name: '远程', lo: .05, hi: .16, pct: 1 },
  { key: 'magic', name: '法术', lo: .05, hi: .16, pct: 1 },
  { key: 'summon', name: '召唤', lo: .05, hi: .16, pct: 1 },
  { key: 'mana', name: '法力', lo: 15, hi: 40, int: 1 },
  { key: 'manaRegen', name: '回蓝', lo: .4, hi: 1.2, dec: 1 }
]
/** 词条强度系数：q=2 起 1 / 1.5 / 2.1 / 2.8 倍 */
const AFFIX_MUL = [0, 0, 1, 1.5, 2.1, 2.8]
function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
/** 由 id 里的 seed 复现同一套词条：读档 / 图标 / 提示框必须一致 */
function mulberry(a) {
  return function () {
    a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
/** id 形如 木剑@3~12345 → { base:'木剑', q:3, seed:12345 }；普通装备返回 null */
export function parseQId(id) {
  if (typeof id !== 'string') return null
  const at = id.indexOf('@'); if (at < 0) return null
  const [qs, ss] = id.slice(at + 1).split('~')
  const q = +qs
  if (!(q >= 2)) return null
  return { base: id.slice(0, at), q, seed: ss === undefined ? 0 : (+ss || 0) }
}
/**
 * 生成带品质 + 随机词条的装备 id（q=1 返回原 id）
 * seed 不给则新随一个并编码进 id，保证读档重放时词条不变
 */
export function equipQ(baseId, q, seed) {
  const base = EQUIP_BY_ID[baseId]
  if (!base || q <= 1) return baseId
  q = Math.min(5, Math.max(2, q | 0))
  const sd = (seed === undefined || seed === null) ? (Math.random() * 99999 | 0) : (seed | 0)
  const id = baseId + '@' + q + '~' + sd
  if (!EQUIP_BY_ID[id]) {
    const Q = QUALITY[q - 1], m = Q.atkMul
    const e = { ...base, id, q, col: Q.col }
    const parts = []
    for (const k of PCT_KEYS) {
      if (!base[k]) continue
      e[k] = +(base[k] * m).toFixed(2)
      parts.push(STAT_LABEL[k] + '+' + Math.round(e[k] * 100) + '%')
    }
    for (const k of NUM_KEYS) {
      if (!base[k]) continue
      e[k] = k === 'spd' || k === 'magnet' || k === 'manaRegen' ? +(base[k] * m).toFixed(1) : Math.round(base[k] * m)
      parts.push(STAT_LABEL[k] + '+' + e[k])
    }
    if (base.jumps) { e.jumps = base.jumps; parts.push('二段跳') }
    if (base.cold) parts.push('免疫暴雪减速')
    if (base.slot === 'weapon') {
      e.range = base.range ? +(base.range + Q.range).toFixed(2) : undefined
      e.poiseBonus = Q.poise
      if (Q.range && base.range) parts.push('范围+' + Q.range)
      if (Q.poise) parts.push('破韧+' + Q.poise)
    }
    // 随机词条：q-1 条，同一件不重复，数值随品质放大；武器不出生命词条（切武器会刷血量）
    const rnd = mulberry(hash32(baseId + ':' + q + ':' + sd))
    const pool = (base.slot === 'weapon' ? AFFIXES.filter(a => a.key !== 'hp') : AFFIXES).slice(), got = [], am = AFFIX_MUL[q]
    for (let i = 0; i < q - 1 && pool.length; i++) {
      const a = pool.splice((rnd() * pool.length) | 0, 1)[0]
      const raw = (a.lo + rnd() * (a.hi - a.lo)) * am
      const v = a.pct ? +raw.toFixed(2) : (a.dec ? +raw.toFixed(1) : Math.max(1, Math.round(raw)))
      e[a.key] = +((e[a.key] || 0) + v).toFixed(2)
      got.push(STAT_LABEL[a.key] + '+' + (a.pct ? Math.round(v * 100) + '%' : v))
    }
    e.affix = got
    e.baseDesc = parts.join(' · ') + ' · ' + Q.name + '×' + m
    e.desc = e.baseDesc + (got.length ? ' · ' + got.join(' · ') : '')
    EQUIP_BY_ID[id] = e
    ITEM_IC[id] = base.ic
    ITEM_COL[id] = Q.col
  }
  return id
}
/** 读档后按背包/快捷栏/装备里的 @id 恢复品质与词条注册（兼容旧的 base@q 无 seed 写法） */
export function registerSavedWeapons(p) {
  const eq = p.equip || {}
  const ids = [...Object.keys(p.inv || {}), ...(p.bar || []), eq.head, eq.armor, eq.pants, eq.boots, ...(eq.acc || [])]
  for (const id of ids) {
    const q = parseQId(id); if (!q) continue
    const nid = equipQ(q.base, q.q, q.seed)
    if (nid !== id && !EQUIP_BY_ID[id]) EQUIP_BY_ID[id] = EQUIP_BY_ID[nid]   // 旧存档 id 别名，词条一致
  }
}

// ---- 快捷栏：9 个自由格，放什么用什么（武器不占"装备栏"，都在快捷栏里）----
export const PICK_ID = '镐'
export const HOTBAR_SIZE = 9
export const PICK_NAMES = ['木镐', '铜镐', '铁镐', '魔晶镐']
export const DEFAULT_BAR = [PICK_ID, '火把', null, null, null, null, null, null, null]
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
  { id: 's_ring', name: '磁力戒指', ic: '💍', price: 140, give: { 磁力戒指: 1 }, desc: '拾取范围+1.6（饰品）' },
  { id: 's_feather', name: '轻羽靴', ic: '🪽', price: 180, give: { 轻羽靴: 1 }, desc: '二段跳 · 移速+0.3 · 防+5（鞋子）' },
  { id: 's_rage', name: '狂战项链', ic: '📿', price: 240, give: { 狂战项链: 1 }, desc: '所有伤害+20%（饰品）' },
  { id: 's_life', name: '嗜血指环', ic: '🩸', price: 300, give: { 嗜血指环: 1 }, desc: '命中回复伤害12%生命（饰品）' },
  { id: 's_guard', name: '守誓护符', ic: '🛡', price: 280, give: { 守誓护符: 1 }, desc: '受伤-18% · 生命+80（饰品）' },
  { id: 's_xp', name: '学者吊坠', ic: '📘', price: 200, give: { 学者吊坠: 1 }, desc: '经验+35%（饰品）' },
  { id: 's_gold', name: '守财奴钱袋', ic: '💰', price: 220, give: { 守财奴钱袋: 1 }, desc: '金币+50%（饰品）' },
  { id: 's_ironpants', name: '铁裤', ic: '👖', price: 130, give: { 铁裤: 1 }, desc: '防+42 · 生命+80（凑铁卫套）' },
  { id: 's_ironboots', name: '铁靴', ic: '👢', price: 110, give: { 铁靴: 1 }, desc: '防+16 · 移速+0.6（凑铁卫套）' },
  { id: 's_mana', name: '法力水晶', ic: '🔷', price: 260, give: { 法力水晶: 1 }, desc: '法力+60 · 回蓝+2/s（饰品）' },
  { id: 's_bell', name: '唤灵铃', ic: '🔔', price: 320, give: { 唤灵铃: 1 }, desc: '召唤灵体×1 · 召唤伤害+20%（饰品）' }
]