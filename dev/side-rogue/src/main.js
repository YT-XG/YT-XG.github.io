import Phaser from 'phaser'
import { createApp } from 'vue'
import GameScene from './game/Scene.js'
import App from './ui/App.vue'
import './style.css'

// ---------------- 移动端手势守卫 ----------------
// 目标：玩的时候不要被浏览器的「左右边缘返回」「双指缩放」「双击放大」「长按菜单」「下拉刷新」打断
function installGestureGuards() {
  const stop = e => { if (e.cancelable) e.preventDefault() }
  // 双指缩放 / 手势缩放
  document.addEventListener('gesturestart', stop, { passive: false })
  document.addEventListener('gesturechange', stop, { passive: false })
  document.addEventListener('gestureend', stop, { passive: false })
  // 双击放大
  document.addEventListener('dblclick', stop, { passive: false })
  // 长按菜单 / 拖拽 / 选中
  document.addEventListener('contextmenu', stop)
  document.addEventListener('dragstart', stop)
  // 多指触摸一律吃掉（单指留给游戏和面板滚动）
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault() }, { passive: false })
  // 边缘手势屏蔽条：起手就拦下，Chrome 的边缘返回不再触发
  for (const el of document.querySelectorAll('.edge-shield')) {
    el.addEventListener('touchstart', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') e.preventDefault() })
  }
  // iOS 老的橡皮筋滚动（面板内滚动仍可用，只是不会把整页拖走）
  const app = document.getElementById('ui')
  if (app) { app.style.overscrollBehavior = 'contain'; app.style.webkitOverflowScrolling = 'touch' }
  // iOS 独立模式判断（加到主屏幕后没有浏览器返回手势）
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  window.__standalone = standalone
}
installGestureGuards()

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0a0e18',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  scene: [GameScene],
  fps: { target: 60 },
  audio: { noAudio: true }
})
// 手机旋转 / 地址栏收起时，Phaser 的 RESIZE 有时收不到：手动同步一次画布尺寸
window.__phaser = game
let rzT = 0
function syncCanvasSize() {
  clearTimeout(rzT)
  rzT = setTimeout(() => {
    const g = window.__phaser
    if (!g || !g.scale) return
    const w = document.documentElement.clientWidth || window.innerWidth
    const h = document.documentElement.clientHeight || window.innerHeight
    if (g.scale.width !== w || g.scale.height !== h) g.scale.resize(w, h)
  }, 120)
}
window.addEventListener('resize', syncCanvasSize)
window.addEventListener('orientationchange', () => { syncCanvasSize(); setTimeout(syncCanvasSize, 320) })
if (window.visualViewport) window.visualViewport.addEventListener('resize', syncCanvasSize)
createApp(App).mount('#ui')
