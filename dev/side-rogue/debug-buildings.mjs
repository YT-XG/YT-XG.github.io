import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(300)
const dump = async (x0, x1, y0, y1) => p.evaluate((x0, x1, y0, y1) => {
  const rows = []
  for (let y = y0; y <= y1; y++) {
    let s = String(y).padStart(3) + ' '
    for (let x = x0; x <= x1; x++) {
      const t = __game.tileAt(x, y)
      const map = { 0: '.', 1: 'g', 2: 'd', 3: '#', 4: 's', 5: 'n', 6: 'i', 7: 'W', 8: 'L', 9: 'c', 10: 'f', 11: 'G', 12: 'Y', 13: '~', 14: 't', 15: 'e', 16: 'h', 17: 'A', 18: 'r', 19: 'C', 20: 'x', 21: 'b', 22: 'T', 23: '|', 24: 'S', 25: 'F', 26: 'O', 27: 'M' }
      s += map[t] || '?'
    }
    rows.push(s)
  }
  return rows.join('\n')
}, x0, x1, y0, y1)
// 小屋 sc(250)、营地 sc(430)、矿洞 sc(200)、遗迹 sc(320)
const sc = v => Math.round(v * (960 / 1200))
for (const [name, v] of [['house250', 250], ['mine200', 200], ['camp430', 430], ['ruin320', 320], ['shrine980', 980]]) {
  const cx = sc(v)
  const s = await p.evaluate(cx => {
    let sy = 60
    for (let x = cx - 3; x <= cx + 3; x++) { let y = 0; while (y < 190 && __game.tileAt(x, y) === 0) y++; sy = Math.min(sy, y) }
    return sy
  }, cx)
  console.log('=== ' + name + ' surf~' + s)
  console.log(await dump(cx - 9, cx + 9, s - 11, s + 4))
}
// 宝箱统计
const chests = await p.evaluate(() => {
  const POI = __game.POI
  const buckets = { '地表(±3)': 0, '地下4-15': 0, '地下15+': 0 }
  return POI.chests.map(c => [c.x, c.y]).slice(0, 40)
})
console.log('chests=' + chests.length)
await b.close()
