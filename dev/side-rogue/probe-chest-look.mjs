import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(400)
// 找一个遗迹宝箱（地表附近），开箱并截图
const pos = await p.evaluate(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const c = __game.POI.chests.find(o => o.y < 80 && o.x > 240 && o.x < 280) || __game.POI.chests[0]
  __game.god(true); __game.G.tod = 540; __game.setWeather('CLEAR')
  __game.tp(c.x - 1.5, c.y - 1)
  await sleep(500)
  // 反复开到出饰品为止
  for (let i = 0; i < 8; i++) {
    const n0 = __game.G.drops.length
    __game.tp(c.x - 1.5, c.y - 1)
    __game.openChest()
    await sleep(200)
    const got = __game.G.drops.slice(n0).map(d => d.item)
    if (got.some(s => !['铜', '铁', '银', '金', '凝胶', '药水', '火把', '霜晶'].includes(s.split('@')[0]))) return { x: c.x, y: c.y, got }
  }
  return { x: c.x, y: c.y, got: [] }
})
await sleep(600)
await p.screenshot({ path: 'shots/deco-chest.png' })
console.log(JSON.stringify(pos))
await b.close()
