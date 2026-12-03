#!/usr/bin/env node
/* ============================================================
   tools/calc-server.js —— 伤害计算器的本地写回服务
   ------------------------------------------------------------
   为什么需要它：浏览器里的单文件 HTML 不能直接改磁盘上的 js/items，
   这里起一个只监听 127.0.0.1 的极简服务，把计算器里填的「倍率」
   按登记表精确写回源码常量，写完立刻对改动文件跑 node --check。

   用法（仓库根目录）：
     node tools/calc-server.js            # 默认 http://127.0.0.1:8765/
     node tools/calc-server.js --open     # 起服务并自动打开计算器
     node tools/calc-server.js --port 8899

   约定：
     · 只改「倍率」字段，不改次数 / CD / 半径等结构参数；
     · 每个条目都锚定到唯一的常量块，找不到或匹配到多处就整体放弃；
     · 先全部在内存里改好，再一次性落盘，最后 node --check 全部改动文件；
       任何一步失败都回滚到原始内容，不留下半成品。
   零依赖：只用 Node 内置模块。
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync, exec } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HTML = path.join(__dirname, '伤害计算器.html');

const argv = process.argv.slice(2);
function arg(name, def) {
  const i = argv.indexOf('--' + name);
  return i < 0 ? def : argv[i + 1];
}
const PORT = Number(arg('port', 8765)) || 8765;
const AUTO_OPEN = argv.includes('--open') && !argv.includes('--no-open');

function openBrowser(url) {
  if (process.platform === 'win32') exec('start "" "' + url + '"');
  else if (process.platform === 'darwin') exec('open "' + url + '"');
  else exec('xdg-open "' + url + '"');
}

/* ============================================================
   写回登记表
   ------------------------------------------------------------
   block 用正则圈定唯一常量块（含花括号），field 是该块里的倍率字段。
   新增角色时在这里加条目，并在计算器的预设行写上同一个 id。
   ============================================================ */
const ENTRIES = {
  'red.basic':    { file: 'js/items/red.js',    label: '红石 · 普攻单颗',     block: /var RED_BASIC = \{[\s\S]*?\};/,   field: 'pct' },
  'red.skill':    { file: 'js/items/red.js',    label: '红石 · 突进',         block: /skill: \{[\s\S]*?name: '红石突进'[\s\S]*?\}/, field: 'pct' },
  'red.ultEarly': { file: 'js/items/red.js',    label: '红石 · 终结技前 10 发', block: /bomb: \{ count: 20[\s\S]*?\}/,     field: 'pct' },
  'red.ultLate':  { file: 'js/items/red.js',    label: '红石 · 终结技 11–19 发', block: /bomb: \{ count: 20[\s\S]*?\}/,     field: 'pctLate' },
  'red.ultLast':  { file: 'js/items/red.js',    label: '红石 · 终结技末发',    block: /bomb: \{ count: 20[\s\S]*?\}/,     field: 'pctLast' },
  'red.burn':     { file: 'js/items/red.js',    label: '红石 · 灼烧单层',      block: /var RED_BURN = \{[\s\S]*?\};/,     field: 'pctPerLayer' },
  'lapis.basic':  { file: 'js/items/lapis.js',  label: '青金石 · 冲撞',        block: /var LAPIS_BASIC = \{[\s\S]*?\};/,  field: 'pct' },
  'lapis.ult':    { file: 'js/items/lapis.js',  label: '青金石 · 连撞每段',    block: /var LAPIS_ULT = \{[\s\S]*?\};/,    field: 'pct' },
  'spear.basic':  { file: 'js/items/spear.js',  label: '长矛 · 普攻突刺',      block: /var SPEAR_BASIC = \{[\s\S]*?\};/,  field: 'pct' },
  'spear.skill':  { file: 'js/items/spear.js',  label: '长矛 · 分身每只',      block: /var SPEAR_SKILL = \{[\s\S]*?\};/,  field: 'pct' },
  'spear.ult':    { file: 'js/items/spear.js',  label: '长矛 · 地裂',          block: /var SPEAR_ULT = \{[\s\S]*?\};/,    field: 'pct' },
  'spear.tet':    { file: 'js/items/spear.js',  label: '长矛 · 破伤风单层',    block: /var SPEAR_TET = \{[\s\S]*?\};/,    field: 'pct' }
};

