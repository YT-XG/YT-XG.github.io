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
const res = await p.evaluate(() => {
  const out = {}
  // 1) 祭坛/神龛数量
  let altars = 0
  for (let x = 0; x < 960; x++) for (let y = 0; y < 200; y++) if (__game.tileAt(x, y) === 17) altars++
  out.altars = altars
  out.chests = __game.POI.chests.length
  // 2) 宝箱掉落抽样：直接调用 openNearChest 附近 40 次不同宝箱
  const G = __game.G, P = G.player
  const got = {}
  for (const c of __game.POI.chests.slice(0, 40)) {
    P.x = c.x; P.y = c.y
    const n0 = G.drops.length
    __game.openChest()
    for (let i = n0; i < G.drops.length; i++) {
      const it = G.drops[i].item.split('@')[0]
      got[it] = (got[it] || 0) + 1
    }
  }
  out.chestLoot = got
  return out
})
// 3) 反伤：怪物贴身攻击，看它自己是否掉血
const thorn = await p.evaluate(async () => {
  const G = __game.G, P = G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  G.mobs.length = 0
  __game.god(true)
  if (P.equip.acc[0]) __game.unequip('acc0')
  __game.give('荆棘护腕', 1)
  __game.equip('荆棘护腕')
  return { equipped: P.equip.acc[0], thorns: P.thorns }
})
const thorn2 = await p.evaluate(async () => {
  const G = __game.G, P = G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  __game.god(false)
  __game.spawn('slime', 1)
  await sleep(150)
  const m = G.mobs[0]
  m.x = P.x + 1.1; m.y = P.y
  const mh0 = m.hp
  P.iframe = 0
  // 让怪贴脸打 3 秒
  for (let i = 0; i < 30; i++) { m.x = P.x + 1.1; m.y = P.y; await sleep(100) }
  return { mh0, mh1: Math.round(m.hp), php: Math.round(P.hp), dealt: Math.round(mh0 - m.hp) }
})
console.log(JSON.stringify({ res, thorn, thorn2, errs }))
await b.close()
