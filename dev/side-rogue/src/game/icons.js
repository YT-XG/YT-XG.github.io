// 16×16 像素物品图标：程序化绘制，与游戏像素画风统一（替代跨平台渲染不一致的 emoji）
// DOM 用 iconUrl(dataURL)，世界掉落物用 iconCanvas 直接做 Phaser 纹理
import { ITEM_COL, EQUIP_BY_ID } from './constants.js'

const cache = new Map()
function draw(rows, pal) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16
  const g = c.getContext('2d')
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1) } } })
  return c
}
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f)), g = Math.min(255, Math.round(((n >> 8) & 255) * f)), b = Math.min(255, Math.round((n & 255) * f))
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')
}

const SWORD = [
  '..............W.',
  '.............WS.',
  '............WSS.',
  '...........WSS..',
  '..........WSS...',
  '.........WSS....',
  '........WSS.....',
  '.......WSS......',
  '......WSS.......',
  '.G...WSS........',
  '.GG.WSS.........',
  '..GGSS..........',
  '...GG...........',
  '..H.GG..........',
  '.HH.............',
  'HH..............'
]
const BOW = [
  '...BB...........',
  '..B..B..........',
  '.B.s..B.........',
  '.B.s..B.........',
  'B..s..B.........',
  'B..s..B.........',
  'B..sSSSSSSSSSA..',
  'B..s..B......AA.',
  'B..s..B.........',
  'B..s..B.........',
  '.B.s..B.........',
  '.B.s..B.........',
  '..B..B..........',
  '...BB...........'
]
const STAFF = [
  '......OO........',
  '.....OWWO.......',
  '.....OWWO.......',
  '......OO........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '......HHH.......'
]
const PICK = [
  '....MMMMMM......',
  '...MM....MM.....',
  '..MM......MM....',
  '.MM........MM...',
  '.MM...H....MM...',
  '......H.........',
  '......H.........',
  '.....H..........',
  '.....H..........',
  '....H...........',
  '....H...........',
  '...H............',
  '...H............'
]
const HELMET = [
  '....MMMMMM......',
  '...MMMMMMMM.....',
  '..MMMMMMMMMM....',
  '..MMMMMMMMMM....',
  '..MMWWWWWWMM....',
  '..MMW....WMM....',
  '..MMMMMMMMMM....',
  '..MMM....MMM....',
  '..MMM....MMM....'
]
const CHEST = [
  '.MM........MM...',
  '.MMM......MMM...',
  '.MMMMMMMMMMMM...',
  '.MMMMMMMMMMMM...',
  '..MMMMMMMMMM....',
  '..MMMWWWWMMM....',
  '..MMMMMMMMMM....',
  '..MMMMMMMMMM....',
  '..MMMMMMMMMM....',
  '...MMMMMMMM.....'
]
const PANTS = [
  '..MMMMMMMMMM....',
  '..MMMMMMMMMM....',
  '..MMMM..MMMM....',
  '..MMMM..MMMM....',
  '..MMMM..MMMM....',
  '..MMMM..MMMM....',
  '..MMMM..MMMM....',
  '..MMMM..MMMM....',
  '..WWWW..WWWW....'
]
const BOOTS = [
  '..MMM...........',
  '..MMM...........',
  '..MMM...........',
  '..MMM...........',
  '..MMMM..........',
  '..MMMMMM........',
  '..MMMMMMMM......',
  '..MMMMMMMMMM....',
  '..WWWWWWWWWW....'
]
const RING = [
  '.....OO.........',
  '....OWWO........',
  '.....OO.........',
  '....G..G........',
  '...G....G.......',
  '...G....G.......',
  '...G....G.......',
  '....G..G........',
  '.....GG.........'
]
const AMULET = [
  '.G..........G...',
  '..G........G....',
  '...G......G.....',
  '....G....G......',
  '.....G..G.......',
  '......GG........',
  '.....OOOO.......',
  '.....OWWO.......',
  '.....OOOO.......',
  '......OO........'
]
const BADGE = [
  '......WWW.......',
  '.....WW.........',
  '....WW..........',
  '...WWWWW........',
  '......WW........',
  '.....WW.........',
  '....WW..........',
  '...WW...........',
  '..W.............'
]
const CLOAK = [
  '....MMMMMM......',
  '...MMMMMMMM.....',
  '..MMMMMMMMMM....',
  '..MMMMMMMMMM....',
  '.MMMMMMMMMMMM...',
  '.MMMMMMMMMMMM...',
  '.MMMMMMMMMMMM...',
  'MMMMMMMMMMMMMM..',
  'MMMMMMMMMMMMMM..',
  '.MM........MM...'
]
const COIN = [
  '....GGGG........',
  '...GGGGGG.......',
  '..GGWWGGGG......',
  '..GWGGGGGG......',
  '..GGGGGGGG......',
  '..GGGGGGGG......',
  '..GGGGGGGG......',
  '...GGGGGG.......',
  '....GGGG........'
]
const WINGBOOT = [
  '................',
  '..........WW....',
  '.........WMMW...',
  '........WMMMMW..',
  '.........WMMW...',
  '..........WW....',
  '.........MMMM...',
  '.........MMMM...',
  '.........MMMM...',
  '.........MMMM...',
  '........MMMMM...',
  '.......MMMMMM...',
  '.......MMMMMM...',
  '......DDDDDDDD..',
  '................',
  '................'
]
const GOGGLE = [
  '................',
  '....WWWWWWWW....',
  '...WGGGGGGGGW...',
  '..WGLLLLGGLLGW..',
  '..WGLLLLGGLLGW..',
  '..WGLLLLGGLLGW..',
  '...WGGGGGGGGW...',
  '....WWWGGWWW....',
  '.......GG.......',
  '.......GG.......',
  '......WGGW......',
  '.....WGGGGW.....',
  '................',
  '................',
  '................',
  '................'
]
const GLOVE = [
  '................',
  '.....MM..MM.....',
  '....MMMM.MMM....',
  '....MMMM.MMMM...',
  '....MMMMMMMMM...',
  '...MMMMMMMMMM...',
  '...MMMMMMMMMM...',
  '...MMMMMMMMMM...',
  '...MMMMMMMMMM...',
  '...MMMMMMMMMM...',
  '....DDDDDDDD....',
  '................',
  '................',
  '................',
  '................',
  '................'
]
const CLOVER = [
  '................',
  '.....GG.GG......',
  '....GGGGGGG.....',
  '...GGGGGGGGG....',
  '...GGDGGGDGG....',
  '....GGGGGGG.....',
  '.....GGGGG......',
  '......GGG.......',
  '.....GGGG.......',
  '....GGGGGG......',
  '...GGGGGGGG.....',
  '...GGDGGGDG.....',
  '....GGGGGG......',
  '.....GG.GG......',
  '................',
  '................'
]
const EYE = [
  '................',
  '.....WWWWWW.....',
  '...WWLLLLLLWW...',
  '..WLLLLLLLLLLW..',
  '.WLLLLIIILLLLLW.',
  '.WLLIIIIIIIILLW.',
  '.WLLIIIOOIIILLW.',
  '.WLLIIIOOIIILLW.',
  '.WLLIIIIIIIILLW.',
  '.WLLLLIIILLLLLW.',
  '..WLLLLLLLLLLW..',
  '...WWLLLLLLWW...',
  '.....WWWWWW.....',
  '................',
  '................',
  '................'
]
const TORCH = [
  '......FF........',
  '.....FFFF.......',
  '.....FWFF.......',
  '.....FFFF.......',
  '......FF........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '.......H........',
  '......HHH.......'
]
const POTION = [
  '......GG........',
  '......GG........',
  '.....G..G.......',
  '.....G..G.......',
  '....G....G......',
  '...G.LLLL.G.....',
  '...G.LLLL.G.....',
  '...G.LLLL.G.....',
  '...G.LLLL.G.....',
  '....G.LL.G......',
  '.....GGGG.......'
]
const ROD = [
  '.......W........',
  '.......W........',
  '....W..W..W.....',
  '.....W.W.W......',
  '.......W........',
  '.......W........',
  '.......W........',
  '.......W........',
  '......WWW.......',
  '.....WWWWW......',
  '....WWWWWWW.....'
]
const GEL = [
  '.....GGGG.......',
  '....GGGGGG......',
  '...GGWGGGGG.....',
  '..GGWGGGGGGG....',
  '..GGGGGGGGGG....',
  '..GGGGGGGGGG....',
  '...GGGGGGGG.....',
  '....GGGGGG......'
]
const HIDE = [
  '..BB......BB....',
  '..BBBBBBBBBB....',
  '..BBBBBBBBBB....',
  '...BBWBBBBB.....',
  '...BBBBBBBB.....',
  '...BBBBBBBB.....',
  '....BBBBBB......',
  '....BB..BB......'
]
const EGG = [
  '.....EEEE.......',
  '....EEEEEE......',
  '...EEWEEEEE.....',
  '...EEEEEEEE.....',
  '..EEEEEEEEEE....',
  '..EEEEEEEEEE....',
  '..EEEEEEEEEE....',
  '...EEEEEEEE.....',
  '....EEEEEE......'
]
const TISSUE = [
  '....PPPPPP......',
  '...PPPPPPPP.....',
  '..PPWPPPPPPP....',
  '..PPPDDPPPPP....',
  '..PPPPPPDDPP....',
  '..PPDDPPPPPP....',
  '...PPPPPPPP.....',
  '....PPPPPP......'
]
const GEM = [
  '.....CCCC.......',
  '....CWWCC.......',
  '...CWWCCCC......',
  '..CWCCCCCC......',
  '..CCCCCCCC......',
  '...CCCCCC.......',
  '....CCCC........',
  '.....CC.........'
]
const ORE = [
  '....RRRR........',
  '...RRRRRR.......',
  '..RRRCRRRR......',
  '..RRCCRRCR......',
  '..RRRCRRRR......',
  '..RRRRRCRR......',
  '...RRRRRR.......',
  '....RRRR........'
]
const BLOCK = [
  'TTTTTTTTTTTTTT..',
  'TTTTTTTTTTTTTT..',
  'CCCCCCCCCCCCCC..',
  'CCDCCCCCCCCDCC..',
  'CCCCCCCCCCCCCC..',
  'CCCCDCCCCCCCCC..',
  'CCCCCCCCCDCCCC..',
  'CCDCCCCCCCCCCC..',
  'CCCCCCCCCCCCCC..',
  'CCCCCCCCCCCCCC..'
]
const CRATE = [  '.WWWWWWWWWWWW...',
  '.W..........W...',
  '.W.W......W.W...',
  '.W..W....W..W...',
  '.W...W..W...W...',
  '.W....WW....W...',
  '.W....WW....W...',
  '.W...W..W...W...',
  '.W..W....W..W...',
  '.W.W......W.W...',
  '.W..........W...',
  '.WWWWWWWWWWWW...'
]
// ---- 每把武器独立贴图：刃宽 / 护手 / 柄长 / 弓形 / 杖头都不同 ----
const WEAPON_ART = {
  木剑: { t: 'sword', len: 5, w: 2, bl: '#a8763a', hi: '#dcb884', gd: 0, gc: '#8a7a5a', hl: 4, hc: '#4a2f18' },
  铜剑: { t: 'sword', len: 7, w: 2, bl: '#c96f3a', hi: '#f0a878', gd: 2, gc: '#8a5a2a', hl: 3, hc: '#3a2416' },
  铁剑: { t: 'sword', len: 8, w: 2, bl: '#c8c8d4', hi: '#f6f6ff', gd: 3, gc: '#8a7a5a', hl: 4, hc: '#3a2f22' },
  银剑: { t: 'sword', len: 9, w: 1, bl: '#d8dce8', hi: '#ffffff', gd: 0, gc: '#c8b070', hl: 5, hc: '#3a4a6a', guardRing: 1 },
  魔晶剑: { t: 'sword', len: 8, w: 3, bl: '#a06ae8', hi: '#e4c6ff', gd: 3, gc: '#5a3a8a', hl: 3, hc: '#2f2148', glow: '#f2dcff' },
  陨铁剑: { t: 'sword', len: 7, w: 3, bl: '#e8a06a', hi: '#ffd8a0', gd: 4, gc: '#3a3a44', hl: 2, hc: '#22222a', serr: 1 },
  木弓: { t: 'bow', arm: '#a8763a', arm2: '#7a5028', str: '#efe8d8', style: 'simple' },
  铁弓: { t: 'bow', arm: '#c8c8d4', arm2: '#8a8a96', str: '#ffffff', style: 'recurve' },
  魔晶弓: { t: 'bow', arm: '#a06ae8', arm2: '#6a3aa8', str: '#f0d8ff', style: 'crystal' },
  霜晶法杖: { t: 'staff', rod: '#8a6238', rod2: '#5a3a22', gem: '#8fd4f0', style: 'ice' },
  魔晶法杖: { t: 'staff', rod: '#6b4a2a', rod2: '#3a2a1a', gem: '#a06ae8', style: 'arcane' }
}
function drawWeapon(o) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16
  const g = c.getContext('2d')
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w || 1, h || 1) }
  if (o.t === 'sword') {
    const bw = o.w, len = o.len || 8, y0 = 2 + (8 - len)
    for (let i = 0; i < len; i++) {
      const x = 13 - i, y = y0 + i
      for (let k = 0; k < bw; k++) P(x + k, y, 1, 1, k === 0 ? o.hi : (k === bw - 1 ? shade(o.bl, .72) : o.bl))
    }
    const bx = 13 - (len - 1), by = y0 + (len - 1)
    P(bx + 1, by - 1, 1, 1, o.hi)                           // 剑尖
    if (o.serr) for (let i = 0; i < 3; i++) P(bx - 1 + i * 2, by - 2 - i * 2, 1, 1, o.hi) // 锯齿背
    if (o.glow) { P(bx - 1, by - 1, 1, 1, o.glow); P(bx - 3, by - 3, 1, 1, o.glow); P(bx - 5, by - 4, 1, 1, o.glow) }
    if (o.gd) for (let k = 0; k < o.gd; k++) { P(bx - k, by + 1 + k, 1, 1, o.gc); P(bx + 1 + k, by - k, 1, 1, o.gc) }
    if (o.guardRing) { P(bx - 1, by, 3, 3, o.gc); P(bx, by + 1, 1, 1, o.hi) }
    for (let k = 0; k < o.hl; k++) P(bx - 1 - k, by + 2 + k, 2, 1, k === o.hl - 1 ? o.hc : shade(o.hc, 1.5))
    P(bx - 1 - o.hl, by + 2 + o.hl, 2, 1, o.gc)             // 柄头
  } else if (o.t === 'bow') {
    for (let a = -Math.PI / 2; a <= Math.PI / 2; a += .05) {
      const x = Math.round(10 - Math.cos(a) * 6.2), y = Math.round(8 + Math.sin(a) * 6.2)
      P(x, y, 1, 1, o.arm)
      if (o.style !== 'simple') P(x + 1, y, 1, 1, o.arm2)
    }
    if (o.style === 'recurve') { P(3, 1, 2, 1, o.arm); P(3, 14, 2, 1, o.arm); P(2, 2, 1, 1, o.arm2); P(2, 13, 1, 1, o.arm2) }
    for (let y = 2; y <= 13; y++) P(4, y, 1, 1, o.str)
    if (o.style === 'simple') { P(5, 7, 9, 1, '#8a6a3a'); P(13, 6, 1, 3, '#d8d0c0') }
    if (o.style === 'crystal') { P(9, 7, 2, 2, '#d8b0ff'); P(9, 7, 1, 1, '#ffffff') }
  } else {
    for (let y = 5; y < 15; y++) P(7, y, 2, 1, y % 4 === 0 ? o.rod2 : o.rod)
    if (o.style === 'ice') {
      const pts = [[7, 1], [6, 2], [7, 2], [8, 2], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [6, 4], [7, 4], [8, 4], [7, 5]]
      for (const [x, y] of pts) P(x, y, 1, 1, (x === 7 && (y === 2 || y === 3)) ? '#eafaff' : o.gem)
    } else {
      P(4, 4, 1, 3, o.rod); P(11, 4, 1, 3, o.rod); P(4, 3, 8, 1, o.rod)
      P(6, 2, 4, 4, o.gem); P(7, 3, 2, 2, '#e0b0ff'); P(8, 3, 1, 1, '#ffffff')
    }
  }
  return c
}