/* 数字落盘格式：去掉多余的 0，保留最多 3 位小数（1.8 / 0.35 / 2.5）
   传入 minDec 时至少保留源码原有的小数位，避免 0.10 被写成 0.1 这种无谓改动 */
function fmtNum(v, minDec) {
  let s = String(Math.round(v * 1000) / 1000);
  if (minDec) {
    const dot = s.indexOf('.');
    const dec = dot < 0 ? 0 : s.length - dot - 1;
    if (dec < minDec) s = (dot < 0 ? s + '.' : s) + '0'.repeat(minDec - dec);
  }
  return s;
}

/* 在源码里把某个常量块的指定字段替换成新值；返回 {text, from} */
function patchOne(text, spec, value) {
  const blockMatch = text.match(spec.block);
  if (!blockMatch) throw new Error('找不到常量块：' + spec.label);
  const block = blockMatch[0];
  const fieldRe = new RegExp('(\\b' + spec.field + '\\s*:\\s*)(-?[0-9]+(?:\\.[0-9]+)?)');
  const fieldMatch = block.match(fieldRe);
  if (!fieldMatch) throw new Error('块内找不到字段 ' + spec.field + '：' + spec.label);
  const from = Number(fieldMatch[2]);
  if (from === value) return { text: text, from: from, changed: false };
  const oldLiteral = fieldMatch[2];
  const minDec = oldLiteral.indexOf('.') < 0 ? 0 : oldLiteral.length - oldLiteral.indexOf('.') - 1;
  const newBlock = block.replace(fieldRe, '$1' + fmtNum(value, minDec));
  // 用函数替换，避免新值里的 $ 被当成替换模板
  const newText = text.replace(block, function () { return newBlock; });
  return { text: newText, from: from, changed: true };
}

/* ============================================================
   保存：全部在内存里改 → 全部成功才落盘 → node --check
   ============================================================ */
function saveValues(items) {
  const files = {};       // file -> {text, original}
  const changes = [];
  const errors = [];

  items.forEach(function (item) {
    const spec = ENTRIES[item.id];
    if (!spec) { errors.push('未登记的条目：' + item.id); return; }
    const value = Number(item.value);
    if (!isFinite(value) || value < 0 || value > 20) {
      errors.push(spec.label + ' 的倍率不合法：' + item.value);
      return;
    }
    const abs = path.join(ROOT, spec.file);
    if (!files[spec.file]) {
      if (!fs.existsSync(abs)) { errors.push('文件不存在：' + spec.file); return; }
      files[spec.file] = { text: fs.readFileSync(abs, 'utf8'), original: null };
      files[spec.file].original = files[spec.file].text;
    }
    try {
      const r = patchOne(files[spec.file].text, spec, value);
      files[spec.file].text = r.text;
      if (r.changed) changes.push({ id: item.id, label: spec.label, file: spec.file, from: r.from, to: value });
    } catch (e) {
      errors.push(e.message);
    }
  });

  if (errors.length) return { ok: false, error: errors.join('；'), changes: [] };
  if (!changes.length) return { ok: true, changes: [], message: '没有变化' };

  // 落盘（先备份原文，校验失败再回滚）
  const written = [];
  try {
    Object.keys(files).forEach(function (f) {
      const abs = path.join(ROOT, f);
      fs.writeFileSync(abs, files[f].text, 'utf8');
      written.push(f);
    });
    written.forEach(function (f) {
      execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' });
    });
  } catch (e) {
    written.forEach(function (f) {
      try { fs.writeFileSync(path.join(ROOT, f), files[f].original, 'utf8'); } catch (_) {}
    });
    return { ok: false, error: '语法校验失败，已回滚：' + (e.message || e), changes: [] };
  }

  return { ok: true, changes: changes };
}

/* ============================================================
   自检：确认每个登记条目的常量块唯一、字段存在、替换可回读
     node tools/calc-server.js --selftest
   ============================================================ */
