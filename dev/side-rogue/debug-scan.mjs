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
  const WOOD = 7, CHEST = 19, ALTAR = 17, LAVA = 13, TORCH = 14
  const spots = {}
  for (let x = 0; x < 960; x++) for (let y = 0; y < 200; y++) {
    const t = __game.tileAt(x, y)
    if (t === CHEST || t === ALTAR || t === TORCH) (spots[t] ||= []).push([x, y])
  }
  // 建筑特征：木柱高度（连续的 WOOD 竖直段）
  const pillars = []
  for (let x = 0; x < 960; x++) {
    let run = 0
    for (let y = 40; y < 120; y++) {
      if (__game.tileAt(x, y) === WOOD) run++
      else { if (run >= 4) pillars.push([x, y - run, run]); run = 0 }
    }
  }
  const chests = __game.POI.chests.map(c => [c.x, c.y])
  return { chestCount: chests.length, chests, altars: spots[ALTAR] || [], torches: spots[TORCH] || [], pillars: pillars.slice(0, 40) }
})
console.log(JSON.stringify(out, null, 1).slice(0, 6000))
await b.close()