const WEAPON_COL = { 木剑: '#b08a5a', 铜剑: '#c96f3a', 铁剑: '#c8c8d4', 银剑: '#d8dce8', 魔晶剑: '#a06ae8', 陨铁剑: '#e8a06a', 木弓: '#8a6238', 铁弓: '#c8c8d4', 魔晶弓: '#a06ae8', 霜晶法杖: '#8fd4f0', 魔晶法杖: '#a06ae8' }
const ACC_ICON = {
  磁力戒指: RING, 再生护符: AMULET, 雷霆徽章: BADGE, 冰抗披风: CLOAK, 幸运币: COIN,
  狂战项链: AMULET, 嗜血指环: RING, 荆棘护腕: BADGE, 守誓护符: AMULET, 猎人之眼: EYE,
  疾行腰带: CLOAK, 幸运四叶草: CLOVER, 学者吊坠: AMULET, 守财奴钱袋: COIN, 矿工手套: GLOVE,
  磁力核心: RING, 夜视护目镜: GOGGLE, 雷神之戒: RING, 冰霜之心: GEM, 回复之泉: AMULET
}
const MAT_ICON = { 凝胶: GEL, 兽皮: HIDE, 虫壳: EGG, 腐化组织: TISSUE, 火把: TORCH, 药水: POTION, 引雷针: ROD }
const GEM_IDS = ['魔晶', '霜晶', '冰核', '腐化矿', '陨铁']

