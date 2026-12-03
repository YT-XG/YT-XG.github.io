import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 900, height: 414, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(800)
await p.evaluate(() => {
  for (const it of ['铁甲', '铁盔', '铁裤', '铁靴', '唤灵铃']) __game.give(it, 1)
  for (const it of ['铁甲', '铁盔', '铁裤', '铁靴', '唤灵铃']) __game.equip(it)
  __game.spawn('slime', 1)
})
await sleep(900)
const hud = await p.evaluate(() => {
  const mp = document.querySelector('.mpbar'), hp = document.querySelector('.hpbar')
  const a = mp && mp.getBoundingClientRect(), h = hp && hp.getBoundingClientRect()
  return { mp: a ? [Math.round(a.width), Math.round(a.height), Math.round(a.top)] : null, hp: h ? [Math.round(h.width), Math.round(h.height), Math.round(h.top)] : null, txt: mp ? mp.innerText : '', minions: __store.minions }
})
console.log('MOBILE-HUD', JSON.stringify(hud))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/sets-mobile.png' })
// 打开背包看套装块在窄屏的排版
await p.evaluate(() => { __store.invOpen = true })
await sleep(700)
const rows = await p.evaluate(() => [...document.querySelectorAll('.setrow')].map(o => { const r = o.getBoundingClientRect(); return { txt: o.innerText.replace(/\n/g, ' / '), w: Math.round(r.width), h: Math.round(r.height) } }))
console.log('MOBILE-SETROW', JSON.stringify(rows))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/sets-mobile-inv.png' })
console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
await b.close()
