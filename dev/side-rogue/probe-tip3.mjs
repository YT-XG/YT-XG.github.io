import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  for (const w of ['木剑', '铁弓', '轻羽靴']) P.inv[w] = (P.inv[w] || 0) + 1
  __store.invOpen = true
})
await sleep(700)
const cell = await p.evaluate(() => { const r = document.querySelectorAll('.bagcell')[1].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
await p.mouse.move(cell.x, cell.y)
await sleep(500)
const info = await p.evaluate(() => {
  const t = document.querySelector('.itemtip')
  if (!t) return { none: true }
  const r = t.getBoundingClientRect()
  const cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2)
  const at = document.elementFromPoint(cx, cy)
  const bodyCS = getComputedStyle(document.body)
  return {
    rect: { x: +r.x.toFixed(0), y: +r.y.toFixed(0), w: +r.width.toFixed(0), h: +r.height.toFixed(0) },
    atCenter: at ? at.tagName + '#' + at.id + '.' + at.className : null,
    bodyTransform: bodyCS.transform, bodyFilter: bodyCS.filter, bodyOverflow: bodyCS.overflow,
    offsetParent: t.offsetParent ? t.offsetParent.tagName : null,
    html: t.outerHTML.slice(0, 200),
    bodyChildren: [...document.body.children].map(o => o.tagName + '#' + (o.id || '') + '.' + (typeof o.className === 'string' ? o.className.split(' ')[0] : '')).slice(-8)
  }
})
console.log(JSON.stringify(info))
await b.close()
