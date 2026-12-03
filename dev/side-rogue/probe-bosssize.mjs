import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(600)
const info = await p.evaluate(async () => {
  __game.setStage(4)
  __game.give('血腥娃娃', 1)
  __game.tp(200, 165)
  await new Promise(r => setTimeout(r, 150))
  __game.useVoodoo()
  await new Promise(r => setTimeout(r, 900))
  const s = __scene
  const m = __game.G.mobs.find(x => x.boss && !x.dead)
  const spr = m ? s.mobSpr.get(m) : null
  return {
    tex: spr ? [spr.width, spr.height] : null,
    display: spr ? [Math.round(spr.displayWidth), Math.round(spr.displayHeight)] : null,
    scale: spr ? spr.scaleX : null,
    frame: spr ? [spr.frame.width, spr.frame.height] : null,
    zoom: s.cam.zoom, boss: m ? [m.w, m.h] : null,
    tilePx: 16 * s.cam.zoom
  }
})
console.log('SPR', JSON.stringify(info))
await b.close()
