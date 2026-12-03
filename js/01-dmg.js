/* ============================================================
   01-dmg.js —— 战斗伤害公式内核（四套模型 + 属性元素）
   ------------------------------------------------------------
   加载顺序：00-base → **01-dmg** → items/* → items/pool → 10-core
             → 20-menu → 30-sim → 40-render → 50-ui
   本文件只定义纯函数与常量，不读写单位状态、不产生副作用。

   ── 默认基础属性（BALANCE.dmg）─────────────────────────────
     基础生命 2000 ｜ 基础攻击 200~250 ｜ 基础防御 80~120
     基础速度 100（1 速度 = 2 px/s，即 200 px/s 的手感）
     防御常数 K 100（规范区间 80~120）

   ── 四套伤害模型 ───────────────────────────────────────────
     ① 直伤·攻击模型
        攻击 × 倍率 × (1+技能增伤+属性增伤) × (1+易伤) × (1−抗性)
          × K / (D×(1−无视防御%)×(1−防御降低%) + K)
     ② 直伤·生命模型
        生命上限 × 倍率 × (1+技能增伤+属性增伤) × (1+易伤) × (1−抗性)
          × K / (…)
     ③ 撞击模型
        速度 × 倍率 × (1+撞击增伤) × (1+易伤) × (1−抗性) × K / (…)
     ④ DOT 单跳
        DOT 基数 × DOT 倍率 × (1+属性增伤) × (1+DOT增伤) × (1+易伤) × (1−抗性)
          × K / (…)

   ── 分层实现（避免每个技能各写一遍）───────────────────────
     · 基数 × 倍率   → DMG.baseAtk / baseHp / baseImpact / baseDot
     · 出手方增伤层   → DMG.offense（技能增伤 / 属性增伤 / 撞击增伤 / DOT增伤）
     · 受击方减伤层   → DMG.tail（易伤 / 抗性 / 防御）
     任意来源的伤害只要走 hurt()，都会完整落在这条公式上；
     base* 只负责「基数 × 倍率」，增伤层不会重复乘。

   ── 属性元素 ───────────────────────────────────────────────
     physical 物理 / fire 火 / water 水
     单位在 TYPES[key].elem 声明自身属性；本次伤害可用 opt.elem 覆盖，
     未声明时取出手方 elem，最后退回 physical。
   ============================================================ */
'use strict';

var ELEM = { PHYS: 'physical', FIRE: 'fire', WATER: 'water' };
var ELEM_LABEL = { physical: '物理', fire: '火', water: '水' };

function elemLabel(e) { return ELEM_LABEL[e] || ELEM_LABEL.physical; }
// 百分比钳制到 [0,1]：无视防御 / 降防 / 抗性 都按这个区间读
function pct01(v) { return v > 0 ? (v < 1 ? v : 1) : 0; }

var DMG = {
  /** 1 速度 = 多少 px/s（基础速度 100 = 200 px/s） */
  speedPx: function () { return (BALANCE.dmg && BALANCE.dmg.speedPx) || 2; },

  /** px/s → 速度点（面板速度 / 撞击速度统一走这里换算） */
  speedStat: function (px) { return (px || 0) / DMG.speedPx(); },

  /** 本次伤害的属性：opt.elem > 出手方 elem > 物理 */
  elemOf: function (src, opt) {
    return (opt && opt.elem) || (src && src.elem) || ELEM.PHYS;
  },

  /* 防御减伤：K / (D×(1−无视%)×(1−降防%) + K)
     D = 受击方面板防御；无视 / 降防可来自出手方或本次伤害 opt。 */
  defFactor: function (target, src, opt) {
    var K = (BALANCE.dmg && BALANCE.dmg.defK) || 100;
    var D = (target && target.def) || 0;
    var ignore = pct01((opt && opt.ignoreDef != null) ? opt.ignoreDef : ((src && src.ignoreDef) || 0));
    var reduce = pct01(((target && target.defReducePct) || 0) + ((opt && opt.defReducePct) || 0));
    var eff = D * (1 - ignore) * (1 - reduce);
    return K / (eff + K);
  },

  /* 出手方增伤层：
       DOT   → (1+属性增伤)×(1+DOT增伤)
       撞击  → (1+撞击增伤)
       直伤  → (1+技能增伤+属性增伤)，技能增伤只认 skill / ult 标记 */
  offense: function (src, opt, elem) {
    var attr = 0, skill = 0;
    if (src && src.attrBonus) attr = (src.attrBonus[elem] || 0) + (src.attrBonus.all || 0);
    if (src && opt && (opt.skill || opt.ult)) skill = src.skillBonus || 0;
    if (opt && opt.skillBonus) skill += opt.skillBonus;
    if (opt && opt.dot) return (1 + attr) * (1 + ((src && src.dotBonus) || 0));
    if (opt && opt.impact) return 1 + ((src && src.impactBonus) || 0);
    return 1 + skill + attr;
  },

  /* 受击方易伤：1 + 易伤（vuln 常驻 + 冰块终结技的 vulnT/vulnMul） */
  vulnerability: function (target, opt) {
    var v = (target && target.vuln) || 0;
    if (target && target.vulnT > 0) v += (target.vulnMul || 1.2) - 1;
    if (opt && opt.vuln) v += opt.vuln;
    return 1 + v;
  },

  /* 受击方抗性：1 − 抗性（元素抗性 + 全属性抗性） */
  resistance: function (target, opt, elem) {
    var r = 0;
    if (target && target.resist) r = (target.resist[elem] || 0) + (target.resist.all || 0);
    if (opt && opt.resist) r += opt.resist;
    return 1 - pct01(r);
  },

  /* 公式尾段：易伤 × 抗性 × 防御。hurt() 用它统一结算受击方修正。 */
  tail: function (target, amount, src, opt, elem) {
    return amount
      * DMG.vulnerability(target, opt)
      * DMG.resistance(target, opt, elem)
      * DMG.defFactor(target, src, opt);
  },

  /* ① 直伤·攻击模型：只算「攻击 × 倍率」 */
  baseAtk: function (src, mult) { return (src ? (src.atk || 0) : 0) * (mult || 0); },

  /* ② 直伤·生命模型：默认取目标生命上限，可传 base 覆盖（如施放者生命） */
  baseHp: function (target, mult, base) {
    var hp = base != null ? base : ((target && target.maxHp) || 0);
    return hp * (mult || 0);
  },

  /* ③ 撞击模型：速度（速度点，不是 px/s）× 倍率 */
  baseImpact: function (speed, mult) { return (speed || 0) * (mult || 0); },

  /* ④ DOT：基数 × 倍率（基数可为攻击 / 生命上限 / 固定值） */
  baseDot: function (base, mult) { return (base || 0) * (mult || 0); }
};
