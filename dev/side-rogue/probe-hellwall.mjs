import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(700)
const J = o => JSON.stringify(o)

// A) stage<4 时血腥娃娃锁定
const gated = await p.evaluate(() => {
  __game.setStage(3)
  for (const [k, v] of Object.entries({ 腐化组织: 6, 金: 4, 魔晶: 4 })) __game.give(k, v)
  __game.craft('voodoo')
  return { got: __game.G.player.inv['血腥娃娃'] || 0, toasts: __store.toasts.map(t => t.msg).slice(-2) }
})
console.log('A-GATE  ', J(gated))

// B) stage4 解锁合成 + 背包合成栏是否出现
const unlocked = await p.evaluate(() => {
  __game.setStage(4)
  __game.craft('voodoo')
  return { got: __game.G.player.inv['血腥娃娃'] || 0, bar: __game.G.player.bar }
})
console.log('B-CRAFT ', J(unlocked))

// C) 地表使用 → 拒绝
const shallow = await p.evaluate(() => {
  const pl = __game.G.player
  const y0 = pl.y
  __game.useVoodoo()
  return { y: Math.round(y0), got: __game.G.player.inv['血腥娃娃'] || 0, toasts: __store.toasts.map(t => t.msg).slice(-1) }
})
console.log('C-SHALLO', J(shallow))

// D) 地底 y>140 使用 → 血肉之墙降临
const summoned = await p.evaluate(async () => {
  __game.give('血腥娃娃', 1)
  __game.tp(200, 165)
  await new Promise(r => setTimeout(r, 200))
  __game.useVoodoo()
  await new Promise(r => setTimeout(r, 900))
  const m = __game.G.mobs.find(x => x.boss && !x.dead)
  return {
    wallAwoken: __game.wallAwoken(), left: __game.G.player.inv['血腥娃娃'] || 0,
    boss: m ? { idx: m.bossIdx, name: m.name, w: m.w, h: m.h, hp: m.hp, hpMax: m.hpMax, x: +m.x.toFixed(1), y: +m.y.toFixed(1), dir: m.dir, atk: m.atk } : null
  }
})
console.log('D-SUMMON', J(summoned))

// E) 推进 + 血肉弹 + 撞人
const pushing = await p.evaluate(async () => {
  const m = __game.G.mobs.find(x => x.boss && !x.dead)
  const pl = __game.G.player
  __game.tp(200, 160)
  pl.iframe = 0; pl.hp = pl.hpMax
  const x0 = m.x, hp0 = pl.hp
  let maxBlood = 0, minHp = pl.hp, dead = false, firstBlood = null
  for (let i = 0; i < 200; i++) {
    await new Promise(r => setTimeout(r, 30))
    const bs = __game.G.projs.filter(x => x.type === 'blood')
    if (bs.length) { maxBlood = Math.max(maxBlood, bs.length); if (!firstBlood) firstBlood = { dmg: Math.round(bs[0].dmg), col: bs[0].col, x: +bs[0].x.toFixed(1) } }
    minHp = Math.min(minHp, pl.hp)
    if (pl.dead) { dead = true; break }
  }
  return {
    dx: +(m.x - x0).toFixed(2), gap: +Math.abs(pl.x - m.x).toFixed(2), maxBlood, firstBlood, dead,
    hp0: Math.round(hp0), minHp: Math.round(minHp),
    barName: (document.querySelector('.bossname') || {}).innerText || ''
  }
})
console.log('E-PUSH  ', J(pushing))

// E2) 压血 → P2 / P3（先等复活并开无敌，避免复活把 Boss 血拉满）
const phases = await p.evaluate(async () => {
  __game.god(true)
  for (let i = 0; i < 60 && __game.G.player.dead; i++) await new Promise(r => setTimeout(r, 100))
  const m = __game.G.mobs.find(x => x.boss && !x.dead)
  if (!m) return { err: 'no boss' }
  const spd0 = m.spd
  m.hp = m.hpMax * .45
  await new Promise(r => setTimeout(r, 500))
  const p2 = { on: !!m.p2, spd: +m.spd.toFixed(2) }
  m.hp = m.hpMax * .2
  await new Promise(r => setTimeout(r, 800))
  const p3 = { on: !!m.p3, spd: +m.spd.toFixed(2), atk: m.atk }
  await new Promise(r => setTimeout(r, 1000))
  const lava = __game.G.projs.filter(x => x.type === 'blood' && x.col === '#ff8a3a').length
  return { spd0: +spd0.toFixed(2), p2, p3, lavaDrops: lava, toasts: __store.toasts.map(t => t.msg).slice(-2) }
})
console.log('E2-PHASE', J(phases))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/hell-wall.png' })

