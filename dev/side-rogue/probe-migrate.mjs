import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const errs = []
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __game.give('铁', 20); __game.craft('铁甲'); __game.save() })
await p.close()   // 旧页关闭时的自动存档写的是同一份状态，不影响下一步手工改档
const q = await b.newPage()
await q.setViewport({ width: 1280, height: 720 })
q.on('pageerror', e => errs.push(e.message))
await q.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await q.waitForFunction('window.__ready === true', { timeout: 30000 })
// 未开局页不会自动存档：改旧档结构后同页跳转 resume
await q.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('side-rogue-save-v1'))
  s.p.equip = { armor: '铁甲', acc: ['矿工头盔', '疾风靴'] }
  localStorage.setItem('side-rogue-save-v1', JSON.stringify(s))
})
await q.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html?resume=1')
await q.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(600)
const m = await q.evaluate(() => {
  const eq = __game.G.player.equip
  return { head: eq.head, armor: eq.armor, pants: eq.pants, boots: eq.boots, acc: eq.acc, def: __game.G.player.def }
})
console.log(JSON.stringify({ m, errs }))
await b.close()