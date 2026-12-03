import { ref } from 'vue'
import { moveSlot, selectSlot, setBarItem, equip, unequip } from '../game/game.js'
import { toast } from '../store.js'

// 统一的格子拖放：
// 来源 = 快捷格 / 背包物品 / 装备槽；落点 = 快捷格 / 装备槽 / 背包区
// 触屏额外支持「轻点」：点背包物品 = 放进快捷栏 / 直接装备（由 onItemTap 决定）
export function useSlotDrag(opts = {}) {
  const from = ref(-1)              // 来源快捷格下标（-1 = 不是从快捷格拖的，兼容旧调用）
  const src = ref(null)             // {t:'slot',i} | {t:'item',id} | {t:'eq',key}
  const dragId = ref('')            // 正在拖的物品图标（浮标用）
  const ghost = ref({ x: 0, y: 0, show: false })
  let sx = 0, sy = 0, moved = false, clickSel = false, pointerType = 'mouse'

  function begin(e) {
    sx = e.clientX; sy = e.clientY; moved = false
    pointerType = e.pointerType || 'mouse'
    ghost.value = { x: e.clientX, y: e.clientY, show: false }
    try { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId) } catch {}
  }
  function down(i, e, sel = true) {
    src.value = { t: 'slot', i }; from.value = i; dragId.value = ''; clickSel = !!sel; begin(e)
  }
  function downItem(id, e, icon = '') {
    src.value = { t: 'item', id }; from.value = -1; dragId.value = icon || id; clickSel = false; begin(e)
  }
  function downEq(key, e, icon = '') {
    src.value = { t: 'eq', key }; from.value = -1; dragId.value = icon || ''; clickSel = false; begin(e)
  }
  function over(e) {
    if (!src.value) return
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) <= 5) return
    moved = true
    ghost.value = { x: e.clientX, y: e.clientY, show: true }
  }
  function dropTarget(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY)
    if (!el) return { slot: -1, eq: '', inv: false }
    const cell = el.closest('[data-slot]')
    const eqEl = el.closest('[data-eq]')
    return { slot: cell ? +cell.dataset.slot : -1, eq: eqEl ? eqEl.dataset.eq : '', inv: !!el.closest('[data-invdrop]') }
  }
  function up(e) {
    const s = src.value
    if (!s) return
    moved = Math.hypot(e.clientX - sx, e.clientY - sy) > 5 || moved
    const t = dropTarget(e)
    if (moved) {
      if (s.t === 'slot') {
        if (t.slot >= 0 && t.slot !== s.i) moveSlot(s.i, t.slot)
        else if (t.inv) { setBarItem(s.i, null); toast('已清空 ' + (s.i + 1) + ' 号格 · 物品仍在背包，可拖回或点「恢复默认」') }
      } else if (s.t === 'item') {
        if (t.slot >= 0) setBarItem(t.slot, s.id)    // 背包 → 快捷格
        else if (t.eq) equip(s.id)                   // 背包 → 装备槽
      } else if (s.t === 'eq') {
        if (t.inv) unequip(s.key)                    // 装备 → 背包 = 卸下
      }
    } else if (s.t === 'item') {
      if (opts.onItemTap) opts.onItemTap(s.id)        // 轻点：放快捷栏 / 直接装备
    } else if (clickSel && s.t === 'slot') selectSlot(s.i)
    else if (s.t === 'eq') unequip(s.key)            // 点一下装备格 = 卸下
    src.value = null; from.value = -1; dragId.value = ''; ghost.value.show = false
  }
  function cancel() { src.value = null; from.value = -1; dragId.value = ''; ghost.value.show = false }
  return { from, src, dragId, ghost, down, downItem, downEq, over, up, cancel, isTouch: () => pointerType === 'touch' }
}
