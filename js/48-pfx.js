/* ============================================================
   48-pfx.js —— pixelfx 特效播放器（经典脚本 · 零依赖 · file:// 可跑）
   ------------------------------------------------------------
   素材来自 tools/pixelfx（MIT，见 assets/fx/NOTICE.md），由 tools/fx-pack.mjs
   烤成透明精灵图，索引写在 js/47-pfx-data.js。这里只做三件事：
     ① 按帧 drawImage 到画布（锚点 = 特效自己的地面原点，pixelfx 的 origin）
     ② 管实例寿命：一次性播完淡出 / 循环常驻
     ③ 兜住数量上限，低端机不会因为特效叠加掉帧
   纯画面层：不写任何模拟状态，不参与伤害与判定。
   用法：
     pfx('ice/frost-nova', u.x, u.y + u.r, { scale: 0.9, layer: 'back' });
     pfx('impacts/crit-hit', u.x, u.y, { scale: 0.7, flip: 1 });
     pfx('holy/heal', u.x, u.y, { follow: u, loop: 1, dur: 1.2 });
   opt：scale 缩放 / flip 水平镜像 / layer 'back'|'front' / alpha / follow 跟随单位
        / delay 延迟出场 / loop 覆盖循环 / dur 截断时长
   ============================================================ */
'use strict';

var PFX = (function () {
  var DATA = (typeof PFX_DATA !== 'undefined' && PFX_DATA) || {};
  var MAX = 24;        // 同屏实例上限，超出丢最早的
  var FADE = 0.22;     // 播完后淡出时长（秒）
  var images = {};     // name -> { img, ready }
  var live = [];

  function rec(name) {
    var e = images[name];
    if (e) return e;
    var d = DATA[name];
    if (!d) { images[name] = null; return null; }
    var im = new Image();
    e = images[name] = { img: im, ready: false };
    im.onload = function () { e.ready = true; };
    im.onerror = function () { e.ready = false; };
    im.src = (PFX.base || '') + d.img;
    return e;
  }

  function send(name, x, y, opt) {
    var d = DATA[name];
    if (!d) return null;
    opt = opt || {};
    var inst = {
      name: name, d: d, x: x || 0, y: y || 0, t: -(opt.delay || 0),
      scale: opt.scale || 1, flip: !!opt.flip, layer: opt.layer || 'front',
      alpha: opt.alpha == null ? 1 : opt.alpha, follow: opt.follow || null,
      loop: opt.loop == null ? !!d.loop : !!opt.loop,
      dur: opt.dur || 0, group: opt.group || 0,
      total: d.n / d.fps
    };
    rec(name);
    live.push(inst);
    if (live.length > MAX) live.splice(0, live.length - MAX);
    return inst;
  }

  function update(dt) {
    for (var i = live.length - 1; i >= 0; i--) {
      var q = live[i];
      q.t += dt;
      var end = q.dur ? Math.min(q.dur, q.total) : q.total;
      /* 循环特效靠 dur 收回，一次性靠 total + 淡出 */
      if (q.t > end + FADE) live.splice(i, 1);
    }
  }

  /* group 只在预览页用：只画这一组的实例，多个画布互不串场；游戏里不传就是「全画」 */
  function draw(layer, group) {
    if (!live.length || typeof ctx === 'undefined' || !ctx) return;
    var i;
    ctx.save();
    ctx.imageSmoothingEnabled = false;   // 像素图放大不糊
    for (i = 0; i < live.length; i++) {
      var q = live[i];
      if (q.layer !== layer || q.t < 0) continue;
      if (group != null && q.group !== group) continue;
      var e = images[q.name];
      if (!e || !e.ready) continue;
      var d = q.d, s = q.scale;
      /* 帧号：循环取模，一次性停在最后一帧 */
      var fi = q.loop ? Math.floor(q.t * d.fps) % d.n : Math.floor(q.t * d.fps);
      if (fi < 0) fi = 0;
      if (fi >= d.n) fi = d.n - 1;
      var sx = (fi % d.cols) * d.fw, sy = Math.floor(fi / d.cols) * d.fh;
      /* 收尾淡出 */
      var end = q.dur ? Math.min(q.dur, q.total) : q.total, a = q.alpha;
      if (q.t > end) a *= Math.max(0, 1 - (q.t - end) / FADE);
      if (a <= 0.004) continue;
      var wx = q.follow ? q.follow.x : q.x, wy = q.follow ? q.follow.y : q.y;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(wx, wy);
      if (q.flip) {
        /* 以锚点为中心镜像：镜像后锚点落在 (fw - px) */
        ctx.scale(-s, s);
        ctx.drawImage(e.img, sx, sy, d.fw, d.fh, d.px - d.fw, -d.py, d.fw, d.fh);
      } else {
        ctx.scale(s, s);
        ctx.drawImage(e.img, sx, sy, d.fw, d.fh, -d.px, -d.py, d.fw, d.fh);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function clear() { live.length = 0; }
  function busy() { return live.length > 0; }
  function has(name) { return !!DATA[name]; }
  function preload() {
    for (var i = 0; i < arguments.length; i++) rec(arguments[i]);
  }
  function list() {
    var out = [];
    for (var k in DATA) out.push(k);
    return out;
  }

  return { send: send, play: send, update: update, draw: draw, clear: clear,
           busy: busy, has: has, preload: preload, list: list,
           data: DATA, live: live, base: '' };
})();
