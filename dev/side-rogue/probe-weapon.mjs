import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(400)

const setup = async (wid) => p.evaluate(async (wid) => {
  const G = __game.G, P = G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  G.mobs.length = 0
  __game.god(true); __game.setWeather('CLEAR')
  const shop = __game.shop()
  P.x = shop.x - 4; P.y = shop.y - 4; P.vx = 0; P.vy = 0
  P.bar[1] = wid; P.sel = 1
  P.inv[wid] = (P.inv[wid] || 0) + 1
  for (let i = 0; i < 40 && !P.onGround; i++) await sleep(100)
  P.face = 1; P.cd = 0
  __game.spawn('slime', 1)
  await sleep(150)
  const m = G.mobs[G.mobs.length - 1]
  if (!m) return { err: 'no mob' }
  m.hp = m.hpMax = 99999; m.def = 0   // 不被打死，方便测位移
  m.x = P.x + 1.2; m.y = P.y; m.vx = 0; m.vy = 0
  window.__mob = m
  await sleep(100)
  m.x = P.x + 1.2; m.vx = 0
  return { x0: +m.x.toFixed(2), scr: __game.screen(P.x + 2, P.y) }
}, wid)

const run = async (wid) => {
  const a = await setup(wid)
  if (a.err) return { wid, err: a.err }
  await p.mouse.move(a.scr.sx, a.scr.sy)
  await p.mouse.down()
  const samples = []
  for (let i = 0; i < 12; i++) {
    samples.push(await p.evaluate(() => { const m = window.__mob; return { x: +m.x.toFixed(2), vx: +m.vx.toFixed(2), kbv: +(m.kbVx || 0).toFixed(2), kbt: +(m.kbT || 0).toFixed(2) } }))
    await sleep(25)
  }
  await p.mouse.up()
  const push = Math.max(...samples.map(s => s.x)) - a.x0
  const kb = samples.find(s => s.kbv !== 0)
  return { wid, x0: a.x0, maxPush: +push.toFixed(2), kbVx: kb ? kb.kbv : 0 }
}
const res = []
for (const w of ['木剑', '铁剑', '陨铁剑', '木弓', '魔晶弓', '霜晶法杖']) res.push(await run(w))

await p.evaluate(() => {
  const P = __game.G.player
  const list = ['木剑', '铜剑', '铁剑', '银剑', '魔晶剑', '陨铁剑', '木弓', '铁弓', '魔晶弓', '霜晶法杖', '魔晶法杖']
  list.forEach((w, i) => { P.inv[w] = (P.inv[w] || 0) + 1; if (i < 8) P.bar[i] = w })
  __store.invOpen = true
})
await sleep(700)
await p.screenshot({ path: 'shots/weapon-icons.png' })
await p.evaluate(() => { __store.invOpen = false; __game.G.tod = 200 })
await sleep(400)
await p.screenshot({ path: 'shots/weapon-bar.png' })
console.log(JSON.stringify({ res, errs }))
await b.close()
