import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const t0 = Date.now()
await p.goto('https://yt-xg.github.io/games/side-rogue/?v=' + Date.now(), { waitUntil: 'domcontentloaded' })
await p.waitForFunction('window.__ready === true', { timeout: 40000 })
const r = await p.evaluate(() => ({
  enterHard: typeof (window.__game && window.__game.enterHard),
  hard: typeof (window.__game && window.__game.hard),
  oreCount: typeof (window.__game && window.__game.oreCount),
  voodoo: typeof (window.__game && window.__game.useVoodoo),
  hellEq: !!window.__game.eq('狱炎剑'),
  boss5: window.__game.eq('血腥娃娃'),
  statsTxt: document.body.innerText.includes('Boss0/5')
}))
console.log('LIVE', JSON.stringify(r), 'load', Date.now() - t0, 'ms')
console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
await b.close()
