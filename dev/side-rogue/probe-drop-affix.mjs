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

// ---------- 1. 合成/掉落出的装备带随机词条，且真实生效 ----------
const affixInfo = await p.evaluate(() => {
  localStorage.clear(); __game.start()
  const P = __game.G.player
  const mats = { 铁: 60, 凝胶: 80, 魔晶: 40, 金: 40, 银: 30, 兽皮: 30, 冰核: 20, 霜晶: 20, 铜: 40, 腐化组织: 20 }
  for (const [k, v] of Object.entries(mats)) P.inv[k] = (P.inv[k] || 0) + v
  const out = []
  for (const id of ['狂战项链', '魔晶剑', '轻羽靴', '守誓护符', '夜视护目镜']) {
    P.inv[id.split('@')[0]] = (P.inv[id.split('@')[0]] || 0) + 0
    __game.craft(id)
    const k = Object.keys(P.inv).find(x => x.startsWith(id + '@'))
    const e = k ? __game.eq(k) : null
    out.push({ want: id, id: k, q: e && e.q, affix: e && e.affix, desc: e && e.desc, sum: e && (e.atk || 0) + (e.def || 0) })
  }
  // 属性真生效：装 5 件，看 recalcStats 是否把词条算进去
  const accIds = Object.keys(P.inv).filter(x => x.includes('@') && __game.eq(x).slot === 'acc')
  const before = { dmg: P.dmgMul, guard: P.guard, hpMax: P.hpMax, spd: P.spdBonus }
  for (const id of accIds.slice(0, 5)) { if (P.inv[id] > 0) __game.equip(id) }
  const after = { dmg: P.dmgMul, guard: P.guard, hpMax: P.hpMax, spd: P.spdBonus }
  // 词条数值合计与面板增量对比
  const sumAffix = { dmg: 0, guard: 0, hp: 0, spd: 0 }
  for (const id of P.equip.acc) { const e = id && __game.eq(id); if (!e) continue; const bse = __game.eq(id.split('@')[0]); sumAffix.dmg += (e.dmg || 0) - (bse.dmg || 0); sumAffix.guard += (e.guard || 0) - (bse.guard || 0); sumAffix.hp += (e.hp || 0) - (bse.hp || 0); sumAffix.spd += (e.spd || 0) - (bse.spd || 0) }
  return { out, before, after, sumAffix, accIds }
})
console.log('AFFIX', JSON.stringify(affixInfo, null, 1))

// ---------- 2. 丢弃：逻辑层（noPick 内不吸回，冷却后能捡回）----------
const dropLogic = await p.evaluate(async () => {
  const P = __game.G.player, G = __game.G
  __game.give('凝胶', 10)
  const before = P.inv['凝胶']
  const d0 = G.drops.length
  const n = __game.drop('凝胶', 3)
  const midInv = P.inv['凝胶']
  const d1 = G.drops.length
  const top = G.drops[G.drops.length - 1]
  return { before, n, midInv, dCount: [d0, d1], noPick: top && +top.noPick.toFixed(2), dist: top ? +Math.hypot(top.x - P.x, top.y - P.y).toFixed(2) : null }
})
console.log('DROP1', JSON.stringify(dropLogic))
await sleep(2200)
const dropBack = await p.evaluate(() => {
  const P = __game.G.player, G = __game.G
  return { inv: P.inv['凝胶'] || 0, drops: G.drops.length, pos: G.drops.map(d => [d.item, d.n, +d.noPick.toFixed(2)]) }
})
console.log('DROP2 (2.2s 后是否被吸回)', JSON.stringify(dropBack))

// ---------- 3. UI：右键丢 1 个 ----------
const uiRight = await p.evaluate(() => {
  const P = __game.G.player
  P.inv['铁'] = (P.inv['铁'] || 0) + 5
  __store.invOpen = true
  return { iron: P.inv['铁'] }
})
await sleep(700)
const cell = await p.evaluate(() => {
  const cells = [...document.querySelectorAll('.bagcell')]
  const c = cells.find(o => o.dataset.item === '铁') || cells[0]
  if (!c) return null
  const r = c.getBoundingClientRect()
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), item: c.dataset.item }
})
console.log('CELL', JSON.stringify(cell))
await p.mouse.move(cell.x, cell.y)
await sleep(300)
const tipInfo = await p.evaluate(() => {
  const t = document.querySelector('.itemtip')
  if (!t) return { none: true }
  return { text: t.innerText.split('\n'), affixLines: [...t.querySelectorAll('.tline.affix')].map(o => o.innerText), hint: (t.querySelector('.thint') || {}).innerText }
})
console.log('TIP', JSON.stringify(tipInfo))
await p.mouse.click(cell.x, cell.y, { button: 'right' })
await sleep(500)
const afterRight = await p.evaluate(() => ({ iron: __game.G.player.inv['铁'] || 0, drops: __game.G.drops.map(d => d.item + '×' + d.n) }))
console.log('RIGHT-CLICK', JSON.stringify(uiRight), JSON.stringify(afterRight), '对铁×5 右键应为 4')

// ---------- 4. 读档后词条一致 ----------
const saved = await p.evaluate(() => {
  const P = __game.G.player
  const id = Object.keys(P.inv).find(x => x.includes('@'))
  __game.save()
  return { id, affix: id ? __game.eq(id).affix : null }
})
await p.goto(URL + '?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(700)
const reload = await p.evaluate(id => ({ has: !!__game.eq(id), affix: __game.eq(id) && __game.eq(id).affix }), saved.id)
console.log('SAVE/LOAD', JSON.stringify(saved), JSON.stringify(reload), '一致=', JSON.stringify(saved.affix) === JSON.stringify(reload.affix))

// ---------- 5. 触屏长按丢弃 ----------
const cdp = await p.createCDPSession()
await p.evaluate(() => { const P = __game.G.player; P.inv['木'] = (P.inv['木'] || 0) + 4; __store.invOpen = true })
await sleep(600)
const cell2 = await p.evaluate(() => {
  const c = [...document.querySelectorAll('.bagcell')].find(o => o.dataset.item === '木')
  if (!c) return null
  const r = c.getBoundingClientRect()
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
})
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cell2.x, y: cell2.y }] })
await sleep(750)
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
await sleep(400)
const afterLong = await p.evaluate(() => ({ wood: __game.G.player.inv['木'] || 0, selBar: __game.G.player.bar }))
console.log('LONG-PRESS (4 → 3 期望)', JSON.stringify(afterLong))

// fps + 截图
const fps = await p.evaluate(() => Math.round(__game.fps()))
await p.evaluate(() => { const P = __game.G.player; P.inv['魔晶剑'] = (P.inv['魔晶剑'] || 0); const ids = Object.keys(P.inv).filter(x => x.includes('@')); __store.invOpen = true })
await sleep(400)
await p.screenshot({ path: 'D:/file/YT-XG.github.io/dev/side-rogue/shots/affix-inv.png' })
console.log('FPS', fps)
console.log('LOGS', JSON.stringify(logs))
await b.close()
