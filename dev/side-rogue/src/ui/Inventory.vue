<script setup>
import { computed, ref, onMounted } from 'vue'
import { NModal, NButton, NTag } from 'naive-ui'
import { store, RECIPES, EQUIP_BY_ID, toast } from '../store.js'
import { craft, equip, ensureBar, selectSlot, setBarItem, resetBar, dropItem } from '../game/game.js'
import { ITEM_COL, ITEM_CAT, SETS } from '../game/constants.js'
import { iconUrl, recipeIcon } from '../game/icons.js'
import { useSlotDrag } from './useSlotDrag.js'
const props = defineProps({ show: Boolean })
const emit = defineEmits(['update:show'])

// 触屏轻点：饰品/护甲直接穿，武器/方块/药水塞进快捷栏（已有就切过去）
function tapItem(id) {
  const e = EQUIP_BY_ID[id]
  if (e && e.slot !== 'weapon') { equip(id); return }
  const b = ensureBar()
  const has = b.indexOf(id)
  if (has >= 0) { selectSlot(has); return }
  let i = b.indexOf(null)
  if (i < 0) i = store.sel
  setBarItem(i, id)
}
const bar = useSlotDrag({ onItemTap: tapItem })
// 兼容旧的 __setTab 探针钩子（现在只有一页，切了就打开背包）
onMounted(() => { window.__setTab = v => { if (v) emit('update:show', true) } })

// ---- 丢弃：右键丢 1 个 / Shift+右键丢整叠 / 触屏长按 620ms 丢 1 个（丢到脚下，可捡回）----
let lpTimer = null, lpFired = false
const downAt = { x: 0, y: 0 }
function doDrop(it, n, e) {
  if (!it) return
  const num = e && e.shiftKey ? it.v : (n || 1)
  const got = dropItem(it.k, num)
  if (got > 0) { tipHide(); toast('丢弃 ' + dispName(it.k) + ' ×' + got + ' · 可走过去捡回') }
}
function itemDown(it, e) {
  if (!it || (e.button !== undefined && e.button !== 0)) return   // 右键交给 contextmenu 丢弃，不启动拖拽
  lpFired = false; downAt.x = e.clientX; downAt.y = e.clientY
  bar.downItem(it.k, e, iconUrl(it.k))
  if (e.pointerType === 'touch') {
    clearTimeout(lpTimer)
    lpTimer = setTimeout(() => { lpTimer = null; lpFired = true; doDrop(it, 1) }, 620)
  }
}
function itemMove(e) {
  if (lpTimer && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) { clearTimeout(lpTimer); lpTimer = null }
  tipMove(e); bar.over(e)
}
function itemUp(e) {
  clearTimeout(lpTimer); lpTimer = null
  if (lpFired) { lpFired = false; bar.cancel(); return }
  bar.up(e)
}
function itemCancel() { clearTimeout(lpTimer); lpTimer = null; lpFired = false; bar.cancel() }

