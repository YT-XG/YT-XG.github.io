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
const before = await p.evaluate(() => {
  const s = document.querySelector('.stats')
  return { txt: s.innerText, w: Math.round(s.getBoundingClientRect().width), hard: !!document.querySelector('.hardtag') }
})
console.log('M-BEFORE', JSON.stringify(before))
await p.evaluate(async () => { __game.enterHard(); await new Promise(r => setTimeout(r, 600)) })
await sleep(1200)
const after = await p.evaluate(() => {
  const s = document.querySelector('.stats'), t = document.querySelector('.hardtag')
  const r = t && t.getBoundingClientRect()
  return {
    txt: s.innerText, sw: Math.round(s.getBoundingClientRect().width),
    tag: t ? { txt: t.innerText, w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right) } : null,
    hard: __game.hard(), ore: __game.oreCount()
  }
})
console.log('M-AFTER ', JSON.stringify(after))
// 背包：困难装备是否已进合成栏
await p.evaluate(() => { __store.invOpen = true })
await sleep(700)
const inv = await p.evaluate(() => {
  const cards = [...document.querySelectorAll('.craftgroup')].map(g => ({ cat: (g.querySelector('.ghead2,.chead,.cat') || {}).innerText || '', n: g.querySelectorAll('.ric').length }))
  const txt = document.querySelector('.craftscroll') ? document.querySelector('.craftscroll').innerText : ''
  return { hellInList: /狱炎剑|狱炎甲/.test(txt), voodooInList: /血腥娃娃/.test(txt), groups: cards, head: txt.slice(0, 80) }
})
console.log('M-INV   ', JSON.stringify(inv))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/hell-mobile.png' })
await p.evaluate(() => { __store.invOpen = false })
await sleep(400)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/hell-mobile-hud.png' })
console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
await b.close()
