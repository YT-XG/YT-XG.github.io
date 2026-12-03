import { T } from './constants.js'
import { PFX_DATA } from './pfxData.js'
const urls = import.meta.glob('../assets/fx/**/*.png', { eager: true, query: '?url', import: 'default' })
function urlFor(img) { return urls['../assets/fx/' + img] || urls['../assets/fx/fx/' + img] }
export function preloadPfx(scene) {
  for (const [name, d] of Object.entries(PFX_DATA)) {
    const u = urlFor(d.img); if (!u) continue
    scene.load.spritesheet('pfx_' + name, u, { frameWidth: d.fw, frameHeight: d.fh })
  }
}
export function createPfx(scene) {
  for (const [name, d] of Object.entries(PFX_DATA)) {
    if (!scene.textures.exists('pfx_' + name)) continue
    scene.anims.create({ key: 'anim_' + name, frames: scene.anims.generateFrameNumbers('pfx_' + name, { start: 0, end: d.n - 1 }), frameRate: d.fps, repeat: d.loop ? -1 : 0, hideOnComplete: true })
  }
  let active = 0
  function play(name, x, y, opt = {}) {
    const d = PFX_DATA[name]; if (!d || !scene.textures.exists('pfx_' + name)) return
    if (active > 20) return
    const s = scene.add.sprite(x * T, y * T, 'pfx_' + name)
    s.setOrigin(d.px / d.fw, d.py / d.fh)
    s.setScale(opt.scale || 1)
    if (opt.flip) s.setFlipX(true)
    if (opt.tint) s.setTint(opt.tint)
    if (opt.add) s.setBlendMode(1)
    s.setDepth(opt.depth || 30)
    if (opt.alpha) s.setAlpha(opt.alpha)
    if (scene.hideInUi) scene.hideInUi(s)
    active++
    s.play('anim_' + name)
    s.once('animationcomplete', () => { active--; s.destroy() })
    scene.time.delayedCall((d.n / d.fps) * 1000 + 200, () => { if (s.active) { active--; s.destroy() } })
  }
  return { play }
}