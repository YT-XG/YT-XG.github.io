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
const start = await p.evaluate(() => {
  const pl = __game.G.player
  const sword = Object.keys(pl.inv).find(k => k.startsWith('木剑'))
  const e = __game.eq(sword)
  return {
    inv: pl.inv, coins: pl.coins, bar: pl.bar, pickTier: pl.pickTier, pickQ: pl.pickQ,
    mineMul: +pl.mineMul.toFixed(2), sword: { id: sword, atk: e.atk, q: e.q || 1, desc: e.desc },
    domSlots: document.querySelectorAll('.hotbar .slot').length,
    slotNames: __store.slots.map(s => s.name)
  }
})
// 背包面板 9 格
await p.evaluate(() => { __store.invOpen = true })
await sleep(400)
const invSlots = await p.evaluate(() => document.querySelectorAll('.barstrip .bslot').length)
await p.screenshot({ path: 'shots/start-inv.png' })
await p.evaluate(() => { __store.invOpen = false })
await sleep(300)
await p.screenshot({ path: 'shots/start.png' })
// 存档读档 pickQ / 品质木剑保留
await p.evaluate(() => __game.save())
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(600)
const loaded = await p.evaluate(() => {
  const pl = __game.G.player
  const sword = Object.keys(pl.inv).find(k => k.startsWith('木剑'))
  return { pickQ: pl.pickQ, inv: pl.inv, coins: pl.coins, regOk: !!__game.eq(sword), domSlots: document.querySelectorAll('.hotbar .slot').length }
})
// 手机横屏 9 格
await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
await sleep(400)
const mobSlots = await p.evaluate(() => document.querySelectorAll('.hotbar .slot').length)
await p.screenshot({ path: 'shots/start-mobile.png' })
console.log(JSON.stringify({ start, invSlots, loaded, mobSlots, errs }, null, 1))
await b.close()