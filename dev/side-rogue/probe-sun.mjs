import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(500)
const out = []
for (const [tod, name] of [[150, 'sun-06'], [600, 'sun-12'], [1050, 'sun-18'], [1500, 'sun-00']]) {
  await p.evaluate(t => { __game.G.tod = t; __game.G.weather.type = 'CLEAR' }, tod)
  await sleep(600)
  const clock = await p.evaluate(() => (document.querySelector('.env') || {}).textContent || '')
  out.push({ tod, clock: clock.replace(/\s+/g, ' ').trim() })
  await p.screenshot({ path: `shots/${name}.png` })
}
console.log(JSON.stringify({ out, errs }))
await b.close()