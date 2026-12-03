import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => {
  localStorage.clear(); __game.start()
  __game.give('铁', 40); __game.give('铜', 20)
  __game.craft('铁甲'); __game.craft('铁盔'); __game.craft('铁裤'); __game.craft('铁靴')
  const inv = __game.G.player.inv
  for (const k of Object.keys(inv)) if (/^铁(甲|盔|裤|靴)/.test(k)) __game.equip(k)
  __store.invOpen = true
})
await sleep(600)
const fit = await p.evaluate(() => {
  const col = document.querySelector('.eqcol')
  const panel = col.closest('.ipanel')
  return { colW: col.getBoundingClientRect().width, panelW: panel.getBoundingClientRect().width, overflow: col.getBoundingClientRect().width > panel.getBoundingClientRect().width }
})
await p.screenshot({ path: 'shots/equip-mobile.png' })
console.log(JSON.stringify({ fit, errs }))
await b.close()