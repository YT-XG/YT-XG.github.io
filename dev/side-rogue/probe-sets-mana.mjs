import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start(); __store.menu = false })
await sleep(800)

const J = o => JSON.stringify(o)

// ---- 1. 套装：穿铁卫 2/3/4 件，看乘区与档位 ----
await p.evaluate(() => { for (const it of ['铁甲', '铁盔', '铁裤', '铁靴']) __game.give(it, 1) })
const step = async (list, tag) => {
  const r = await p.evaluate((list) => {
    for (const it of list) __game.equip(it)
    const pl = __game.G.player
    return {
      sets: pl.sets.map(s => s.name + ' ' + s.have + '/' + s.need + ' → ' + s.tiers.filter(t => t.on).map(t => t.n + '件' + t.desc).join(' | ')),
      meleeMul: +pl.meleeMul.toFixed(2), def: pl.def, hpMax: pl.hpMax,
      storeSets: __store.sets.length, storeMelee: __store.stats.melee
    }
  }, list)
  console.log(tag, J(r))
  return r
}
await step(['铁甲', '铁盔'], 'IRON-2 ')
await step(['铁裤'], 'IRON-3 ')
await step(['铁靴'], 'IRON-4 ')

// ---- 2. 换魔晶套（法术） ----
await p.evaluate(() => { for (const it of ['魔晶甲', '魔晶盔', '魔晶裤', '魔晶靴']) __game.give(it, 1) })
const cry = await p.evaluate(() => {
  for (const it of ['魔晶甲', '魔晶盔', '魔晶裤', '魔晶靴']) __game.equip(it)
  const pl = __game.G.player
  return { sets: pl.sets.map(s => s.name + ' ' + s.have + '/' + s.need), magicMul: +pl.magicMul.toFixed(2), manaMax: pl.manaMax, manaRegen: +pl.manaRegen.toFixed(1), meleeMul: +pl.meleeMul.toFixed(2) }
})
console.log('CRYSTAL', J(cry))

// ---- 3. 法杖耗蓝 ----
const staff = await p.evaluate(async () => {
  __game.give('魔晶法杖', 1)
  __game.setSlot(1, '魔晶法杖')
  __game.G.player.sel = 1
  __game.G.player.mana = __game.G.player.manaMax
  const before = __game.G.player.mana
  __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 700))
  __game.inp.lmb = false
  const after = __game.G.player.mana
  const projs = __game.G.projs.filter(x => x.type === 'bolt').length
  return { before, after, spent: +(before - after).toFixed(1), bolts: projs, manaMax: __game.G.player.manaMax }
})
console.log('STAFF', J(staff))

// mana 耗光后应打不出法术
const dry = await p.evaluate(async () => {
  __game.G.player.mana = 5
  const n0 = __game.G.projs.length
  __game.inp.lmb = true
  await new Promise(r => setTimeout(r, 600))
  __game.inp.lmb = false
  return { mana: +__game.G.player.mana.toFixed(1), newProjs: __game.G.projs.length - n0, toast: (__store.toasts[__store.toasts.length - 1] || {}).msg || '' }
})
console.log('NOMANA', J(dry))

// ---- 4. 召唤：装唤灵铃 → 灵体出现并自动打怪 ----
const sum = await p.evaluate(async () => {
  __store.invOpen = false
  __game.give('唤灵铃', 1)
  __game.equip('唤灵铃')
  const pl = __game.G.player
  const p0 = { minions: pl.minions, summonMul: +pl.summonMul.toFixed(2), alive: __game.G.minions.length }
  __game.spawn('slime', 1)
  await new Promise(r => setTimeout(r, 1800))
  const spirits = __game.G.projs.filter(x => x.type === 'spirit')
  return { p0, alive: __game.G.minions.length, pos: __game.G.minions.map(m => [+m.x.toFixed(1), +m.y.toFixed(1)]), spirits: spirits.length, spiritDmg: spirits.length ? Math.round(spirits[0].dmg) : 0, storeMinions: __store.minions }
})
console.log('SUMMON', J(sum))

// ---- 5. HUD 蓝条 ----
const hud = await p.evaluate(() => {
  const bar = document.querySelector('.mpbar'), fill = document.querySelector('.mpfill')
  const r = bar && bar.getBoundingClientRect()
  return { bar: r ? [Math.round(r.width), Math.round(r.height)] : null, txt: bar ? bar.innerText : '', fillPct: fill ? getComputedStyle(fill).width : '' }
})
console.log('HUD-MP', J(hud))

// ---- 6. 背包面板：套装块 ----
await p.evaluate(() => { __store.invOpen = true })
await sleep(600)
const inv = await p.evaluate(() => ({
  rows: [...document.querySelectorAll('.setrow')].map(o => o.innerText.replace(/\n/g, ' / ')),
  dmgsum: (document.querySelector('.dmgsum') || {}).innerText
}))
console.log('INV', J(inv))
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/sets-inv.png' })
await p.evaluate(() => { __store.invOpen = false })
await sleep(500)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/sets-world.png' })
console.log('ERR', await p.evaluate(() => window.__errs ? JSON.stringify(window.__errs) : 'none'))
await b.close()
