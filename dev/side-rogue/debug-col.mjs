import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(300)
const out = await p.evaluate(() => {
  const r = {}
  for (const cx of [120, 160, 200, 256, 344, 480, 784, 832, 896, 944]) {
    const col = []
    for (let y = 40; y < 110; y++) col.push(__game.tileAt(cx, y))
    // 找第一个非空（地表）与是否有 WOOD(7)
    const surfY = col.findIndex(t => t !== 0) + 40
    r[cx] = { surfY, wood: col.reduce((a, t) => a + (t === 7 ? 1 : 0), 0), air: col.reduce((a, t) => a + (t === 0 ? 1 : 0), 0) }
  }
  return r
})
console.log(JSON.stringify(out))
await b.close()
