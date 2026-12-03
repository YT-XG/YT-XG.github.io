import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(800)
const r = await p.evaluate(async () => {
  // 三只灵体（银誓 4 件 + 唤灵铃 叠满），旁边放一只怪，看血量掉多少
  for (const it of ['银甲', '银盔', '银裤', '银靴', '唤灵铃']) __game.give(it, 1)
  for (const it of ['银甲', '银盔', '银裤', '银靴', '唤灵铃']) __game.equip(it)
  const pl = __game.G.player
  const m = __game.spawn('slime', 1)
  m.def = 0
  const hp0 = m.hp
  const log = []
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 400))
    log.push({ t: i * 0.4, hp: Math.round(m.hp), minions: __game.G.minions.length, projs: __game.G.projs.filter(x => x.type === 'spirit').length })
  }
  return { minions: pl.minions, summonMul: +pl.summonMul.toFixed(2), hp0, hpNow: Math.round(m.hp), dmg: Math.round((hp0 - m.hp)), log }
})
console.log(JSON.stringify(r, null, 1))
await b.close()
