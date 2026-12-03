import { T, TILES, GRASS, DIRT, STONE, SAND, SNOW, ICE, COPPER, IRON, GOLD, CRYSTAL, SILVER, FROST, CORRUPT_ORE, METEOR, CORRUPT, WOOD, LEAF, CACTUS, BONE, THORN, TORCH, LAVA, EGG, HEART, ALTAR, ROD, CHEST, AIR, HELL_ORE, BLOOD_SHARD, BIOME_ORDER, biomeAt } from './constants.js'
import { getT } from './world.js'

const TERRAIN = [GRASS, DIRT, STONE, SAND, SNOW, ICE, COPPER, IRON, GOLD, CRYSTAL, CORRUPT, SILVER, FROST, CORRUPT_ORE, METEOR, HELL_ORE, BLOOD_SHARD]
const TERRAIN_IDX = {}
TERRAIN.forEach((id, i) => TERRAIN_IDX[id] = i)
const BASE = TERRAIN.length * 2
const F_WOOD = BASE, F_LEAF = BASE + 2, F_CACTUS = BASE + 7, F_BONE = BASE + 8, F_THORN = BASE + 9, F_TORCH = BASE + 10, F_LAVA = BASE + 11, F_EGG = BASE + 12, F_HEART = BASE + 13, F_ALTAR = BASE + 14, F_ROD = BASE + 15, F_CHEST = BASE + 16
const NFRAMES = BASE + 17

