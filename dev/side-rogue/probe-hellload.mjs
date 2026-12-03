import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const J = o => JSON.stringify(o)
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })

// 1) 造一个困难模式存档
const before = await p.evaluate(async () => {
  localStorage.clear(); __game.start(); __store.menu = false
  __game.setStage(4); __game.god(true)
  __game.give('血腥娃娃', 2)
  __game.tp(200, 165)
  await new Promise(r => setTimeout(r, 150))
  __game.useVoodoo()
  await new Promise(r => setTimeout(r, 700))
  __game.killBoss()
  await new Promise(r => setTimeout(r, 500))
  __game.give('狱炎矿', 12)
  __game.tp(350, 60)
  __game.save()
  const raw = localStorage.getItem('side-rogue-save-v1')
  return { hard: __game.hard(), ore: __game.oreCount(), saveKB: +(raw.length / 1024).toFixed(1), seed: __game.G.seed }
})
console.log('BEFORE ', J(before))

// 2) 续档重载
await p.goto(URL + '?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(900)
const after = await p.evaluate(() => ({
  hard: __game.hard(), wall: __game.wallAwoken(), stage: __game.G.stage,
  ore: __game.oreCount(), invHell: __game.G.player.inv['狱炎矿'] || 0,
  tag: (document.querySelector('.hardtag') || {}).innerText || '',
  stats: (document.querySelector('.stats') || {}).innerText || '',
  seed: __game.G.seed
}))
console.log('AFTER  ', J(after))
console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
await b.close()
