import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const logs = []
p.on('pageerror', e => logs.push('PAGEERROR ' + e.message))
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
const target = await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  const mats = { 魔晶: 300, 金: 300, 铁: 300, 凝胶: 300, 银: 80, 兽皮: 80, 冰核: 40, 霜晶: 80, 铜: 80, 腐化组织: 40 }
  for (const [k, v] of Object.entries(mats)) P.inv[k] = (P.inv[k] || 0) + v
  for (const id of ['狂战项链', '守誓护符', '夜视护目镜', '荆棘护腕', '轻羽靴', '魔晶剑', '魔晶甲', '魔晶盔']) for (let i = 0; i < 3; i++) __game.craft(id)
  __store.invOpen = true
  // 优先展示传说/史诗的饰品
  const ids = Object.keys(P.inv).filter(x => x.includes('@') && __game.eq(x).slot === 'acc')
  ids.sort((a, b) => __game.eq(b).q - __game.eq(a).q)
  return ids[0]
})
await sleep(900)
const cell = await p.evaluate(id => {
  const c = [...document.querySelectorAll('.bagcell')].find(o => o.dataset.item === id)
  if (!c) return null
  const r = c.getBoundingClientRect()
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
}, target)
if (cell) { await p.mouse.move(cell.x, cell.y); await sleep(450) }
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/affix-tip.png' })
console.log('SHOT affix-tip', target)

// 手机端（横屏，游戏要求横屏）
await p.setViewport({ width: 820, height: 400, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await sleep(1000)
await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  const mats = { 魔晶: 300, 金: 300, 铁: 300, 凝胶: 300, 银: 80, 兽皮: 80, 冰核: 40, 霜晶: 80, 铜: 80, 腐化组织: 40 }
  for (const [k, v] of Object.entries(mats)) P.inv[k] = (P.inv[k] || 0) + v
  for (const id of ['狂战项链', '守誓护符', '夜视护目镜', '荆棘护腕', '轻羽靴', '魔晶剑', '魔晶甲', '魔晶盔']) for (let i = 0; i < 3; i++) __game.craft(id)
  __store.menu = false; __store.invOpen = true
})
await sleep(1000)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/affix-mobile.png' })
console.log('SHOT affix-mobile')

// 世界内丢弃
await p.setViewport({ width: 1280, height: 720 })
await sleep(700)
await p.evaluate(() => {
  __store.menu = false; __store.invOpen = false
  const P = __game.G.player
  if (!__game.G.started) __game.start()
  P.sel = P.bar.indexOf(null)
  __game.give('魔晶', 6)
  __game.drop('魔晶', 5)
})
await sleep(800)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/drop-world.png' })
console.log('SHOT drop-world', 'LOGS', JSON.stringify(logs), 'FPS', await p.evaluate(() => Math.round(__game.fps())))
await b.close()