// F) 击杀 → 困难模式 + 世界生矿
const killed = await p.evaluate(() => { __game.god(true); __game.killBoss(); return { hard: __game.hard(), stage: __game.G.stage } })
await sleep(900)
const hardAfter = await p.evaluate(() => ({ hard: __game.hard(), ore: __game.oreCount(), stage: __game.G.stage, tag: (document.querySelector('.hardtag') || {}).innerText || '', stats: (document.querySelector('.stats') || {}).innerText || '' }))
console.log('F-KILL  ', J(killed), J(hardAfter))
await sleep(4200)
const toasts = await p.evaluate(() => __store.toasts.map(t => t.msg))
console.log('F-TOAST ', J(toasts))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/hell-hard.png' })

// G) 困难模式刷怪强度
const spawn = await p.evaluate(() => {
  const lv = []; for (let i = 0; i < 60; i++) lv.push(__game.rollLv())
  const avg = +(lv.reduce((a, b) => a + b, 0) / lv.length).toFixed(2)
  const elite = lv.filter(x => x === 5).length
  __game.killAll()
  const a = __game.spawn('slime', 1), b = __game.spawn('skeleton', 3)
  return { avgLv: avg, elite, mobHp: [a && a.hpMax, b && b.hpMax], mobAtk: [a && a.atk, b && b.atk] }
})
console.log('G-SPAWN ', J(spawn))
await p.evaluate(() => __game.killAll())

// H) 困难模式新装备：合成 + 狱炎套四件
const hell = await p.evaluate(() => {
  __game.give('狱炎矿', 80); __game.give('血晶', 30); __game.give('魔晶', 20); __game.give('银', 20)
  for (const id of ['狱炎甲', '狱炎盔', '狱炎裤', '狱炎靴']) __game.craft(id)
  const made = Object.keys(__game.G.player.inv).filter(k => /^狱炎/.test(k))
  for (const id of made) __game.equip(id)
  const pl = __game.G.player
  return {
    made, sets: pl.sets.map(s => s.name + ' ' + s.have + '/' + s.need + ' → ' + s.tiers.filter(t => t.on).map(t => t.n + '件' + t.desc).join(' | ')),
    meleeMul: +pl.meleeMul.toFixed(2), def: pl.def, hpMax: pl.hpMax, thorns: +pl.thorns.toFixed(2)
  }
})
console.log('H-HELLEQ', J(hell))

// I) 存档字段
const save = await p.evaluate(() => {
  __game.save()
  const s = JSON.parse(localStorage.getItem('side-rogue-save-v1'))
  return { hard: s.hard, wall: s.wall, stage: s.stage, tiles: s.tiles.length }
})
console.log('I-SAVE  ', J(save))

// J) 困难模式下新矿能挖（魔晶镐 T4）
const mine = await p.evaluate(() => {
  const r = []
  outer: for (let x = 4; x < 300; x++) for (let y = 145; y < 190; y++) {
    const t = __game.tileAt(x, y)
    if (t === 28 || t === 29) { r.push([x, y, t]); if (r.length > 2) break outer }
  }
  if (!r.length) return { found: null }
  __game.G.player.pickTier = 4
  const [x, y] = r[0]
  __game.mine(x, y)
  return { found: r, after: __game.tileAt(x, y), drops: __game.G.drops.map(d => d.item).slice(-3) }
})
console.log('J-MINE  ', J(mine))

console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
console.log('FPS', await p.evaluate(() => Math.round(__game.fps())))
await b.close()
