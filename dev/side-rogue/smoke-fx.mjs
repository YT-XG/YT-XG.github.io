// 粒子特效升级冒烟测试：node smoke-fx.mjs
// 复用本机 puppeteer Chrome（~/.cache/puppeteer），驱动 __game 钩子遍历全部特效事件
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const EXE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const GAME_URL = 'file:///D:/file/YT-XG.github.io/dev/side-rogue/dist/index.html'
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url))
mkdirSync(SHOTS, { recursive: true })
const sleep = ms => new Promise(r => setTimeout(r, ms))

const browser = await puppeteer.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--window-size=1280,720'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 720 })
const errors = []
page.on('pageerror', e => errors.push('pageerror: ' + e.message))
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

await page.goto(GAME_URL)
await page.waitForFunction('window.__ready === true', { timeout: 30000 })

// 1) pixelfx 贴图是否全部加载（路径 bug 修复验证）
const tex = await page.evaluate(() => {
  const s = window.__scene
  const names = ['impacts/blunt-hit', 'impacts/crit-hit', 'holy/heal', 'ice/frost-nova', 'ice/ice-shatter', 'lightning/lightning-strike', 'lightning/zap-hit', 'lightning/charge-up', 'spawn/poof', 'explosions/small-explosion']
  return names.map(n => [n, s.textures.exists('pfx_' + n)])
})
console.log('TEXTURES', JSON.stringify(tex))

await page.evaluate(() => { __game.start(); __game.god(true) })
await sleep(800)

const pfxActive = () => page.evaluate(() => __scene.children.list.filter(o => o.texture && String(o.texture.key).startsWith('pfx_')).length)
const parts = () => page.evaluate(() => ({ parts: __game.G.parts.length, rings: __game.G.rings.length }))

// 2) 挖掘 + 放置
await page.evaluate(() => { const p = __game.G.player; __game.mine(Math.floor(p.x) + 1, Math.floor(p.y) + 1) })
await sleep(200)
console.log('MINE', JSON.stringify(await parts()))

// 3) 剑挥砍弧光 + 命中
await page.evaluate(() => { __game.give('铁剑', 1); __game.setSlot(2, '铁剑'); __game.G.player.sel = 2; __game.summon(0) })
await sleep(400)
await page.evaluate(() => { __game.inp.lmb = true })
await sleep(500)
await page.evaluate(() => { __game.inp.lmb = false })
console.log('SWORD pfx=', await pfxActive(), JSON.stringify(await parts()))
await page.screenshot({ path: SHOTS + 'combat.png' })

// 4) Boss 召唤（雷暴之眼：charge-up + lightning-strike）与击杀爆炸
await page.evaluate(() => __game.summon(3))
await sleep(500)
console.log('SUMMON pfx=', await pfxActive())
await page.screenshot({ path: SHOTS + 'summon.png' })
await page.evaluate(() => __game.killBoss())
await sleep(400)
console.log('BOSSDEATH pfx=', await pfxActive(), JSON.stringify(await parts()))
await page.screenshot({ path: SHOTS + 'bossdeath.png' })

// 5) 雷暴天气 + 陨石
await page.evaluate(() => { __game.setWeather('STORM'); __game.meteor() })
await sleep(700)
console.log('METEOR pfx=', await pfxActive(), JSON.stringify(await parts()))
await page.screenshot({ path: SHOTS + 'meteor.png' })

// 6) 药水治疗
await page.evaluate(() => { __game.give('药水', 3); __game.G.player.hp = 200; __game.setSlot(3, '药水'); __game.G.player.sel = 3; __game.inp.lmb = true })
await sleep(300)
await page.evaluate(() => { __game.inp.lmb = false })
console.log('POTION pfx=', await pfxActive())

// 7) 帧率（桌面 3 秒采样）
await sleep(3000)
const fps1 = await page.evaluate(() => __game.fps())
console.log('FPS_DESKTOP', fps1.toFixed(1))

// 8) 手机横屏
await page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
await sleep(2500)
const fps2 = await page.evaluate(() => __game.fps())
console.log('FPS_MOBILE', fps2.toFixed(1))
await page.screenshot({ path: SHOTS + 'mobile.png' })

console.log('ERRORS', errors.length ? JSON.stringify(errors) : 'none')
await browser.close()