export function iconCanvas(id) {
  const base = String(id || '').split('@')[0]
  if (cache.has(base)) return cache.get(base)
  const col = ITEM_COL[base] || '#c8c8d4'
  const e = EQUIP_BY_ID[base]
  let c
  if (base === '镐') c = draw(PICK, { M: '#c8c8d4', H: '#8a6238' })
  else if (e && e.slot === 'weapon') {
    const art = WEAPON_ART[base]
    if (art) c = drawWeapon(art)
    else {
      const wc = WEAPON_COL[base] || col
      if (e.kind === 'sword') c = draw(SWORD, { S: wc, W: shade(wc, 1.45), G: '#e8c04a', H: '#6b4a2a' })
      else if (e.kind === 'bow') c = draw(BOW, { B: wc, s: '#e8e4d8', S: '#d8c8a0', A: '#c8c8d4' })
      else c = draw(STAFF, { O: wc, W: shade(wc, 1.5), H: '#8a6238' })
    }
  }
  else if (e && e.slot === 'head') c = draw(HELMET, { M: col, W: '#1a2230' })
  else if (e && e.slot === 'armor') c = draw(CHEST, { M: col, W: shade(col, 1.4) })
  else if (e && e.slot === 'pants') c = draw(PANTS, { M: col, W: shade(col, .6) })
  else if (base === '轻羽靴') c = draw(WINGBOOT, { M: '#8fd4f0', W: '#eaf6ff', D: '#4a5a6a' })
  else if (e && e.slot === 'boots') c = draw(BOOTS, { M: col, W: shade(col, .6) })
  else if (e && ACC_ICON[base] === GEM) c = draw(GEM, { C: col, W: shade(col, 1.5) })
  else if (e && ACC_ICON[base] === GOGGLE) c = draw(GOGGLE, { G: col, W: '#e8e8f0', L: shade(col, 1.6) })
  else if (e && ACC_ICON[base] === GLOVE) c = draw(GLOVE, { M: col, D: shade(col, .6) })
  else if (e && ACC_ICON[base] === CLOVER) c = draw(CLOVER, { G: col, D: shade(col, .6) })
  else if (e && ACC_ICON[base] === EYE) c = draw(EYE, { W: '#f0f0f0', L: shade(col, 1.3), I: shade(col, .55), O: '#ffd23a' })
  else if (e && ACC_ICON[base]) c = draw(ACC_ICON[base], { G: '#e8c04a', O: col, W: shade(col, 1.5), M: col })
  else if (MAT_ICON[base]) c = draw(MAT_ICON[base], { G: base === '火把' ? '#8a6238' : (base === '药水' ? '#c8d2e4' : col), F: '#ff9a3a', W: '#ffe9a0', H: '#8a6238', L: '#e85d8a', B: col, E: col, P: col, D: shade(col, .6) })
  else if (GEM_IDS.includes(base)) c = draw(GEM, { C: col, W: shade(col, 1.5) })
  else if (['铜', '铁', '银', '金'].includes(base)) c = draw(ORE, { R: '#6d6d78', C: col })
  else if (['土', '石', '沙', '雪', '木'].includes(base)) c = draw(BLOCK, { T: shade(col, 1.3), C: col, D: shade(col, .7) })
  else c = draw(CRATE, { W: '#b08a5a' })
  cache.set(base, c)
  return c
}
const urls = new Map()
export function iconUrl(id) {
  const base = String(id || '').split('@')[0]
  if (!urls.has(base)) urls.set(base, iconCanvas(base).toDataURL())
  return urls.get(base)
}
/** 合成卡图标：产物优先，镐配方用镐 */
export function recipeIcon(r) { return iconUrl(r.give ? Object.keys(r.give)[0] : (r.pickTier ? '镐' : r.id)) }