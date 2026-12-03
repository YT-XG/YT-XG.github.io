<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { NModal, NButton, NTag, NConfigProvider, darkTheme } from 'naive-ui'
import { store, toast, pushHud, EQUIP_BY_ID } from '../store.js'
import { input, selectSlot, G } from '../game/game.js'
import { toggleMute } from '../game/audio.js'
import { W, H, DAY_LEN, biomeAt } from '../game/constants.js'
import { iconUrl } from '../game/icons.js'
import { surf, POI } from '../game/world.js'
import Inventory from './Inventory.vue'
import Shop from './Shop.vue'
import { useSlotDrag } from './useSlotDrag.js'

const mm = ref(null)
const hot = useSlotDrag()
let raf = 0, hudTimer = 0
const hpPct = computed(() => Math.max(0, store.hp / store.hpMax * 100))
const mpPct = computed(() => Math.max(0, Math.min(100, store.mana / (store.manaMax || 1) * 100)))
const xpPct = computed(() => store.lv >= store.cap ? 100 : Math.min(100, store.xp / store.xpNeed * 100))
const bossPct = computed(() => store.boss ? Math.max(0, store.boss.hp / store.boss.hpMax * 100) : 0)
const clock = computed(() => {
  // 时间线性走：tod 换算成本日分钟数；白天 04:00–20:00（中点 12:00 太阳正顶），夜晚 20:00–04:00
  const total = Math.floor(store.tod / DAY_LEN * 1440 + 240) % 1440
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return hh + ':' + mm
})
// 快捷栏恒显 9 格（空格也占位）
const barShown = computed(() => store.slots || [])
function slotTip(s) { const e = s.id && EQUIP_BY_ID[s.id]; return s.id ? s.name + (e ? ' · ' + e.desc : '') : '' }
function start() { window.__game.start() }
function cont() { window.__game.cont() }
function newGame() { window.__game.newGame() }
function restart() { location.href = location.pathname }
function openChest() { window.__game && window.__game.openChest() }
function mute() { store.muted = toggleMute() }
function pick(i) { selectSlot(i) }
// 全屏（移动端：进全屏后浏览器的边缘返回手势会被关掉）
async function toggleFS() {
  try {
    if (!document.fullscreenElement) {
      const el = document.documentElement
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' })
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
    } else {
      if (document.exitFullscreen) await document.exitFullscreen()
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen()
    }
  } catch (e) {
    store.fs = false
    toast('这台设备不支持网页全屏：分享 → 添加到主屏幕后可全屏无手势', true)
  }
}
// 触控摇杆：以圆心为零点算偏移（按在左边就往左、按在右边就往右，不用先按下中心再拖）
const joy = ref(null)
const joyKnob = ref(0)
let joyId = null
function joySet(e) {
  const el = joy.value; if (!el) return
  const r = el.getBoundingClientRect()
  const R = (r.width / 2) || 1
  const dx = e.clientX - (r.left + R)
  const dead = R * .16
  const v = Math.abs(dx) <= dead ? 0 : Math.max(-1, Math.min(1, (dx - Math.sign(dx) * dead) / (R - dead)))
  input.joyX = v
  joyKnob.value = Math.max(-1, Math.min(1, dx / R))
}
function joyDown(e) { joyId = e.pointerId; input.joyActive = true; try { e.currentTarget.setPointerCapture(joyId) } catch {} joySet(e) }
function joyMove(e) { if (e.pointerId !== joyId) return; joySet(e) }
function joyUp(e) { if (e.pointerId !== joyId) return; joyId = null; input.joyActive = false; input.joyX = 0; joyKnob.value = 0 }
function useDown() { input.touchUse = true }
function useUp() { input.touchUse = false }
function jump() { input.touchJump = true }
function place() { input.touchPlace = true }
function drawMM() {
  const cv = mm.value; if (!cv) { raf = requestAnimationFrame(drawMM); return }
  const c = cv.getContext('2d'), w = cv.width, h = cv.height
  c.clearRect(0, 0, w, h)
  const cols = { '雪原': '#dceaf4', '草原': '#5a9a4a', '密林': '#2e6a24', '荒漠': '#d8b06a', '腐化': '#5a2a7a' }
  for (let x = 0; x < W; x += 4) {
    c.fillStyle = cols[biomeAt(x).name]
    const sy = surf[x] / H * h
    c.fillRect(x / W * w, sy, w / W * 4 + 1, h - sy)
  }
  const p = G.player
  c.fillStyle = '#fff'; c.fillRect(p.x / W * w - 1, p.y / H * h - 1, 3, 3)
  c.fillStyle = '#ffd23a'
  for (const e of POI.eggs) if (!e.broken) c.fillRect(e.x / W * w, e.y / H * h, 2, 2)
  for (const hh of POI.hearts) if (!hh.broken) c.fillRect(hh.x / W * w, hh.y / H * h, 2, 2)
  c.fillStyle = '#8fd4f0'; c.fillRect(POI.altar.x / W * w, POI.altar.y / H * h, 2, 2)
  if (POI.shop) { c.fillStyle = '#ffd23a'; c.fillRect(POI.shop.x / W * w - 1, POI.shop.y / H * h - 1, 3, 3) }
  raf = requestAnimationFrame(drawMM)
}
onMounted(() => {
  const touch = matchMedia('(pointer:coarse)').matches
  store.isTouch = touch; input.isTouch = touch
  window.addEventListener('touchstart', () => { store.isTouch = true; input.isTouch = true }, { once: true })
  // 摇杆兜底：手指滑出摇杆或在窗口外抬起时，别让角色一直跑
  window.addEventListener('pointerup', joyUp)
  window.addEventListener('pointercancel', joyUp)
  const orient = () => { store.portrait = window.innerHeight > window.innerWidth * 1.05; store.narrow = window.innerWidth < 620 }
  const fsSync = () => { store.fs = !!document.fullscreenElement }
  orient()
  window.addEventListener('resize', orient)
  window.addEventListener('orientationchange', orient)
  document.addEventListener('fullscreenchange', fsSync)
  // 面板打开时游戏暂停、HUD 不再刷新：这里补一个 10Hz 同步，保证拖/点/合成后格子立刻更新
  hudTimer = setInterval(() => { if (store.invOpen || store.shopOpen) pushHud() }, 100)
  raf = requestAnimationFrame(drawMM)
})
onBeforeUnmount(() => { cancelAnimationFrame(raf); clearInterval(hudTimer) })
</script>

