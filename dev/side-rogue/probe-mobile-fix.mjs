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

const layout = await p.evaluate(() => {
  const pick = s => { const o = document.querySelector(s); if (!o) return null; const r = o.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }
  const hits = [...document.querySelectorAll('.eqhint')].map(o => {
    const r = o.getBoundingClientRect(), cx = Math.round(r.x + r.width / 2), cy = Math.round(r.y + r.height / 2)
    const at = document.elementFromPoint(cx, cy)
    return { txt: o.innerText.replace(/\n/g, ''), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], hitSelf: at === o || o.contains(at), hit: at ? at.tagName + '.' + (at.className || '') : null }
  })
  const joy = document.querySelector('.joy'), jr = joy.getBoundingClientRect()
  return { vw: innerWidth, vh: innerHeight, hints: hits, joy: pick('.joy'), knob: pick('.joyknob'), tbtns: pick('.tbtns'), hotbar: pick('.hotbar'), isTouch: __store.isTouch }
})
console.log('LAYOUT', JSON.stringify(layout, null, 1))

// 1) 背包按钮
const c1 = await p.evaluate(() => { const o = [...document.querySelectorAll('.eqhint')].find(x => x.innerText.includes('背包')); const r = o.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
await p.touchscreen.tap(c1.x, c1.y); await sleep(500)
console.log('TAP 背包 →', JSON.stringify(await p.evaluate(() => ({ invOpen: __store.invOpen }))))

// 关掉，去商店门口
await p.evaluate(() => { __store.invOpen = false })
await sleep(300)
await p.evaluate(() => { const s = __game.shop(); __game.tp(s.x + 2, s.y - 1) })
await sleep(700)
const nearShop = await p.evaluate(() => ({ nearShop: __store.nearShop, nearChest: __store.nearChest }))
const c2 = await p.evaluate(() => { const o = [...document.querySelectorAll('.eqhint')].find(x => x.innerText.includes('商店')); if (!o) return null; const r = o.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })
if (c2) { await p.touchscreen.tap(c2.x, c2.y); await sleep(500) }
console.log('SHOP', JSON.stringify(nearShop), 'TAP 商店 →', JSON.stringify(await p.evaluate(() => ({ shopOpen: __store.shopOpen }))))

// 2) 摇杆：按在圆心右侧 / 左侧 / 中心
await p.evaluate(() => { __store.shopOpen = false; __store.invOpen = false })
await sleep(300)
const joyRes = await p.evaluate(async () => {
  const el = document.querySelector('.joy'), r = el.getBoundingClientRect()
  const cx = r.x + r.width / 2, cy = r.y + r.height / 2
  const mk = (t, x) => new PointerEvent(t, { pointerId: 9, clientX: x, clientY: cy, bubbles: true, pointerType: 'touch', isPrimary: true, buttons: 1 })
  const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  const out = {}
  el.dispatchEvent(mk('pointerdown', cx + r.width * 0.4))
  await raf()
  out.right = +__game.inp.joyX.toFixed(2)
  out.knobRight = getComputedStyle(document.querySelector('.joyknob')).transform
  el.dispatchEvent(mk('pointermove', cx - r.width * 0.4))
  await raf()
  out.left = +__game.inp.joyX.toFixed(2)
  out.knobLeft = getComputedStyle(document.querySelector('.joyknob')).transform
  el.dispatchEvent(mk('pointermove', cx))
  await raf()
  out.center = +__game.inp.joyX.toFixed(2)
  el.dispatchEvent(mk('pointerup', cx))
  await raf()
  out.released = { active: __game.inp.joyActive, x: __game.inp.joyX, knob: getComputedStyle(document.querySelector('.joyknob')).transform }
  return out
})
console.log('JOY', JSON.stringify(joyRes, null, 1))

// 摇杆真按下去后角色是否真位移（left 键在左半圈）
const move = await p.evaluate(() => { const p0 = __game.G.player.x; return { x0: p0 } })
await p.evaluate(() => { __game.inp.joyActive = true; __game.inp.joyX = 1 })
await sleep(500)
const move2 = await p.evaluate(() => { __game.inp.joyActive = false; __game.inp.joyX = 0; return { x: __game.G.player.x } })
console.log('MOVE dt', JSON.stringify({ from: move.x0.toFixed(2), to: move2.x.toFixed(2) }))

await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/m-after.png' })
// 手机打开背包面板的样子
await p.touchscreen.tap(c1.x, c1.y); await sleep(700)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/m-inv.png' })
console.log('ERR', JSON.stringify(await p.evaluate(() => window.__errs || null)))
await b.close()
