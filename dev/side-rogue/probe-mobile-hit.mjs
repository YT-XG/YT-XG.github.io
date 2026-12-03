import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 900, height: 414, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(900)
const info = await p.evaluate(() => {
  const hs = [...document.querySelectorAll('.eqhint')].map(o => {
    const r = o.getBoundingClientRect()
    const cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2)
    const at = document.elementFromPoint(cx, cy)
    return { text: o.innerText, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], hit: at ? at.tagName + '.' + (at.className || '') : null }
  })
  const joy = document.querySelector('.joy')
  const jr = joy && joy.getBoundingClientRect()
  return { hints: hs, joy: jr ? [Math.round(jr.x), Math.round(jr.y), Math.round(jr.width)] : null, isTouch: __store.isTouch, w: innerWidth, h: innerHeight }
})
console.log('BEFORE', JSON.stringify(info, null, 1))
// 尝试点击"背包"
const c = await p.evaluate(() => {
  const o = [...document.querySelectorAll('.eqhint')].find(x => x.innerText.includes('背包'))
  if (!o) return null
  const r = o.getBoundingClientRect()
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
})
if (c) { await p.mouse.click(c.x, c.y); await sleep(600) }
const after = await p.evaluate(() => ({ invOpen: __store.invOpen, menu: __store.menu }))
console.log('CLICK 背包 →', JSON.stringify(after))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/m-before.png' })
await b.close()
