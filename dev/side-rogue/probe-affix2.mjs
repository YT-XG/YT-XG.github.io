import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const URL = 'file:///D:/file/YT-XG.github.io/games/side-rogue/index.html'
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const logs = []
p.on('pageerror', e => logs.push('PAGEERROR ' + e.message))
p.on('console', m => { if (m.type() === 'error') logs.push('CONSOLE ' + m.text()) })
await p.goto(URL)
await p.waitForFunction('window.__ready === true', { timeout: 30000 })

// ---------- 1. 可重复合成 + 每件词条不同 ----------
const rolls = await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  const mats = { 魔晶: 200, 金: 200, 铁: 200, 凝胶: 200, 银: 60, 兽皮: 60, 冰核: 40, 霜晶: 60, 铜: 60, 腐化组织: 30 }
  for (const [k, v] of Object.entries(mats)) P.inv[k] = (P.inv[k] || 0) + v
  const accRolls = []
  for (let i = 0; i < 6; i++) __game.craft('狂战项链')
  for (const id of Object.keys(P.inv).filter(x => x.startsWith('狂战项链@'))) {
    accRolls.push({ id, q: __game.eq(id).q, affix: __game.eq(id).affix })
  }
  const swordRolls = []
  for (let i = 0; i < 5; i++) __game.craft('魔晶剑')
  for (const id of Object.keys(P.inv).filter(x => x.startsWith('魔晶剑@'))) swordRolls.push({ id, q: __game.eq(id).q, affix: __game.eq(id).affix })
  return { accRolls, swordRolls }
})
console.log('ROLLS-ACC', JSON.stringify(rolls.accRolls, null, 1))
console.log('ROLLS-SWORD', JSON.stringify(rolls.swordRolls))

// ---------- 2. 手持武器词条切换生效 ----------
const held = await p.evaluate(() => {
  const P = __game.G.player
  const swords = Object.keys(P.inv).filter(x => x.startsWith('魔晶剑@'))
  const out = []
  const base = { dmg: +P.dmgMul.toFixed(2), spd: +P.spdBonus.toFixed(2), mine: +P.mineMul.toFixed(2), pick: +P.pickR.toFixed(2), guard: +P.guard.toFixed(2), luck: +P.luck.toFixed(2), ls: +P.lifesteal.toFixed(3) }
  const slot = P.bar.indexOf(null)
  for (const id of swords) {
    P.sel = slot
    __game.setSlot(slot, id)          // setBarItem 内部会 recalcStats
    out.push({ id, affix: __game.eq(id).affix, after: { dmg: +P.dmgMul.toFixed(2), spd: +P.spdBonus.toFixed(2), mine: +P.mineMul.toFixed(2), pick: +P.pickR.toFixed(2), guard: +P.guard.toFixed(2), luck: +P.luck.toFixed(2), ls: +P.lifesteal.toFixed(3) } })
  }
  P.sel = slot
  __game.setSlot(slot, null)
  return { base, out }
})
console.log('HELD', JSON.stringify(held, null, 1).slice(0, 3000))

// ---------- 3. 丢弃 → 落地 → 走过去捡回 ----------
await p.evaluate(() => {
  const P = __game.G.player
  __game.give('凝胶', 6)
  P.sel = P.bar.indexOf(null)   // 手持空格，避免武器词条干扰
  __game.drop('凝胶', 4)
})
await sleep(2200)
const spot = await p.evaluate(() => {
  const G = __game.G, d = G.drops[G.drops.length - 1]
  return { x: d.x, y: d.y, item: d.item, n: d.n, noPick: +d.noPick.toFixed(2) }
})
console.log('DROP-SPOT', JSON.stringify(spot))
const pickRes = await p.evaluate(spot => {
  const P = __game.G.player, G = __game.G
  const before = P.inv['凝胶'] || 0
  __game.tp(spot.x, spot.y - 1)
  return new Promise(res => {
    let n = 0
    const t = setInterval(() => {
      n++
      const d = G.drops[G.drops.length - 1]
      if (!d || n > 20) { clearInterval(t); res({ before, after: P.inv['凝胶'] || 0, drops: G.drops.length, waited: n * 100 }) }
    }, 100)
  })
}, spot)
console.log('PICK-BACK (before → after)', JSON.stringify(pickRes))

// ---------- 4. 提示框：词条高亮 + 丢弃提示 ----------
const tipId = await p.evaluate(() => {
  const P = __game.G.player
  __store.invOpen = true
  return Object.keys(P.inv).find(x => x.startsWith('狂战项链@')) || Object.keys(P.inv).find(x => x.includes('@'))
})
await sleep(800)
const cell = await p.evaluate(id => {
  const c = [...document.querySelectorAll('.bagcell')].find(o => o.dataset.item === id)
  if (!c) return null
  const r = c.getBoundingClientRect()
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
}, tipId)
console.log('TIP-CELL', tipId, JSON.stringify(cell))
if (cell) {
  await p.mouse.move(cell.x, cell.y)
  await sleep(450)
  const tip = await p.evaluate(() => {
    const t = document.querySelector('.itemtip')
    if (!t) return { none: true }
    return {
      name: (t.querySelector('.tname') || {}).innerText,
      lines: [...t.querySelectorAll('.tline')].map(o => o.innerText),
      affix: [...t.querySelectorAll('.tline.affix')].map(o => o.innerText),
      affixColor: t.querySelector('.tline.affix') ? getComputedStyle(t.querySelector('.tline.affix')).color : '',
      hint: (t.querySelector('.thint') || {}).innerText
    }
  })
  console.log('TIP', JSON.stringify(tip))
  await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/affix-tip.png' })
}

// ---------- 5. 旧档 base@q 兼容 ----------
await p.evaluate(() => {
  localStorage.clear()
  const P = __game.G.player
  P.inv['木剑@3'] = 1
  P.inv['狂战项链@2'] = 1
  __game.save()
})
await p.goto(URL + '?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(800)
const legacy = await p.evaluate(() => {
  const P = __game.G.player
  const a = '木剑@3', bb = '狂战项链@2'
  return { inv: Object.keys(P.inv).filter(x => x.includes('@')), sword: !!__game.eq(a), swordDesc: __game.eq(a) && __game.eq(a).desc, acc: !!__game.eq(bb), accAffix: __game.eq(bb) && __game.eq(bb).affix, atk: P.atk }
})
console.log('LEGACY', JSON.stringify(legacy))

const fps = await p.evaluate(() => Math.round(__game.fps()))
console.log('FPS', fps, 'LOGS', JSON.stringify(logs))
await b.close()
