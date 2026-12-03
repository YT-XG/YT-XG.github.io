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

const prep = withRing => p.evaluate(async (withRing) => {
  const G = __game.G, P = G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  G.mobs.length = 0
  __game.god(true); __game.setWeather('CLEAR')
  if (P.equip.acc[0]) __game.unequip('acc0')
  if (withRing) { P.inv['嗜血指环'] = 1; __game.equip('嗜血指环') }
  const shop = __game.shop()
  P.x = shop.x - 4; P.y = shop.y - 4; P.vx = 0; P.vy = 0
  P.bar[1] = '木剑'; P.sel = 1
  for (let i = 0; i < 40 && !P.onGround; i++) await sleep(100)
  P.face = 1; P.cd = 0; P.hp = Math.round(P.hpMax * .5)
  __game.spawn('slime', 1)
  await sleep(200)
  const m = G.mobs[0]
  m.x = P.x + 1.2; m.y = P.y; m.vx = 0; m.vy = 0
  await sleep(150)
  const scr = __game.screen(P.x + 2, P.y)
  return { hp0: P.hp, mhp0: m.hp, scr, lifesteal: P.lifesteal, onGround: P.onGround }
}, withRing)

const read = () => p.evaluate(() => {
  const P = __game.G.player, m = __game.G.mobs[0]
  return { hp1: P.hp, mhp1: m ? Math.round(m.hp) : null, heal: P.hp, face: P.face }
})

const run = async withRing => {
  const a = await prep(withRing)
  await p.mouse.move(a.scr.sx, a.scr.sy)
  await p.mouse.down()
  await sleep(800)
  await p.mouse.up()
  await sleep(100)
  const c = await read()
  return { hp0: a.hp0, hp1: c.hp1, heal: +(c.hp1 - a.hp0).toFixed(0), mhp0: a.mhp0, mhp1: c.mhp1, dealt: c.mhp1 == null ? null : Math.round(a.mhp0 - c.mhp1), ls: a.lifesteal, onGround: a.onGround, face: c.face }
}
const noRing = await run(false)
const withRing = await run(true)
console.log(JSON.stringify({ noRing, withRing, errs }))
await b.close()