export function frameFor(id, x, y) {
  if (id in TERRAIN_IDX) return TERRAIN_IDX[id] * 2 + (getT(x, y - 1) === AIR ? 1 : 0)
  if (id === WOOD) return F_WOOD + (biomeAt(x).name === '腐化' ? 1 : 0)
  if (id === LEAF) return F_LEAF + BIOME_ORDER.indexOf(biomeAt(x).name)
  if (id === CACTUS) return F_CACTUS
  if (id === BONE) return F_BONE
  if (id === THORN) return F_THORN
  if (id === TORCH) return F_TORCH
  if (id === LAVA) return F_LAVA
  if (id === EGG) return F_EGG
  if (id === HEART) return F_HEART
  if (id === ALTAR) return F_ALTAR
  if (id === ROD) return F_ROD
  if (id === CHEST) return F_CHEST
  return 0
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16)
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0
  return `rgb(${r},${g},${b})`
}
export function buildTextures(scene) {
  const cv = document.createElement('canvas'); cv.width = NFRAMES * T; cv.height = T
  const c = cv.getContext('2d')
  const px = (fi, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(fi * T + x, y, w, h) }
  TERRAIN.forEach((id, i) => {
    const base = TILES[id].col
    for (let v = 0; v < 2; v++) {
      const fi = i * 2 + v
      const col = base
      px(fi, 0, 0, T, T, col)
      // 噪点
      for (let k = 0; k < 6; k++) px(fi, (k * 5 + i) % 14, (k * 7 + i * 3) % 14, 2, 2, shade(col, .86))
      if (TILES[id].ore) {
        for (let k = 0; k < 4; k++) px(fi, 2 + (k * 4) % 12, 3 + (k * 5) % 11, 3, 3, TILES[id].ore)
      }
      if (v === 1) {
        px(fi, 0, 0, T, 2, shade(id === GRASS ? '#7cc262' : base, 1.25))
        if (id === GRASS) for (let k = 0; k < 4; k++) px(fi, k * 4 + 1, 2, 2, 2, '#6fae52')
      }
    }
  })
  // 木
  px(F_WOOD, 4, 0, 8, T, '#6b4a2e'); px(F_WOOD, 6, 0, 2, T, '#5a3d26')
  px(F_WOOD + 1, 4, 0, 8, T, '#4a3050'); px(F_WOOD + 1, 6, 0, 2, T, '#3a2440')
  // 叶（5 群系）
  const leafCols = ['#dceaf4', '#3f7a2e', '#2e6a24', '#5a8a3a', '#4a2a5a']
  leafCols.forEach((col, i) => { px(F_LEAF + i, 0, 0, 16, 16, col); px(F_LEAF + i, 2, 2, 5, 5, shade(col, 1.2)); px(F_LEAF + i, 9, 8, 5, 5, shade(col, .85)); px(F_LEAF + i, 10, 2, 4, 4, shade(col, 1.1)) })
  px(F_CACTUS, 5, 0, 6, T, '#3f7a34'); px(F_CACTUS, 2, 4, 3, 6, '#3f7a34'); px(F_CACTUS, 11, 6, 3, 6, '#3f7a34')
  px(F_BONE, 3, 6, 10, 4, '#d8d2c0'); px(F_BONE, 5, 2, 3, 8, '#d8d2c0'); px(F_BONE, 9, 3, 3, 7, '#cfc8b4')
  px(F_THORN, 2, 8, 12, 6, '#5a2a7a'); px(F_THORN, 4, 3, 3, 6, '#6a3a8a'); px(F_THORN, 9, 4, 3, 5, '#6a3a8a')
  px(F_TORCH, 7, 6, 2, 8, '#6b4a2e'); px(F_TORCH, 6, 2, 4, 5, '#ff9c3a'); px(F_TORCH, 7, 1, 2, 3, '#ffd27a')
  px(F_LAVA, 0, 0, T, T, '#e8763a'); px(F_LAVA, 0, 0, T, 3, '#f4a05a'); px(F_LAVA, 3, 6, 4, 3, '#c65a26'); px(F_LAVA, 10, 10, 4, 3, '#c65a26')
  px(F_EGG, 4, 4, 8, 10, '#d8c9a0'); px(F_EGG, 6, 6, 3, 4, '#a05a2a'); px(F_EGG, 5, 10, 5, 2, '#b8a880')
  px(F_HEART, 3, 4, 10, 8, '#8a2a5a'); px(F_HEART, 5, 2, 3, 4, '#a03a6a'); px(F_HEART, 9, 2, 3, 4, '#a03a6a'); px(F_HEART, 6, 12, 4, 3, '#6a1a4a')
  px(F_ALTAR, 2, 4, 12, 10, '#9fc8e8'); px(F_ALTAR, 4, 1, 8, 4, '#cfe4f4'); px(F_ALTAR, 6, 6, 4, 4, '#7fb2e5')
  px(F_ROD, 7, 2, 2, 12, '#cfd4dc'); px(F_ROD, 5, 1, 6, 3, '#ffd23a'); px(F_ROD, 6, 12, 4, 3, '#8a6a2a')
  px(F_CHEST, 2, 5, 12, 9, '#8a5a2a'); px(F_CHEST, 2, 4, 12, 3, '#a06a34'); px(F_CHEST, 7, 7, 2, 3, '#ffd23a')
  // 1px 外扩（防止非整数缩放下的瓦片接缝）
  const TS_M = 1, TS_S = 2
  const out = document.createElement('canvas')
  out.width = TS_M * 2 + NFRAMES * T + (NFRAMES - 1) * TS_S
  out.height = TS_M * 2 + T + TS_S
  const oc = out.getContext('2d')
  for (let i = 0; i < NFRAMES; i++) oc.drawImage(cv, i * T, 0, T, T, TS_M + i * (T + TS_S) - 1, 0, T + 2, T + 2)
  scene.textures.addSpriteSheet('tiles', out, { frameWidth: T, frameHeight: T, margin: TS_M, spacing: TS_S })

  // ---- 实体贴图 ----
  function ent(key, w, h, fn) {
    const e = document.createElement('canvas'); e.width = w; e.height = h
    fn(e.getContext('2d'), w, h)
    scene.textures.addCanvas(key, e)
  }
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h) }
  // 玩家 4 帧
  const plFrame = (c, leg) => {
    R(c, 5, 10, 6, 7, '#3f6fb5')
    R(c, 5, 20, 2, 4, '#2b2b3a'); R(c, 9, 20, 2, 4, '#2b2b3a')
    if (leg === 1) { R(c, 4, 20, 2, 4, '#2b2b3a'); R(c, 10, 20, 2, 4, '#2b2b3a') }
    if (leg === 2) { R(c, 6, 20, 2, 4, '#2b2b3a'); R(c, 8, 20, 2, 4, '#2b2b3a') }
    R(c, 4, 2, 8, 8, '#e8b98a'); R(c, 3, 1, 10, 4, '#6b4a2e'); R(c, 9, 5, 2, 2, '#222')
  }
  ent('pl_idle', 16, 26, c => plFrame(c, 0))
  ent('pl_w0', 16, 26, c => plFrame(c, 1))
  ent('pl_w1', 16, 26, c => plFrame(c, 2))
  ent('pl_jump', 16, 26, c => plFrame(c, 1))
  // 小怪
  ent('mob_slime', 16, 13, c => { R(c, 1, 3, 14, 10, '#2f7a42'); R(c, 2, 4, 12, 8, '#4ec06a'); R(c, 3, 1, 10, 4, '#6fd88a'); R(c, 4, 2, 6, 2, '#9ae8ae'); R(c, 4, 7, 2, 3, '#12321c'); R(c, 10, 7, 2, 3, '#12321c') })
  ent('mob_bat', 16, 10, c => { R(c, 6, 3, 4, 5, '#7a5aa0'); R(c, 1, 2, 5, 3, '#5a3a7a'); R(c, 10, 2, 5, 3, '#5a3a7a'); R(c, 7, 4, 1, 1, '#ff5a5a') })
  ent('mob_wolf', 22, 14, c => { R(c, 2, 4, 16, 7, '#8a8a92'); R(c, 16, 2, 6, 6, '#9a9aa2'); R(c, 3, 11, 2, 3, '#6a6a72'); R(c, 9, 11, 2, 3, '#6a6a72'); R(c, 14, 11, 2, 3, '#6a6a72'); R(c, 19, 4, 1, 1, '#ff5a5a') })
  ent('mob_vulture', 19, 13, c => { R(c, 6, 4, 7, 6, '#6b4a3a'); R(c, 1, 3, 5, 3, '#5a3a2a'); R(c, 13, 3, 5, 3, '#5a3a2a'); R(c, 12, 5, 3, 2, '#d8a03a') })
  ent('mob_sandworm', 19, 10, c => { R(c, 1, 3, 17, 6, '#c9a05a'); R(c, 3, 2, 4, 2, '#d8b06a'); R(c, 10, 2, 4, 2, '#d8b06a'); R(c, 15, 4, 2, 2, '#3a2a1a') })
  ent('mob_icebat', 16, 10, c => { R(c, 6, 3, 4, 5, '#8fd4f0'); R(c, 1, 2, 5, 3, '#6ab2d8'); R(c, 10, 2, 5, 3, '#6ab2d8'); R(c, 7, 4, 1, 1, '#fff') })
  ent('mob_snowgolem', 19, 26, c => { R(c, 4, 8, 11, 14, '#eef4fa'); R(c, 6, 2, 7, 7, '#f6fafd'); R(c, 7, 4, 2, 2, '#3a5a7a'); R(c, 11, 4, 2, 2, '#3a5a7a'); R(c, 1, 10, 3, 8, '#dceaf4'); R(c, 15, 10, 3, 8, '#dceaf4') })
  ent('mob_skeleton', 13, 24, c => { R(c, 3, 8, 7, 9, '#d8d2c0'); R(c, 4, 2, 6, 6, '#e8e2d0'); R(c, 5, 4, 2, 2, '#222'); R(c, 8, 4, 2, 2, '#222'); R(c, 4, 17, 2, 6, '#c8c2b0'); R(c, 8, 17, 2, 6, '#c8c2b0') })
  ent('mob_crawler', 19, 11, c => { R(c, 2, 3, 15, 7, '#7a3a9a'); R(c, 4, 1, 4, 3, '#9a4aba'); R(c, 11, 1, 4, 3, '#9a4aba'); R(c, 3, 9, 2, 2, '#5a2a7a'); R(c, 8, 9, 2, 2, '#5a2a7a'); R(c, 13, 9, 2, 2, '#5a2a7a') })
  ent('mob_lavaslime', 16, 13, c => { R(c, 1, 3, 14, 10, '#8a3a12'); R(c, 2, 4, 12, 8, '#e8763a'); R(c, 3, 1, 10, 4, '#f4a05a'); R(c, 4, 2, 6, 2, '#ffd07a'); R(c, 4, 7, 2, 3, '#5a1a0a'); R(c, 10, 7, 2, 3, '#5a1a0a') })
  // 商人 NPC（商店）
  ent('npc_shop', 18, 28, c => {
    R(c, 4, 1, 10, 3, '#8a6a2a')            // 帽檐
    R(c, 6, 0, 6, 2, '#a8842e')
    R(c, 5, 4, 8, 7, '#e8c8a0')             // 脸
    R(c, 7, 7, 1, 2, '#2a2a32'); R(c, 10, 7, 1, 2, '#2a2a32')
    R(c, 5, 9, 8, 2, '#c8a87a')             // 胡子
    R(c, 3, 11, 12, 11, '#6a4a9a')          // 长袍
    R(c, 4, 12, 10, 2, '#8a6ac2')           // 领口
    R(c, 2, 13, 2, 7, '#5a3a8a'); R(c, 14, 13, 2, 7, '#5a3a8a') // 袖
    R(c, 7, 14, 4, 6, '#ffd23a')            // 金色围裙
    R(c, 4, 22, 4, 6, '#3a2a4a'); R(c, 10, 22, 4, 6, '#3a2a4a') // 腿
    R(c, 3, 27, 5, 1, '#2a1a3a'); R(c, 10, 27, 5, 1, '#2a1a3a')
  })
  // Boss
  ent('boss0', 26, 26, c => { R(c, 3, 6, 20, 16, '#c9a05a'); R(c, 5, 3, 16, 6, '#d8b06a'); R(c, 7, 10, 4, 4, '#3a2a1a'); R(c, 15, 10, 4, 4, '#3a2a1a'); R(c, 9, 18, 8, 3, '#8a6a3a') })
  ent('boss1', 38, 48, c => { R(c, 8, 14, 22, 28, '#7fb2e5'); R(c, 12, 4, 14, 12, '#9fc8e8'); R(c, 15, 8, 3, 3, '#1a3a5a'); R(c, 21, 8, 3, 3, '#1a3a5a'); R(c, 2, 18, 6, 16, '#6aa2d5'); R(c, 30, 18, 6, 16, '#6aa2d5'); R(c, 12, 42, 6, 6, '#5a92c5'); R(c, 21, 42, 6, 6, '#5a92c5') })
  ent('boss2', 26, 26, c => { R(c, 3, 3, 20, 20, '#a03a7a'); R(c, 6, 6, 14, 14, '#c04a9a'); R(c, 10, 10, 6, 6, '#3a0a2a'); R(c, 11, 11, 2, 2, '#ffd76a') })
  ent('boss3', 42, 42, c => { R(c, 4, 4, 34, 34, '#2a3a5a'); R(c, 8, 8, 26, 26, '#3a4a6a'); R(c, 14, 14, 14, 14, '#ffd23a'); R(c, 18, 18, 6, 6, '#1a1a2a') })
  // Boss4 血肉之墙：5×11 格的巨型肉墙（80×176），穿墙横推
  ent('boss4', 80, 176, c => {
    R(c, 4, 0, 72, 176, '#8a2436')          // 主体暗红
    R(c, 11, 0, 58, 176, '#a82f44')
    R(c, 24, 0, 32, 176, '#c03a52')         // 中间高光带
    // 肌肉纤维竖纹
    for (const x of [8, 16, 24, 32, 40, 48, 56, 64, 71]) { R(c, x, 0, 1, 176, '#6a1a2a'); R(c, x + 2, 0, 1, 176, '#d04a60') }
    // 横向血管
    for (let i = 0; i < 13; i++) { const y = 5 + i * 13; R(c, 5, y, 70, 1, '#5a1424'); if (i % 3 === 0) R(c, 14, y + 1, 52, 1, '#b02a40') }
    // 眼（不同高度盯人）
    for (const [ex, ey] of [[16, 22], [54, 34], [34, 58], [20, 96], [58, 110], [40, 140], [26, 158]]) {
      R(c, ex, ey, 10, 8, '#f0e0c0'); R(c, ex + 3, ey + 2, 4, 4, '#2a0a12'); R(c, ex + 1, ey + 1, 2, 2, '#ffffff')
    }
    // 中段大裂口嘴 + 上下牙
    R(c, 10, 70, 60, 15, '#3a0610')
    for (let i = 0; i < 11; i++) { R(c, 12 + i * 5, 70, 3, 5, '#f0e8d8'); R(c, 13 + i * 5, 80, 3, 5, '#f0e8d8') }
    // 两侧暗边 + 顶部肉须
    R(c, 0, 0, 4, 176, '#5a1424'); R(c, 76, 0, 4, 176, '#5a1424')
    for (let i = 0; i < 9; i++) R(c, 5 + i * 8, 0, 3, 7, '#6a1a2a')
    // 不规则轮廓：边缘肉瘤 / 凸起，避免方块感
    for (const [bx, by, bw2, bh2] of [[0, 12, 7, 16], [0, 46, 5, 22], [0, 94, 8, 18], [0, 128, 6, 24], [0, 158, 9, 18], [73, 8, 7, 20], [73, 54, 6, 16], [73, 102, 7, 22], [73, 144, 6, 28]]) {
      R(c, bx, by, bw2, bh2, '#7a1e30')
      R(c, bx, by, bw2, 2, '#a82f44')
    }
    // 顶部不规则缺口（透出背景，避免平顶）
    for (const [bx, bw2, bh2] of [[6, 10, 5], [22, 9, 8], [38, 13, 4], [56, 10, 7], [71, 9, 5]]) c.clearRect(bx, 0, bw2, bh2)
    // 底部滴落的血
    for (const [bx, bh2] of [[12, 8], [30, 14], [52, 6], [68, 11]]) R(c, bx, 176 - bh2, 3, bh2, '#5a1424')
  })
}