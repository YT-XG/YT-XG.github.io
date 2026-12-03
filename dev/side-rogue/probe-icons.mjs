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
await p.evaluate(() => {
  localStorage.clear(); __game.start()
  __game.give('铁', 40); __game.give('铜', 20); __game.give('魔晶', 10); __game.give('金', 10)
  __game.craft('铁剑'); __game.craft('铁甲'); __game.craft('铁盔'); __game.craft('魔晶弓')
  const inv = __game.G.player.inv
  for (const k of Object.keys(inv)) if (/^铁(甲|盔)/.test(k)) __game.equip(k)
  for (let i = 0; i < 6; i++) __game.spawn('slime', 5)
  __game.killAll()
})
await sleep(900)
await p.screenshot({ path: 'shots/icons-world.png' })
await p.evaluate(() => { __store.invOpen = true })
await sleep(500)
const ui = await p.evaluate(() => ({
  bagImgs: document.querySelectorAll('.bagcell img.iimg').length,
  hotImgs: document.querySelectorAll('.hotbar img.iimg').length,
  eqImgs: document.querySelectorAll('.eqcell img.iimg').length,
  craftImgs: document.querySelectorAll('.rcard img.iimg').length,
  broken: [...document.querySelectorAll('img.iimg')].filter(i => !i.complete || i.naturalWidth === 0).length
}))
await p.screenshot({ path: 'shots/icons-inv.png' })
await p.evaluate(() => { __store.invOpen = false; __store.shopOpen = true })
await sleep(400)
await p.screenshot({ path: 'shots/icons-shop.png' })
console.log(JSON.stringify({ ui, errs }))
await b.close()