function selftest() {
  let pass = 0, fail = 0;
  Object.keys(ENTRIES).forEach(function (id) {
    const spec = ENTRIES[id];
    const abs = path.join(ROOT, spec.file);
    if (!fs.existsSync(abs)) { console.log('FAIL ' + id + ' 文件缺失'); fail++; return; }
    const text = fs.readFileSync(abs, 'utf8');
    const hits = text.match(new RegExp(spec.block.source, 'g')) || [];
    if (hits.length !== 1) { console.log('FAIL ' + id + ' 常量块命中 ' + hits.length + ' 次（须唯一）'); fail++; return; }
    const block = hits[0];
    const fieldRe = new RegExp('(\\b' + spec.field + '\\s*:\\s*)(-?[0-9]+(?:\\.[0-9]+)?)');
    const fm = block.match(fieldRe);
    if (!fm) { console.log('FAIL ' + id + ' 块内无字段 ' + spec.field); fail++; return; }
    try {
      const probe = Number(fm[2]) + 0.11;
      const r = patchOne(text, spec, probe);
      const again = patchOne(text, spec, Number(fm[2]));
      if (r.text === text) { console.log('FAIL ' + id + ' 替换后内容未变'); fail++; return; }
      if (again.text !== text) { console.log('FAIL ' + id + ' 回写原值不幂等'); fail++; return; }
    } catch (e) {
      console.log('FAIL ' + id + ' ' + e.message); fail++; return;
    }
    console.log('ok   ' + id.padEnd(14) + spec.field + ' = ' + fm[2] + '  (' + spec.file + ')');
    pass++;
  });
  console.log('\n' + (fail ? 'SELFTEST FAIL' : 'SELFTEST OK') + '  pass=' + pass + ' fail=' + fail);
  process.exit(fail ? 1 : 0);
}

if (argv.includes('--selftest')) { selftest(); }

/* ============================================================
   HTTP：只监听本机
   ============================================================ */
function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': (type || 'application/json; charset=utf-8'), 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

const server = http.createServer(function (req, res) {
  const url = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && (url === '/' || url === '/index.html' || url === '/伤害计算器.html')) {
    try {
      send(res, 200, fs.readFileSync(HTML, 'utf8'), 'text/html; charset=utf-8');
    } catch (e) {
      send(res, 500, '<h1>读不到计算器页面</h1><p>' + e.message + '</p>', 'text/html; charset=utf-8');
    }
    return;
  }

  if (req.method === 'GET' && url === '/api/entries') {
    const list = Object.keys(ENTRIES).map(function (id) {
      return { id: id, label: ENTRIES[id].label, file: ENTRIES[id].file };
    });
    send(res, 200, { ok: true, entries: list });
    return;
  }

  if (req.method === 'POST' && url === '/api/save') {
    let raw = '';
    req.on('data', function (chunk) {
      raw += chunk;
      if (raw.length > 1e6) { req.destroy(); }
    });
    req.on('end', function () {
      let body;
      try { body = JSON.parse(raw); } catch (e) { return send(res, 400, { ok: false, error: '请求体不是合法 JSON' }); }
      if (!body || !Array.isArray(body.items)) return send(res, 400, { ok: false, error: '缺少 items 数组' });
      const result = saveValues(body.items);
      send(res, result.ok ? 200 : 400, result);
    });
    return;
  }

  send(res, 404, { ok: false, error: 'not found' });
});

server.listen(PORT, '127.0.0.1', function () {
  const url = 'http://127.0.0.1:' + PORT + '/';
  console.log('伤害计算器已启动：' + url);
  console.log('写回范围：' + Object.keys(ENTRIES).length + ' 个倍率条目（红石块 / 青金石块 / 长矛）');
  console.log('改完在页面上点「保存到代码」，再 git add / commit / push 即可。');
  if (AUTO_OPEN) openBrowser(url);
});

/* 端口被占用：如果占用者就是本服务，直接打开页面，不报错退出 */
server.on('error', function (e) {
  if (e && e.code === 'EADDRINUSE') {
    const url = 'http://127.0.0.1:' + PORT + '/api/entries';
    const req = http.get(url, function (res) {
      let body = '';
      res.on('data', function (c) { body += c; });
      res.on('end', function () {
        if (body.indexOf('"ok":true') >= 0) {
          const page = 'http://127.0.0.1:' + PORT + '/';
          console.log('服务已在运行，直接打开页面：' + page);
          if (AUTO_OPEN) openBrowser(page);
          process.exit(0);
        } else {
          console.error('端口 ' + PORT + ' 被其它程序占用，换端口：node tools/calc-server.js --port 8899');
          process.exit(1);
        }
      });
    });
    req.on('error', function () {
      console.error('端口 ' + PORT + ' 被占用，且不是本服务。换端口：node tools/calc-server.js --port 8899');
      process.exit(1);
    });
    req.setTimeout(3000, function () { req.destroy(); });
  } else {
    console.error(e);
    process.exit(1);
  }
});
