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
const r = await p.evaluate(() => {
  const G = __game.G, P = G.player, POI = __game.POI
  const res = {}
  res.chestCount = POI.chests.length
  // 建筑特征抽样：数世界里的木/岩浆/祭坛瓦片
  let wood = 0, lava = 0, altar = 0, chestT = 0
  for (let x = 0; x < 200; x++) for (let y = 20; y < 190; y++) {
    const t = __game.tileAt(x, y)
    if (t === 8) wood++
  }
  res.sample = { wood }
  // 二段跳鞋
  P.inv['轻羽靴'] = 1; __game.equip('轻羽靴')
  res.boots = P.equip.boots; res.maxAirJumps = P.maxAirJumps
  // 增伤 / 吸血 / 反伤 / 经验 / 金币
  for (const id of ['狂战项链', '嗜血指环', '荆棘护腕', '学者吊坠', '守财奴钱袋']) { P.inv[id] = 1; __game.equip(id) }
  res.mul = { dmg: +P.dmgMul.toFixed(3), lifesteal: +P.lifesteal.toFixed(3), thorns: +P.thorns.toFixed(3), xp: +P.xpMul.toFixed(3), gold: +P.goldMul.toFixed(3) }
  res.accFilled = P.equip.acc.filter(Boolean).length
  res.defNow = P.def
  res.desc = __game.eq('轻羽靴').desc
  return res
})
// 二段跳实机：空中再按一次跳
const jump = await p.evaluate(async () => {
  const P = __game.G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const trial = async (airJumps) => {
    P.x = 350.5; P.y = 30; P.vy = 2; P.onGround = false; P.coyote = 0
    P.airJumps = airJumps; P.prevJump = false
    await sleep(80)
    const vy0 = P.vy
    __game.inp.keys.Space = true
    await sleep(90)
    __game.inp.keys.Space = false
    await sleep(90)
    return { vy0: +vy0.toFixed(2), vy1: +P.vy.toFixed(2), airJumps: P.airJumps }
  }
  const noBoots = await trial(0)
  const withBoots = await trial(P.maxAirJumps)
  return { noBoots, withBoots, max: P.maxAirJumps }
})
// 吸血实机：召唤 1 级怪，砍一刀看血量回升
const lifesteal = await p.evaluate(async () => {
  const G = __game.G, P = G.player
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  __game.spawn('slime', 1)
  await sleep(200)
  const m = G.mobs[G.mobs.length - 1]
  P.hp = Math.round(P.hpMax * .5)
  const before = P.hp
  m.x = P.x + 1.2; m.y = P.y
  __game.inp.mouseDown = true; __game.inp.lmb = true
  await sleep(400)
  __game.inp.mouseDown = false; __game.inp.lmb = false
  return { before, after: P.hp, mobHp: Math.round(m.hp) }
})
// 截图：小屋(200) / 矿洞(160) / 遗迹(256) / 神龛(784) / 地牢(地下宝箱) / 背包饰品
const shoot = async (x, y, name) => { await p.evaluate((x, y) => { __game.tp(x, y) }, x, y); await sleep(700); await p.screenshot({ path: `shots/${name}.png` }) }
await p.evaluate(() => { __game.G.tod = 520; __game.G.weather.type = 'CLEAR'; __game.god(true) })
await shoot(200, 55, 'deco-house')
await shoot(160, 55, 'deco-mine')
await shoot(256, 53, 'deco-ruin')
await shoot(784, 60, 'deco-shrine')
const dg = await p.evaluate(() => {
  const c = __game.POI.chests.filter(o => o.y > 110).sort((a, b) => a.y - b.y)[0]
  return c ? [c.x, c.y - 4] : [320, 120]
})
await shoot(dg[0], dg[1], 'deco-dungeon')
await p.evaluate(() => {
  __store.invOpen = true
})
await sleep(500)
await p.screenshot({ path: 'shots/deco-inv.png' })
console.log(JSON.stringify({ r, jump, lifesteal, errs }))
await b.close()
