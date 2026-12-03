import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { __game.start(); __game.god(true) })
await new Promise(r => setTimeout(r, 600))

// 1) 徒手挖土块：清空手持格，指向脚边土块按住左键
const mine = await p.evaluate(async () => {
  __game.setSlot(0, null)
  const g = __game.G, pl = g.player
  const tx = Math.floor(pl.x) + 1, ty = Math.floor(pl.y + pl.h / 2)
  const before = __game.tileAt(tx, ty)
  __game.inp.mwx = tx + .5; __game.inp.mwy = ty + .5; __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 2500))
  __game.inp.lmb = false
  return { before, after: __game.tileAt(tx, ty), sel: pl.sel, held: pl.bar[pl.sel] }
})
console.log('BARE_MINE', JSON.stringify(mine))

// 2) 徒手打怪：召唤 Boss，空手挥击应造成 ~5% 攻击力伤害
const atk = await p.evaluate(async () => {
  __game.summon(0)
  await new Promise(r => setTimeout(r, 300))
  const g = __game.G
  const boss = g.mobs.find(m => m.boss)
  __game.tp(boss.x - 1.2, boss.y - 1)
  const hp0 = boss.hp
  __game.inp.mwx = boss.x; __game.inp.mwy = boss.y; __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 1600))
  __game.inp.lmb = false
  return { hp0, hp1: boss.hp, atk: g.player.atk, bars: __scene.mobHpTxt.size, poiseHud: !!document.querySelector('.bosspoise'), bossPoise: __store.boss && __store.boss.poiseMax }
})
console.log('BARE_ATK', JSON.stringify(atk))
await p.screenshot({ path: 'shots/bare-bars.png' })

// 3) 小怪血条：等刷怪或直接看 Boss 头顶条 + 数字
const fps = await p.evaluate(() => __game.fps())
console.log('FPS', fps.toFixed(1), 'ERRS', errs.length ? JSON.stringify(errs) : 'none')
await b.close()