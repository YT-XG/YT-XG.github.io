import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => __game.start())
await new Promise(r => setTimeout(r, 800))
const fresh = await p.evaluate(() => document.querySelectorAll('.hotbar .slot').length)
// 模拟用户状态：把 2-6 号格清空（拖回背包的效果）
await p.evaluate(() => { for (let i = 1; i <= 5; i++) __game.setSlot(i, null) })
await new Promise(r => setTimeout(r, 400))
const cleared = await p.evaluate(() => ({ dom: document.querySelectorAll('.hotbar .slot').length, bar: __game.G.player.bar }))
// 一键恢复
await p.evaluate(() => __game.resetBar())
await new Promise(r => setTimeout(r, 400))
const restored = await p.evaluate(() => ({ dom: document.querySelectorAll('.hotbar .slot').length, bar: __game.G.player.bar }))
console.log(JSON.stringify({ fresh, cleared, restored, errs }))
await b.close()