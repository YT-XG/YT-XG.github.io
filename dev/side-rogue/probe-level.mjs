import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(700)

// 1) 刷新概率分布（3000 次掷等级）
const dist = await p.evaluate(() => { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < 3000; i++) c[__game.rollLv() - 1]++; return c })

// 2) 1级史莱姆基础数值 200血/100攻
const s1 = await p.evaluate(() => { const m = __game.spawn('slime', 1); return { hp: m.hp, atk: m.atk, lv: m.lv, name: m.name } })

// 3) 5级精英倍率
const s5 = await p.evaluate(() => { const m = __game.spawn('slime', 5); return { hp: m.hp, atk: m.atk, lv: m.lv, elite: m.elite, name: m.name, poise: m.poise } })

// 4) 击杀得经验 → 升级；瓶颈20级溢出转金币
const xp1 = await p.evaluate(() => { __game.killAll(); const pl = __game.G.player; return { lv: pl.lv, xp: pl.xp, kills: __game.G.kills } })
const cap = await p.evaluate(() => { const c0 = __game.coins(); __game.gainXp(100000); const pl = __game.G.player; return { lv: pl.lv, xp: pl.xp, coinsGain: __game.coins() - c0, cap: __store.cap, hudLv: __store.lv } })

// 5) 二Boss瓶颈30级
const cap2 = await p.evaluate(() => { __game.setStage(1); __game.gainXp(100000); const pl = __game.G.player; return { lv: pl.lv, cap: __store.cap } })

// 6) 精英掉武器 + 品质词条数值
const drops = await p.evaluate(() => {
  __game.setStage(0)
  for (let i = 0; i < 40; i++) __game.spawn('slime', 5)
  __game.killAll()
  const inv = __game.G.player.inv
  const q = Object.keys(inv).filter(k => k.includes('@'))
  const detail = q.slice(0, 4).map(k => { const e = __game.eq(k); const base = __game.eq(k.split('@')[0]); return { id: k, atk: e.atk, baseAtk: base.atk, poiseBonus: e.poiseBonus, desc: e.desc } })
  return { qCount: q.length, q: q.slice(0, 6), detail }
})

// 7) 徒手攻击回归：空手打1级史莱姆（5%攻击力）
const bare = await p.evaluate(async () => {
  __game.killAll()
  for (let i = 0; i < 9; i++) __game.setSlot(i, null)
  const pl = __game.G.player
  const m = __game.spawn('slime', 1)
  m.x = pl.x + 1.2; m.y = pl.y; m.vx = 0; m.vy = 0
  const hp0 = m.hp
  __game.inp.mwx = m.x; __game.inp.mwy = m.y - .6
  __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 1700))
  __game.inp.lmb = false
  return { hp0, hp1: m.hp, dead: m.dead, swings: pl.swingId }
})

// 8) 徒手挖软方块回归
const mine = await p.evaluate(async () => {
  const pl = __game.G.player
  let tx = -1, ty = -1, tid = 0
  for (let dx = 1; dx <= 2 && tx < 0; dx++) for (let dy = 0; dy <= 3; dy++) {
    const x = Math.floor(pl.x) + dx, y = Math.floor(pl.y) + dy
    const t = __game.tileAt(x, y)
    if ([1, 2, 3, 4, 5, 6, 7, 8].includes(t)) { tx = x; ty = y; tid = t; break }
  }
  if (tx < 0) return { skip: true }
  const before = __game.tileAt(tx, ty)
  __game.inp.mwx = tx + .5; __game.inp.mwy = ty + .5
  __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 2600))
  __game.inp.lmb = false
  return { tx, ty, tid, before, after: __game.tileAt(tx, ty) }
})

// 9) 头顶条截图：3级狼 + 5级精英史莱姆
await p.evaluate(() => {
  __game.killAll()
  const pl = __game.G.player
  const a = __game.spawn('wolf', 3); a.x = pl.x + 2.5; a.y = pl.y - 1
  const c = __game.spawn('slime', 5); c.x = pl.x - 2.5; c.y = pl.y - 1
  __game.inp.mwx = pl.x; __game.inp.mwy = pl.y - 2
})
await sleep(500)
const hud = await p.evaluate(() => ({ lv: __store.lv, xp: __store.xp, xpNeed: __store.xpNeed, cap: __store.cap, lvrow: !!document.querySelector('.lvrow'), xpfill: !!document.querySelector('.xpfill') }))
await p.screenshot({ path: 'shots/level.png' })

// 10) 存档读档：等级与品质武器注册保留
await p.evaluate(() => { __game.give('铁剑', 1); __game.save() })
const savedLv = await p.evaluate(() => __game.G.player.lv)
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(700)
const loaded = await p.evaluate(() => {
  const pl = __game.G.player
  const q = Object.keys(pl.inv).filter(k => k.includes('@'))
  return { lv: pl.lv, xp: pl.xp, q, regOk: q.every(k => !!__game.eq(k)), menu: __store.menu }
})

// 11) 手机横屏
await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
await sleep(500)
await p.screenshot({ path: 'shots/level-mobile.png' })

console.log(JSON.stringify({ dist, s1, s5, xp1, cap, cap2, drops, bare, mine, hud, savedLv, loaded, errs }, null, 1))
await b.close()