// ---- 装备：头/甲/裤/鞋 4 格 + 饰品 5 格 ----
const eqSlots = computed(() => [
  { key: 'head', label: '头', id: store.equip.head },
  { key: 'armor', label: '甲', id: store.equip.armor },
  { key: 'pants', label: '裤', id: store.equip.pants },
  { key: 'boots', label: '鞋', id: store.equip.boots },
  { key: 'acc0', label: '饰1', id: store.equip.acc[0] },
  { key: 'acc1', label: '饰2', id: store.equip.acc[1] },
  { key: 'acc2', label: '饰3', id: store.equip.acc[2] },
  { key: 'acc3', label: '饰4', id: store.equip.acc[3] },
  { key: 'acc4', label: '饰5', id: store.equip.acc[4] }
])
const eqMain = computed(() => eqSlots.value.slice(0, 4))
const eqAcc = computed(() => eqSlots.value.slice(4))
// ---- 物品悬浮提示：名称 + 品质色 + 属性词条 ----
const tip = ref(null)
const tipEl = ref(null)
/** 贴着光标显示：右侧放不下就翻到左边，下方放不下就上翻（不再被 clamp 甩到远处） */
function placeTip(ax, ay) {
  const t = tip.value; if (!t) return
  const el = tipEl.value
  if (el && el.offsetWidth) { t.w = el.offsetWidth; t.h = el.offsetHeight }
  const w = t.w || 320, h = t.h || 90, gap = 10
  const vw = window.innerWidth, vh = window.innerHeight
  let left = ax + gap
  if (left + w > vw - 6) left = ax - w - gap
  left = Math.max(6, Math.min(left, vw - w - 6))
  let top = ay - 6
  if (top + h > vh - 6) top = vh - h - 6
  top = Math.max(6, top)
  t.x = left; t.y = top
}
function tipShow(e, id, count) {
  if (!id) { tip.value = null; return }
  const eq = EQUIP_BY_ID[id]
  let lines
  if (eq) {
    // 基础属性 + 品质尾 一行一条，随机词条单独加 ◆ 前缀高亮
    lines = (eq.baseDesc || eq.desc).split(' · ').map(t => ({ t }))
    if (eq.affix && eq.affix.length) for (const a of eq.affix) lines.push({ t: '◆ ' + a, a: 1 })
    const st = setOf(id)
    if (st) {
      const t = st.tiers.map((x, i) => x.n + '件 ' + x.desc).join(' · ')
      lines.push({ t: '【' + st.name + '套·' + st.role + '】' + t, a: 2 })
    }
  } else {
    lines = [{ t: ITEM_CAT(id) + (count ? ' ×' + count : '') }]
  }
  const ax = e.clientX, ay = e.clientY
  const tipHint = (eq && eq.slot === 'weapon' && eq.affix && eq.affix.length ? '词条手持生效 · ' : '') + '右键丢 1 个 · Shift+右键丢整叠 · 触屏长按丢弃'
  tip.value = {
    x: 0, y: 0, name: dispName(id) + (count ? ' ×' + count : ''), col: (eq && eq.col) || ITEM_COL[id] || '#e8ecf4', lines,
    hint: tipHint
  }
  placeTip(ax, ay)
  requestAnimationFrame(() => placeTip(ax, ay))
}
function tipCraft(e, r) {
  const id = r.give ? Object.keys(r.give)[0] : null
  const eq = id && EQUIP_BY_ID[id]
  const ax = e.clientX, ay = e.clientY
  tip.value = {
    x: 0, y: 0, name: r.name, col: '#e8ecf4',
    lines: [r.desc, eq ? '合成随机品质 + 随机词条（品质越高词条越多）' : ''].filter(Boolean).map(t => ({ t }))
  }
  placeTip(ax, ay)
  requestAnimationFrame(() => placeTip(ax, ay))
}
function tipMove(e) { if (tip.value) placeTip(e.clientX, e.clientY) }
function tipHide() { tip.value = null }
/** 物品属于哪套套装（按 base id 匹配，带品质后缀的也能认出来） */
function setOf(id) { const b = (id || '').split('@')[0]; return SETS.find(s => s.pieces.includes(b)) || null }
function pct(n) { return (n >= 0 ? '+' : '') + n + '%' }
const heldName = computed(() => {
  const s = store.slots.find(o => o.sel)
  return s && s.id && s.weapon ? s.name : ''
})
function eqDesc(id) { const e = EQUIP_BY_ID[id]; return e ? e.desc : '' }
const QN = ['普通', '精良', '稀有', '史诗', '传说']
function dispName(id) { const e = EQUIP_BY_ID[id]; return e && e.q ? id.split('@')[0] + '·' + QN[e.q - 1] : id }
// 快捷栏恒显 9 格（空格也占位）
const barShown = computed(() => store.slots || [])

// ---- 背包：固定 9 列网格，按 矿物/装备/材料/消耗 顺序铺满，不足补空格 ----
const bagCells = computed(() => {
  const list = []
  for (const g of store.invGroups) for (const it of g.items) list.push(it)
  const rows = Math.max(4, Math.ceil(list.length / 9))
  const total = rows * 9
  const cells = list.slice(0, total)
  while (cells.length < total) cells.push(null)
  return cells
})

// ---- 合成栏 ----
function canCraft(r) {
  if (!r.repeat && store.owned[r.id]) return false
  if (r.pickTier && store.pickTier >= r.pickTier) return false
  if (r.gate && store.stage < r.gate) return false
  if (r.hard && !store.hard) return false
  return Object.entries(r.cost).every(([k, v]) => (store.inv[k] || 0) >= v)
}
// 未解锁的配方（困难模式 / 前置 Boss）先不进列表，靠任务栏引导
const locked = r => (r.gate && store.stage < r.gate) || (r.hard && !store.hard)
const craftGroups = computed(() => {
  const g = {}
  for (const r of RECIPES) { if (locked(r)) continue; (g[r.cat] = g[r.cat] || []).push(r) }
  return ['武器', '护甲', '饰品', '工具', '消耗'].filter(c => g[c]).map(c => ({
    cat: c,
    list: g[c].slice().sort((a, b) => (canCraft(b) ? 1 : 0) - (canCraft(a) ? 1 : 0))
  }))
})
const craftCount = computed(() => craftGroups.value.reduce((n, g) => n + g.list.length, 0))
function mats(r) {  return Object.entries(r.cost).map(([k, v]) => ({ k, v, have: store.inv[k] || 0, ok: (store.inv[k] || 0) >= v, col: ITEM_COL[k] || '#888' }))
}
function doCraft(r) { craft(r.id) }
</script>

