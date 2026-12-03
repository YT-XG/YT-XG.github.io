import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(900)

// toast 不该挡住屏幕中央的挖矿点击
await p.evaluate(() => { __store.toasts.push({ id: 'probe', t: '回归检查：toast 不应挡点击' }) })
await sleep(200)
const toastHit = await p.evaluate(() => {
  const t = document.querySelector('.toast')
  if (!t) return 'no-toast'
  const r = t.getBoundingClientRect()
  const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  return at ? at.tagName + '.' + (at.className || '') : null
})
console.log('TOAST_HIT', toastHit)

// 桌面点击"背包"仍可用
const c = await p.evaluate(() => { const o = document.querySelector('.eqhint'); const r = o.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: o.innerText } })
await p.mouse.click(c.x, c.y); await sleep(400)
console.log('DESKTOP 背包', JSON.stringify({ txt: c.txt.replace(/\n/g, ''), invOpen: await p.evaluate(() => __store.invOpen) }))
await p.evaluate(() => { __store.invOpen = false }); await sleep(300)

// 键盘 E / F 仍正常
await p.keyboard.press('KeyE'); await sleep(400)
const kb = await p.evaluate(() => __store.invOpen)
await p.keyboard.press('KeyE'); await sleep(300)
console.log('KEY E →', kb)

// 与摇杆互不干扰：joyActive 桌面为 false，鼠标移动不该改 joyX
await p.mouse.move(300, 500); await sleep(100)
console.log('JOYX idle', await p.evaluate(() => __game.inp.joyX))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/desk-regress.png' })
console.log('ERR', JSON.stringify(await p.evaluate(() => window.__errs || null)))
await b.close()
