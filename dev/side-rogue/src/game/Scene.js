import Phaser from 'phaser'
import { T, W, H, AIR, LAVA, TORCH, ROD, TILES, DEFAULT_BAR, HOTBAR_SIZE, WEATHERS, NIGHT_AT, DAY_LEN, ITEM_COL, biomeAt, EQUIP_BY_ID, HELL_ORE, BLOOD_SHARD } from './constants.js'
import { iconCanvas } from './icons.js'
import { clamp, lerp, dist, sign } from './rng.js'
import { world, surf, getT, setT, solidAt, POI } from './world.js'
import * as game from './game.js'
import { G, input, hooks, update as gameUpdate, selectSlot, craft, QUESTS, bossPos, initGame, SEED } from './game.js'
import { buildTextures, frameFor } from './textures.js'
import { preloadPfx, createPfx } from './pfx.js'
import { audioResume, toggleMute, muted } from './audio.js'
import { store, pushHud, toast } from '../store.js'
import { readSave, writeSave, clearSave, applySave, hasSave, startAutoSave } from './save.js'

const G_ = G
export default class GameScene extends Phaser.Scene {
  constructor() { super('GameScene') }
  preload() { preloadPfx(this) }
  create() {
    // 存档：?resume=1 时按存档种子重建世界并回填进度
    const params = new URLSearchParams(location.search)
    const resume = params.get('resume') === '1'
    const saved = readSave()
    const sx = (resume && saved && Number.isFinite(saved.seed)) ? initGame(saved.seed) : initGame()
    if (resume && saved) applySave(saved)
    store.hasSave = hasSave()
    store.saveInfo = saved ? `第 ${saved.p?.x ? (saved.day || 1) : 1} 天 · 击杀 ${saved.kills || 0} · Boss ${saved.stage || 0}/4 · 🪙${saved.p?.coins ?? 0}` : ''
    buildTextures(this)
    this.pfx = createPfx(this)
    // 世界 tilemap 镜像
    this.map = this.make.tilemap({ width: W, height: H, tileWidth: T, tileHeight: T })
    const ts = this.map.addTilesetImage('tiles', 'tiles', T, T, 1, 2)
    this.layer = this.map.createBlankLayer('world', ts, 0, 0, W, H, T, T)
    this.layer.setDepth(0)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = getT(x, y); if (t) this.layer.putTileAt(frameFor(t, x, y), x, y) }
    // 洞穴背景墙（世界空间，静态）
    this.bg = this.add.graphics().setDepth(-5)
    for (let x = 0; x < W; x++) {
      const s = surf[x], d0 = s + 16
      this.bg.fillStyle(0x2e2116, 1); this.bg.fillRect(x * T, s * T, T, Math.min(16, H - s) * T)
      if (d0 < 140) { this.bg.fillStyle(0x1e1e26, 1); this.bg.fillRect(x * T, d0 * T, T, (140 - d0) * T) }
      this.bg.fillStyle(0x12121a, 1); this.bg.fillRect(x * T, Math.max(140, d0) * T, T, (H - Math.max(140, d0)) * T)
    }
    // 天空 / 视差（两层山脊：后层淡而高、前层深而近）+ 地平线雾带
    this.sky = this.add.graphics().setScrollFactor(0).setDepth(-10)
    this.hillsBack = this.add.graphics().setScrollFactor(0).setDepth(-9)
    this.hills = this.add.graphics().setScrollFactor(0).setDepth(-8)
    // 实体
    this.pl = this.add.sprite(0, 0, 'pl_idle').setDepth(15).setOrigin(.5, .5)
    // 商人 NPC（商店）
    if (POI.shop) {
      this.shopSpr = this.add.sprite(POI.shop.x * T + T / 2, POI.shop.y * T + T - 14, 'npc_shop').setDepth(11).setOrigin(.5, .5)
      this.shopTag = this.add.text(POI.shop.x * T + T / 2, POI.shop.y * T - 28, '商店', { fontFamily: 'monospace', fontSize: '11px', color: '#ffd76a', stroke: '#1a1208', strokeThickness: 3 }).setOrigin(.5).setDepth(33)
    }
    this.mobSpr = new Map(); this.dropSpr = new Map(); this.floatTxt = new Map()
    this.projG = this.add.graphics().setDepth(20)
    this.partG = this.add.graphics().setDepth(25)
    this.glowG = this.add.graphics().setDepth(26).setBlendMode(Phaser.BlendModes.ADD)
    this.fxG = this.add.graphics().setDepth(22)
    this.mineG = this.add.graphics().setDepth(33)
    this.mobBarG = this.add.graphics().setDepth(28)
    this.hazG = this.add.graphics().setDepth(27)
    this.mobHpTxt = new Map()
    this.flashG = this.add.graphics().setScrollFactor(0).setDepth(45)
    // 光照
    this.dark = this.textures.createCanvas('dark', Math.ceil(this.scale.width / 2), Math.ceil(this.scale.height / 2))
    this.darkImg = this.add.image(0, 0, 'dark').setOrigin(0, 0).setScrollFactor(0).setDepth(40).setScale(2)
    // 天气粒子
    const px = document.createElement('canvas'); px.width = 2; px.height = 2; px.getContext('2d').fillStyle = '#fff'; px.getContext('2d').fillRect(0, 0, 2, 2)
    this.textures.addCanvas('px', px)
    const vw = this.scale.width
    this.rain = this.add.particles(0, 0, 'px', { x: { min: 0, max: vw }, y: -10, speedY: { min: 500, max: 700 }, speedX: { min: -80, max: -40 }, scale: .6, tint: 0x9fc8ff, lifespan: 1400, frequency: 12, quantity: 2, emitting: false }).setScrollFactor(0).setDepth(35)
    this.snow = this.add.particles(0, 0, 'px', { x: { min: 0, max: vw }, y: -10, speedY: { min: 40, max: 90 }, speedX: { min: -25, max: 25 }, scale: .9, tint: 0xffffff, lifespan: 5000, frequency: 40, emitting: false }).setScrollFactor(0).setDepth(35)
    this.sand = this.add.particles(0, 0, 'px', { x: { min: 0, max: vw }, y: { min: 0, max: this.scale.height }, speedY: { min: -20, max: 40 }, speedX: { min: -360, max: -240 }, scale: .6, tint: 0xd8b06a, lifespan: 1600, frequency: 10, emitting: false }).setScrollFactor(0).setDepth(35)
    // 三层相机：背景(不缩放) → 世界(缩放) → 覆盖层(光照/天气)
    this.camBg = this.cameras.main
    this.camBg.setScroll(0, 0)
    this.cam = this.cameras.add(0, 0, this.scale.width, this.scale.height)
    this.cam.setBounds(0, 0, W * T, H * T)
    this.cam.setRoundPixels(true)
    this.cam.setZoom(this.calcZoom())
    this.camOv = this.cameras.add(0, 0, this.scale.width, this.scale.height)
    this.camOv.setScroll(0, 0)
    this.camBg.ignore([this.layer, this.bg, this.pl, this.projG, this.partG, this.glowG, this.fxG, this.mineG, this.mobBarG, this.hazG, this.darkImg, this.rain, this.snow, this.sand, this.flashG])
    this.cam.ignore([this.sky, this.hillsBack, this.hills, this.darkImg, this.rain, this.snow, this.sand, this.flashG])
    this.camOv.ignore([this.layer, this.bg, this.pl, this.projG, this.partG, this.glowG, this.fxG, this.mineG, this.mobBarG, this.hazG, this.sky, this.hillsBack, this.hills])
    this.centerCamNow()
    // 商人 NPC 归入世界相机
    if (this.shopSpr) { this.hideInUi(this.shopSpr); this.hideInUi(this.shopTag) }
    // 输入
    this.keys = this.input.keyboard.addKeys('A,D,W,S,SPACE,LEFT,RIGHT,UP,ONE,TWO,THREE,FOUR,FIVE,SIX,SEVEN,EIGHT,NINE,I,C,M,F')
    this.input.keyboard.on('keydown', e => {
      input.keys[e.code] = true
      if (e.code === 'KeyI') store.invOpen = !store.invOpen
      if (e.code === 'KeyE') store.invOpen = !store.invOpen
      if (e.code === 'KeyC') { store.invOpen = true; if (window.__setTab) window.__setTab('craft') }
      if (e.code === 'KeyF') {
        if (store.nearShop) store.shopOpen = !store.shopOpen
        else if (store.nearChest) game.openNearChest()
      }
      if (e.code === 'KeyM') toggleMute()
      const d = parseInt(e.key); if (d >= 1 && d <= 9) selectSlot(d - 1)
      audioResume()
    })
    this.input.keyboard.on('keyup', e => { input.keys[e.code] = false })
    this.input.mouse.disableContextMenu()
    this.input.on('pointerdown', p => { audioResume(); if (p.rightButtonDown()) input.rmb = true; else input.lmb = true })
    this.input.on('pointerup', () => { input.lmb = false })
    this.input.on('pointermove', p => { this.ptr = p })
    // hooks
    hooks.fx = (n, x, y, o) => this.pfx.play(n, x, y, o)
    hooks.tileChanged = (x, y, t) => {
      this.layer.putTileAt(t ? frameFor(t, x, y) : -1, x, y)
      for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const nt = getT(x + dx, y + dy); if (nt) this.layer.putTileAt(frameFor(nt, x + dx, y + dy), x + dx, y + dy) }
    }
    hooks.toast = (msg, big) => toast(msg, big)
    hooks.gameOver = (win, txt) => { store.over = true; store.win = win; store.overTxt = txt; if (win) clearSave() }
    hooks.save = () => writeSave()
    hooks.summon = (n, x, y) => {
      const fx = this.pfx
      if (n === 0) { fx.play('spawn/poof', x, y, { scale: 1.2 }); game.ring(x, y, '#c9a05a', .5, 14, .5); game.sparks(x, y, '#e0c088', 16, 0, 11); game.smoke(x, y, 4, '#c9a05a') }
      else if (n === 1) { fx.play('ice/frost-nova', x, y, { scale: 1 }); fx.play('ice/ice-shatter', x, y - 1, { scale: .8 }); game.ring(x, y, '#8fd4f0', .5, 13, .5); game.glowPuff(x, y, '#bfe8ff', 8) }
      else if (n === 2) { fx.play('spawn/poof', x, y, { scale: 1.1, tint: 0xb08aff }); game.ring(x, y, '#a06ae8', .5, 13, .5); game.glowPuff(x, y, '#b06ae8', 8) }
      else { fx.play('lightning/charge-up', x, y - 2, { scale: .9 }); fx.play('lightning/lightning-strike', x, y, { scale: 1 }); game.ring(x, y, '#ffe9a0', .5, 15, .5); game.sparks(x, y, '#ffe9a0', 14, 0, 12) }
      this.cam.shake(300, .01)
    }
    // 测试钩子
    window.__ready = false
    window.__game = {
      G: G_, POI, SEED, DEFAULT_BAR, HOTBAR_SIZE,
      start: () => { store.menu = false; G_.started = true; audioResume(); writeSave() },
      cont: () => { location.search = '?resume=1' },
      newGame: () => { clearSave(); location.search = '' },
      save: () => writeSave(),
      wipe: () => clearSave(),
      tp: (x, y) => { G_.player.x = x; G_.player.y = y; G_.player.vx = 0; G_.player.vy = 0 },
      give: (it, n) => game.giveItem(it, n),
      drop: (it, n) => game.dropItem(it, n),
      craft: id => craft(id),
      setWeather: t => { G_.weather.type = t; G_.weather.t = 60 },
      summon: n => game.summonBoss(n, G_.player.x + 6, G_.player.y),
      breakEgg: () => { const e = POI.eggs.find(o => !o.broken); if (e) game.breakTile(e.x, e.y) },
      breakHeart: () => { const h = POI.hearts.find(o => !o.broken); if (h) game.breakTile(h.x, h.y) },
      placeTorchNearAltar: () => { const a = POI.altar; for (const dx of [-2, 0, 2]) { setT(a.x + dx, a.y, TORCH); hooks.tileChanged(a.x + dx, a.y, TORCH); G_.torches.push({ x: a.x + dx, y: a.y }) } },
      setStage: n => { G_.stage = n },
      hard: () => !!G_.hard,
      enterHard: () => game.enterHardmode(),
      useVoodoo: () => game.useVoodoo(),
      wallAwoken: () => !!G_.wallAwoken,
      oreCount: () => { let a = 0, b = 0; for (let i = 0; i < world.length; i++) { const t = world[i]; if (t === HELL_ORE) a++; else if (t === BLOOD_SHARD) b++ } return { hell: a, blood: b } },
      god: v => { G_.god = !!v },
      equip: id => game.equip(id),
      unequip: s => game.unequip(s),
      meteor: () => game.spawnMeteor(),
      killBoss: () => { for (const m of G_.mobs) if (m.boss && !m.dead) game.killMob(m) },
      placeRod: () => { const p = G_.player, x = Math.floor(p.x) + 2, y = surf[x] - 1; setT(x, y, ROD); hooks.tileChanged(x, y, ROD) },
      tileAt: (x, y) => getT(x, y),
      mine: (x, y) => game.breakTile(x, y),
      openChest: () => game.openNearChest(),
      moveSlot: (a, b) => game.moveSlot(a, b),
      resetBar: () => game.resetBar(),
      spawn: (t, lv) => game.spawnMobAt(t, G_.player.x + 3, G_.player.y - 1, lv),
      killAll: () => { for (const m of [...G_.mobs]) if (!m.boss) game.killMob(m) },
      gainXp: n => game.gainXp(n, G_.player.x, G_.player.y),
      rollLv: () => game.rollMobLv(),
      eq: id => EQUIP_BY_ID[id] || null,
      setSlot: (i, id) => game.setBarItem(i, id),
      buy: id => game.buy(id),
      coins: () => G_.player.coins,
      shop: () => POI.shop,
      die: () => { game.hurtPlayer(1e9, 0, true) },
      inp: input,
      screen: (tx, ty) => ({ sx: this.w2sX(tx * T), sy: this.w2sY(ty * T) }),
      zoom: z => { this.cam.setZoom(z); this.centerCamNow() },
      dbg: () => ({ mobs: G_.mobs.length, projs: G_.projs.length, drops: G_.drops.length, stage: G_.stage, quest: G_.quest, weather: G_.weather.type, blood: G_.blood, hp: G_.player.hp, dark: +(this.darkCur || 0).toFixed(3) }),
      fps: () => this.game.loop.actualFps
    }
    this.hudT = 0
    // 续档直接进游戏；开始自动存档
    if (resume && saved) { store.menu = false; G_.started = true }
    startAutoSave(4000)
    this.scale.on('resize', () => {
      this.dark.setSize(Math.ceil(this.scale.width / 2), Math.ceil(this.scale.height / 2))
      this.camOv.setSize(this.scale.width, this.scale.height)
      this.cam.setSize(this.scale.width, this.scale.height)
      this.cam.setZoom(this.calcZoom())
    })
    window.__ready = true
    window.__scene = this
  }
  calcZoom() { return Phaser.Math.Clamp(Math.round(this.scale.height / 600 * 4) / 4, 1.25, 2) }
  hideInUi(o) { this.camBg.ignore(o); this.camOv.ignore(o) }
  // Phaser 相机缩放以视口中心为锚点：screenX = (worldX - midX)*zoom + w/2
  w2sX(wxPx) { const c = this.cam; return (wxPx - (c.scrollX + c.width / 2)) * c.zoom + c.width / 2 }
  w2sY(wyPx) { const c = this.cam; return (wyPx - (c.scrollY + c.height / 2)) * c.zoom + c.height / 2 }
  centerCamNow() {
    const p = G_.player, c = this.cam
    c.scrollX = p.x * T - c.width / 2
    c.scrollY = p.y * T - c.height / 2
  }
  update(time, delta) {
    const dt = Math.min(delta / 1000, .05)
    const p = G_.player
    // 鼠标世界坐标（格）
    if (this.ptr) { const wp = this.cam.getWorldPoint(this.ptr.x, this.ptr.y); input.mwx = wp.x / T; input.mwy = wp.y / T }
    if (G_.started && !G_.over) gameUpdate(dt)
    // 玩家精灵
    this.pl.setPosition(p.x * T, p.y * T)
    if (p.dead) this.wasDead = true
    else if (this.wasDead) { this.wasDead = false; this.centerCamNow() }
    this.pl.setFlipX(p.face < 0)
    const moving = Math.abs(p.vx) > .5
    const key = !p.onGround ? 'pl_jump' : (moving ? ((p.walkT * 3 | 0) % 2 ? 'pl_w0' : 'pl_w1') : 'pl_idle')
    if (this.pl.texture.key !== key) this.pl.setTexture(key)
    this.pl.setAlpha(p.iframe > 0 && ((time / 60 | 0) % 2) ? .4 : 1)
    this.pl.setVisible(!p.dead)
    // 商人：靠近提示 + 招牌浮动
    if (POI.shop) {
      store.nearShop = !p.dead && dist(p.x, p.y, POI.shop.x + .5, POI.shop.y) < 3
      this.shopTag.setY(POI.shop.y * T - 28 + Math.sin(time / 500) * 2)
    }
    // 宝箱：靠近可 F 开启
    store.nearChest = !p.dead && !!game.chestNear()
    // 怪物精灵
    for (const m of G_.mobs) {
      let s = this.mobSpr.get(m)
      if (!s) { s = this.add.sprite(0, 0, m.boss ? 'boss' + m.bossIdx : 'mob_' + m.type).setDepth(12).setOrigin(.5, .5); this.mobSpr.set(m, s); this.hideInUi(s) }
      s.setPosition(m.x * T, m.y * T)
      s.setFlipX(m.vx < 0)
      s.setAlpha(m.state === 'buried' ? 0 : (m.hurtT > 0 ? .6 : 1))
      if (m.stun > 0) s.setTint(0xffd76a); else if (m.vuln > 0) s.setTint(0xff8a8a); else if (m.elite) s.setTint(0xffe9a0); else s.clearTint()
      const sc = m.boss ? 1 : (m.elite ? 1.18 : 1)
      s.setScale(sc)
    }
    for (const [m, s] of this.mobSpr) if (m.dead || !G_.mobs.includes(m)) { s.destroy(); this.mobSpr.delete(m) }
    // 掉落
    for (const d of G_.drops) {
      let s = this.dropSpr.get(d)
      if (!s) { const key = 'ic_' + d.item; if (!this.textures.exists(key)) this.textures.addCanvas(key, iconCanvas(d.item)); s = this.add.sprite(0, 0, key).setDepth(10).setOrigin(.5); this.dropSpr.set(d, s); this.hideInUi(s) }
      s.setPosition(d.x * T, d.y * T + Math.sin(d.t * 4) * 2)
    }
    for (const [d, s] of this.dropSpr) if (d.dead || !G_.drops.includes(d)) { s.destroy(); this.dropSpr.delete(d) }
    // 弹体 / 粒子 / 特效图形
    this.projG.clear()
    for (const pr of G_.projs) {
      const col = pr.col ? Phaser.Display.Color.HexStringToColor(pr.col).color : (pr.from === 'p' ? (pr.type === 'bolt' ? 0xa06ae8 : (pr.type === 'spirit' ? 0x8fd4f0 : 0xd8b06a)) : 0xc8c8d4)
      this.projG.fillStyle(col, 1)
      if (pr.type === 'arrow') { this.projG.fillRect(pr.x * T - 4, pr.y * T - 1, 8, 2) }
      else this.projG.fillCircle(pr.x * T, pr.y * T, pr.aoe ? 4 : 3)
    }
    // 粒子：普通层(碎块/烟) + 加色发光层(火花/光点/拖尾/冲击波/刀光)
    this.partG.clear(); this.glowG.clear()
    for (const pt of G_.parts) {
      const lf = clamp(pt.life / (pt.maxLife || pt.life), 0, 1)
      const a = clamp(lf * 1.6, 0, 1) * (pt.a0 || 1)
      const col = Phaser.Display.Color.HexStringToColor(pt.col).color
      const sz = pt.sz * T * (pt.shrink ? (.3 + .7 * lf) : pt.grow ? (1 + (1 - lf) * 2.2) : 1)
      const g = pt.add ? this.glowG : this.partG
      const x = pt.x * T, y = pt.y * T
      if (pt.shape === 'streak') {
        g.lineStyle(Math.max(1, sz * .6), col, a)
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - pt.vx * T * .045, y - pt.vy * T * .045); g.strokePath()
      } else if (pt.shape === 'circle') {
        g.fillStyle(col, a * (pt.add ? .8 : 1)); g.fillCircle(x, y, Math.max(.5, sz))
      } else {
        g.fillStyle(col, a); g.fillRect(x - sz / 2, y - sz / 2, sz, sz)
      }
    }
    // 冲击波圆环
    for (const r of G_.rings) {
      const lf = clamp(r.life / r.maxLife, 0, 1)
      this.glowG.lineStyle(r.w * lf + 1, Phaser.Display.Color.HexStringToColor(r.col).color, lf * .9)
      this.glowG.strokeCircle(r.x * T, r.y * T, r.r * T)
    }
    // 召唤灵体：青色光球 + 呼吸光晕（加色层，暗处也看得见）
    for (const mn of G_.minions || []) {
      const x = mn.x * T, y = mn.y * T
      const br = .68 + .32 * Math.sin(time / 260 + mn.ph)
      this.glowG.fillStyle(0x6ec8f0, .22 * br); this.glowG.fillCircle(x, y, 11 * br)
      this.glowG.fillStyle(0x9fe4ff, .55 * br); this.glowG.fillCircle(x, y, 5.5)
      this.glowG.fillStyle(0xe8fbff, .95); this.glowG.fillCircle(x, y, 2.6)
      this.glowG.fillStyle(0xffffff, .9); this.glowG.fillCircle(x - 1.2, y - 1.4, 1.1)
    }
    // 剑挥砍弧光（徒手挥击更细更淡）
    if (p.swing > 0 && !p.dead) {
      const k = 1 - clamp(p.swing / .22, 0, 1)
      const r = p.swingRange * T * .72
      const base = p.face > 0 ? 0 : Math.PI
      const a0 = base - 1.2 + k * 2.4
      const weak = p.swingWeak
      this.glowG.lineStyle(weak ? 1.5 : 3, weak ? 0xd8d8e0 : 0xfff2c8, (1 - k) * (weak ? .5 : .9))
      this.glowG.beginPath(); this.glowG.arc(p.x * T, p.y * T, r, a0, a0 + .9); this.glowG.strokePath()
      if (!weak) {
        this.glowG.lineStyle(1.5, 0xffffff, (1 - k) * .7)
        this.glowG.beginPath(); this.glowG.arc(p.x * T, p.y * T, r * .82, a0 + .15, a0 + .9); this.glowG.strokePath()
      }
    }
    // 掉落物微光呼吸
    for (const d of G_.drops) {
      const col = Phaser.Display.Color.HexStringToColor(ITEM_COL[d.item] || '#fff').color
      this.glowG.fillStyle(col, .1 + .07 * Math.sin(d.t * 5))
      this.glowG.fillCircle(d.x * T, d.y * T + Math.sin(d.t * 4) * 2, 7)
    }
    // 浮动文字
    for (const f of G_.floats) {
      let t = this.floatTxt.get(f)
      if (!t) { t = this.add.text(0, 0, f.txt, { fontFamily: 'monospace', fontSize: '12px', color: f.col, stroke: '#000', strokeThickness: 3 }).setOrigin(.5).setDepth(32); this.floatTxt.set(f, t); this.hideInUi(t) }
      t.setPosition(f.x * T, f.y * T); t.setAlpha(clamp(f.t, 0, 1))
    }
    for (const [f, t] of this.floatTxt) if (f.t <= 0 || !G_.floats.includes(f)) { t.destroy(); this.floatTxt.delete(f) }
    // 相机
    this.cam.scrollX = lerp(this.cam.scrollX, p.x * T - this.cam.width / 2, .12)
    this.cam.scrollY = lerp(this.cam.scrollY, p.y * T - this.cam.height / 2, .12)
    if (G_.shake > 0) { this.cam.scrollX += (Math.random() - .5) * G_.shake * 14; this.cam.scrollY += (Math.random() - .5) * G_.shake * 14 }
    this.renderSky(time, dt)
    this.renderLight(dt)
    this.renderWeather()
    this.renderMine()
    this.renderMobBars()
    this.renderHazards()
    this.renderFlash()
    this.ambientFx(dt)
    // HUD 同步 ~12Hz
    this.hudT -= dt
    if (this.hudT <= 0) { this.hudT = .08; pushHud() }
  }
  renderSky(time, dt = .016) {
    const g = this.sky, vw = this.scale.width, vh = this.scale.height
    g.clear()
    const tod = G_.tod
    let top, bot, hills
    const dayF = tod < NIGHT_AT ? 1 : 0
    if (G_.blood) { top = '#3a0a14'; bot = '#6a1a24' }
    else if (dayF) { top = '#6ab2e8'; bot = '#bfe0f4' }
    else { top = '#0a0e24'; bot = '#1a2440' }
    const wt = G_.weather.type
    if (wt === 'RAIN' || wt === 'STORM') { top = dayF ? '#5a6a7a' : '#0a0e18'; bot = dayF ? '#8a96a4' : '#141c2c' }
    if (wt === 'SAND') { top = '#c9a05a'; bot = '#e0c088' }
    if (wt === 'BLIZZARD') { top = '#9fb4c8'; bot = '#dceaf4' }
    // 远山颜色跟群系走（雪原偏冷白、荒漠偏土黄、腐化偏紫），夜里统一压成暗色
    const HILL_COL = { '雪原': '#c4dcec', '草原': '#7a9a6a', '密林': '#57794e', '荒漠': '#c0a474', '腐化': '#4e4160' }
    hills = dayF ? (HILL_COL[biomeAt(G_.player.x).name] || '#7a9a6a') : '#141c2c'
    // 血月是独立叠加层：只把血月色混进天气色，不替换，血月 + 雨/雷暴/沙暴/暴雪可同时渲染
    if (G_.blood) { top = mixHex(top, '#3a0a14', .72); bot = mixHex(bot, '#6a1a24', .66); hills = mixHex(hills, '#4a1018', .6) }
    // 天空 / 远山颜色做时间插值：天气切换时是渐变而不是硬跳
    if (!this.skyCur) {
      const c1 = Phaser.Display.Color.HexStringToColor(top), c2 = Phaser.Display.Color.HexStringToColor(bot), c3 = Phaser.Display.Color.HexStringToColor(hills)
      this.skyCur = { t: { r: c1.r, g: c1.g, b: c1.b }, b: { r: c2.r, g: c2.g, b: c2.b }, h: { r: c3.r, g: c3.g, b: c3.b } }
    }
    const tk = clamp(dt * 1.6, 0, 1)
    const mix = (cur, hex) => {
      const c = Phaser.Display.Color.HexStringToColor(hex)
      cur.r = lerp(cur.r, c.r, tk); cur.g = lerp(cur.g, c.g, tk); cur.b = lerp(cur.b, c.b, tk)
      return Phaser.Display.Color.GetColor(cur.r | 0, cur.g | 0, cur.b | 0)
    }
    const cTop = mix(this.skyCur.t, top), cBot = mix(this.skyCur.b, bot), cHill = mix(this.skyCur.h, hills)
    g.fillGradientStyle(cTop, cTop, cBot, cBot, 1)
    g.fillRect(0, 0, vw, vh)
    // 星 / 日月
    if (!dayF) {
      g.fillStyle(G_.blood ? 0xff9aa0 : 0xffffff, G_.blood ? .42 : .8)
      for (let i = 0; i < 60; i++) { const x = (i * 137 + (this.cam.scrollX * .05)) % vw, y = (i * 89) % (vh * .6); g.fillRect(x, y, 2, 2) }
    }
    // 日月完整升落弧：白天进度 u（0 日出→0.5 正午正顶→1 日落），夜晚进度 v 同理（0.5 子夜正顶）
    const skyLine = vh * .62
    if (dayF) {
      const u = clamp(tod / NIGHT_AT, 0, 1)
      const sx = vw * u, sy = skyLine - Math.sin(u * Math.PI) * vh * .52
      g.fillStyle(0xffd76a, 1); g.fillCircle(sx, sy, 18)
    } else {
      const v = clamp((tod - NIGHT_AT) / (DAY_LEN - NIGHT_AT), 0, 1)
      const mx = vw * v, my = skyLine - Math.sin(v * Math.PI) * vh * .45
      if (G_.blood) {
        // 血月：红光晕 + 暗红圆盘 + 高光，和天气粒子同时存在
        g.fillStyle(0xff3a2a, .1); g.fillCircle(mx, my, 64)
        g.fillStyle(0xff4a32, .16); g.fillCircle(mx, my, 38)
        g.fillStyle(0xc22830, 1); g.fillCircle(mx, my, 18)
        g.fillStyle(0xff8a72, .5); g.fillCircle(mx - 4, my - 4, 6)
      } else { g.fillStyle(0xd8dce8, 1); g.fillCircle(mx, my, 14) }
    }
    // 视差远山：两层连绵山脊（锚定地表 horizon），山脚埋进地平线下 + 雾带收边，避免「一排等大三角」
    this.hills.clear(); this.hillsBack.clear()
    const hpx = clamp(Math.floor(G_.player.x), 0, W - 1)
    const horizon = this.w2sY(surf[hpx] * T)
    if (horizon > -320 && horizon < vh + 380) {
      const cBotI = cBot, cHillI = cHill
      const hillDeep = mixInt(cHillI, 0x080e16, .22)
      const back = mixInt(cHillI, cBotI, .3)
      // 后层：更高、更缓、更淡、视差更慢
      this.ridge(this.hillsBack, horizon, vw, vh, { scale: 230, base: 104, amp: 78, par: .13, seed: 3.1, col: back, alpha: .85 })
      // 前层：低一点、起伏紧凑、颜色实
      this.ridge(this.hills, horizon, vw, vh, { scale: 124, base: 48, amp: 42, par: .27, seed: 8.7, col: hillDeep, alpha: .95 })
      // 地平线雾带：把山脚和地面接起来
      this.hills.fillGradientStyle(cBotI, cBotI, cBotI, cBotI, 0, 0, .2, .2)
      this.hills.fillRect(0, horizon - 56, vw, 64)
    }
  }
  /** 一层连绵山脊：多频正弦高度场采样成轮廓，填充到屏幕底部（被地表挡住），不是等大三角 */
  ridge(g, horizon, vw, vh, o) {
    const off = this.cam.scrollX * o.par
    const stepX = 9
    const pts = [{ x: -120, y: vh + 260 }]
    for (let wx = -120; wx <= vw + 120; wx += stepX) {
      const t = (wx + off) / o.scale
      const n = Math.sin(t * 1.0 + o.seed) * .56 + Math.sin(t * 2.37 + o.seed * 2.7) * .3 + Math.sin(t * 4.9 + o.seed * 5.3) * .14
      pts.push({ x: wx, y: horizon - Math.max(5, o.base + n * o.amp) })
    }
    pts.push({ x: vw + 120, y: vh + 260 })
    g.fillStyle(o.col, o.alpha)
    g.fillPoints(pts, true)
  }
  renderLight(dt = .016) {
    const vw = this.dark.width, vh = this.dark.height
    const c = this.dark.context
    c.clearRect(0, 0, vw, vh)
    const p = G_.player
    const surfHere = surf[clamp(Math.floor(p.x), 0, W - 1)]
    const depth = p.y - (surfHere + 2)
    let dark = 0
    if (depth > 0) dark = clamp(depth / 26, 0, 1) * .96
    const night = G_.tod >= NIGHT_AT
    if (night) dark = Math.max(dark, .62)
    const wt = G_.weather.type
    if (wt === 'STORM') dark = Math.max(dark, .45)
    if (wt === 'BLIZZARD') dark = Math.max(dark, .25)
    // 血月：地表固定偏红的弱暗（不被雷暴/暴雪压暗），洞里照旧全黑；天气再叠一层明暗差
    const surface = depth <= 3
    if (G_.blood && surface) {
      dark = clamp(dark * .82, .42, .56)
      if (wt === 'STORM' || wt === 'RAIN') dark = clamp(dark + .05, .42, .62)
      if (wt === 'BLIZZARD') dark = clamp(dark - .03, .38, .56)
    }
    // 明暗平滑：天气/昼夜/入洞切换时淡入淡出，不再瞬间跳变
    if (this.darkCur === undefined) this.darkCur = dark
    const dk = clamp(dt * 1.8, 0, 1)
    this.darkCur = lerp(this.darkCur, dark, dk)
    const a = this.darkCur
    if (a <= .02) { this.dark.refresh(); return }
    c.fillStyle = `rgba(4,6,14,${a.toFixed(4)})`
    c.fillRect(0, 0, vw, vh)
    c.globalCompositeOperation = 'destination-out'
    const hole = (wx, wy, r, a) => {
      const x = this.w2sX(wx * T) / 2, y = this.w2sY(wy * T) / 2
      r = r * this.cam.zoom / 2
      if (x < -r || x > vw + r || y < -r || y > vh + r) return
      const gr = c.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill()
    }
    hole(p.x, p.y, p.lightR, 1)
    for (const t of G_.torches) hole(t.x + .5, t.y + .5, 80, .95)
    const x0 = Math.floor(this.cam.scrollX / T), x1 = Math.ceil((this.cam.scrollX + this.scale.width) / T)
    const y0 = Math.floor(this.cam.scrollY / T), y1 = Math.ceil((this.cam.scrollY + this.scale.height) / T)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const t = getT(x, y)
      if (t === LAVA) hole(x + .5, y + .5, 40, .7)
      if (t === TORCH) hole(x + .5, y + .5, 70, .9)
      if (t === CRYSTAL_GLOW) hole(x + .5, y + .5, 30, .5)
    }
    for (const pr of G_.projs) if (pr.type === 'bolt') hole(pr.x, pr.y, 40, .6)
    for (const m of G_.mobs) {
      if (m.state === 'buried') continue
      if (m.boss) hole(m.x, m.y, 80, .6)
      // 夜间怪物的微弱自发光：让玩家在黑暗里也能看清敌人
      else hole(m.x, m.y - .1, 26, .55)
    }
    c.globalCompositeOperation = 'source-over'
    // 血月红光洗：地表一层淡红环境光，雨/雷暴同时存在时也是“红外套”
    if (G_.blood && surface) { c.fillStyle = 'rgba(158,20,38,.13)'; c.fillRect(0, 0, vw, vh) }
    this.dark.refresh()
  }
  renderMine() {
    const g = this.mineG, p = G_.player
    g.clear()
    if (!p.mineT || p.dead) return
    const [sx, sy] = p.mineT.split(',')
    const tx = +sx, ty = +sy
    const prog = clamp(p.mineP, 0, 1)
    const x = tx * T, y = ty * T
    // 目标格描边
    g.lineStyle(1, 0xfff0b0, .9)
    g.strokeRect(x + .5, y + .5, T - 1, T - 1)
    g.lineStyle(1, 0x000000, .5)
    g.strokeRect(x - .5, y - .5, T + 1, T + 1)
    // 进度条（格上方）
    const bw = T, bh = 4, bx = x, by = y - 8
    g.fillStyle(0x000000, .85); g.fillRect(bx - 1, by - 1, bw + 2, bh + 2)
    g.fillStyle(0x4a3a1a, 1); g.fillRect(bx, by, bw, bh)
    g.fillStyle(0xffd76a, 1); g.fillRect(bx, by, bw * prog, bh)
    g.fillStyle(0xfff6c8, 1); g.fillRect(bx, by, bw * prog, 1)
    g.lineStyle(1, 0xffd76a, .7); g.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3)
  }
  /** 怪物头顶：血条 + 韧性条 + 血量数字（视口外不画） */
  renderMobBars() {
    const g = this.mobBarG; g.clear()
    const c = this.cam
    const x0 = c.scrollX - 60, x1 = c.scrollX + c.width / c.zoom + 60
    const y0 = c.scrollY - 60, y1 = c.scrollY + c.height / c.zoom + 60
    for (const m of G_.mobs) {
      if (m.dead || m.state === 'buried') continue
      const px = m.x * T, py = m.y * T
      if (px < x0 || px > x1 || py < y0 || py > y1) continue
      const bw = m.boss ? Math.max(56, Math.round(m.w * T)) : 30, bh = 4
      const bx = px - bw / 2, by = py - m.h / 2 * T - 16
      // 血条
      g.fillStyle(0x000000, .7); g.fillRect(bx - 1, by - 1, bw + 2, bh + 2)
      g.fillStyle(0x3a1418, 1); g.fillRect(bx, by, bw, bh)
      g.fillStyle(m.boss ? 0xff6a4a : 0xe85d5d, 1); g.fillRect(bx, by, bw * clamp(m.hp / m.hpMax, 0, 1), bh)
      g.fillStyle(0xffffff, .25); g.fillRect(bx, by, bw * clamp(m.hp / m.hpMax, 0, 1), 1)
      // 韧性条（破韧期间染红）
      const py2 = by + bh + 1.5
      g.fillStyle(0x000000, .6); g.fillRect(bx - 1, py2 - .5, bw + 2, 3.5)
      g.fillStyle(0x4a3a1a, 1); g.fillRect(bx, py2, bw, 2.5)
      g.fillStyle(m.vuln > 0 ? 0xff8a8a : 0xffd76a, 1); g.fillRect(bx, py2, bw * clamp(m.poise / m.poiseMax, 0, 1), 2.5)
      // 血量数字
      let t = this.mobHpTxt.get(m)
      if (!t) { t = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '9px', color: '#fff', stroke: '#000', strokeThickness: 2 }).setOrigin(0, .5).setDepth(29); this.mobHpTxt.set(m, t); this.hideInUi(t) }
      t.setPosition(bx + bw + 4, by + bh / 2 + 1)
      const txt = (m.boss ? '' : 'Lv' + (m.lv || 1) + (m.elite ? '★' : '') + ' ') + Math.max(0, Math.ceil(m.hp))
      if (t.text !== txt) t.setText(txt)
      t.setColor(m.elite ? '#ffd76a' : '#ffffff')
    }
    for (const [m, t] of this.mobHpTxt) if (m.dead || !G_.mobs.includes(m)) { t.destroy(); this.mobHpTxt.delete(m) }
  }
  /** 雷击落点提前预警：天降光柱 + 收缩警戒环 + 中心标记 + 感叹号，颜色区分来源 */
  renderHazards() {
    const g = this.hazG; g.clear()
    const c = this.cam
    const x0 = c.scrollX - 40, x1 = c.scrollX + c.width / c.zoom + 40
    for (const h of G_.hazards) {
      if (h.struck) continue
      const sx = clamp(Math.floor(h.x), 0, W - 1), sy = surf[sx]
      const px = h.x * T, py = sy * T
      if (px < x0 || px > x1) continue
      const k = clamp(h.t / h.dur, 0, 1)
      const col = h.from === 'boss' ? 0xff6a4a : (h.from === 'rod' ? 0x9fd4f0 : 0xffe9a0)
      const blink = .45 + .4 * Math.abs(Math.sin(h.t * 14))
      g.fillStyle(col, .10 + .12 * k); g.fillRect(px - 3, py - 150, 6, 150)
      const r = T * (1.5 - .9 * k)
      g.lineStyle(2, col, blink); g.strokeCircle(px, py - 2, r)
      g.lineStyle(1, col, blink * .7); g.strokeCircle(px, py - 2, r * .55)
      g.fillStyle(col, .35 + .45 * k); g.fillCircle(px, py - 2, 3 + 2 * k)
      g.fillStyle(col, blink); g.fillRect(px - 1.5, py - 34, 3, 10); g.fillCircle(px, py - 20, 2)
    }
  }
  renderFlash() {
    this.flashG.clear()
    if (G_.flash > 0) {
      const c = Phaser.Display.Color.HexStringToColor(G_.flashCol || '#ffffff').color
      this.flashG.fillStyle(c, clamp(G_.flash, 0, .5) * .8)
      this.flashG.fillRect(0, 0, this.scale.width, this.scale.height)
    }
  }
  /** 环境粒子：火把火焰/熔岩余烬/魔晶闪光/萤火虫/落叶/血月余烬（渲染侧，用 Math.random 不影响模拟种子） */
  ambientFx(dt) {
    if (!G_.started || G_.over || G_.player.dead || G_.parts.length > 360) return
    const p = G_.player, r = Math.random
    const x0 = Math.max(0, Math.floor(this.cam.scrollX / T)), x1 = Math.min(W - 1, Math.ceil((this.cam.scrollX + this.scale.width / this.cam.zoom) / T))
    const y0 = Math.max(0, Math.floor(this.cam.scrollY / T)), y1 = Math.min(H - 1, Math.ceil((this.cam.scrollY + this.scale.height / this.cam.zoom) / T))
    const surfHere = surf[clamp(Math.floor(p.x), 0, W - 1)]
    const surface = p.y < surfHere + 4
    const night = G_.tod >= NIGHT_AT
    const b = biomeAt(p.x).name
    // 火把：可见火把轮流冒火苗 + 偶尔升余烬
    this._torchT = (this._torchT || 0) - dt
    if (this._torchT <= 0) {
      this._torchT = .06
      const vis = G_.torches.filter(t => t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1)
      if (vis.length) {
        const t = vis[(r() * vis.length) | 0]
        game.addPart({ x: t.x + .5 + (r() - .5) * .2, y: t.y + .3, vx: (r() - .5) * .6, vy: -1.5 - r(), life: .3 + r() * .25, col: r() < .5 ? '#ffb060' : '#ff7a3a', sz: .07 + r() * .06, g: -2, add: true, shape: 'circle', shrink: true })
        if (r() < .2) game.addPart({ x: t.x + .5, y: t.y + .2, vx: (r() - .5) * 1.2, vy: -2 - r() * 1.5, life: .8 + r() * .6, col: '#ffb060', sz: .05, g: -1, add: true, shape: 'circle', shrink: true, sway: 5 })
      }
    }
    // 熔岩余烬 / 魔晶闪光：随机采样可见格
    this._tileT = (this._tileT || 0) - dt
    if (this._tileT <= 0) {
      this._tileT = .12
      for (let i = 0; i < 5; i++) {
        const tx = x0 + ((r() * (x1 - x0 + 1)) | 0), ty = y0 + ((r() * (y1 - y0 + 1)) | 0)
        const t = getT(tx, ty)
        if (t === LAVA && r() < .6) game.addPart({ x: tx + r(), y: ty + .2, vx: (r() - .5) * 1.5, vy: -2 - r() * 2.5, life: .6 + r() * .5, col: r() < .5 ? '#ff7a3a' : '#ffb060', sz: .06 + r() * .06, g: -1, add: true, shape: 'circle', shrink: true, sway: 4 })
        else if (t === 12 && r() < .3) game.addPart({ x: tx + .2 + r() * .6, y: ty + .2 + r() * .6, vx: 0, vy: -.5, life: .5 + r() * .4, col: '#bfe8ff', sz: .06, g: 0, add: true, shape: 'circle', shrink: true })
      }
    }
    // 地表氛围：夜晚萤火虫（草原/密林）、密林落叶、血月余烬
    this._ambT = (this._ambT || 0) - dt
    if (this._ambT <= 0 && surface && x1 > x0) {
      this._ambT = .25
      const tx = x0 + ((r() * (x1 - x0 + 1)) | 0)
      if (night && (b === '草原' || b === '密林') && r() < .6) {
        game.addPart({ x: tx + r(), y: surf[tx] - 1 - r() * 3, vx: (r() - .5) * .8, vy: (r() - .5) * .5, life: 2 + r() * 2, col: '#c8e86a', sz: .05 + r() * .03, g: 0, add: true, shape: 'circle', sway: 3, a0: .8 })
      }
      if (!night && b === '密林' && r() < .7) {
        game.addPart({ x: tx + r(), y: surf[tx] - 6 - r() * 4, vx: .5 + r(), vy: 1 + r(), life: 2.5, col: r() < .5 ? '#6a9a4a' : '#8aaa5a', sz: .08, g: .5, sway: 4 })
      }
      if (G_.blood && r() < .8) {
        game.addPart({ x: tx + r(), y: surf[tx] - r() * 2, vx: (r() - .5) * 1.5, vy: -1.5 - r() * 2, life: 1 + r() * 1.2, col: '#ff5a4a', sz: .05 + r() * .04, g: -.5, add: true, shape: 'circle', shrink: true, sway: 3, a0: .7 })
      }
    }
  }
  renderWeather() {
    const wt = G_.weather.type
    this.rain.emitting = (wt === 'RAIN' || wt === 'STORM')
    this.rain.setFrequency(wt === 'STORM' ? 6 : 14)
    this.snow.emitting = wt === 'BLIZZARD'
    this.sand.emitting = wt === 'SAND'
    // 血月时把粒子也染红，天气与血月同屏时颜色统一
    if (this._blTint !== G_.blood) {
      this._blTint = G_.blood
      this.rain.setParticleTint(G_.blood ? 0xffa8b0 : 0x9fc8ff)
      this.snow.setParticleTint(G_.blood ? 0xffc2c6 : 0xffffff)
      this.sand.setParticleTint(G_.blood ? 0xe0928a : 0xd8b06a)
    }
  }
}
const CRYSTAL_GLOW = 12
/** 两个 0xrrggbb 整数按 w 混合 */
function mixInt(a, b, w) {
  return Phaser.Display.Color.GetColor(
    (((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * w)) | 0,
    (((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * w)) | 0,
    ((a & 255) + (((b & 255) - (a & 255)) * w)) | 0
  )
}
/** 两个 '#rrggbb' 按 w 混合（0=全 a，1=全 b），返回 '#rrggbb' */
function mixHex(a, b, w) {
  const ca = Phaser.Display.Color.HexStringToColor(a), cb = Phaser.Display.Color.HexStringToColor(b)
  const n = Phaser.Display.Color.GetColor(
    (ca.r + (cb.r - ca.r) * w) | 0,
    (ca.g + (cb.g - ca.g) * w) | 0,
    (ca.b + (cb.b - ca.b) * w) | 0
  )
  return '#' + n.toString(16).padStart(6, '0')
}