<template>
  <NModal :show="show" preset="card" title="背包 · 装备 · 合成" class="invmodal" style="width:1080px;max-width:97vw" @update:show="v => emit('update:show', v)">
    <div class="invroot">
      <div class="invscroll">
        <div class="invlayout">
          <!-- 左：装备 / 背包 -->
          <div class="invleft">
            <div class="ipanel">
              <div class="ghead">装备 <span class="gsub">拖背包物品进格子即可装备 · 点格子卸下</span></div>
              <div class="eqrow">
                <div class="eqcol">
                  <div class="eqlabel">装备 · 头 / 甲 / 裤 / 鞋</div>
                  <div class="eqstack main">
                    <div v-for="s in eqMain" :key="s.key" class="eqcell" :data-eq="s.key"
                         :class="{ filled: !!s.id, dragging: bar.src.value && bar.src.value.t === 'eq' && bar.src.value.key === s.key }"
                         :title="s.id ? eqDesc(s.id) : s.label"
                         @pointerenter="tipShow($event, s.id)" @pointermove="tipMove" @pointerleave="tipHide" @pointerdown.capture="tipHide"
                         @pointerdown="bar.downEq(s.key, $event, s.id ? iconUrl(s.id) : '')" @pointerup="bar.up($event)" @pointercancel="bar.cancel()">
                      <img v-if="s.id" class="iimg eq" :src="iconUrl(s.id)" alt="">
                      <span v-else class="eqic">＋</span>
                      <span class="eqtag">{{ s.label }}</span>
                    </div>
                  </div>
                  <div class="eqlabel">饰品 · 5 格</div>
                  <div class="eqstack acc">
                    <div v-for="s in eqAcc" :key="s.key" class="eqcell" :data-eq="s.key"
                         :class="{ filled: !!s.id, dragging: bar.src.value && bar.src.value.t === 'eq' && bar.src.value.key === s.key }"
                         :title="s.id ? eqDesc(s.id) : s.label"
                         @pointerenter="tipShow($event, s.id)" @pointermove="tipMove" @pointerleave="tipHide" @pointerdown.capture="tipHide"
                         @pointerdown="bar.downEq(s.key, $event, s.id ? iconUrl(s.id) : '')" @pointerup="bar.up($event)" @pointercancel="bar.cancel()">
                      <img v-if="s.id" class="iimg eq" :src="iconUrl(s.id)" alt="">
                      <span v-else class="eqic">＋</span>
                      <span class="eqtag">{{ s.label }}</span>
                    </div>
                  </div>
                </div>
                <div class="eqinfo">
                  <div class="statsum">
                    <span>⚔{{ store.stats.atk }}</span><span>🛡{{ store.stats.def }}</span><span>❤{{ store.stats.hpMax }}</span>
                    <span>👟{{ store.stats.spd }}</span><span>⛏{{ store.stats.mine }}(T{{ store.pickTier }})</span>
                    <span>🧲{{ store.stats.pick }}</span><span>🔆{{ store.stats.light }}</span>
                  </div>
                  <div class="statsum dmgsum">
                    <span class="s-melee">近战 {{ pct(store.stats.melee) }}</span>
                    <span class="s-ranged">远程 {{ pct(store.stats.ranged) }}</span>
                    <span class="s-magic">法术 {{ pct(store.stats.magic) }}</span>
                    <span class="s-summon">召唤 {{ pct(store.stats.summon) }}</span>
                    <span class="s-mana">🔵法力 {{ store.mana }}/{{ store.stats.mana }}</span>
                    <span>💧回蓝 {{ store.stats.manaRegen }}/s</span>
                  </div>
                  <div v-if="store.sets.length" class="setlist">
                    <div v-for="s in store.sets" :key="s.id" class="setrow" :style="{ borderLeftColor: s.col }">
                      <div class="sethead">
                        <b :style="{ color: s.col }">{{ s.name }}·{{ s.role }}</b>
                        <span class="setcnt">{{ s.have }}/{{ s.need }}</span>
                        <span class="setpips"><i v-for="n in s.need" :key="n" :class="{ on: n <= s.have }"></i></span>
                      </div>
                      <div class="settiers">
                        <span v-for="t in s.tiers" :key="t.n" class="settier" :class="{ on: t.on }">{{ t.n }}件 {{ t.desc }}</span>
                      </div>
                    </div>
                  </div>
                  <div class="eqheld">手持武器：<b>{{ heldName || '空手' }}</b><span v-if="store.minions" class="miniontip"> · 👻灵体×{{ store.minions }}</span></div>
                </div>
              </div>
            </div>

            <div class="ipanel">
              <div class="ghead">背包 <span class="gsub">拖到快捷栏使用 · 拖到装备格装备 · 右键丢 1 个（Shift 整叠）· 触屏长按丢弃</span></div>
              <div class="baggrid" data-invdrop="1">
                <div v-for="(it, i) in bagCells" :key="i" class="bagcell" :class="{ empty: !it, dragging: it && bar.src.value && bar.src.value.t === 'item' && bar.src.value.id === it.k }"
                     :data-item="it ? it.k : ''" :title="it ? dispName(it.k) + ' ×' + it.v + (eqDesc(it.k) ? ' · ' + eqDesc(it.k) : '') : ''"
                     :style="it && EQUIP_BY_ID[it.k] && EQUIP_BY_ID[it.k].col ? { borderColor: EQUIP_BY_ID[it.k].col } : null"
                     @pointerenter="it && tipShow($event, it.k, it.v)" @pointermove="itemMove($event)" @pointerleave="tipHide" @pointerdown.capture="tipHide"
                     @pointerdown="itemDown(it, $event)" @pointerup="itemUp($event)" @pointercancel="itemCancel()"
                     @contextmenu.prevent="it && doDrop(it, 1, $event)">
                  <template v-if="it">
                    <img class="iimg bag" :src="iconUrl(it.k)" alt="">
                    <span class="bnum">{{ it.v }}</span>
                  </template>
                </div>
              </div>
            </div>
          </div>

          <!-- 右：合成栏 -->
          <div class="ipanel invright">
            <div class="ghead">合成栏 <span class="gsub">可合成的在前 · 点卡片直接合成</span><span class="gcount">{{ craftCount }} 项 · 独立滚动</span></div>
            <div class="craftscroll">
              <div v-for="g in craftGroups" :key="g.cat" class="craftgroup">
                <div class="csub">{{ g.cat }}</div>
                <div class="rcgrid">
                  <div v-for="r in g.list" :key="r.id" class="rcard" :class="{ dim: !canCraft(r) }" :title="r.desc" @click="doCraft(r)"
                       @pointerenter="tipCraft($event, r)" @pointermove="tipMove" @pointerleave="tipHide">
                    <div class="rtop">
                      <img class="iimg ric" :src="recipeIcon(r)" alt="">
                      <span class="rname">{{ r.name }}</span>
                      <NTag v-if="r.set" size="tiny" type="warning">{{ r.set }}</NTag>
                      <NTag v-if="!r.repeat && store.owned[r.id]" size="tiny" type="success">已有</NTag>
                    </div>
                    <div class="rdesc">{{ r.desc }}</div>
                    <div class="rmats">
                      <span v-for="m in mats(r)" :key="m.k" class="rmat" :class="{ lack: !m.ok }">
                        <i class="mdot" :style="{ background: m.col }"></i>{{ m.k }}×{{ m.v }}<em>({{ m.have }})</em>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部整条快捷栏：始终可见 -->
      <div class="ipanel barpanel">
        <div class="ghead">快捷栏 <span class="gsub">拖进格子即用 · 拖回背包清空 · 1–9 切换</span><NButton size="tiny" quaternary style="margin-left:auto" @click="resetBar">恢复默认</NButton></div>
        <div class="barstrip center">
          <div v-for="s in barShown" :key="s.i" class="bslot" :data-slot="s.i"
               :class="{ sel: s.sel, dragging: bar.from.value === s.i, empty: s.empty, lack: !s.avail, weapon: s.weapon }"
               @pointerdown="bar.down(s.i, $event)" @pointermove="tipMove($event); bar.over($event)" @pointerup="bar.up($event)" @pointercancel="bar.cancel()"
               @pointerenter="tipShow($event, s.id, s.count)" @pointerleave="tipHide" @pointerdown.capture="tipHide">
            <span class="bkey">{{ s.i + 1 }}</span>
            <img v-if="s.id" class="iimg bar" :src="iconUrl(s.id)" alt="">
            <span class="bname">{{ s.name }}</span>
            <span v-if="s.count > 0" class="bcnt">×{{ s.count }}</span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="bar.dragId.value" class="dragghost" :style="{ left: bar.ghost.value.x + 'px', top: bar.ghost.value.y + 'px' }"><img v-if="bar.dragId.value.startsWith('data:')" class="iimg ghost" :src="bar.dragId.value" alt=""><template v-else>{{ bar.dragId.value }}</template></div>
    <Teleport to="body">
      <div v-if="tip" ref="tipEl" class="itemtip" :style="{ left: tip.x + 'px', top: tip.y + 'px' }">
        <div class="tname" :style="{ color: tip.col }">{{ tip.name }}</div>
        <div v-for="(l, i) in tip.lines" :key="i" class="tline" :class="{ affix: l.a === 1, set: l.a === 2 }">{{ l.t }}</div>
        <div v-if="tip.hint" class="thint">{{ tip.hint }}</div>
      </div>
    </Teleport>
  </NModal>
</template>
