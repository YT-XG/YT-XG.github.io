import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  for (const w of ['木剑', '铁剑', '铁弓', '轻羽靴', '狂战项链', '荆棘护腕']) P.inv[w] = (P.inv[w] || 0) + 1
  __store.invOpen = true
})
await sleep(700)
// 找背包第一格与右侧合成卡的位置
const spots = await p.evaluate(() => {
  const cells = [...document.querySelectorAll('.bagcell')]
  const cards = [...document.querySelectorAll('.scard, .rcard')]
  const box = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } }
  return {
    bag0: cells[0] ? box(cells[0]) : null,
    bagMid: cells[3] ? box(cells[3]) : null,
    cardLeft: cards[0] ? box(cards[0]) : null,
    cardRight: cards[1] ? box(cards[1]) : null
  }
})
const tipInfo = async () => p.evaluate(() => {
  const t = document.querySelector('.itemtip')
  if (!t) return null
  const r = t.getBoundingClientRect()
  return { x: +r.x.toFixed(0), y: +r.y.toFixed(0), w: +r.width.toFixed(0), h: +r.height.toFixed(0), name: (t.querySelector('.tname') || {}).textContent, lines: [...t.querySelectorAll('.tline')].map(o => o.textContent) }
})
const hover = async (pt, name, wait = 400) => {
  if (!pt) return null
  await p.mouse.move(pt.x, pt.y)
  await sleep(wait)
  const t = await tipInfo()
  await p.screenshot({ path: `shots/tip-${name}.png` })
  return t
}
const r = {
  bag0: await hover(spots.bag0, 'bag0'),
  bagMid: await hover(spots.bagMid, 'bagmid'),
  cardLeft: await hover(spots.cardLeft, 'cardleft'),
  cardRight: await hover(spots.cardRight, 'cardright')
}
console.log(JSON.stringify({ spots, r, errs }))
await b.close()
