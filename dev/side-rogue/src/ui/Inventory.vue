<script setup>
import { computed, ref, onMounted } from 'vue'
import { NModal, NButton, NTag } from 'naive-ui'
import { store, RECIPES, EQUIP_BY_ID } from '../store.js'
import { craft, equip, ensureBar, selectSlot, setBarItem } from '../game/game.js'
import { ITEM_COL, icOf } from '../game/constants.js'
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

// ---- 装备（护甲 + 双饰品）----
const eqSlots = computed(() => [
  { key: 'armor', label: '护甲', id: store.equip.armor },
  { key: 'acc0', label: '饰品 I', id: store.equip.acc[0] },
  { key: 'acc1', label: '饰品 II', id: store.equip.acc[1] }
])
const heldName = computed(() => {
  const s = store.slots.find(o => o.sel)
  return s && s.id && s.weapon ? s.id : ''
})
function eqDesc(id) { const e = EQUIP_BY_ID[id]; return e ? e.desc : '' }
// 快捷栏只显示用到的最右一格，尾部空格不占位
const barShown = computed(() => {
  const s = store.slots || []
  let last = -1
  for (let i = 0; i < s.length; i++) if (s[i].id) last = i
  return s.slice(0, Math.max(last + 1, 1))
})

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
  return Object.entries(r.cost).every(([k, v]) => (store.inv[k] || 0) >= v)
}
const craftGroups = computed(() => {
  const g = {}
  for (const r of RECIPES) (g[r.cat] = g[r.cat] || []).push(r)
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
                <div class="eqstack">
                  <div v-for="s in eqSlots" :key="s.key" class="eqcell" :data-eq="s.key"
                       :class="{ filled: !!s.id, dragging: bar.src.value && bar.src.value.t === 'eq' && bar.src.value.key === s.key }"
                       :title="s.id ? eqDesc(s.id) : s.label"
                       @pointerdown="bar.downEq(s.key, $event, s.id ? icOf(s.id) : '')" @pointerup="bar.up($event)" @pointercancel="bar.cancel()">
                    <span class="eqic">{{ s.id ? icOf(s.id) : '＋' }}</span>
                    <span class="eqtag">{{ s.label }}</span>
                  </div>
                </div>
                <div class="eqinfo">
                  <div class="statsum">
                    <span>⚔{{ store.stats.atk }}</span><span>🛡{{ store.stats.def }}</span><span>❤{{ store.stats.hpMax }}</span>
                    <span>👟{{ store.stats.spd }}</span><span>⛏{{ store.stats.mine }}(T{{ store.pickTier }})</span>
                    <span>🧲{{ store.stats.pick }}</span><span>🔆{{ store.stats.light }}</span>
                  </div>
                  <div class="eqheld">手持武器：<b>{{ heldName || '空手' }}</b></div>
                </div>
              </div>
            </div>

            <div class="ipanel">
              <div class="ghead">背包 <span class="gsub">拖到快捷栏使用 · 拖到装备格装备</span></div>
              <div class="baggrid" data-invdrop="1">
                <div v-for="(it, i) in bagCells" :key="i" class="bagcell" :class="{ empty: !it, dragging: it && bar.src.value && bar.src.value.t === 'item' && bar.src.value.id === it.k }"
                     :data-item="it ? it.k : ''" :title="it ? it.k + ' ×' + it.v : ''"
                     @pointerdown="it && bar.downItem(it.k, $event, icOf(it.k))" @pointermove="bar.over($event)" @pointerup="bar.up($event)" @pointercancel="bar.cancel()">
                  <template v-if="it">
                    <span class="bic">{{ icOf(it.k) }}</span>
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
                  <div v-for="r in g.list" :key="r.id" class="rcard" :class="{ dim: !canCraft(r) }" :title="r.desc" @click="doCraft(r)">
                    <div class="rtop">
                      <span class="ric">{{ r.ic }}</span>
                      <span class="rname">{{ r.name }}</span>
                      <NTag v-if="!r.repeat && store.owned[r.id]" size="tiny" type="success">已有</NTag>
                    </div>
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
        <div class="ghead">快捷栏 <span class="gsub">拖进格子即用 · 拖回背包清空 · 1–9 切换</span></div>
        <div class="barstrip center">
          <div v-for="s in barShown" :key="s.i" class="bslot" :data-slot="s.i"
               :class="{ sel: s.sel, dragging: bar.from.value === s.i, empty: s.empty, lack: !s.avail, weapon: s.weapon }"
               @pointerdown="bar.down(s.i, $event)" @pointermove="bar.over($event)" @pointerup="bar.up($event)" @pointercancel="bar.cancel()">
            <span class="bkey">{{ s.i + 1 }}</span>
            <span class="bic">{{ s.icon }}</span>
            <span class="bname">{{ s.name }}</span>
            <span v-if="s.count > 0" class="bcnt">×{{ s.count }}</span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="bar.dragId.value" class="dragghost" :style="{ left: bar.ghost.value.x + 'px', top: bar.ghost.value.y + 'px' }">{{ bar.dragId.value }}</div>
  </NModal>
</template>
