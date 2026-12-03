#!/usr/bin/env node
/* ============================================================
   fx-pack.mjs —— 把 tools/pixelfx 的代码特效烤成精灵图，喂给 js/48-pfx.js
   ------------------------------------------------------------
   用法：
     node tools/fx-pack.mjs ice/frost-nova impacts/crit-hit
     node tools/fx-pack.mjs ice impacts explosions      # 按分类整批
     node tools/fx-pack.mjs --all                       # 244 个全导（体积很大，慎用）
     node tools/fx-pack.mjs --data-only                 # 只重建 js/47-pfx-data.js
     node tools/fx-pack.mjs ice/frost-nova --fps 20     # 降帧率省体积
   产出：
     assets/fx/<分类>/<名>.png    透明精灵图（按帧裁掉四周空白，格子排列）
     assets/fx/<分类>/<名>.json   帧矩形 / fps / 循环 / 锚点（Aseprite 风格，可按引擎用）
     js/47-pfx-data.js            运行时索引（生成文件，别手改）
   说明：
     · 上游 MIT（见 assets/fx/NOTICE.md），只做静态素材，不在运行时引入任何依赖。
     · 角色不在图里：pixelfx 的 actor 关掉，特效单独一层，压在你的单位上画。
     · file:// 下不能 fetch，所以索引写成 JS 常量而不是 JSON。
   ============================================================ */

import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { loadEffect, renderFrames, resolveIds, allIds } from "./pixelfx/tools/lib/fxlib.mjs";
import { encodePNG } from "./pixelfx/tools/lib/png.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "assets", "fx");
const DATA_FILE = join(ROOT, "js", "47-pfx-data.js");

const argv = process.argv.slice(2);
const ids = [], flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--all" || a === "--data-only") flags[a.slice(2)] = true;
  else if (a.startsWith("--")) flags[a.slice(2)] = argv[++i];
  else ids.push(a);
}
const FPS = flags.fps ? +flags.fps : 24;
const ONLY_DATA = !!flags["data-only"];

/** 所有帧的并集包围盒（去掉四周全透明的空白，体积能省一半以上）。 */
function bounds(frames, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (const f of frames) {
    const px = f.clear;
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w; x++) if (px[row + x * 4 + 3]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { x0: 0, y0: 0, x1: w - 1, y1: h - 1 };
  return { x0, y0, x1, y1 };
}

/** 把逐帧 RGBA 排成精灵图（直接拷贝，不做 alpha 混合，避免边缘发黑）。 */
function sheet(frames, srcW, srcH, box) {
  const fw = box.x1 - box.x0 + 1, fh = box.y1 - box.y0 + 1, n = frames.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt((n * fh) / fw))), rows = Math.ceil(n / cols);
  const W = cols * fw, H = rows * fh, out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < n; i++) {
    const src = frames[i].clear, cx = (i % cols) * fw, cy = Math.floor(i / cols) * fh;
    for (let y = 0; y < fh; y++) {
      const s = ((y + box.y0) * srcW + box.x0) * 4, d = ((cy + y) * W + cx) * 4;
      out.set(src.subarray(s, s + fw * 4), d);
    }
  }
  return { png: encodePNG(W, H, out), cols, rows, fw, fh, w: W, h: H };
}

async function pack(id) {
  const fx = await loadEffect(id);
  const r = renderFrames(fx, { fps: FPS, actor: false, bg: "none" });
  const box = bounds(r.frames, r.w, r.h), s = sheet(r.frames, r.w, r.h, box);
  const [ox, oy] = fx.meta.origin;
  const cat = id.split("/")[0], name = id.split("/")[1];
  const dir = join(OUT_DIR, cat);
  mkdirSync(dir, { recursive: true });
  const info = {
    id, name: fx.meta.name, image: `${name}.png`,
    fw: s.fw, fh: s.fh, cols: s.cols, rows: s.rows, n: r.frames.length,
    fps: r.fps, loop: !!fx.meta.loop,
    px: ox - box.x0, py: oy - box.y0,          // 锚点：特效的「地面原点」在格子里的位置
    duration: fx.meta.duration,
  };
  writeFileSync(join(dir, `${name}.png`), s.png);
  writeFileSync(join(dir, `${name}.json`), JSON.stringify({ pixelfx: info, op: ["png"] }, null, 1));
  console.log(`${id}  ${info.n} 帧 ${s.fw}×${s.fh}  ${s.cols}×${s.rows}  ${(s.png.length / 1024).toFixed(1)} KB`);
  return info;
}

/** 扫 assets/fx 下的 json，重建运行时索引。 */
function writeData() {
  const list = [];
  if (existsSync(OUT_DIR)) {
    for (const cat of readdirSync(OUT_DIR, { withFileTypes: true })) {
      if (!cat.isDirectory()) continue;
      const d = join(OUT_DIR, cat.name);
      for (const f of readdirSync(d)) {
        if (!f.endsWith(".json")) continue;
        const raw = JSON.parse(readFileSync(join(d, f), "utf8"));
        if (raw && raw.pixelfx) list.push(raw.pixelfx);
      }
    }
  }
  list.sort((a, b) => a.id.localeCompare(b.id));
  const data = {};
  for (const e of list)
    data[e.id] = {
      img: `assets/fx/${e.id}.png`, fw: e.fw, fh: e.fh, cols: e.cols, n: e.n,
      fps: e.fps, loop: e.loop ? 1 : 0, px: e.px, py: e.py,
    };
  const body = Object.keys(data)
    .map((k) => `  "${k}": ${JSON.stringify(data[k])}`)
    .join(",\n");
  const text = `/* 自动生成，别手改：node tools/fx-pack.mjs
   pixelfx 特效索引（MIT，见 assets/fx/NOTICE.md）
   img 相对路径 / fw fh 单格尺寸 / cols 每行列数 / n 帧数 / fps / loop / px py 锚点 */
'use strict';
var PFX_DATA = {
${body}
};
`;
  writeFileSync(DATA_FILE, text, "utf8");
  console.log(`\njs/47-pfx-data.js  ${list.length} 个特效`);
}

if (!ONLY_DATA) {
  if (!ids.length) {
    console.error("用法：node tools/fx-pack.mjs <分类|特效 id>... [--fps 24]  |  --all  |  --data-only");
    process.exit(1);
  }
  const targets = flags.all ? allIds() : resolveIds(ids);
  if (!targets.length) process.exit(1);
  const notice = join(ROOT, "tools", "pixelfx", "NOTICE.md");
  if (existsSync(notice)) {
    mkdirSync(OUT_DIR, { recursive: true });
    copyFileSync(notice, join(OUT_DIR, "NOTICE.md"));
    copyFileSync(join(ROOT, "tools", "pixelfx", "LICENSE"), join(OUT_DIR, "LICENSE"));
  }
  let failed = 0;
  for (const id of targets) {
    try {
      await pack(id);
    } catch (e) {
      failed++;
      console.error(`${id}  失败：${e.message}`);
    }
  }
  if (failed) console.log(`\n${failed} 个失败`);
}
writeData();
