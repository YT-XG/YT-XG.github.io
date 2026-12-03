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
await p.evaluate(() => { localStorage.clear(); __game.start(); __game.god(true) })
await sleep(600)
// 环境雷：连发 8 道，检查落点随机且避开主角
const spread = await p.evaluate(async () => {
  __game.setWeather('STORM')
  const out = []
  for (let i = 0; i < 8; i++) {
    __game.G.ambientBolt = 0
    await new Promise(r => setTimeout(r, 120))
    const h = __game.G.hazards.filter(o => o.from === 'env').pop()
    if (h) out.push({ dx: +(h.x - __game.G.player.x).toFixed(1), dur: h.dur })
    __game.G.hazards = __game.G.hazards.filter(o => o.from !== 'env')
  }
  return out
})
// 预警可视化：在落点旁截图（落雷前）
await p.evaluate(() => { __game.god(false); __game.G.ambientBolt = 0 })
await sleep(200)
const warn = await p.evaluate(() => {
  const h = __game.G.hazards.find(o => o.from === 'env' && !o.struck)
  if (!h) return null
  __game.tp(h.x - 5, __game.G.player.y)
  return { x: h.x, t: +h.t.toFixed(2), dur: h.dur, px: __game.G.player.x, hp0: __game.G.player.hp }
})
await sleep(500)
const warnState = await p.evaluate(() => {
  const h = __game.G.hazards.find(o => o.from === 'env')
  return h ? { t: +h.t.toFixed(2), struck: !!h.struck } : null
})
await p.screenshot({ path: 'shots/storm-warn.png' })
// 等落雷：距离 5 格不应伤到主角
await sleep(1400)
const after = await p.evaluate(() => {
  const h = __game.G.hazards.find(o => o.from === 'env')
  return { struck: h ? !!h.struck : 'gone', hp: __game.G.player.hp }
})
await p.screenshot({ path: 'shots/storm-strike.png' })
console.log(JSON.stringify({ spread, warn, warnState, after, errs }, null, 1))
await b.close()