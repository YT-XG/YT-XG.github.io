import puppeteer from 'puppeteer-core'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true, args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setViewport({ width: 1280, height: 720 })
const errs = []
p.on('pageerror', e => errs.push(e.message))
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()) })
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await p.evaluate(() => { localStorage.clear(); __game.start() })
await sleep(600)
// 合成随机品质
const craft = await p.evaluate(() => {
  for (const [it, n] of [['铁', 60], ['铜', 30], ['兽皮', 30], ['魔晶', 30], ['金', 30], ['凝胶', 20]]) __game.give(it, n)
  const made = []
  for (const id of ['铁剑', '铁甲', '铁盔', '铁裤', '铁靴', '皮甲']) { __game.craft(id); }
  const inv = __game.G.player.inv
  for (const k of Object.keys(inv)) if (['铁剑', '铁甲', '铁盔', '铁裤', '铁靴', '皮甲'].some(b => k === b || k.startsWith(b + '@'))) made.push(k)
  return { made, qCount: made.filter(k => k.includes('@')).length }
})
// 装备槽位：头甲裤鞋 + 5 饰品
const slots = await p.evaluate(() => {
  const inv = __game.G.player.inv
  const find = b => Object.keys(inv).find(k => k === b || k.startsWith(b + '@'))
  const armor = find('铁甲'), head = find('铁盔'), pants = find('铁裤'), boots = find('铁靴')
  __game.equip(armor); __game.equip(head); __game.equip(pants); __game.equip(boots)
  for (let i = 0; i < 5; i++) { __game.give('磁力戒指', 1); __game.equip('磁力戒指') }
  __game.give('幸运币', 1); __game.equip('幸运币')   // 第 6 件饰品 → 顶替 1 号位
  const eq = __game.G.player.equip
  const e = __game.eq(armor)
  return { eq: { head: eq.head, armor: eq.armor, pants: eq.pants, boots: eq.boots, acc: eq.acc }, def: __game.G.player.def, armorDef: e.def, baseDef: 20 }
})
// 头盔/靴子旧饰品归位（新档直接 equip 矿工头盔/疾风靴 应进 head/boots）
const reclass = await p.evaluate(() => {
  __game.give('矿工头盔', 1); __game.give('疾风靴', 1)
  __game.equip('矿工头盔'); __game.equip('疾风靴')
  const eq = __game.G.player.equip
  return { head: eq.head, boots: eq.boots }
})
// UI：9 装备格 + 提示 + 合成卡属性行
await p.evaluate(() => { __store.invOpen = true })
await sleep(400)
const ui = await p.evaluate(() => ({
  main: document.querySelectorAll('.eqstack.main .eqcell').length,
  acc: document.querySelectorAll('.eqstack.acc .eqcell').length,
  rdesc: document.querySelectorAll('.rcard .rdesc').length
}))
await p.hover('.bagcell[data-item]:not([data-item=""])')
await sleep(200)
const tip1 = await p.evaluate(() => { const t = document.querySelector('.itemtip'); return t ? { name: t.querySelector('.tname').textContent, lines: [...t.querySelectorAll('.tline')].map(x => x.textContent) } : null })
await p.screenshot({ path: 'shots/equip-tip.png' })
await p.hover('.rcard')
await sleep(200)
const tip2 = await p.evaluate(() => { const t = document.querySelector('.itemtip'); return t ? t.querySelector('.tname').textContent : null })
// 存档读档
await p.evaluate(() => __game.save())
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(600)
const loaded = await p.evaluate(() => {
  const eq = __game.G.player.equip
  return { armor: eq.armor, acc: eq.acc, def: __game.G.player.def, regOk: !!__game.eq(eq.armor) }
})
// 旧档迁移：单甲槽 + 双饰品（头盔/靴子在饰品里）
await p.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('side-rogue-save-v1'))
  s.p.equip = { armor: '铁甲', acc: ['矿工头盔', '疾风靴'] }
  localStorage.setItem('side-rogue-save-v1', JSON.stringify(s))
})
await p.goto('file:///D:/file/YT-XG.github.io/games/side-rogue/index.html?resume=1')
await p.waitForFunction('window.__ready === true', { timeout: 30000 })
await sleep(600)
const migrated = await p.evaluate(() => {
  const eq = __game.G.player.equip
  return { head: eq.head, armor: eq.armor, boots: eq.boots, acc: eq.acc }
})
console.log(JSON.stringify({ craft, slots, reclass, ui, tip1, tip2, loaded, migrated, errs }, null, 1))
await b.close()