<template>
  <div class="ui" :class="{ opened: store.invOpen || store.shopOpen }">
    <NConfigProvider :theme="darkTheme">
    <!-- 主菜单 -->
    <div v-if="store.menu" class="menu">
      <h1>横版像素肉鸽</h1>
      <p class="sub">群系 · 天气 · 新颖 Boss 召唤链 · Phaser + Vue 引擎</p>
      <NButton v-if="!store.hasSave" type="primary" size="large" @click="start">开始冒险</NButton>
      <template v-else>
        <NButton type="primary" size="large" @click="cont">继续冒险</NButton>
        <div class="savetip">{{ store.saveInfo }} · 每 4 秒自动保存</div>
        <NButton size="small" quaternary @click="newGame">放弃存档，重新开始</NButton>
      </template>
      <div class="help">
        <template v-if="store.isTouch">
          <span>左摇杆移动（按哪边往哪走）· 跳 / 使用 / 放 三个按钮 · 按住「使用」挖矿</span>
          <span>点底部快捷栏切物品 · 底部「背包」开装备与合成 · 右上可全屏</span>
        </template>
        <template v-else>
          <span>A/D 移动 · 空格跳 · 鼠标左键使用/挖 · 右键放置</span>
          <span>1-9 切换 · E 背包 · C 合成 · M 静音</span>
        </template>
        <span class="hint-line">套装凑 2/3/4 件解锁加成 · 法杖耗蓝（蓝条在血条下方）· 召唤饰品给灵体</span>
        <span class="hint-line">击败 4 位 Boss 后合成「血腥娃娃」下地底 y>140 使用 → 血肉之墙 → 困难模式 + 狱炎套</span>
      </div>
    </div>

    <!-- HUD -->
    <template v-if="!store.menu">
      <div class="hud-tl">
        <div class="hpbar"><div class="hpfill" :style="{ width: hpPct + '%' }"></div><span>{{ store.hp }}/{{ store.hpMax }}</span></div>
        <div class="mpbar" :class="{ low: mpPct < 25 }"><div class="mpfill" :style="{ width: mpPct + '%' }"></div><span>{{ store.mana }}/{{ store.manaMax }}</span></div>
        <div class="lvrow">
          <span class="lvtag" :class="{ maxed: store.lv >= store.cap }">Lv{{ store.lv }}</span>
          <div class="xpbar"><div class="xpfill" :class="{ maxed: store.lv >= store.cap }" :style="{ width: xpPct + '%' }"></div></div>
          <span class="xptxt">{{ store.lv >= store.cap ? 'MAX·经验转金币' : store.xp + '/' + store.xpNeed }}</span>
        </div>
        <div class="stats">⚔{{ store.atk }} 🛡{{ store.def }} · 击杀{{ store.kills }} · Boss{{ store.stage }}/5 · 金{{ store.coins }}<span v-if="store.hard" class="hardtag">困难</span></div>
      </div>
      <div class="hud-tc">
        <div class="quest">{{ store.questTxt }}</div>
        <div v-if="store.poiDist" class="poi">{{ store.poiDir > 0 ? '→' : '←' }} {{ store.poiDist }}m</div>
      </div>
      <div class="hud-tr">
        <canvas ref="mm" width="160" height="40" class="mm"></canvas>
        <div class="env">
          <NTag size="small" :type="store.blood ? 'error' : (store.night ? 'warning' : 'success')">第{{ store.day }}天 {{ clock }}</NTag>
          <NTag v-if="store.blood" size="small" type="error">血月</NTag>
          <NTag size="small" type="info">{{ store.weatherName }}</NTag>
          <NButton size="tiny" quaternary @click="mute">{{ store.muted ? '🔇' : '🔊' }}</NButton>
          <NButton v-if="store.isTouch" size="tiny" quaternary @click="toggleFS">{{ store.fs ? '⤡' : '⤢' }}</NButton>
        </div>
      </div>
      <div v-if="store.boss" class="bossbar">
        <div class="bossname">{{ store.boss.name }} <span v-if="store.boss.p3" class="rage">狂暴</span><span v-else-if="store.boss.p2" class="rage">P2</span><span class="bosshpnum">{{ store.boss.hp }}/{{ store.boss.hpMax }}</span></div>
        <div class="bosshp"><div class="bossfill" :style="{ width: bossPct + '%' }"></div></div>
        <div class="bosspoise" :title="'韧性 ' + store.boss.poise + '/' + store.boss.poiseMax"><div class="poisefill" :class="{ broken: store.boss.vuln }" :style="{ width: (store.boss.poise / store.boss.poiseMax * 100) + '%' }"></div></div>
      </div>
      <div class="hotbar">
        <div class="hotrow">
          <div v-for="s in barShown" :key="s.i" class="slot" :class="{ sel: s.sel, empty: s.empty, lack: !s.avail, weapon: s.weapon, dragging: hot.from.value === s.i }" :data-slot="s.i" :title="slotTip(s)"
               @pointerdown="hot.down(s.i, $event, true)" @pointerup="hot.up($event)" @pointercancel="hot.cancel()">
            <img v-if="s.id" class="iimg hot" :src="iconUrl(s.id)" alt="">
            <span class="key">{{ s.i + 1 }}</span>
            <span v-if="s.count > 0" class="cnt">{{ s.count }}</span>
          </div>
          <div v-if="store.nearShop" class="eqhint shop" @pointerdown.stop.prevent="store.shopOpen = true"><kbd v-if="!store.isTouch">F</kbd><span>商店</span></div>
          <div v-else-if="store.nearChest" class="eqhint chest" @pointerdown.stop.prevent="openChest"><kbd v-if="!store.isTouch">F</kbd><span>开箱</span></div>
          <div class="eqhint" @pointerdown.stop.prevent="store.invOpen = true"><kbd v-if="!store.isTouch">E</kbd><span>背包</span></div>
        </div>
      </div>
      <div v-if="store.downT > 0" class="downmask">
        <div class="downtitle">💀 你倒下了</div>
        <div class="downsub">{{ Math.max(0, store.downT).toFixed(1) }} 秒后在出生点复活 · 将损失 {{ store.downLost }} 金</div>
      </div>
      <div class="toasts">
        <div v-for="t in store.toasts" :key="t.id" class="toast" :class="{ big: t.big }">{{ t.msg }}</div>
      </div>
      <!-- 触控 -->
      <template v-if="store.isTouch">
        <div ref="joy" class="joy" @pointerdown="joyDown" @pointermove="joyMove" @pointerup="joyUp" @pointercancel="joyUp">
          <div class="joyknob" :style="{ transform: 'translateX(' + (joyKnob * 26) + 'px)' }"></div>
        </div>
        <div class="tbtns">
          <div class="tbtn" @pointerdown="jump">跳</div>
          <div class="tbtn use" @pointerdown="useDown" @pointerup="useUp" @pointercancel="useUp">使用</div>
          <div class="tbtn" @pointerdown="place">放</div>
        </div>
      </template>
    </template>

    <Inventory v-model:show="store.invOpen" />
    <Shop v-model:show="store.shopOpen" />
    <div v-if="store.isTouch && store.portrait && store.narrow" class="rotate-tip">📱 请横屏游玩<span>横屏后左右滑动不再触发浏览器手势（也可点右上角 ⤢ 进全屏）</span></div>

    <NModal :show="store.over" preset="card" :title="store.win ? '🏆 通关！' : '💀 你死了'" style="width:360px" :closable="false">
      <p>{{ store.overTxt }}</p>
      <NButton type="primary" block @click="restart">再来一局</NButton>
    </NModal>
    </NConfigProvider>
  </div>
</template>