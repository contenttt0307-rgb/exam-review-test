/* 第三次段考 單元11 多項式不等式（Q01–Q08）；需先載入 unit08.js */
/* 單元 11 多項式不等式 共用工具：正負區間示意圖（SVG）、由根求解、詳解樣板。
   根的格式：{v: 數值, t: TeX, s: 圖上文字, m: 重數}。lead：最右一段的正負（+1 / -1）。 */
(function () {
const V = window.VARY;
const NEG = "−";
const R = (v, m = 1) => ({v, t: String(v), s: String(v).replace("-", NEG), m});
const RF = (n, d, m = 1) => { const f = V.F(n, d); return {v: f.n / f.d, t: V.fTex(f), s: f.d === 1 ? String(f.n).replace("-", NEG) : `${f.n < 0 ? NEG : ""}${Math.abs(f.n)}/${f.d}`, m}; };
const RS = (v, t, s, m = 1) => ({v, t, s, m});   // 無理數根：自己給 TeX 與圖上文字
const relTex = r => ({">": "\\gt", "<": "\\lt", ">=": "\\geqq", "<=": "\\leqq"})[r];

/* 各段正負：segs[0] 是最左段，segs[n] 是最右段 */
function signs(roots, lead) {
  const s = new Array(roots.length + 1); s[roots.length] = lead;
  for (let i = roots.length - 1; i >= 0; i--) s[i] = roots[i].m % 2 ? -s[i + 1] : s[i + 1];
  return s;
}
/* 解不等式：回傳 {ineq, ivl, all, none} */
function solve(roots, lead, rel) {
  roots = [...roots].sort((a, b) => a.v - b.v);
  const sg = signs(roots, lead), want = rel[0] === ">" ? 1 : -1, eq = rel.length === 2, n = roots.length;
  if (n === 0) return sg[0] === want ? {text: "全體實數", all: true, ivl: ""} : {text: "無解", none: true, ivl: ""};
  // 由左到右組合：區段 j 在 roots[j-1] 與 roots[j] 之間
  const pieces = []; let cur = null;
  const close = () => { if (cur) pieces.push(cur); cur = null; };
  for (let j = 0; j <= n; j++) {
    const inSeg = sg[j] === want;
    if (inSeg) { if (!cur) cur = {a: j === 0 ? null : roots[j - 1], ac: j > 0 && eq, b: null, bc: false}; }
    if (j === n) { if (cur) { cur.b = null; close(); } break; }
    const r = roots[j], nextIn = sg[j + 1] === want;
    if (cur) {
      if (eq && nextIn) continue;                        // 根被包含，接到下一段
      cur.b = r; cur.bc = eq; close();
      if (!eq && nextIn) continue;                       // 根不含，下一段另起
    } else if (eq) {
      if (nextIn) continue;                              // 下一段開頭會從這個根（含）開始
      pieces.push({pt: r});                              // 孤立點
    }
  }
  const lt = c => c ? "\\leqq" : "\\lt";
  const txt = p => p.pt ? `x=${p.pt.t}` : p.a === null && p.b === null ? "ALL" : p.a === null ? `x${lt(p.bc)} ${p.b.t}` : p.b === null ? `x${p.ac ? "\\geqq" : "\\gt"} ${p.a.t}` : `${p.a.t}${lt(p.ac)} x${lt(p.bc)} ${p.b.t}`;
  // 全體實數、全體實數扣掉幾個點
  if (!pieces.length) return {text: "無解", none: true, ivl: ""};
  if (pieces.length === 1 && pieces[0].a === null && pieces[0].b === null) return {text: "全體實數", all: true, ivl: ""};
  if (!eq && sg.every(x => x === want))
    return {text: "除 " + roots.map(r => R_`\(${r.t}\)`).join("、") + " 以外的所有實數", except: true, ivl: ""};
  const ineq = pieces.map(txt).join(R_`\) 或 \(`);
  const hasPt = pieces.some(p => p.pt);
  const iv = p => `${p.a === null ? "(-\\infty" : (p.ac ? "[" : "(") + p.a.t},${p.b === null ? "\\infty)" : p.b.t + (p.bc ? "]" : ")")}`;
  return {text: R_`\(${ineq}\)`, ivl: hasPt ? "" : pieces.map(iv).join("\\cup"), pieces};
}
/* 正負區間示意圖 */
function chart(roots, lead, o = {}) {
  roots = [...roots].sort((a, b) => a.v - b.v);
  const n = roots.length, sg = signs(roots, lead), GAP = 60, TAIL = 42, A = 23, H = 84, Y0 = 42;
  const W = n ? TAIL * 2 + GAP * (n - 1) + 24 : 150, X = i => 12 + TAIL + GAP * i, yv = v => +(Y0 - v).toFixed(1);
  let d = "", marks = "";
  if (!n) {
    const s = sg[0], top = s > 0 ? Y0 - A - 10 : Y0 + A + 10, low = s > 0 ? Y0 - 8 : Y0 + 8;
    d = `M12 ${top} C 45 ${low + (s > 0 ? 6 : -6)}, ${W - 45} ${low + (s > 0 ? 6 : -6)}, ${W - 12} ${top}`;
    marks = `<text x="${W / 2}" y="${s > 0 ? Y0 - 12 : Y0 + 20}" text-anchor="middle">${s > 0 ? "+" : NEG}</text>`;
  } else {
    // 端點控制：穿過 → 斜切；碰觸 → 水平切線
    const ctl = (i, dir, s, w) => roots[i].m % 2 ? [X(i) + dir * w * 0.18, yv(s * A * 1.25)] : [X(i) + dir * w * 0.42, yv(s * A * 0.55)];
    const lx = X(0) - TAIL, ly = yv(sg[0] * A * 1.15);
    const c0 = ctl(0, -1, sg[0], TAIL * 1.6);
    d = `M${lx} ${ly} C ${lx + 10} ${ly}, ${c0[0]} ${c0[1]}, ${X(0)} ${Y0}`;
    for (let i = 0; i < n - 1; i++) {
      const s = sg[i + 1], a = ctl(i, 1, s, GAP), b = ctl(i + 1, -1, s, GAP);
      d += ` C ${a[0]} ${a[1]}, ${b[0]} ${b[1]}, ${X(i + 1)} ${Y0}`;
    }
    const rx = X(n - 1) + TAIL, ry = yv(sg[n] * A * 1.15), c1 = ctl(n - 1, 1, sg[n], TAIL * 1.6);
    d += ` C ${c1[0]} ${c1[1]}, ${rx - 10} ${ry}, ${rx} ${ry}`;
    const mid = j => j === 0 ? X(0) - TAIL * 0.55 : j === n ? X(n - 1) + TAIL * 0.55 : (X(j - 1) + X(j)) / 2;
    if (o.pm !== false) for (let j = 0; j <= n; j++) marks += `<text x="${mid(j)}" y="${sg[j] > 0 ? Y0 - 5 : Y0 + 14}" text-anchor="middle" class="pm">${sg[j] > 0 ? "+" : NEG}</text>`;
    roots.forEach((r, i) => { marks += `<circle cx="${X(i)}" cy="${Y0}" r="2.6" fill="currentColor"/>${sg[i + 1] > 0 ? `<text x="${X(i) + 4}" y="${Y0 + 14}">${r.s}</text>` : sg[i] > 0 ? `<text x="${X(i) - 4}" y="${Y0 + 14}" text-anchor="end">${r.s}</text>` : `<text x="${X(i)}" y="${Y0 - 7}" text-anchor="middle">${r.s}</text>`}`; });
  }
  return `<svg class="sgn" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;margin:6px 0 4px;overflow:visible" font-size="12" fill="currentColor">` +
    `<line x1="2" y1="${Y0}" x2="${W - 2}" y2="${Y0}" stroke="currentColor" stroke-width="1" opacity=".55"/>` +
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6"/>${marks}</svg>`;
}
/* 詳解樣板：已分解（或已整理成首項為正）的式子 → 示意圖 → 解 */
function chartExp(polyTex, roots, lead, rel, pre = "") {
  roots = [...roots].sort((a, b) => a.v - b.v);
  const sol = solve(roots, lead, rel), n = roots.length;
  const even = roots.filter(r => r.m % 2 === 0), odd3 = roots.filter(r => r.m % 2 === 1 && r.m > 1);
  let s = pre;
  if (n) s += R_`函數 \(y=${polyTex}\) 的圖形與 \(x\) 軸交於 \(${roots.map(r => r.t).join(",")}\)，正負區間示意圖如下：` + chart(roots, lead);
  else s += chart(roots, lead);
  if (n) {
    s += `最右一段為${lead > 0 ? "正" : "負"}`;
    if (!even.length) s += "，每往左一段就變號。";
    else s += "；" + even.map(r => R_`在 \(${r.t}\) 的左右兩段同號`).join("、") + "（偶數次方的因式不變號），其餘每過一個交點就變號。";
  }
  s += sol.none ? "由示意圖知不等式無實數解。" : "由示意圖知不等式的解為" + (/^[全除]/.test(sol.text) ? "" : " ") + sol.text + (sol.ivl ? R_`，即 \(${sol.ivl}\)` : "") + "。";
  return s;
}
const R_ = String.raw;
window.INEQ = {R, RF, RS, signs, solve, chart, chartExp, relTex};
})();
/* 第三次段考 單元 11 多項式不等式：Q01–Q04（需先載入 ineq.js） */
(function () {
const R_ = String.raw, TF = ["○ 正確", "✕ 錯誤"], I = window.INEQ, {R, RF, RS, chartExp: ce, solve} = I;
const fig = (roots, lead) => `<div class="figbox">${I.chart(roots, lead, {pm: false})}</div>`;
const GR = R_`已知多項式函數 \(y=f(x)\) 的圖形如下（示意圖，圖形與 \(x\) 軸只交於標示的點）：`;
function poly(cs, v = "x") {
  const V = window.VARY, n = cs.length - 1; let s = "";
  cs.forEach((c, i) => { const d = n - i; s += V.term(c, d === 0 ? "" : d === 1 ? v : `${v}^{${d}}`, !s); });
  return s || "0";
}
const fac = r => r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${Math.abs(r)})`;
const facs = (rs, ms) => rs.map((r, i) => fac(r) + (ms && ms[i] > 1 ? `^{${ms[i]}}` : "")).join("");
const relT = r => I.relTex(r);
const readExp = (roots, lead, rel) => {   // 由圖形讀解
  const s = solve(roots, lead, rel);
  return I.chart(roots, lead) + R_`圖形在 \(x\) 軸${rel[0] === ">" ? "上方" : "下方"}的部分，函數值${rel[0] === ">" ? "為正" : "為負"}` + (rel.length === 2 ? R_`；再加上與 \(x\) 軸的交點（函數值為 0）` : "") + `。<br>故解為 ${s.text}` + (s.ivl ? R_`，即 \(${s.ivl}\)` : "") + "。";
};
const cntInt = (f, rel, lo = -60, hi = 60) => { let c = 0; for (let x = lo; x <= hi; x++) { const v = f(x); if (rel === ">" ? v > 0 : rel === ">=" ? v >= 0 : rel === "<" ? v < 0 : v <= 0) c++; } return c; };
const ev = (rs, ms, lead) => x => lead * rs.reduce((a, r, i) => a * (x - r) ** (ms ? ms[i] : 1), 1);

window.ADD_Q1 = [
  // ===== Q01 由圖形讀不等式的解 =====
  {id:"Q01-1", tag:"Q01", level:"易", cat:"基本分", type:"num",
   stem:GR + fig([R(-3), R(1), R(2)], 1) + R_`若不等式 \(f(x)\gt 0\) 的解為 \(a\lt x\lt b\) 或 \(x\gt c\)，則 \(a+b+c=\)＿＿＿＿。`, ans:"0",
   reasons:[R_`把圖形在 \(x\) 軸下方的部分當成 \(f(x)\gt 0\)`, R_`交點的 \(x\) 坐標讀錯`, R_`\(a\)、\(b\)、\(c\) 加總時正負號算錯`], key:0,
   exp:readExp([R(-3), R(1), R(2)], 1, ">") + R_`<br>\(a+b+c=-3+1+2=0\)。`},
  {id:"Q01-2", tag:"Q01", level:"易", cat:"基本分", type:"mc",
   stem:GR + fig([R(-1), R(2), R(4)], 1) + R_`不等式 \(f(x)\lt 0\) 的解為何？`,
   opts:[R_`\(-1\lt x\lt 2\) 或 \(x\gt 4\)`, R_`\(x\leqq -1\) 或 \(2\leqq x\leqq 4\)`, R_`\(x\lt -1\) 或 \(2\lt x\lt 4\)`, R_`\(-1\lt x\lt 4\)`], ans:[2],
   reasons:[R_`把 \(x\) 軸上方、下方看反了`, R_`\(f(x)\lt 0\) 不含等號，卻把交點也算進去`, "只看交點，沒有看圖形在哪幾段位於 x 軸下方".replace("x", R_`\(x\)`)], key:0,
   exp:readExp([R(-1), R(2), R(4)], 1, "<")},
  {id:"Q01-3", tag:"Q01", level:"易", cat:"基本分", type:"tf",
   stem:R_`次數不低於 1 次的多項式函數 \(y=f(x)\)，其圖形都是連續不斷的。`, opts:TF, ans:[0],
   reasons:["以為次數高的多項式函數圖形會斷開", R_`和 \(y=\dfrac{1}{x}\) 這類不是多項式的函數搞混`, "以為只有一次、二次函數的圖形才連續"], key:0,
   exp:R_`課本「多項式函數的圖形」第 1 點：圖形都是連續不斷的。故正確。`},
  {id:"Q01-4", tag:"Q01", level:"易", cat:"基本分", type:"mc",
   stem:R_`多項式函數 \(y=f(x)\) 的最高次項係數為負數，則它的圖形在最右方是`,
   opts:["上升的", "下降的", R_`與 \(x\) 軸重合`, "無法判斷，要看次數是奇數還是偶數"], ans:[1],
   reasons:["把最高次項係數的正負與圖形最右方的升降記反", "以為要看次數的奇偶才能判斷最右方", "以為最右方要看常數項"], key:0,
   exp:R_`當最高次項係數 \(a_n\gt 0\) 時，圖形最右方上升；\(a_n\lt 0\) 時，最右方下降。不論次數奇偶都一樣。`},
  {id:"Q01-5", tag:"Q01", level:"易", cat:"基本分", type:"num",
   stem:GR + fig([R(-2), R(0), R(1), R(3)], 1) + R_`滿足 \(f(x)\leqq 0\) 的整數 \(x\) 有＿＿＿＿個。`, ans:"6",
   reasons:[R_`沒有把交點（\(f(x)=0\)）算進去`, R_`把 \(x\) 軸上方的部分也算進去`, "數整數時漏數了 0"], key:0,
   exp:readExp([R(-2), R(0), R(1), R(3)], 1, "<=") + R_`<br>整數有 \(-2,-1,0\) 與 \(1,2,3\)，共 6 個。`},
  {id:"Q01-6", tag:"Q01", level:"中", cat:"必考題", type:"multi",
   stem:GR + fig([R(-2), R(1), R(3)], -1) + "下列哪些敘述正確？",
   opts:[R_`\(f(0)\gt 0\)`, R_`\(f(2)\gt 0\)`, R_`\(f(x)\geqq 0\) 的解為 \(x\leqq -2\) 或 \(1\leqq x\leqq 3\)`, R_`\(f(x)\) 的最高次項係數為正`, R_`\(f(-3)\cdot f(4)\lt 0\)`], ans:[1, 2, 4],
   reasons:[R_`沒有先判斷 \(0\) 落在哪一段`, "圖形最右方下降，卻以為最高次項係數為正", R_`\(f(x)\geqq 0\) 漏了交點`], key:0,
   exp:R_`圖形最右方下降，所以最高次項係數為負，(4) 錯。<br>\(0\) 在 \(-2\) 與 \(1\) 之間，圖形在 \(x\) 軸下方，\(f(0)\lt 0\)，(1) 錯；\(2\) 在 \(1\) 與 \(3\) 之間，圖形在上方，\(f(2)\gt 0\)，(2) 對。<br>` +
     readExp([R(-2), R(1), R(3)], -1, ">=") + R_`(3) 對。<br>\(f(-3)\gt 0\)、\(f(4)\lt 0\)，相乘為負，(5) 對。故選 (2)(3)(5)。`},
  {id:"Q01-7", tag:"Q01", level:"中", cat:"必考題", type:"num",
   stem:GR + fig([R(-1), R(2), R(5)], 1) + R_`若不等式 \(f(x)\leqq 0\) 的解為 \(x\leqq a\) 或 \(b\leqq x\leqq c\)，則 \(a+2b+c=\)＿＿＿＿。`, ans:"8",
   reasons:[R_`把 \(f(x)\leqq 0\) 看成圖形在 \(x\) 軸上方`, R_`\(a\)、\(b\)、\(c\) 對應錯`, R_`\(2b\) 忘了乘 2`], key:0,
   exp:readExp([R(-1), R(2), R(5)], 1, "<=") + R_`<br>\(a=-1\)、\(b=2\)、\(c=5\)，\(a+2b+c=-1+4+5=8\)。`},
  {id:"Q01-8", tag:"Q01", level:"中", cat:"必考題", type:"mc",
   stem:R_`下列哪個函數的圖形可能是下圖（示意圖，圖形與 \(x\) 軸只交於標示的點）？` + fig([R(-1), R(0), R(2)], 1),
   opts:[R_`\(y=-x(x+1)(x-2)\)`, R_`\(y=x(x-1)(x+2)\)`, R_`\(y=x(x+1)(x-2)\)`, R_`\(y=(x+1)(x-2)\)`], ans:[2],
   reasons:[R_`沒有看圖形最右方是上升還是下降`, R_`交點 \(-1\) 對應的因式寫成 \(x-1\)`, R_`漏了交點 \(0\) 對應的因式 \(x\)`], key:0,
   exp:R_`圖形與 \(x\) 軸交於 \(-1,0,2\)，所以有因式 \(x+1\)、\(x\)、\(x-2\)；最右方上升，最高次項係數為正。<br>符合的是 \(y=x(x+1)(x-2)\)。`},
  {id:"Q01-9", tag:"Q01", level:"中", cat:"必考題", type:"num",
   stem:GR + fig([R(-3), R(-1), R(2)], -1) + R_`滿足 \(f(x)\gt 0\) 的整數中，最大的是＿＿＿＿。`, ans:"1",
   reasons:[R_`\(f(x)\gt 0\) 不含交點，卻答了 2`, R_`以為最右方一段也在 \(x\) 軸上方`, R_`把 \(x\) 軸上方、下方看反了`], key:0,
   exp:readExp([R(-3), R(-1), R(2)], -1, ">") + R_`<br>最大的整數是 1（2 使 \(f(2)=0\)，不合）。`},
  {id:"Q01-10", tag:"Q01", level:"中", cat:"必考題", type:"num",
   stem:R_`二次函數 \(y=f(x)\) 的圖形是開口向上的拋物線，且與 \(x\) 軸交於 \((-2,0)\)、\((4,0)\) 兩點。滿足 \(f(x)\lt 0\) 的整數 \(x\) 有＿＿＿＿個。`, ans:"5",
   reasons:[R_`把 \(-2\)、\(4\) 也算進去`, R_`以為 \(f(x)\lt 0\) 是兩根的外側`, "數整數時漏數 0"], key:0,
   exp:R_`開口向上，兩交點之間的圖形在 \(x\) 軸下方，所以 \(f(x)\lt 0\) 的解為 \(-2\lt x\lt 4\)。<br>整數有 \(-1,0,1,2,3\)，共 5 個。`},
  {id:"Q01-11", tag:"Q01", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`若多項式不等式 \(f(x)\gt 0\) 的解為 \(x\lt -1\) 或 \(x\gt 2\)，則 \(f(x)\lt 0\) 的解為 \(-1\leqq x\leqq 2\)。`, opts:TF, ans:[1],
   reasons:[R_`以為「\(\gt 0\) 的另一半」就是 \(\lt 0\)，忘了扣掉 \(f(x)=0\) 的點`, "沒注意等號", R_`以為 \(-1\)、\(2\) 的函數值是負的`], key:0,
   exp:R_`圖形連續不斷，\(f(-1)\)、\(f(2)\) 都是 0，不滿足 \(f(x)\lt 0\)，所以解不可能含 \(-1\)、\(2\)。故錯誤。（正確的是 \(f(x)\leqq 0\) 的解包含 \(-1\leqq x\leqq 2\)。）`},
  {id:"Q01-12", tag:"Q01", level:"中", cat:"陷阱題", type:"mc",
   stem:GR + fig([R(-1), R(1), R(4)], 1) + R_`不等式 \(f(x)\geqq 0\) 的解為何？`,
   opts:[R_`\(-1\lt x\lt 1\) 或 \(x\gt 4\)`, R_`\(-1\leqq x\leqq 1\) 或 \(x\geqq 4\)`, R_`\(x\leqq -1\) 或 \(1\leqq x\leqq 4\)`, R_`\(x\geqq -1\)`], ans:[1],
   reasons:[R_`\(\geqq\) 要包含交點，卻寫成不含等號`, R_`把 \(x\) 軸上方、下方看反了`, R_`以為 \(-1\) 右邊全部都在 \(x\) 軸上方`], key:0,
   exp:readExp([R(-1), R(1), R(4)], 1, ">=")},
  {id:"Q01-13", tag:"Q01", level:"中", cat:"陷阱題", type:"num",
   stem:GR + fig([R(-2), R(0), R(3)], -1) + R_`若不等式 \(f(x)\gt 0\) 的解為 \(x\lt a\) 或 \(b\lt x\lt c\)，則 \(a-b+c=\)＿＿＿＿。`, ans:"1",
   reasons:["沒看到圖形最右方是下降的，以為最右段為正", R_`\(a-b+c\) 的正負號算錯`, R_`把交點 \(0\) 漏掉`], key:0,
   exp:readExp([R(-2), R(0), R(3)], -1, ">") + R_`<br>\(a=-2\)、\(b=0\)、\(c=3\)，\(a-b+c=-2-0+3=1\)。`},
  {id:"Q01-14", tag:"Q01", level:"難", cat:"拉分題", type:"num",
   stem:R_`三次函數 \(y=f(x)\) 的最高次項係數為 2，圖形與 \(x\) 軸交於 \(x=-1,1,3\) 三點。則 \(f(0)=\)＿＿＿＿。`, ans:"6",
   reasons:[R_`忘了乘最高次項係數 2`, R_`因式寫成 \((x+1)(x+1)(x+3)\)，正負號弄反`, R_`以為 \(f(0)\) 就是 0`], key:0,
   exp:R_`交點 \(-1,1,3\) 表示 \(f(-1)=f(1)=f(3)=0\)，由因式定理<br>\(f(x)=2(x+1)(x-1)(x-3)\)。<br>\(f(0)=2\times1\times(-1)\times(-3)=6\)。`},
  {id:"Q01-15", tag:"Q01", level:"難", cat:"拉分題", type:"num",
   stem:GR + fig([R(-2), R(-1), R(1), R(2)], 1) + R_`滿足 \(f(x-1)\leqq 0\) 的所有整數 \(x\) 的總和為＿＿＿＿。`, ans:"4",
   reasons:[R_`直接拿 \(f(x)\leqq 0\) 的整數來加，忘了 \(x-1\)`, R_`把 \(x-1\) 的範圍換成 \(x\) 時減 1 而不是加 1`, "漏掉交點"], key:0,
   exp:R_`由圖，\(f(t)\leqq 0\) 的解為 \(-2\leqq t\leqq -1\) 或 \(1\leqq t\leqq 2\)。<br>令 \(t=x-1\)：\(-2\leqq x-1\leqq -1\) 或 \(1\leqq x-1\leqq 2\)，即 \(-1\leqq x\leqq 0\) 或 \(2\leqq x\leqq 3\)。<br>整數 \(-1,0,2,3\)，總和 \(4\)。`},
  {id:"Q01-V1", tag:"Q01", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["把圖形在 x 軸上方、下方看反了".replace("x", R_`\(x\)`), "等號：交點有沒有算進去弄錯", "數整數時漏數"], key:0,
   gen: G => {
     let r; do { r = [G.int(-5, 0), 0, 0, 0]; r[1] = r[0] + G.int(1, 3); r[2] = r[1] + G.int(1, 3); r[3] = r[2] + G.int(1, 3); } while (r[3] > 7);
     const lead = G.pick([1, -1]), rel = lead > 0 ? G.pick(["<", "<="]) : G.pick([">", ">="]), roots = r.map(v => R(v)), f = ev(r, null, lead);
     const ans = cntInt(f, rel);
     return {stem: GR + fig(roots, lead) + R_`滿足 \(f(x)${relT(rel)} 0\) 的整數 \(x\) 有＿＿＿＿個。`, ans: String(ans),
       exp: readExp(roots, lead, rel) + R_`<br>共 ${ans} 個整數。`};
   }},
  {id:"Q01-V2", tag:"Q01", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["沒看圖形最右方升降，就以為最右段為正", "等號：交點有沒有算進去弄錯", R_`只數了 \(x\) 軸某一段的整數`], key:0,
   gen: G => {
     let r; do { r = [G.int(-3, 3), 0, 0]; r[1] = r[0] + G.int(1, 4); r[2] = r[1] + G.int(1, 4); } while (r[2] > 8 || r[2] < 2);
     const lead = G.pick([1, -1]), rel = lead > 0 ? G.pick(["<", "<="]) : G.pick([">", ">="]), roots = r.map(v => R(v)), f = ev(r, null, lead);
     const list = []; for (let x = 1; x <= 60; x++) { const v = f(x); if (rel === ">" ? v > 0 : rel === ">=" ? v >= 0 : rel === "<" ? v < 0 : v <= 0) list.push(x); }
     return {stem: GR + fig(roots, lead) + R_`滿足 \(f(x)${relT(rel)} 0\) 的正整數 \(x\) 有＿＿＿＿個。`, ans: String(list.length),
       exp: readExp(roots, lead, rel) + "<br>" + (list.length ? R_`正整數有 \(${list.join(",")}\)，共 ${list.length} 個。` : "沒有正整數滿足，共 0 個。")};
   }},

  // ===== Q02 已分解多項式的圖形：重根穿過或碰觸 =====
  {id:"Q02-1", tag:"Q02", level:"易", cat:"基本分", type:"tf",
   stem:R_`函數 \(y=(x-1)^2(x+3)\) 的圖形在 \(x=1\) 處碰到 \(x\) 軸，但沒有穿過 \(x\) 軸。`, opts:TF, ans:[0],
   reasons:["以為每個交點都會穿過 x 軸".replace("x", R_`\(x\)`), R_`把 \((x-1)^2\) 的根看成 \(-1\)`, "不知道偶數次方的因式不會變號"], key:0,
   exp:R_`\((x-1)^2\geqq 0\)，在 \(x=1\) 的左右兩側都不變號，所以圖形在 \(x=1\) 碰觸 \(x\) 軸後折回，不穿過。故正確。` + I.chart([R(-3), R(1, 2)], 1)},
  {id:"Q02-2", tag:"Q02", level:"易", cat:"基本分", type:"num",
   stem:R_`函數 \(y=(x+2)(x-1)^2(x-4)^3\) 的圖形與 \(x\) 軸有＿＿＿＿個交點。`, ans:"3",
   reasons:["把次方數加起來，算成 6 個", R_`以為 \((x-1)^2\) 的根不算交點`, R_`把 \((x-4)^3\) 算成 3 個交點`], key:0,
   exp:R_`令 \(y=0\)：\(x=-2,1,4\)，所以圖形與 \(x\) 軸交於 3 個點（重根只算一個交點）。`},
  {id:"Q02-3", tag:"Q02", level:"易", cat:"基本分", type:"mc",
   stem:R_`函數 \(y=(x-2)^2(x+1)\) 的圖形在 \(x=2\) 附近的樣子為何？`,
   opts:[R_`穿過 \(x\) 軸`, R_`碰到 \(x\) 軸後折回，不穿過`, R_`不碰到 \(x\) 軸`, R_`與 \(x\) 軸重合一小段`], ans:[1],
   reasons:["以為每個交點都會穿過", "不知道偶數次方的因式在根的兩側同號", R_`以為 \((x-2)^2\) 恆正，所以碰不到 \(x\) 軸`], key:0,
   exp:R_`\(x=2\) 使 \(y=0\)，圖形碰到 \(x\) 軸；\((x-2)^2\) 是偶數次，在 \(x=2\) 左右兩側同號，所以不穿過。` + I.chart([R(-1), R(2, 2)], 1)},
  {id:"Q02-4", tag:"Q02", level:"易", cat:"基本分", type:"mc",
   stem:R_`函數 \(y=(x+1)(x-2)^2\) 在 \(x\lt -1\)、\(-1\lt x\lt 2\)、\(x\gt 2\) 三段的函數值，正負依序為`,
   opts:[R_`負、正、負`, R_`正、負、正`, R_`負、正、正`, R_`負、負、正`], ans:[2],
   reasons:["以為每過一個交點都要變號", R_`以為最右段為負`, R_`\((x+1)\) 的根看成 \(1\)`], key:0,
   exp:ce("(x+1)(x-2)^2", [R(-1), R(2, 2)], 1, ">").replace(/由示意圖知.*$/, "所以依序為負、正、正。")},
  {id:"Q02-5", tag:"Q02", level:"易", cat:"基本分", type:"num",
   stem:R_`函數 \(y=x(x-3)^2\) 的圖形「穿過」\(x\) 軸的點有＿＿＿＿個。`, ans:"1",
   reasons:[R_`把碰觸 \(x\) 軸的點也算成穿過`, R_`漏了 \(x=0\)`, R_`把 \((x-3)^2\) 算成兩個點`], key:0,
   exp:R_`交點為 \(x=0\)、\(x=3\)。\(x\) 是一次（奇數次），在 \(x=0\) 穿過；\((x-3)^2\) 是偶數次，在 \(x=3\) 只碰觸不穿過。共 1 個。`},
  {id:"Q02-6", tag:"Q02", level:"中", cat:"必考題", type:"num",
   stem:R_`函數 \(y=(x+3)(x-1)^2(x-5)\) 的函數值為負的整數 \(x\) 有＿＿＿＿個。`, ans:"6",
   reasons:[R_`以為過了 \(x=1\) 就變號`, R_`把 \(x=1\)（函數值為 0）也算進去`, R_`把 \(-3\)、\(5\) 也算進去`], key:0,
   exp:ce("(x+3)(x-1)^2(x-5)", [R(-3), R(1, 2), R(5)], 1, "<").replace("由示意圖知不等式的解為", "函數值為負的範圍是") + R_`<br>整數有 \(-2,-1,0,2,3,4\)，共 6 個。`},
  {id:"Q02-7", tag:"Q02", level:"中", cat:"必考題", type:"mc",
   stem:R_`函數 \(y=-(x-1)^2(x+2)\) 在 \(x\lt -2\)、\(-2\lt x\lt 1\)、\(x\gt 1\) 三段的函數值，正負依序為`,
   opts:[R_`負、正、負`, R_`正、負、正`, R_`正、負、負`, R_`負、負、正`], ans:[2],
   reasons:["忘了前面的負號，以為最右段為正", R_`以為過了 \(x=1\) 會變號`, "兩個錯誤同時發生"], key:0,
   exp:ce("-(x-1)^2(x+2)", [R(-2), R(1, 2)], -1, ">").replace(/由示意圖知.*$/, "所以依序為正、負、負。")},
  {id:"Q02-8", tag:"Q02", level:"中", cat:"必考題", type:"multi",
   stem:R_`設 \(f(x)=(x-1)^3(x+2)^2(x-4)\)。下列哪些敘述正確？`,
   opts:[R_`\(y=f(x)\) 的圖形在 \(x=1\) 處穿過 \(x\) 軸`, R_`\(y=f(x)\) 的圖形在 \(x=-2\) 處穿過 \(x\) 軸`, R_`\(y=f(x)\) 的圖形最右方是上升的`, R_`\(f(0)\gt 0\)`, R_`\(f(3)\gt 0\)`], ans:[0, 2, 3],
   reasons:["以為重根都不會穿過 x 軸，沒有分奇數次、偶數次".replace("x", R_`\(x\)`), R_`代 \(x=0\) 時 \((-1)^3\) 的正負號弄錯`, R_`以為 \((x+2)^2\) 在 \(-2\) 兩側會變號`], key:0,
   exp:R_`(1) \((x-1)^3\) 是奇數次，穿過，對。(2) \((x+2)^2\) 是偶數次，只碰觸，錯。(3) 最高次項係數 \(1\gt 0\)，對。<br>(4) \(f(0)=(-1)^3\cdot2^2\cdot(-4)=16\gt 0\)，對。(5) \(f(3)=2^3\cdot5^2\cdot(-1)=-200\lt 0\)，錯。<br>故選 (1)(3)(4)。` + I.chart([R(-2, 2), R(1, 3), R(4)], 1)},
  {id:"Q02-9", tag:"Q02", level:"中", cat:"必考題", type:"num",
   stem:R_`函數 \(y=(x-2)^2(x+1)(x-5)^2\) 的圖形與 \(x\) 軸的交點把 \(x\) 軸分成幾段，其中函數值為負的有＿＿＿＿段。`, ans:"1",
   reasons:["以為每過一個交點都變號，答 2", R_`以為最右段為負`, "把交點數當成段數"], key:0,
   exp:ce("(x-2)^2(x+1)(x-5)^2", [R(-1), R(2, 2), R(5, 2)], 1, "<").replace("由示意圖知不等式的解為", "函數值為負的只有") .replace(/，即.*$/, "") + "這 1 段。"},
  {id:"Q02-10", tag:"Q02", level:"中", cat:"必考題", type:"mc",
   stem:R_`某三次函數的圖形與 \(x\) 軸只交於 \(x=-1\)、\(x=3\) 兩點，在 \(x=3\) 處碰觸 \(x\) 軸但不穿過，且最右方是上升的。這個函數可能是`,
   opts:[R_`\(y=(x+1)^2(x-3)\)`, R_`\(y=-(x+1)(x-3)^2\)`, R_`\(y=(x+1)(x-3)\)`, R_`\(y=(x+1)(x-3)^2\)`], ans:[3],
   reasons:["把要碰觸的根放在一次因式", "沒有看最右方上升，最高次項係數為正", "沒注意題目說的是三次函數"], key:0,
   exp:R_`在 \(x=3\) 碰觸不穿過，\((x-3)\) 要是偶數次；三次函數，所以是 \((x+1)(x-3)^2\)；最右方上升，最高次項係數為正。<br>答 \(y=(x+1)(x-3)^2\)。`},
  {id:"Q02-11", tag:"Q02", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`函數 \(y=(x-1)^2(x+2)\) 在 \(x=1\) 左右兩側的函數值異號。`, opts:TF, ans:[1],
   reasons:["以為每過一個交點都會變號", R_`把 \((x-1)^2\) 看成 \(x-1\)`, R_`以為 \(x=1\) 是穿過的點`], key:0,
   exp:R_`\((x-1)^2\) 是偶數次，在 \(x=1\) 兩側都是正的，\(x+2\) 在 \(x=1\) 附近也是正的，所以兩側同號（都為正）。故錯誤。`},
  {id:"Q02-12", tag:"Q02", level:"中", cat:"陷阱題", type:"num",
   stem:R_`函數 \(y=(x+1)^3(x-2)\) 的圖形與 \(x\) 軸有＿＿＿＿個交點。`, ans:"2",
   reasons:["以為四次函數一定有 4 個交點", "把三次方算成 3 個交點", R_`漏了 \(x=2\)`], key:0,
   exp:R_`令 \(y=0\)：\(x=-1\) 或 \(x=2\)。\((x+1)^3\) 雖然是三次方，仍只是同一個點。共 2 個交點。`},
  {id:"Q02-13", tag:"Q02", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`關於函數 \(y=(x-3)^2(x+1)^2\) 的函數值，下列何者正確？`,
   opts:[R_`恆大於 0`, R_`恆大於或等於 0`, R_`在 \(-1\lt x\lt 3\) 時為負`, R_`在 \(x\lt -1\) 時為負`], ans:[1],
   reasons:[R_`忘了 \(x=3\)、\(x=-1\) 時函數值等於 0`, "以為每過一個交點都會變號", R_`以為 \(x\) 很小時函數值為負`], key:0,
   exp:R_`\((x-3)^2\geqq 0\)、\((x+1)^2\geqq 0\)，相乘恆 \(\geqq 0\)；而 \(x=3\) 或 \(x=-1\) 時等於 0，所以不是恆大於 0。` + I.chart([R(-1, 2), R(3, 2)], 1)},
  {id:"Q02-14", tag:"Q02", level:"難", cat:"拉分題", type:"num",
   stem:R_`三次函數 \(y=f(x)\) 的最高次項係數為 1，圖形與 \(x\) 軸只交於 \((-2,0)\)、\((1,0)\) 兩點，且在 \((1,0)\) 處碰觸 \(x\) 軸而不穿過。則 \(f(2)=\)＿＿＿＿。`, ans:"4",
   reasons:[R_`把重根放在 \(-2\)，寫成 \((x+2)^2(x-1)\)`, R_`寫成 \((x+2)(x-1)\)，忘了是三次函數`, R_`因式的正負號弄反`], key:0,
   exp:R_`在 \(x=1\) 碰觸不穿過 \(\Rightarrow\) \((x-1)\) 為偶數次；三次函數 \(\Rightarrow\) \(f(x)=(x+2)(x-1)^2\)。<br>\(f(2)=4\times1^2=4\)。`},
  {id:"Q02-15", tag:"Q02", level:"難", cat:"拉分題", type:"num",
   stem:R_`四次函數 \(y=f(x)\) 的最高次項係數為 \(-1\)，圖形與 \(x\) 軸只交於 \(x=0\) 與 \(x=3\) 兩點，且在這兩點都碰觸 \(x\) 軸而不穿過。則 \(f(1)=\)＿＿＿＿。`, ans:"-4",
   reasons:[R_`忘了最高次項係數是 \(-1\)`, R_`只用一次因式 \(x(x-3)\)`, R_`\((1-3)^2\) 算成 \(-4\)`], key:0,
   exp:R_`兩點都碰觸不穿過，兩個因式都是偶數次；四次函數 \(\Rightarrow\) \(f(x)=-x^2(x-3)^2\)。<br>\(f(1)=-1\times(-2)^2=-4\)。`},
  {id:"Q02-V1", tag:"Q02", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["沒有分奇數次、偶數次", "把次方數當成交點個數", "漏看某個因式"], key:0,
   gen: G => {
     const rs = G.shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4]).slice(0, G.int(3, 4)).sort((a, b) => a - b), ms = rs.map(() => G.pick([1, 1, 2, 2, 3, 4]));
     const ask = G.pick(["穿過", "碰觸但不穿過"]), want = ms.filter(m => ask === "穿過" ? m % 2 : m % 2 === 0).length;
     const pick = rs.filter((r, i) => ask === "穿過" ? ms[i] % 2 : ms[i] % 2 === 0);
     return {stem: R_`函數 \(y=${facs(rs, ms)}\) 的圖形與 \(x\) 軸的交點中，「${ask}」\(x\) 軸的有＿＿＿＿個。`, ans: String(want),
       exp: R_`交點為 \(x=${rs.join(",")}\)。奇數次方的因式在根的兩側變號（穿過），偶數次方的不變號（碰觸但不穿過）。<br>` + (pick.length ? R_`${ask}的是 \(x=${pick.join(",")}\)，共 ${want} 個。` : `沒有${ask}的點，共 0 個。`)};
   }},
  {id:"Q02-V2", tag:"Q02", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["以為過了偶數次方的根也會變號", "把函數值為 0 的點也算進去", "最右段的正負判斷錯"], key:0,
   gen: G => {
     let rs, ms;
     do { rs = G.shuffle([-3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b); ms = rs.map(() => G.pick([1, 2])); } while (ms.reduce((a, b) => a + b) % 2);
     const lead = G.pick([1, -1]), rel = lead > 0 ? "<" : ">", f = ev(rs, ms, lead), list = [];
     for (let x = -60; x <= 60; x++) if (rel === "<" ? f(x) < 0 : f(x) > 0) list.push(x);
     const tex = (lead < 0 ? "-" : "") + facs(rs, ms), roots = rs.map((r, i) => R(r, ms[i])), word = rel === "<" ? "負" : "正";
     return {stem: R_`函數 \(y=${tex}\) 的函數值為${word}的整數 \(x\) 有＿＿＿＿個。`, ans: String(list.length),
       exp: ce(tex, roots, lead, rel).replace("由示意圖知不等式的解為", `函數值為${word}的範圍是`).replace("由示意圖知不等式無實數解", `函數值沒有為${word}的地方`) + "<br>" + (list.length ? R_`整數有 \(${list.join(",")}\)，共 ${list.length} 個。` : "共 0 個。")};
   }},

  // ===== Q03 一次不等式 =====
  {id:"Q03-1", tag:"Q03", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \(2x-7\gt 5x+2\) 的解為 \(x\lt a\)，則 \(a=\)＿＿＿＿。`, ans:"-3",
   reasons:["兩邊同除負數時忘了變號", "移項時正負號弄錯", R_`算成 \(x\lt 3\)`], key:0,
   exp:R_`移項得 \(2x-5x\gt 2+7\)，即 \(-3x\gt 9\)。<br>兩邊同除 \(-3\)（不等號變向），得 \(x\lt -3\)。\(a=-3\)。`},
  {id:"Q03-2", tag:"Q03", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \(3x+4\leqq x+10\) 的解為 \(x\leqq a\)，則 \(a=\)＿＿＿＿。`, ans:"3",
   reasons:["移項時沒有變號", R_`算成 \(4x\leqq 6\)`, "兩邊同除 2 時算錯"], key:0,
   exp:R_`移項得 \(3x-x\leqq 10-4\)，即 \(2x\leqq 6\)，兩邊同除 2 得 \(x\leqq 3\)。`},
  {id:"Q03-3", tag:"Q03", level:"易", cat:"基本分", type:"mc",
   stem:R_`不等式 \(-2x+3\lt 7\) 的解為何？`,
   opts:[R_`\(x\lt -2\)`, R_`\(x\gt -2\)`, R_`\(x\lt -5\)`, R_`\(x\gt 2\)`], ans:[1],
   reasons:[R_`同除 \(-2\) 時忘了變號`, "移項時 3 的正負號弄錯", "兩個錯誤同時發生"], key:0,
   exp:R_`移項得 \(-2x\lt 4\)，兩邊同除 \(-2\)（不等號變向），得 \(x\gt -2\)。`},
  {id:"Q03-4", tag:"Q03", level:"易", cat:"基本分", type:"tf",
   stem:R_`不等式的兩邊同乘（或同除）一個負數，不等號要改變方向。`, opts:TF, ans:[0],
   reasons:["和等式的性質搞混", "以為只有乘法要變號、除法不用", "以為只有移項才要變號"], key:0,
   exp:R_`例如 \(2\lt 3\)，同乘 \(-1\) 後 \(-2\gt -3\)，不等號要變向。故正確。`},
  {id:"Q03-5", tag:"Q03", level:"易", cat:"基本分", type:"num",
   stem:R_`滿足 \(5-2x\geqq -3\) 的最大整數 \(x\) 為＿＿＿＿。`, ans:"4",
   reasons:[R_`同除 \(-2\) 時忘了變號，變成 \(x\geqq 4\)`, R_`以為 \(\geqq\) 不能取到 4，答 3`, "移項時正負號弄錯"], key:0,
   exp:R_`移項得 \(-2x\geqq -8\)，兩邊同除 \(-2\)（不等號變向），得 \(x\leqq 4\)。最大整數為 4。`},
  {id:"Q03-6", tag:"Q03", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \(\dfrac{x+1}{2}-\dfrac{x-2}{3}\lt 1\) 的解為 \(x\lt a\)，則 \(a=\)＿＿＿＿。`, ans:"-1",
   reasons:[R_`去分母時右邊的 1 忘了乘 6`, R_`\(-2(x-2)\) 展開成 \(-2x-4\)`, "移項時正負號弄錯"], key:0,
   exp:R_`兩邊同乘 6：\(3(x+1)-2(x-2)\lt 6\)，<br>即 \(3x+3-2x+4\lt 6\)，\(x+7\lt 6\)，得 \(x\lt -1\)。`},
  {id:"Q03-7", tag:"Q03", level:"中", cat:"必考題", type:"num",
   stem:R_`滿足 \(3(x-2)-(5x+1)\geqq x-4\) 的最大整數 \(x\) 為＿＿＿＿。`, ans:"-1",
   reasons:[R_`\(-(5x+1)\) 展開成 \(-5x+1\)`, R_`同除 \(-3\) 時忘了變號`, "移項時正負號弄錯"], key:0,
   exp:R_`展開：\(3x-6-5x-1\geqq x-4\)，即 \(-2x-7\geqq x-4\)。<br>移項得 \(-3x\geqq 3\)，同除 \(-3\)（不等號變向）得 \(x\leqq -1\)。最大整數為 \(-1\)。`},
  {id:"Q03-8", tag:"Q03", level:"中", cat:"必考題", type:"num",
   stem:R_`手機方案甲：月租 299 元，每使用 1 GB 另收 20 元；方案乙：月租 599 元，用量不限。每月用量超過＿＿＿＿GB 時，選方案乙比較便宜。`, ans:"15",
   reasons:["列式時把月租和用量費用弄反", "不等號方向寫反", "列對式子但計算錯誤"], key:0,
   exp:R_`設用量為 \(x\) GB，方案乙比較便宜：\(299+20x\gt 599\)，<br>\(20x\gt 300\)，\(x\gt 15\)。故超過 15 GB。`},
  {id:"Q03-9", tag:"Q03", level:"中", cat:"必考題", type:"mc",
   stem:R_`設 \(a\lt 0\)，則不等式 \(ax\gt 3\) 的解為何？`,
   opts:[R_`\(x\gt \dfrac{3}{a}\)`, R_`\(x\lt \dfrac{3}{a}\)`, R_`\(x\gt -\dfrac{3}{a}\)`, R_`\(x\lt -\dfrac{3}{a}\)`], ans:[1],
   reasons:[R_`沒注意 \(a\) 是負數，忘了變號`, R_`以為除以負數要把 \(3\) 也變號`, "變號與變號後的值都弄錯"], key:0,
   exp:R_`\(a\lt 0\)，兩邊同除 \(a\) 不等號變向：\(x\lt \dfrac{3}{a}\)。`},
  {id:"Q03-10", tag:"Q03", level:"中", cat:"必考題", type:"num",
   stem:R_`小安前 4 次小考平均 72 分。第 5 次小考至少要考＿＿＿＿分（分數為整數），5 次的平均才會超過 76 分。`, ans:"93",
   reasons:[R_`算出 \(x\gt 92\) 後答 92`, "把前 4 次總分算成 72", "列式時用 4 次平均而不是 5 次平均"], key:0,
   exp:R_`設第 5 次考 \(x\) 分：\(\dfrac{72\times4+x}{5}\gt 76\)，<br>\(288+x\gt 380\)，\(x\gt 92\)。分數為整數，至少 93 分。`},
  {id:"Q03-11", tag:"Q03", level:"中", cat:"陷阱題", type:"num",
   stem:R_`滿足 \(-3x+2\gt -7\) 的最大整數 \(x\) 為＿＿＿＿。`, ans:"2",
   reasons:[R_`\(x\lt 3\) 不含 3，卻答了 3`, R_`同除 \(-3\) 時忘了變號`, "移項時正負號弄錯"], key:0,
   exp:R_`移項得 \(-3x\gt -9\)，同除 \(-3\)（不等號變向）得 \(x\lt 3\)。不含 3，最大整數為 2。`},
  {id:"Q03-12", tag:"Q03", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`若 \(a\gt b\)，則對任意實數 \(c\)，都有 \(ac\gt bc\)。`, opts:TF, ans:[1],
   reasons:[R_`忘了 \(c\) 可能是負數或 0`, "和「兩邊同加一數」的性質搞混", R_`只想到 \(c\gt 0\) 的情形`], key:0,
   exp:R_`若 \(c\lt 0\)，則 \(ac\lt bc\)；若 \(c=0\)，則 \(ac=bc\)。例如 \(3\gt 2\)，但 \(3\times(-1)\lt 2\times(-1)\)。故錯誤。`},
  {id:"Q03-13", tag:"Q03", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`設 \(k\lt 2\)，則不等式 \((k-2)x\gt k-2\) 的解為何？`,
   opts:[R_`\(x\gt 1\)`, "全體實數", "無解", R_`\(x\lt 1\)`], ans:[3],
   reasons:[R_`沒注意 \(k-2\lt 0\)，忘了變號`, R_`以為兩邊一樣就恆成立`, R_`以為 \(k-2\) 可以直接消掉`], key:0,
   exp:R_`\(k\lt 2\)，所以 \(k-2\lt 0\)。兩邊同除 \(k-2\)（不等號變向）得 \(x\lt 1\)。`},
  {id:"Q03-14", tag:"Q03", level:"難", cat:"拉分題", type:"num",
   stem:R_`已知不等式 \(ax+3\gt 2x-1\) 的解為 \(x\lt 2\)，則 \(a=\)＿＿＿＿。`, ans:"0",
   reasons:[R_`沒有考慮 \(a-2\) 的正負，得到 \(a=4\)`, "移項時正負號弄錯", R_`以為 \(x\) 的係數是 \(a\)`], key:0,
   exp:R_`移項得 \((a-2)x\gt -4\)。解為 \(x\lt 2\)（不等號方向變了），所以 \(a-2\lt 0\)，且 \(\dfrac{-4}{a-2}=2\)。<br>得 \(a-2=-2\)，\(a=0\)（符合 \(a-2\lt 0\)）。`},
  {id:"Q03-15", tag:"Q03", level:"難", cat:"拉分題", type:"num",
   stem:R_`同時滿足 \(2x-1\gt 3\) 與 \(3x-4\leqq 11\) 的整數 \(x\) 有＿＿＿＿個。`, ans:"3",
   reasons:[R_`把 \(x\gt 2\) 的 2 也算進去`, R_`\(x\leqq 5\) 漏了 5`, "取了兩個解的聯集"], key:0,
   exp:R_`\(2x-1\gt 3\Rightarrow x\gt 2\)；\(3x-4\leqq 11\Rightarrow x\leqq 5\)。<br>同時滿足：\(2\lt x\leqq 5\)，整數 \(3,4,5\)，共 3 個。`},
  {id:"Q03-V1", tag:"Q03", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["兩邊同除負數時忘了變號", "移項時正負號弄錯", "除法算錯"], key:0,
   gen: G => { const V = window.VARY;
     let a, c, b, d, k; do { a = G.nz(-6, 6); c = G.nz(-6, 6); k = G.nz(-6, 6); b = G.int(-9, 9); d = b + (a - c) * k; } while (a === c || Math.abs(d) > 30);
     const rel = G.pick(["<", ">", "<=", ">="]), m = a - c, out = m > 0 ? rel : ({"<": ">", ">": "<", "<=": ">=", ">=": "<="})[rel];
     return {stem: R_`不等式 \(${poly([a, b])}${relT(rel)} ${poly([c, d])}\) 的解為 \(x${relT(out)} k\)，則 \(k=\)＿＿＿＿。`, ans: String(k),
       exp: R_`移項得 \(${V.term(m, "x", true)}${relT(rel)} ${d - b}\)` + (m === 1 ? R_`，即 \(x${relT(out)} ${k}\)。` : R_`，兩邊同除 \(${m}\)` + (m < 0 ? "（不等號變向）" : "") + R_`，得 \(x${relT(out)} ${k}\)。`)};
   }},
  {id:"Q03-V2", tag:"Q03", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["列式時把月租和單價弄反", R_`算出 \(x\gt k\) 後直接答 \(k\)`, "不等號方向寫反"], key:0,
   gen: G => {
     let b1, r1, b2, r2; do { b1 = G.pick([100, 150, 200, 250]); r1 = G.pick([15, 20, 25, 30]); b2 = b1 + G.pick([100, 150, 200, 300]); r2 = r1 - G.pick([5, 10]); } while (r2 <= 0);
     const t = (b2 - b1) / (r1 - r2), n = Number.isInteger(t) ? t + 1 : Math.ceil(t);
     return {stem: R_`甲方案：基本費 ${b1} 元，每小時另收 ${r1} 元；乙方案：基本費 ${b2} 元，每小時另收 ${r2} 元。使用時數（整數小時）至少＿＿＿＿小時，乙方案才會比甲方案便宜。`, ans: String(n),
       exp: R_`設使用 \(x\) 小時，乙比甲便宜：\(${b2}+${r2}x\lt ${b1}+${r1}x\)，<br>\(${b2 - b1}\lt ${r1 - r2}x\)，\(x\gt ${Number.isInteger(t) ? t : R_`\dfrac{${b2 - b1}}{${r1 - r2}}`}\)。` + (Number.isInteger(t) ? `不含 ${t}，` : "") + `至少 ${n} 小時。`};
   }},

  // ===== Q04 二次不等式（D＞0）=====
  {id:"Q04-1", tag:"Q04", level:"易", cat:"基本分", type:"mc",
   stem:R_`二次不等式 \(x^2-5x+6\lt 0\) 的解為何？`,
   opts:[R_`\(x\lt 2\) 或 \(x\gt 3\)`, R_`\(2\lt x\lt 3\)`, R_`\(-3\lt x\lt -2\)`, R_`\(2\leqq x\leqq 3\)`], ans:[1],
   reasons:[R_`把 \(\lt 0\) 當成兩根的外側`, R_`因式分解後根的正負號弄反`, R_`\(\lt 0\) 不含等號，卻把兩根也算進去`], key:0,
   exp:R_`\(x^2-5x+6=(x-2)(x-3)\)。` + ce("(x-2)(x-3)", [R(2), R(3)], 1, "<")},
  {id:"Q04-2", tag:"Q04", level:"易", cat:"基本分", type:"num",
   stem:R_`二次不等式 \(x^2+2x-8\geqq 0\) 的解為 \(x\leqq a\) 或 \(x\geqq b\)，則 \(b-a=\)＿＿＿＿。`, ans:"6",
   reasons:[R_`因式分解成 \((x-4)(x+2)\)，根的正負號弄反`, R_`\(b-a\) 算成 \(a-b\)`, R_`以為 \(\geqq 0\) 是兩根之間`], key:0,
   exp:R_`\(x^2+2x-8=(x+4)(x-2)\)。` + ce("(x+4)(x-2)", [R(-4), R(2)], 1, ">=") + R_`<br>\(a=-4\)，\(b=2\)，\(b-a=6\)。`},
  {id:"Q04-3", tag:"Q04", level:"易", cat:"基本分", type:"num",
   stem:R_`二次不等式 \(x^2-x-12\leqq 0\) 的整數解有＿＿＿＿個。`, ans:"8",
   reasons:[R_`沒有把 \(-3\)、\(4\) 算進去`, R_`因式分解成 \((x+4)(x-3)\)`, "數整數時漏數 0"], key:0,
   exp:R_`\(x^2-x-12=(x+3)(x-4)\)。` + ce("(x+3)(x-4)", [R(-3), R(4)], 1, "<=") + R_`<br>整數為 \(-3,-2,\cdots,4\)，共 8 個。`},
  {id:"Q04-4", tag:"Q04", level:"易", cat:"基本分", type:"tf",
   stem:R_`解二次不等式 \(-x^2+3x+4\gt 0\) 時，可以先兩邊同乘 \(-1\)，改解 \(x^2-3x-4\lt 0\)。`, opts:TF, ans:[0],
   reasons:[R_`同乘 \(-1\) 後忘了不等號要變向`, "以為不等式不能同乘負數", "以為同乘負數後係數不用變號"], key:0,
   exp:R_`同乘 \(-1\)，各項變號、不等號變向：\(x^2-3x-4\lt 0\)。課本建議先把二次項係數調成正數再解。故正確。`},
  {id:"Q04-5", tag:"Q04", level:"易", cat:"基本分", type:"mc",
   stem:R_`二次不等式 \(-x^2+4x+5\gt 0\) 的解為何？`,
   opts:[R_`\(x\lt -1\) 或 \(x\gt 5\)`, R_`\(-5\lt x\lt 1\)`, R_`\(-1\lt x\lt 5\)`, R_`\(x\gt 5\)`], ans:[2],
   reasons:[R_`同乘 \(-1\) 後忘了變號，當成 \(\gt 0\) 解`, "因式分解後根的正負號弄反", "只取了一個根"], key:0,
   exp:R_`同乘 \(-1\)：\(x^2-4x-5\lt 0\)，即 \((x+1)(x-5)\lt 0\)。` + ce("(x+1)(x-5)", [R(-1), R(5)], 1, "<")},
  {id:"Q04-6", tag:"Q04", level:"中", cat:"必考題", type:"mc",
   stem:R_`二次不等式 \(x^2-2x-4\lt 0\) 的解為何？`,
   opts:[R_`\(x\lt 1-\sqrt{5}\) 或 \(x\gt 1+\sqrt{5}\)`, R_`\(-1-\sqrt{5}\lt x\lt -1+\sqrt{5}\)`, R_`\(1-\sqrt{3}\lt x\lt 1+\sqrt{3}\)`, R_`\(1-\sqrt{5}\lt x\lt 1+\sqrt{5}\)`], ans:[3],
   reasons:[R_`把 \(\lt 0\) 當成兩根的外側`, R_`公式解 \(-b\) 的正負號弄錯`, R_`判別式算成 \(4-16\)，正負號弄錯`], key:0,
   exp:R_`解 \(x^2-2x-4=0\)：\(x=\dfrac{2\pm\sqrt{4+16}}{2}=1\pm\sqrt{5}\)。` + ce("x^2-2x-4", [RS(1 - Math.sqrt(5), R_`1-\sqrt{5}`, "1−√5"), RS(1 + Math.sqrt(5), R_`1+\sqrt{5}`, "1+√5")], 1, "<")},
  {id:"Q04-7", tag:"Q04", level:"中", cat:"必考題", type:"num",
   stem:R_`二次不等式 \(2x^2-x-3\leqq 0\) 的解為 \(a\leqq x\leqq b\)，則 \(ab=\)＿＿＿＿。`, ans:"-3/2",
   reasons:[R_`因式分解成 \((2x+3)(x-1)\)`, R_`根寫成 \(3\) 而不是 \(\dfrac{3}{2}\)`, R_`把 \(\leqq 0\) 當成兩根的外側`], key:0,
   exp:R_`\(2x^2-x-3=(2x-3)(x+1)\)。` + ce("(2x-3)(x+1)", [R(-1), RF(3, 2)], 1, "<=") + R_`<br>\(ab=-1\times\dfrac{3}{2}=-\dfrac{3}{2}\)。`},
  {id:"Q04-8", tag:"Q04", level:"中", cat:"必考題", type:"num",
   stem:R_`二次不等式 \(6-x-x^2\geqq 0\) 的整數解有＿＿＿＿個。`, ans:"6",
   reasons:[R_`同乘 \(-1\) 後忘了變號`, "因式分解時根的正負號弄錯", "端點沒有算進去"], key:0,
   exp:R_`同乘 \(-1\)：\(x^2+x-6\leqq 0\)，即 \((x+3)(x-2)\leqq 0\)。` + ce("(x+3)(x-2)", [R(-3), R(2)], 1, "<=") + R_`<br>整數 \(-3,-2,-1,0,1,2\)，共 6 個。`},
  {id:"Q04-9", tag:"Q04", level:"中", cat:"必考題", type:"num",
   stem:R_`用長 40 公尺的籬笆圍成一個矩形菜園，要使面積至少 96 平方公尺。設矩形的一邊長為 \(x\) 公尺，則 \(x\) 的最大值為＿＿＿＿。`, ans:"12",
   reasons:[R_`另一邊寫成 \(40-x\)`, R_`把 \(\leqq 0\) 解成兩根外側`, "只取了較小的根"], key:0,
   exp:R_`另一邊長 \(20-x\)，\(x(20-x)\geqq 96\)，整理得 \(x^2-20x+96\leqq 0\)，即 \((x-8)(x-12)\leqq 0\)。<br>解得 \(8\leqq x\leqq 12\)，最大值為 12。`},
  {id:"Q04-10", tag:"Q04", level:"中", cat:"必考題", type:"multi",
   stem:R_`關於二次不等式 \(x^2-6x+5\gt 0\)，下列哪些敘述正確？`,
   opts:[R_`\(x=0\) 是它的解`, R_`\(x=3\) 是它的解`, R_`它的解為 \(x\lt 1\) 或 \(x\gt 5\)`, R_`它的解為 \(1\lt x\lt 5\)`, R_`\(x=5\) 是它的解`], ans:[0, 2],
   reasons:[R_`把 \(\gt 0\) 當成兩根之間`, R_`以為根 \(x=5\) 也滿足 \(\gt 0\)`, "代入檢驗時計算錯誤"], key:0,
   exp:R_`\(x^2-6x+5=(x-1)(x-5)\)，解為 \(x\lt 1\) 或 \(x\gt 5\)。<br>(1) \(0\lt 1\)，是解；(2) \(9-18+5=-4\lt 0\)，不是解；(5) 代入得 0，不是解。故選 (1)(3)。`},
  {id:"Q04-11", tag:"Q04", level:"易", cat:"陷阱題", type:"mc",
   stem:R_`不等式 \(x^2\gt 9\) 的解為何？`,
   opts:[R_`\(x\gt 3\)`, R_`\(x\gt \pm3\)`, R_`\(-3\lt x\lt 3\)`, R_`\(x\lt -3\) 或 \(x\gt 3\)`], ans:[3],
   reasons:[R_`兩邊開根號只取正的，得 \(x\gt 3\)`, R_`寫成 \(x\gt \pm3\)`, "把 > 0 當成兩根之間".replace("> 0", R_`\(\gt 0\)`)], key:0,
   exp:R_`移項：\(x^2-9\gt 0\)，即 \((x+3)(x-3)\gt 0\)。` + ce("(x+3)(x-3)", [R(-3), R(3)], 1, ">")},
  {id:"Q04-12", tag:"Q04", level:"中", cat:"陷阱題", type:"num",
   stem:R_`不等式 \(3x-x^2\gt -10\) 的解為 \(a\lt x\lt b\)，則 \(b-a=\)＿＿＿＿。`, ans:"7",
   reasons:[R_`移項、同乘 \(-1\) 後忘了變號`, R_`因式分解成 \((x+5)(x-2)\)`, R_`把 \(-10\) 移項時正負號弄錯`], key:0,
   exp:R_`移項：\(-x^2+3x+10\gt 0\)，同乘 \(-1\)：\(x^2-3x-10\lt 0\)，即 \((x+2)(x-5)\lt 0\)。<br>解為 \(-2\lt x\lt 5\)，\(b-a=7\)。`},
  {id:"Q04-13", tag:"Q04", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`不等式 \(x^2\leqq 4\) 的解為 \(x\leqq 2\)。`, opts:TF, ans:[1],
   reasons:["兩邊開根號只取正的", R_`忘了 \(x\) 可以是負數`, R_`以為 \(x^2\leqq 4\) 和 \(x\leqq 2\) 一樣`], key:0,
   exp:R_`\(x^2-4\leqq 0\Rightarrow (x+2)(x-2)\leqq 0\)，解為 \(-2\leqq x\leqq 2\)。例如 \(x=-5\) 滿足 \(x\leqq 2\)，但 \((-5)^2=25\gt 4\)。故錯誤。`},
  {id:"Q04-14", tag:"Q04", level:"難", cat:"拉分題", type:"num",
   stem:R_`設 \(a\gt 2\)。若不等式 \(x^2-(a+2)x+2a\lt 0\) 的整數解恰有 3 個，則 \(a\) 的最大值為＿＿＿＿。`, ans:"6",
   reasons:[R_`以為 \(a=6\) 時整數解有 4 個，答 5`, R_`因式分解成 \((x+2)(x+a)\)`, R_`把 \(2\) 也算成整數解`], key:0,
   exp:R_`\(x^2-(a+2)x+2a=(x-2)(x-a)\lt 0\)，因為 \(a\gt 2\)，解為 \(2\lt x\lt a\)。<br>整數解恰為 \(3,4,5\)，需 \(5\lt a\leqq 6\)。\(a=6\) 時解為 \(2\lt x\lt 6\)，整數解 3 個，符合。最大值為 6。`},
  {id:"Q04-15", tag:"Q04", level:"難", cat:"拉分題", type:"num",
   stem:R_`一塊長 10 公尺、寬 8 公尺的矩形花圃，沿著內側四周留一條寬 \(x\) 公尺的步道，剩下的內部矩形種花。若種花的面積至少 48 平方公尺，則 \(x\) 的最大值為＿＿＿＿。`, ans:"1",
   reasons:[R_`內部矩形邊長寫成 \(10-x\)、\(8-x\)（只扣一邊）`, R_`忘了 \(0\lt x\lt 4\) 的限制，答 8`, "展開時計算錯誤"], key:0,
   exp:R_`內部矩形長 \(10-2x\)、寬 \(8-2x\)，且 \(0\lt x\lt 4\)。<br>\((10-2x)(8-2x)\geqq 48\Rightarrow 4x^2-36x+32\geqq 0\Rightarrow (x-1)(x-8)\geqq 0\)，<br>得 \(x\leqq 1\) 或 \(x\geqq 8\)；配合 \(0\lt x\lt 4\)，得 \(0\lt x\leqq 1\)。最大值為 1。`},
  {id:"Q04-V1", tag:"Q04", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["等號：端點有沒有算進去弄錯", "因式分解時根的正負號弄反", R_`把兩根之間與兩根外側弄反`], key:0,
   gen: G => {
     const p = G.int(-6, 3), q = p + G.int(2, 7), rel = G.pick(["<", "<="]), f = [1, -(p + q), p * q];
     const n = rel === "<" ? q - p - 1 : q - p + 1;
     return {stem: R_`二次不等式 \(${poly(f)}${relT(rel)} 0\) 的整數解有＿＿＿＿個。`, ans: String(n),
       exp: R_`\(${poly(f)}=${facs([p, q])}\)。` + ce(facs([p, q]), [R(p), R(q)], 1, rel) + R_`<br>整數解共 ${n} 個。`};
   }},
  {id:"Q04-V2", tag:"Q04", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:[R_`同乘 \(-1\) 後忘了變號`, "因式分解時根的正負號弄反", "端點有沒有算進去弄錯"], key:0,
   gen: G => {
     const p = G.int(-5, 2), q = p + G.int(2, 6), k = G.pick([-1, -2]), rel = G.pick([">", ">="]), f = [k, -k * (p + q), k * p * q];
     const flip = rel === ">" ? "<" : "<=", n = rel === ">" ? q - p - 1 : q - p + 1, g = [1, -(p + q), p * q];
     return {stem: R_`二次不等式 \(${poly(f)}${relT(rel)} 0\) 的整數解有＿＿＿＿個。`, ans: String(n),
       exp: R_`兩邊同除 \(${k}\)（不等號變向）：\(${poly(g)}${relT(flip)} 0\)，即 \(${facs([p, q])}${relT(flip)} 0\)。` + ce(facs([p, q]), [R(p), R(q)], 1, flip) + R_`<br>整數解共 ${n} 個。`};
   }}
];
})();
/* 第三次段考 單元 11 多項式不等式：Q05–Q08（需先載入 p1.js 的 SYNDIV、ineq.js） */
(function () {
const R_ = String.raw, TF = ["○ 正確", "✕ 錯誤"], I = window.INEQ, {R, RF, RS, chartExp: ce, solve} = I, synDiv = window.SYNDIV;
function poly(cs, v = "x") {
  const V = window.VARY, n = cs.length - 1; let s = "";
  cs.forEach((c, i) => { const d = n - i; s += V.term(c, d === 0 ? "" : d === 1 ? v : `${v}^{${d}}`, !s); });
  return s || "0";
}
const fac = r => r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${Math.abs(r)})`;
const facs = (rs, ms) => rs.map((r, i) => fac(r) + (ms && ms[i] > 1 ? `^{${ms[i]}}` : "")).join("");
const relT = r => I.relTex(r);
const mulP = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const fromRoots = (rs, ms) => rs.reduce((p, r, i) => { for (let k = 0; k < (ms ? ms[i] : 1); k++) p = mulP(p, [1, -r]); return p; }, [1]);
const ev = (rs, ms, lead) => x => lead * rs.reduce((a, r, i) => a * (x - r) ** (ms ? ms[i] : 1), 1);
const okRel = (v, rel) => rel === ">" ? v > 0 : rel === ">=" ? v >= 0 : rel === "<" ? v < 0 : v <= 0;
const POS = q => R_`二次函數 \(y=${q}\) 的二次項係數為正，且判別式小於 0，所以 \(${q}\) 恆為正，可以剔除。`;

window.ADD_Q2 = [
  // ===== Q05 二次不等式（D≦0）與恆成立 =====
  {id:"Q05-1", tag:"Q05", level:"易", cat:"基本分", type:"mc",
   stem:R_`二次不等式 \(x^2-6x+9\gt 0\) 的解為何？`,
   opts:["全體實數", R_`除 \(3\) 以外的所有實數`, R_`\(x\gt 3\)`, "無解"], ans:[1],
   reasons:[R_`忘了 \(x=3\) 時 \((x-3)^2=0\)，不滿足 \(\gt 0\)`, R_`把 \((x-3)^2\gt 0\) 當成 \(x-3\gt 0\)`, R_`以為判別式等於 0 就無解`], key:0,
   exp:R_`\(x^2-6x+9=(x-3)^2\)，圖形為開口向上的拋物線，與 \(x\) 軸相切於 \((3,0)\)。` + I.chart([R(3, 2)], 1) + R_`除頂點 \((3,0)\) 外都在 \(x\) 軸上方，所以解為除 \(3\) 以外的所有實數。`},
  {id:"Q05-2", tag:"Q05", level:"易", cat:"基本分", type:"mc",
   stem:R_`二次不等式 \(x^2+2x+5\lt 0\) 的解為何？`,
   opts:["全體實數", R_`\(x\lt -1\)`, "無解", R_`除 \(-1\) 以外的所有實數`], ans:[2],
   reasons:[R_`以為判別式小於 0 就是全體實數，沒看是 \(\lt 0\)`, R_`把對稱軸 \(x=-1\) 當成根`, "判別式算錯"], key:0,
   exp:R_`二次項係數 \(1\gt 0\)，判別式 \(2^2-4\times1\times5=-16\lt 0\)，圖形開口向上且與 \(x\) 軸不相交。` + I.chart([], 1) + R_`整條拋物線都在 \(x\) 軸上方，函數值恆正，所以 \(x^2+2x+5\lt 0\) 無實數解。`},
  {id:"Q05-3", tag:"Q05", level:"易", cat:"基本分", type:"tf",
   stem:R_`二次不等式 \(x^2-x+1\gt 0\) 的解為全體實數。`, opts:TF, ans:[0],
   reasons:[R_`判別式算成 \(1+4\)`, "以為二次不等式一定要有兩個根才有解", R_`看到 \(-x\) 就以為某些 \(x\) 會使它為負`], key:0,
   exp:R_`二次項係數 \(1\gt 0\)，判別式 \((-1)^2-4\times1\times1=-3\lt 0\)，拋物線整條在 \(x\) 軸上方，所以解為全體實數。故正確。`},
  {id:"Q05-4", tag:"Q05", level:"易", cat:"基本分", type:"num",
   stem:R_`二次不等式 \(x^2-10x+25\leqq 0\) 的解為 \(x=a\)，則 \(a=\)＿＿＿＿。`, ans:"5",
   reasons:[R_`配方成 \((x+5)^2\)，正負號弄反`, R_`以為 \(\leqq 0\) 無解`, "把常數項 25 開根號當成答案的正負弄錯"], key:0,
   exp:R_`\(x^2-10x+25=(x-5)^2\leqq 0\)。平方不會是負數，只能 \((x-5)^2=0\)，所以 \(x=5\)。`},
  {id:"Q05-5", tag:"Q05", level:"易", cat:"基本分", type:"mc",
   stem:R_`二次不等式 \(x^2+4x+7\geqq 0\) 的解為何？`,
   opts:["全體實數", R_`\(x\geqq -2\)`, "無解", R_`除 \(-2\) 以外的所有實數`], ans:[0],
   reasons:["判別式算錯，以為有兩個根", R_`把對稱軸 \(x=-2\) 當成解的邊界`, R_`以為判別式小於 0 就無解`], key:0,
   exp:R_`二次項係數 \(1\gt 0\)，判別式 \(16-28=-12\lt 0\)，拋物線整條在 \(x\) 軸上方，函數值恆正，所以解為全體實數。`},
  {id:"Q05-6", tag:"Q05", level:"中", cat:"必考題", type:"num",
   stem:R_`若不等式 \(x^2+kx+9\gt 0\) 對所有實數 \(x\) 都成立，則整數 \(k\) 有＿＿＿＿個。`, ans:"11",
   reasons:[R_`寫成判別式 \(\leqq 0\)，把 \(\pm6\) 也算進去`, R_`解 \(k^2\lt 36\) 只取 \(0\lt k\lt 6\)`, R_`判別式寫成 \(k^2-9\)`], key:0,
   exp:R_`二次項係數 \(1\gt 0\)，要恆正只要判別式 \(\lt 0\)：<br>\(k^2-36\lt 0\Rightarrow (k+6)(k-6)\lt 0\Rightarrow -6\lt k\lt 6\)。<br>整數 \(k=-5,-4,\cdots,5\)，共 11 個。`},
  {id:"Q05-7", tag:"Q05", level:"中", cat:"必考題", type:"mc",
   stem:R_`二次不等式 \(-x^2+4x-4\geqq 0\) 的解為何？`,
   opts:["全體實數", R_`\(x=2\)`, "無解", R_`除 \(2\) 以外的所有實數`], ans:[1],
   reasons:[R_`同乘 \(-1\) 後忘了變號，當成 \((x-2)^2\geqq 0\)`, R_`以為 \(-(x-2)^2\) 一定是負的，忘了等於 0 的情形`, R_`以為 \(\leqq 0\) 的解是除了 2 以外`], key:0,
   exp:R_`同乘 \(-1\)：\(x^2-4x+4\leqq 0\)，即 \((x-2)^2\leqq 0\)。平方不會是負數，只能等於 0，所以 \(x=2\)。`},
  {id:"Q05-8", tag:"Q05", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^2-2kx+k+6\gt 0\) 對所有實數 \(x\) 都成立，則整數 \(k\) 有＿＿＿＿個。`, ans:"4",
   reasons:[R_`判別式寫成 \(4k^2-4k+24\)，正負號錯`, R_`把 \(-2\)、\(3\) 也算進去`, R_`判別式忘了 \((-2k)^2=4k^2\)`], key:0,
   exp:R_`判別式 \((-2k)^2-4(k+6)\lt 0\Rightarrow 4k^2-4k-24\lt 0\Rightarrow k^2-k-6\lt 0\)，<br>即 \((k+2)(k-3)\lt 0\)，\(-2\lt k\lt 3\)。整數 \(k=-1,0,1,2\)，共 4 個。`},
  {id:"Q05-9", tag:"Q05", level:"中", cat:"必考題", type:"multi",
   stem:R_`下列哪些不等式的解為全體實數？`,
   opts:[R_`\(x^2+1\gt 0\)`, R_`\(x^2-2x+1\gt 0\)`, R_`\(2x^2-3x+2\gt 0\)`, R_`\(-x^2+x-1\lt 0\)`, R_`\(x^2+4x+4\geqq 0\)`], ans:[0, 2, 3, 4],
   reasons:[R_`忘了 \((x-1)^2\) 在 \(x=1\) 時等於 0`, R_`\(-x^2+x-1\lt 0\) 同乘 \(-1\) 後忘了變號`, "判別式算錯"], key:0,
   exp:R_`(1) \(x^2\geqq 0\Rightarrow x^2+1\gt 0\)，對。(2) \((x-1)^2\gt 0\)，\(x=1\) 不合，錯。<br>(3) 判別式 \(9-16\lt 0\)、係數為正，對。(4) 同乘 \(-1\)：\(x^2-x+1\gt 0\)，判別式 \(1-4\lt 0\)，對。<br>(5) \((x+2)^2\geqq 0\) 恆成立，對。故選 (1)(3)(4)(5)。`},
  {id:"Q05-10", tag:"Q05", level:"中", cat:"必考題", type:"num",
   stem:R_`若二次不等式 \(x^2+4x+m\leqq 0\) 沒有實數解，則 \(m\gt\)＿＿＿＿。`, ans:"4",
   reasons:[R_`寫成判別式 \(\gt 0\)`, R_`判別式寫成 \(4-4m\)`, R_`以為沒有實數解是判別式 \(=0\)`], key:0,
   exp:R_`\(x^2+4x+m\leqq 0\) 無解，表示 \(x^2+4x+m\gt 0\) 對所有實數都成立：<br>判別式 \(16-4m\lt 0\Rightarrow m\gt 4\)。`},
  {id:"Q05-11", tag:"Q05", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`二次不等式 \(x^2-4x+4\lt 0\) 的解為除 \(2\) 以外的所有實數。`, opts:TF, ans:[1],
   reasons:[R_`和 \((x-2)^2\gt 0\) 的解搞混`, "沒注意不等號方向", R_`以為 \(x=2\) 以外都小於 0`], key:0,
   exp:R_`\(x^2-4x+4=(x-2)^2\geqq 0\)，不可能小於 0，所以無解。（除 \(2\) 以外的所有實數是 \((x-2)^2\gt 0\) 的解。）故錯誤。`},
  {id:"Q05-12", tag:"Q05", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若 \(kx^2-4x+k\gt 0\) 對所有實數 \(x\) 都成立，則 \(k\gt\)＿＿＿＿。`, ans:"2",
   reasons:[R_`沒有要求 \(k\gt 0\)，把 \(k\lt -2\) 也算進去`, R_`判別式寫成 \(16-4k\)`, R_`沒有檢查 \(k=0\) 的情形`], key:0,
   exp:R_`\(k=0\) 時為 \(-4x\gt 0\)，不是恆成立。<br>\(k\neq 0\) 時要開口向上且與 \(x\) 軸不相交：\(k\gt 0\) 且 \(16-4k^2\lt 0\)。<br>\(k^2\gt 4\Rightarrow k\lt -2\) 或 \(k\gt 2\)，配合 \(k\gt 0\)，得 \(k\gt 2\)。`},
  {id:"Q05-13", tag:"Q05", level:"易", cat:"陷阱題", type:"mc",
   stem:R_`不等式 \((x-1)^2\geqq 0\) 的解為何？`,
   opts:[R_`\(x\geqq 1\)`, "全體實數", R_`\(x=1\)`, "無解"], ans:[1],
   reasons:[R_`把 \((x-1)^2\geqq 0\) 當成 \(x-1\geqq 0\)`, R_`只想到等號成立的 \(x=1\)`, "以為判別式為 0 就無解"], key:0,
   exp:R_`任何實數的平方都 \(\geqq 0\)，所以不論 \(x\) 為何，\((x-1)^2\geqq 0\) 都成立，解為全體實數。`},
  {id:"Q05-14", tag:"Q05", level:"難", cat:"拉分題", type:"num",
   stem:R_`不論 \(x\) 為何實數，\(x^2+ax+a+3\) 的值恆大於 0，則整數 \(a\) 有＿＿＿＿個。`, ans:"7",
   reasons:[R_`判別式寫成 \(a^2-4a+12\)`, R_`把 \(-2\)、\(6\) 也算進去`, R_`因式分解成 \((a+6)(a-2)\)`], key:0,
   exp:R_`判別式 \(a^2-4(a+3)\lt 0\Rightarrow a^2-4a-12\lt 0\Rightarrow (a+2)(a-6)\lt 0\)，<br>\(-2\lt a\lt 6\)，整數 \(a=-1,0,\cdots,5\)，共 7 個。`},
  {id:"Q05-15", tag:"Q05", level:"難", cat:"拉分題", type:"num",
   stem:R_`若 \((k-1)x^2-2(k-1)x+3\gt 0\) 對所有實數 \(x\) 都成立，則整數 \(k\) 有＿＿＿＿個。`, ans:"3",
   reasons:[R_`漏了 \(k=1\)（這時不是二次式，\(3\gt 0\) 恆成立）`, R_`沒有要求 \(k-1\gt 0\)`, "判別式算錯"], key:0,
   exp:R_`\(k=1\) 時：\(3\gt 0\) 恆成立，符合。<br>\(k\neq 1\) 時：需 \(k-1\gt 0\)，且判別式 \(4(k-1)^2-12(k-1)\lt 0\Rightarrow (k-1)(k-4)\lt 0\Rightarrow 1\lt k\lt 4\)。<br>合併得 \(1\leqq k\lt 4\)，整數 \(k=1,2,3\)，共 3 個。`},
  {id:"Q05-V1", tag:"Q05", level:"易", cat:"基本分", type:"mc", vary:true,
   reasons:["判別式為 0、小於 0 的情形搞混", "等號有沒有成立弄錯", "同乘負數後忘了變號"], key:0,
   gen: G => { const V = window.VARY;
     const h = G.nz(-5, 5), sq = G.rand() < 0.5, k = sq ? 0 : G.int(1, 6), lead = G.pick([1, -1]), rel = G.pick([">", ">=", "<", "<="]);
     const f = [lead, -2 * h * lead, lead * (h * h + k)];
     const flip = lead > 0 ? rel : ({">": "<", ">=": "<=", "<": ">", "<=": ">="})[rel], g = [1, -2 * h, h * h + k];
     const sol = sq ? solve([R(h, 2)], 1, flip) : solve([], 1, flip);
     const opts = ["全體實數", "無解", R_`\(x=${h}\)`, R_`除 \(${h}\) 以外的所有實數`];
     const ans = [opts.indexOf(sol.text)];
     let e = (lead < 0 ? R_`同乘 \(-1\)（不等號變向）：\(${poly(g)}${relT(flip)} 0\)。<br>` : "");
     e += sq ? R_`\(${poly(g)}=(x${h < 0 ? "+" : "-"}${Math.abs(h)})^2\)，圖形與 \(x\) 軸相切於 \((${h},0)\)。` + I.chart([R(h, 2)], 1) : R_`判別式 \(${4 * h * h}-${4 * (h * h + k)}=${-4 * k}\lt 0\)，開口向上，整條拋物線在 \(x\) 軸上方。` + I.chart([], 1);
     e += sol.none ? "所以無解。" : `所以解為${/^[全除]/.test(sol.text) ? "" : " "}${sol.text}。`;
     return {stem: R_`二次不等式 \(${poly(f)}${relT(rel)} 0\) 的解為何？`, opts, ans, exp: e};
   }},
  {id:"Q05-V2", tag:"Q05", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["判別式的不等號方向寫反", "端點有沒有算進去弄錯", R_`判別式 \(b^2-4ac\) 算錯`], key:0,
   gen: G => {
     const a = G.int(1, 4), c = G.int(1, 12), rel = G.pick([">", ">="]), D = 4 * a * c, ks = [];
     for (let k = -40; k <= 40; k++) if (rel === ">" ? k * k < D : k * k <= D) ks.push(k);
     const m = Math.max(...ks), sq = Number.isInteger(Math.sqrt(D));
     return {stem: R_`若不等式 \(${a === 1 ? "" : a}x^{2}+kx+${c}${relT(rel)} 0\) 對所有實數 \(x\) 都成立，則整數 \(k\) 有＿＿＿＿個。`, ans: String(ks.length),
       exp: (rel === ">" ? R_`二次項係數為正，要恆正只要判別式 \(k^2-4\times${a}\times${c}\lt 0\)，即 \(k^2\lt ${D}\)。` :
         R_`二次項係數為正，\(\geqq 0\) 恆成立只要判別式 \(k^2-4\times${a}\times${c}\leqq 0\)（相切時最小值為 0，仍滿足），即 \(k^2\leqq ${D}\)。`) +
         R_`<br>整數 \(k=-${m},\cdots,${m}\)（\(${m}^2=${m * m}\)、\(${m + 1}^2=${(m + 1) ** 2}\)），共 ${ks.length} 個。`};
   }},

  // ===== Q06 高次不等式 =====
  {id:"Q06-1", tag:"Q06", level:"易", cat:"基本分", type:"mc",
   stem:R_`不等式 \((x+1)(x-2)(x-4)\gt 0\) 的解為何？`,
   opts:[R_`\(x\lt -1\) 或 \(2\lt x\lt 4\)`, R_`\(-1\lt x\lt 2\) 或 \(x\gt 4\)`, R_`\(x\gt 4\)`, R_`\(-1\lt x\lt 4\)`], ans:[1],
   reasons:["把最右段當成負的", R_`只看最大的根，答 \(x\gt 4\)`, "沒有每過一個交點就變號"], key:0,
   exp:ce("(x+1)(x-2)(x-4)", [R(-1), R(2), R(4)], 1, ">")},
  {id:"Q06-2", tag:"Q06", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \((x+2)(x-1)(x-3)\leqq 0\) 的解為 \(x\leqq a\) 或 \(b\leqq x\leqq c\)，則 \(a+b+c=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`根的正負號弄反，\(a=2\)`, "把正負區間看反", R_`\(a+b+c\) 計算錯誤`], key:0,
   exp:ce("(x+2)(x-1)(x-3)", [R(-2), R(1), R(3)], 1, "<=") + R_`<br>\(a+b+c=-2+1+3=2\)。`},
  {id:"Q06-3", tag:"Q06", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \(x(x-2)(x+3)\lt 0\) 的正整數解有＿＿＿＿個。`, ans:"1",
   reasons:[R_`把 \(x=2\) 也算進去`, "把正負區間看反", R_`以為 \(x\gt 2\) 的部分也是負的`], key:0,
   exp:ce("x(x-2)(x+3)", [R(-3), R(0), R(2)], 1, "<") + R_`<br>正整數只有 \(1\)，共 1 個。`},
  {id:"Q06-4", tag:"Q06", level:"易", cat:"基本分", type:"tf",
   stem:R_`設 \(a\lt b\lt c\)。函數 \(y=(x-a)(x-b)(x-c)\) 的正負區間示意圖中，最右一段為正，且每往左一段就變號。`, opts:TF, ans:[0],
   reasons:["以為最右段要看常數項", "以為三次函數最右段為負", "以為相鄰兩段可能同號"], key:0,
   exp:R_`\(x\gt c\) 時三個因式都為正，乘積為正；每往左跨過一個根，恰有一個一次因式變號，所以乘積變號。故正確。`},
  {id:"Q06-5", tag:"Q06", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \((x+1)(x-1)(x-2)(x-4)\lt 0\) 的整數解有＿＿＿＿個。`, ans:"2",
   reasons:["把根也算進去", "把正負區間看反", "數整數時漏數"], key:0,
   exp:ce("(x+1)(x-1)(x-2)(x-4)", [R(-1), R(1), R(2), R(4)], 1, "<") + R_`<br>整數有 \(0\)、\(3\)，共 2 個。`},
  {id:"Q06-6", tag:"Q06", level:"中", cat:"必考題", type:"mc",
   stem:R_`不等式 \((2-x)(x+1)(x-3)\geqq 0\) 的解為何？`,
   opts:[R_`\(x\leqq -1\) 或 \(2\leqq x\leqq 3\)`, R_`\(-1\leqq x\leqq 2\) 或 \(x\geqq 3\)`, R_`\(x\leqq -1\) 或 \(x\geqq 3\)`, R_`\(-1\leqq x\leqq 3\)`], ans:[0],
   reasons:[R_`沒有把 \(2-x\) 改成 \(x-2\)，直接當最右段為正`, R_`把 \(2-x\) 改成 \(x-2\) 後忘了不等號變向`, R_`漏了根 \(2\)`], key:0,
   exp:R_`同乘 \(-1\)：\((x-2)(x+1)(x-3)\leqq 0\)。<br>` + ce("(x+1)(x-2)(x-3)", [R(-1), R(2), R(3)], 1, "<=")},
  {id:"Q06-7", tag:"Q06", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(x-1\) 是 \(x^3-2x^2-5x+6\) 的因式。若不等式 \(x^3-2x^2-5x+6\gt 0\) 的解為 \(a\lt x\lt b\) 或 \(x\gt c\)，則 \(a+b+c=\)＿＿＿＿。`, ans:"2",
   reasons:["綜合除法算錯，商式錯", R_`商式 \(x^2-x-6\) 分解成 \((x+3)(x-2)\)`, "把正負區間看反"], key:0,
   exp:R_`用 \(1\) 做綜合除法：` + synDiv([1, -2, -5, 6], 1) + R_`\(x^3-2x^2-5x+6=(x-1)(x^2-x-6)=(x+2)(x-1)(x-3)\)。<br>` + ce("(x+2)(x-1)(x-3)", [R(-2), R(1), R(3)], 1, ">") + R_`<br>\(a+b+c=-2+1+3=2\)。`},
  {id:"Q06-8", tag:"Q06", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \(x^3-4x\geqq 0\) 的解中，介於 \(-5\) 與 \(5\) 之間的整數有＿＿＿＿個。`, ans:"6",
   reasons:[R_`兩邊同除 \(x\) 得 \(x^2\geqq 4\)，漏了 \(x=0\) 附近的解`, "根沒有算進去", "把正負區間看反"], key:0,
   exp:R_`\(x^3-4x=x(x+2)(x-2)\)。` + ce("x(x+2)(x-2)", [R(-2), R(0), R(2)], 1, ">=") + R_`<br>介於 \(-5\) 與 \(5\) 之間的整數：\(-2,-1,0,2,3,4\)，共 6 個。`},
  {id:"Q06-9", tag:"Q06", level:"中", cat:"必考題", type:"mc",
   stem:R_`不等式 \((x^2-1)(x-3)\lt 0\) 的解為何？`,
   opts:[R_`\(-1\lt x\lt 1\) 或 \(x\gt 3\)`, R_`\(1\lt x\lt 3\)`, R_`\(x\lt -1\) 或 \(1\lt x\lt 3\)`, R_`\(x\lt 3\)`], ans:[2],
   reasons:[R_`以為 \(x^2-1\) 恆正而剔除`, R_`\(x^2-1\) 只取了 \(x-1\)`, "把正負區間看反"], key:0,
   exp:R_`\(x^2-1=(x+1)(x-1)\)，原式為 \((x+1)(x-1)(x-3)\lt 0\)。<br>` + ce("(x+1)(x-1)(x-3)", [R(-1), R(1), R(3)], 1, "<")},
  {id:"Q06-10", tag:"Q06", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \(-x^4+5x^2-4\geqq 0\) 的整數解有＿＿＿＿個。`, ans:"4",
   reasons:[R_`同乘 \(-1\) 後忘了變號`, R_`把 \(x^4-5x^2+4\) 分解成 \((x^2-1)(x^2-4)\) 後只取正根`, "根沒有算進去"], key:0,
   exp:R_`同乘 \(-1\)：\(x^4-5x^2+4\leqq 0\)，即 \((x^2-1)(x^2-4)\leqq 0\)，\((x+2)(x+1)(x-1)(x-2)\leqq 0\)。<br>` + ce("(x+2)(x+1)(x-1)(x-2)", [R(-2), R(-1), R(1), R(2)], 1, "<=") + R_`<br>整數 \(-2,-1,1,2\)，共 4 個。`},
  {id:"Q06-11", tag:"Q06", level:"中", cat:"陷阱題", type:"num",
   stem:R_`不等式 \((3-x)(x+2)(x-1)\gt 0\) 的解為 \(x\lt a\) 或 \(b\lt x\lt c\)，則 \(abc=\)＿＿＿＿。`, ans:"-6",
   reasons:[R_`沒有把 \(3-x\) 改成 \(x-3\)，直接當最右段為正`, R_`改成 \(x-3\) 後忘了不等號變向`, R_`\(a\)、\(b\)、\(c\) 對應錯`], key:0,
   exp:R_`同乘 \(-1\)：\((x-3)(x+2)(x-1)\lt 0\)。<br>` + ce("(x+2)(x-1)(x-3)", [R(-2), R(1), R(3)], 1, "<") + R_`<br>\(a=-2\)、\(b=1\)、\(c=3\)，\(abc=-6\)。`},
  {id:"Q06-12", tag:"Q06", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`不等式 \((x-1)(x-2)(x-3)\gt 0\) 的解為 \(x\gt 3\)。`, opts:TF, ans:[1],
   reasons:[R_`只看最大的根`, "以為三個因式都要大於 0", R_`忘了 \(1\lt x\lt 2\) 時兩負一正、乘積為正`], key:0,
   exp:R_`三個因式乘積為正，不一定要三個都正（兩負一正也可以）。` + ce("(x-1)(x-2)(x-3)", [R(1), R(2), R(3)], 1, ">") + "故錯誤。"},
  {id:"Q06-13", tag:"Q06", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`不等式 \(x^3\gt x\) 的解為何？`,
   opts:[R_`\(x\gt 1\)`, R_`\(-1\lt x\lt 0\) 或 \(x\gt 1\)`, R_`\(x\lt -1\) 或 \(0\lt x\lt 1\)`, R_`\(x\lt -1\) 或 \(x\gt 1\)`], ans:[1],
   reasons:[R_`兩邊同除 \(x\)，得 \(x^2\gt 1\)（\(x\) 可能是負的或 0，不能直接除）`, R_`同除 \(x\) 後只取 \(x\gt 1\)`, "把正負區間看反"], key:0,
   exp:R_`移項：\(x^3-x\gt 0\)，即 \(x(x+1)(x-1)\gt 0\)。（不能兩邊同除 \(x\)，因為不知道 \(x\) 的正負。）<br>` + ce("x(x+1)(x-1)", [R(-1), R(0), R(1)], 1, ">")},
  {id:"Q06-14", tag:"Q06", level:"難", cat:"拉分題", type:"num",
   stem:R_`已知 \(x+1\) 與 \(x-2\) 都是 \(f(x)=x^4-15x^2+10x+24\) 的因式。不等式 \(f(x)\leqq 0\) 的整數解有＿＿＿＿個。`, ans:"6",
   reasons:["缺項沒有補 0，綜合除法算錯", "根沒有算進去", "把正負區間看反"], key:0,
   exp:R_`缺 \(x^3\) 項補 0，先用 \(-1\) 再用 \(2\) 做綜合除法：` + synDiv([1, 0, -15, 10, 24], -1) + synDiv([1, -1, -14, 24], 2) +
     R_`\(f(x)=(x+1)(x-2)(x^2+x-12)=(x+4)(x+1)(x-2)(x-3)\)。<br>` + ce("(x+4)(x+1)(x-2)(x-3)", [R(-4), R(-1), R(2), R(3)], 1, "<=") + R_`<br>整數 \(-4,-3,-2,-1,2,3\)，共 6 個。`},
  {id:"Q06-15", tag:"Q06", level:"難", cat:"拉分題", type:"num",
   stem:R_`邊長 12 公分的正方形紙板，四個角各剪去邊長 \(x\) 公分的小正方形，折成無蓋紙盒。已知 \(x=3\) 時容積恰為 108 立方公分。若容積至少 108 立方公分，則 \(x\) 的最大值為＿＿＿＿。`, ans:"3",
   reasons:[R_`忘了 \(0\lt x\lt 6\) 的限制`, R_`紙盒底邊寫成 \(12-x\)`, "把正負區間看反"], key:0,
   exp:R_`容積 \(x(12-2x)^2=4x^3-48x^2+144x\)，且 \(0\lt x\lt 6\)。<br>\(4x^3-48x^2+144x-108\geqq 0\Rightarrow x^3-12x^2+36x-27\geqq 0\)。<br>\(x=3\) 代入為 0，用 \(3\) 做綜合除法：` + synDiv([1, -12, 36, -27], 3) +
     R_`得 \((x-3)(x^2-9x+9)\geqq 0\)；\(x^2-9x+9=0\) 的根為 \(\dfrac{9\pm3\sqrt{5}}{2}\)（約 \(1.15\)、\(7.85\)）。<br>` +
     ce(R_`(x-3)(x^2-9x+9)`, [RS((9 - 3 * Math.sqrt(5)) / 2, R_`\dfrac{9-3\sqrt{5}}{2}`, "α"), R(3), RS((9 + 3 * Math.sqrt(5)) / 2, R_`\dfrac{9+3\sqrt{5}}{2}`, "β")], 1, ">=") +
     R_`<br>（圖中 \(\alpha=\dfrac{9-3\sqrt{5}}{2}\)、\(\beta=\dfrac{9+3\sqrt{5}}{2}\)。）配合 \(0\lt x\lt 6\)，得 \(\dfrac{9-3\sqrt{5}}{2}\leqq x\leqq 3\)，最大值為 3。`},
  {id:"Q06-V1", tag:"Q06", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["根有沒有算進去弄錯", "把正負區間看反", "數整數時漏數"], key:0,
   gen: G => {
     let r; do { r = [G.int(-5, 0), 0, 0, 0]; for (let i = 1; i < 4; i++) r[i] = r[i - 1] + G.int(1, 3); } while (r[3] > 7);
     r = G.shuffle(r); const rel = G.pick(["<", "<="]), f = ev(r, null, 1), list = [];
     for (let x = -60; x <= 60; x++) if (okRel(f(x), rel)) list.push(x);
     return {stem: R_`不等式 \(${facs(r)}${relT(rel)} 0\) 的整數解有＿＿＿＿個。`, ans: String(list.length),
       exp: ce(facs(r), r.map(v => R(v)), 1, rel) + R_`<br>整數解共 ${list.length} 個。`};
   }},
  {id:"Q06-V2", tag:"Q06", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["綜合除法算錯", "商式因式分解錯", "把正負區間看反"], key:0,
   gen: G => {
     let p, q, r; do { [p, q, r] = G.shuffle([-4, -3, -2, -1, 1, 2, 3, 4, 5]).slice(0, 3); } while (Math.abs(p * q * r) > 40);
     const f = fromRoots([p, q, r]), rel = G.pick([">", "<"]), s = [p, q, r].sort((a, b) => a - b), rest = fromRoots([q, r]);
     const form = rel === ">" ? R_`\(a\lt x\lt b\) 或 \(x\gt c\)` : R_`\(x\lt a\) 或 \(b\lt x\lt c\)`;
     return {stem: R_`已知 \(${fac(p).replace(/^\(|\)$/g, "")}\) 是 \(${poly(f)}\) 的因式。若不等式 \(${poly(f)}${relT(rel)} 0\) 的解為 ${form}，則 \(c-a=\)＿＿＿＿。`, ans: String(s[2] - s[0]),
       exp: R_`用 \(${p}\) 做綜合除法：` + synDiv(f, p) + R_`\(${poly(f)}=${fac(p)}(${poly(rest)})=${facs(s)}\)。<br>` + ce(facs(s), s.map(v => R(v)), 1, rel) + R_`<br>\(c-a=${s[2]}-${window.VARY.fPar(s[0])}=${s[2] - s[0]}\)。`};
   }},

  // ===== Q07 含重根與恆正因式的高次不等式 =====
  {id:"Q07-1", tag:"Q07", level:"易", cat:"基本分", type:"mc",
   stem:R_`不等式 \((x-1)^2(x+2)\gt 0\) 的解為何？`,
   opts:[R_`\(x\gt -2\)`, R_`\(-2\lt x\lt 1\) 或 \(x\gt 1\)`, R_`\(x\lt -2\)`, R_`\(x\gt 1\)`], ans:[1],
   reasons:[R_`忘了 \(x=1\) 時函數值為 0，不滿足 \(\gt 0\)`, "以為過了每個根都要變號", R_`把 \((x-1)^2\) 當成 \(x-1\)`], key:0,
   exp:ce("(x-1)^2(x+2)", [R(-2), R(1, 2)], 1, ">")},
  {id:"Q07-2", tag:"Q07", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \((x-3)^2(x+1)\leqq 0\) 的解為 \(x\leqq a\) 或 \(x=b\)，則 \(a+b=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`漏了 \(x=3\) 這個點`, R_`根的正負號弄反`, "以為過了每個根都要變號"], key:0,
   exp:ce("(x-3)^2(x+1)", [R(-1), R(3, 2)], 1, "<=") + R_`<br>\(a=-1\)、\(b=3\)，\(a+b=2\)。`},
  {id:"Q07-3", tag:"Q07", level:"易", cat:"基本分", type:"tf",
   stem:R_`因為 \(x^2+1\) 恆為正，所以不等式 \((x^2+1)(x-2)\lt 0\) 的解與 \(x-2\lt 0\) 的解相同。`, opts:TF, ans:[0],
   reasons:["以為恆正的因式不能剔除", R_`以為剔除後不等號要變向`, R_`以為 \(x^2+1\) 會等於 0`], key:0,
   exp:R_`兩邊同除正數 \(x^2+1\)，不等號不變，所以兩者的解都是 \(x\lt 2\)。故正確。`},
  {id:"Q07-4", tag:"Q07", level:"易", cat:"基本分", type:"mc",
   stem:R_`不等式 \((x^2+x+1)(x-3)(x+1)\geqq 0\) 的解為何？`,
   opts:[R_`\(-1\leqq x\leqq 3\)`, R_`\(x\leqq -1\) 或 \(x\geqq 3\)`, R_`\(x\geqq 3\)`, "全體實數"], ans:[1],
   reasons:[R_`以為 \(x^2+x+1\) 會變號，多算了根`, "把正負區間看反", R_`剔除恆正因式後只剩 \(x-3\)`], key:0,
   exp:POS("x^2+x+1") + R_`原不等式與 \((x+1)(x-3)\geqq 0\) 的解相同。<br>` + ce("(x+1)(x-3)", [R(-1), R(3)], 1, ">=")},
  {id:"Q07-5", tag:"Q07", level:"易", cat:"基本分", type:"num",
   stem:R_`不等式 \((x+2)^2(x-4)\lt 0\) 的整數解中，最大的是＿＿＿＿。`, ans:"3",
   reasons:[R_`\(\lt 0\) 不含 4，卻答 4`, "以為過了每個根都要變號", R_`以為 \(x\lt -2\) 才是解`], key:0,
   exp:ce("(x+2)^2(x-4)", [R(-2, 2), R(4)], 1, "<") + R_`<br>最大的整數解為 3。`},
  {id:"Q07-6", tag:"Q07", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \((x-1)^2(x-2)(x+3)\lt 0\) 的整數解有＿＿＿＿個。`, ans:"3",
   reasons:[R_`把 \(x=1\) 也算進去`, "以為過了每個根都要變號", "根的正負號弄反"], key:0,
   exp:ce("(x+3)(x-1)^2(x-2)", [R(-3), R(1, 2), R(2)], 1, "<") + R_`<br>整數 \(-2,-1,0\)，共 3 個（\(1\) 使函數值為 0，不合）。`},
  {id:"Q07-7", tag:"Q07", level:"中", cat:"必考題", type:"mc",
   stem:R_`不等式 \((x-2)^2(x^2-2x+3)\gt 0\) 的解為何？`,
   opts:["全體實數", R_`除 \(2\) 以外的所有實數`, R_`\(x\gt 2\)`, "無解"], ans:[1],
   reasons:[R_`忘了 \(x=2\) 時乘積為 0`, R_`把 \((x-2)^2\gt 0\) 當成 \(x-2\gt 0\)`, R_`以為 \(x^2-2x+3\) 會變號`], key:0,
   exp:POS("x^2-2x+3") + R_`原不等式與 \((x-2)^2\gt 0\) 的解相同，解為除 \(2\) 以外的所有實數。`},
  {id:"Q07-8", tag:"Q07", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \((x^2-4x+4)(x^2-x-2)\leqq 0\) 的整數解有＿＿＿＿個。`, ans:"4",
   reasons:[R_`把 \(x^2-4x+4\) 當成恆正的因式剔除，漏了 \(x=2\)`, R_`\(x^2-x-2\) 分解成 \((x+2)(x-1)\)`, R_`以為合併後的 \((x-2)^3\) 在 2 的兩側同號`], key:0,
   exp:R_`\(x^2-4x+4=(x-2)^2\)，\(x^2-x-2=(x+1)(x-2)\)，原式為 \((x+1)(x-2)^3\leqq 0\)。<br>` + ce("(x+1)(x-2)^3", [R(-1), R(2, 3)], 1, "<=") + R_`<br>整數 \(-1,0,1,2\)，共 4 個。`},
  {id:"Q07-9", tag:"Q07", level:"中", cat:"必考題", type:"multi",
   stem:R_`設 \(f(x)=(x+1)^2(x-3)(x^2+2)\)。下列哪些敘述正確？`,
   opts:[R_`\(f(x)\gt 0\) 的解為 \(x\gt 3\)`, R_`\(f(x)\geqq 0\) 的解為 \(x\geqq 3\)`, R_`\(f(x)\lt 0\) 的解為 \(x\lt 3\)`, R_`\(f(x)\leqq 0\) 的解為 \(x\leqq 3\)`, R_`因為 \(x^2+2\) 恆為正，可以剔除`], ans:[0, 3, 4],
   reasons:[R_`\(f(x)\geqq 0\) 漏了 \(x=-1\)`, R_`\(f(x)\lt 0\) 忘了扣掉 \(x=-1\)`, R_`以為 \(x^2+2\) 不能剔除`], key:0,
   exp:R_`\(x^2+2\gt 0\) 恆成立，可以剔除，(5) 對；只看 \((x+1)^2(x-3)\)：` + I.chart([R(-1, 2), R(3)], 1) +
     R_`(1) \(\gt 0\)：\(x\gt 3\)，對。(2) \(\geqq 0\)：\(x=-1\) 或 \(x\geqq 3\)，錯。<br>(3) \(\lt 0\)：\(x\lt -1\) 或 \(-1\lt x\lt 3\)，錯。(4) \(\leqq 0\)：\(x\leqq 3\)，對。故選 (1)(4)(5)。`},
  {id:"Q07-10", tag:"Q07", level:"中", cat:"必考題", type:"num",
   stem:R_`不等式 \((x^2+3)(x-1)(x-5)^2\leqq 0\) 的整數解中，最大的是＿＿＿＿。`, ans:"5",
   reasons:[R_`漏了 \(x=5\) 這個點，答 1`, R_`以為 \((x-5)^2\) 在 5 的兩側變號`, R_`以為 \(x^2+3\) 會使某些 \(x\) 為負`], key:0,
   exp:POS("x^2+3").replace("且判別式小於 0，", "且 \\(x^2+3\\geqq 3\\)，") + R_`原不等式與 \((x-1)(x-5)^2\leqq 0\) 的解相同。<br>` + ce("(x-1)(x-5)^2", [R(1), R(5, 2)], 1, "<=") + R_`<br>最大的整數解為 5。`},
  {id:"Q07-11", tag:"Q07", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`不等式 \((x-2)^2(x-5)\geqq 0\) 的解為 \(x\geqq 5\)。`, opts:TF, ans:[1],
   reasons:[R_`漏了 \(x=2\) 時函數值為 0`, R_`把 \((x-2)^2\) 直接剔除`, "以為重根不用考慮"], key:0,
   exp:ce("(x-2)^2(x-5)", [R(2, 2), R(5)], 1, ">=") + R_`漏了 \(x=2\)。故錯誤。`},
  {id:"Q07-12", tag:"Q07", level:"中", cat:"陷阱題", type:"num",
   stem:R_`不等式 \((x+1)^2(x-3)\lt 0\) 的整數解中，介於 \(-5\) 與 \(5\) 之間的有＿＿＿＿個。`, ans:"6",
   reasons:[R_`把 \(x=-1\) 也算進去`, "以為過了每個根都要變號", R_`把 \(x=3\) 也算進去`], key:0,
   exp:ce("(x+1)^2(x-3)", [R(-1, 2), R(3)], 1, "<") + R_`<br>介於 \(-5\) 與 \(5\) 之間：\(-4,-3,-2,0,1,2\)，共 6 個。`},
  {id:"Q07-13", tag:"Q07", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`不等式 \((x^2+2x+5)(x-1)\lt 0\) 的解為何？`,
   opts:[R_`\(x\gt 1\)`, R_`\(x\lt 1\)`, R_`\(-1\lt x\lt 1\)`, "全體實數"], ans:[1],
   reasons:[R_`以為 \(x^2+2x+5\) 會變號，硬要分解`, "剔除恆正因式後不等號變向", R_`把 \(x^2+2x+5\) 的對稱軸 \(x=-1\) 當成根`], key:0,
   exp:POS("x^2+2x+5") + R_`原不等式與 \(x-1\lt 0\) 的解相同，即 \(x\lt 1\)。`},
  {id:"Q07-14", tag:"Q07", level:"難", cat:"拉分題", type:"num",
   stem:R_`不等式 \((x-1)^2(x+2)^3(x-4)\geqq 0\) 不成立的整數 \(x\) 有＿＿＿＿個。`, ans:"4",
   reasons:[R_`以為 \((x+2)^3\) 在 \(-2\) 兩側同號`, R_`把 \(x=1\) 也算成不成立`, "以為過了每個根都要變號"], key:0,
   exp:ce("(x+2)^3(x-1)^2(x-4)", [R(-2, 3), R(1, 2), R(4)], 1, ">=").replace("（偶數次方的因式不變號）", "（\\((x-1)^2\\) 是偶數次）").replace("其餘每過一個交點就變號", "在 \\(-2\\) 兩側變號（\\((x+2)^3\\) 是奇數次）") +
     R_`<br>不成立（函數值為負）的是 \(-2\lt x\lt 1\) 或 \(1\lt x\lt 4\)，整數 \(-1,0,2,3\)，共 4 個。`},
  {id:"Q07-15", tag:"Q07", level:"難", cat:"拉分題", type:"num",
   stem:R_`已知 \(x-1\) 是 \(x^3-3x+2\) 的因式。若不等式 \(x^3-3x+2\leqq 0\) 的解為 \(x\leqq a\) 或 \(x=b\)，則 \(a+b=\)＿＿＿＿。`, ans:"-1",
   reasons:["缺項沒有補 0，綜合除法算錯", R_`漏了 \(x=1\) 這個點`, R_`商式 \(x^2+x-2\) 分解錯誤`], key:0,
   exp:R_`缺 \(x^2\) 項補 0，用 \(1\) 做綜合除法：` + synDiv([1, 0, -3, 2], 1) + R_`\(x^3-3x+2=(x-1)(x^2+x-2)=(x-1)^2(x+2)\)。<br>` +
     ce("(x+2)(x-1)^2", [R(-2), R(1, 2)], 1, "<=") + R_`<br>\(a=-2\)、\(b=1\)，\(a+b=-1\)。`},
  {id:"Q07-V1", tag:"Q07", level:"易", cat:"基本分", type:"mc", vary:true,
   reasons:["以為過了重根也會變號", "等號：根有沒有算進去弄錯", "把正負區間看反"], key:0,
   gen: G => {
     let p, q; do { p = G.int(-4, 4); q = G.int(-4, 4); } while (p === q);
     const rel = G.pick([">", ">=", "<", "<="]), lead = 1, roots = [R(p, 2), R(q)];
     const right = solve(roots, lead, rel).text;
     const cands = [solve([R(p), R(q)], 1, rel).text, solve(roots, lead, ({">": "<", ">=": "<=", "<": ">", "<=": ">="})[rel]).text,
       solve(roots, lead, rel.length === 2 ? rel[0] : rel + "=").text, solve([R(p), R(q)], 1, ({">": "<=", ">=": "<", "<": ">=", "<=": ">"})[rel]).text, solve([R(q)], 1, rel).text, "全體實數", "無解"];
     const opts = [right]; for (const c of cands) if (opts.length < 4 && !opts.includes(c)) opts.push(c);
     const sh = G.shuffle([0, 1, 2, 3]), o2 = sh.map(i => opts[i]);
     return {stem: R_`不等式 \(${p < q ? facs([p, q], [2, 1]) : facs([q, p], [1, 2])}${relT(rel)} 0\) 的解為何？`, opts: o2, ans: [o2.indexOf(right)],
       exp: ce(p < q ? facs([p, q], [2, 1]) : facs([q, p], [1, 2]), roots, lead, rel)};
   }},
  {id:"Q07-V2", tag:"Q07", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["以為恆正的二次式會變號", "以為過了重根也會變號", "等號：根有沒有算進去弄錯"], key:0,
   gen: G => {
     let p, q; do { p = G.int(-4, 4); q = G.int(-4, 4); } while (p === q);
     const b = G.pick([0, 2, -2, 4, -4]), c = b * b / 4 + G.int(1, 4), rel = G.pick([">", ">=", "<", "<="]);
     const f = x => (x - p) ** 2 * (x - q), list = []; for (let x = -60; x <= 60; x++) if (okRel(f(x), rel)) list.push(x);
     const big = rel[0] === "<", ans = big ? Math.max(...list) : Math.min(...list), qd = poly([1, b, c]);
     return {stem: R_`不等式 \(${facs([p], [2])}${fac(q)}(${qd})${relT(rel)} 0\) 的整數解中，${big ? "最大" : "最小"}的是＿＿＿＿。`, ans: String(ans),
       exp: POS(qd).replace("判別式小於 0", b === 0 ? R_`\(${qd}\geqq ${c}\)` : "判別式小於 0") + R_`原不等式與 \(${facs([p], [2])}${fac(q)}${relT(rel)} 0\) 的解相同。<br>` +
         ce(facs([p], [2]) + fac(q), [R(p, 2), R(q)], 1, rel) + `<br>${big ? "最大" : "最小"}的整數解為 ${ans}。`};
   }},

  // ===== Q08 由解反推係數與應用 =====
  {id:"Q08-1", tag:"Q08", level:"易", cat:"基本分", type:"num",
   stem:R_`若不等式 \(x^2+ax+b\lt 0\) 的解為 \(-2\lt x\lt 3\)，則 \(a+b=\)＿＿＿＿。`, ans:"-7",
   reasons:[R_`寫成 \((x-2)(x+3)\)，根的正負號弄反`, R_`展開 \((x+2)(x-3)\) 時一次項算錯`, R_`\(a\)、\(b\) 對應錯`], key:0,
   exp:R_`解為 \(-2\lt x\lt 3\)，所以 \(x^2+ax+b=(x+2)(x-3)=x^2-x-6\)。<br>\(a=-1\)、\(b=-6\)，\(a+b=-7\)。`},
  {id:"Q08-2", tag:"Q08", level:"易", cat:"基本分", type:"num",
   stem:R_`若不等式 \(x^2+ax+b\geqq 0\) 的解為 \(x\leqq 1\) 或 \(x\geqq 4\)，則 \(b=\)＿＿＿＿。`, ans:"4",
   reasons:[R_`把 \(a\) 當成 \(b\)`, R_`寫成 \((x+1)(x+4)\)，答案一樣卻是碰巧`, "展開時常數項算錯"], key:0,
   exp:R_`\(x^2+ax+b=(x-1)(x-4)=x^2-5x+4\)，所以 \(b=4\)。`},
  {id:"Q08-3", tag:"Q08", level:"易", cat:"基本分", type:"mc",
   stem:R_`下列哪個不等式的解為 \(2\lt x\lt 5\)？`,
   opts:[R_`\((x-2)(x-5)\gt 0\)`, R_`\((x-2)(x-5)\lt 0\)`, R_`\((x+2)(x+5)\lt 0\)`, R_`\((x-2)(x-5)\leqq 0\)`], ans:[1],
   reasons:[R_`把 \(\lt 0\)、\(\gt 0\) 對應的範圍記反`, "根與因式的正負號弄反", R_`沒注意 \(2\lt x\lt 5\) 不含端點`], key:0,
   exp:R_`\((x-2)(x-5)\) 的圖形開口向上，兩根之間函數值為負，所以 \((x-2)(x-5)\lt 0\) 的解為 \(2\lt x\lt 5\)。`},
  {id:"Q08-4", tag:"Q08", level:"易", cat:"基本分", type:"tf",
   stem:R_`若二次不等式 \(ax^2+bx+c\gt 0\) 的解為 \(1\lt x\lt 2\)，則 \(a\lt 0\)。`, opts:TF, ans:[0],
   reasons:[R_`以為解在兩根之間，\(a\) 就要是正的`, R_`以為 \(a\) 的正負無法判斷`, "把開口方向與解的範圍對應弄反"], key:0,
   exp:R_`函數值為正的部分只在兩根之間，表示拋物線開口向下，所以 \(a\lt 0\)。故正確。`},
  {id:"Q08-5", tag:"Q08", level:"易", cat:"基本分", type:"num",
   stem:R_`若不等式 \(x^2+ax+b\leqq 0\) 的解只有 \(x=3\)，則 \(a+b=\)＿＿＿＿。`, ans:"3",
   reasons:[R_`寫成 \((x+3)^2\)`, R_`以為是 \((x-3)(x+3)\)`, R_`展開 \((x-3)^2\) 時一次項寫成 \(-3x\)`], key:0,
   exp:R_`解只有一個點，表示 \(x^2+ax+b=(x-3)^2=x^2-6x+9\)。\(a=-6\)、\(b=9\)，\(a+b=3\)。`},
  {id:"Q08-6", tag:"Q08", level:"中", cat:"必考題", type:"num",
   stem:R_`若不等式 \(ax^2+bx+4\gt 0\) 的解為 \(-1\lt x\lt 2\)，則 \(a+b=\)＿＿＿＿。`, ans:"0",
   reasons:[R_`以為 \(a=1\)，直接寫成 \((x+1)(x-2)\)`, R_`沒注意 \(a\lt 0\)`, "比較常數項時正負號弄錯"], key:0,
   exp:R_`解在兩根之間且為 \(\gt 0\)，所以 \(a\lt 0\)，設 \(ax^2+bx+4=a(x+1)(x-2)=ax^2-ax-2a\)。<br>比較常數項：\(-2a=4\Rightarrow a=-2\)，\(b=-a=2\)。\(a+b=0\)。`},
  {id:"Q08-7", tag:"Q08", level:"中", cat:"必考題", type:"num",
   stem:R_`已知三次不等式 \(ax^3+bx^2+cx-6\geqq 0\) 的解為 \(x\leqq -1\) 或 \(2\leqq x\leqq 3\)，則 \(a+b+c=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`沒有判斷 \(a\lt 0\)，令 \(a=1\)`, R_`比較常數項時 \((-1)(-2)(-3)\) 的正負號算錯`, "展開時計算錯誤"], key:0,
   exp:R_`依題意，函數 \(y=ax^3+bx^2+cx-6\) 的正負區間示意圖為：` + I.chart([R(-1), R(2), R(3)], -1) +
     R_`\(x=-1,2,3\) 的函數值為 0，且最右段為負，所以 \(y=a(x+1)(x-2)(x-3)\)，\(a\lt 0\)。<br>比較常數項：\(a\times1\times(-2)\times(-3)=6a=-6\Rightarrow a=-1\)。<br>\(y=-(x+1)(x-2)(x-3)=-x^3+4x^2-x-6\)，\(a+b+c=-1+4-1=2\)。`},
  {id:"Q08-8", tag:"Q08", level:"中", cat:"必考題", type:"num",
   stem:R_`若不等式 \(x^2+ax+b\lt 0\) 的解為 \(1\lt x\lt 4\)，且不等式 \(bx^2+ax+1\gt 0\) 的解為 \(x\lt c\) 或 \(x\gt d\)，則 \(c+d=\)＿＿＿＿。`, ans:"5/4",
   reasons:[R_`把 \(a\)、\(b\) 代反`, R_`\(4x^2-5x+1\) 分解錯誤`, R_`以為 \(c\)、\(d\) 就是 1 和 4`], key:0,
   exp:R_`\(x^2+ax+b=(x-1)(x-4)=x^2-5x+4\)，\(a=-5\)、\(b=4\)。<br>\(4x^2-5x+1\gt 0\Rightarrow (4x-1)(x-1)\gt 0\)。` + ce("(4x-1)(x-1)", [RF(1, 4), R(1)], 1, ">") + R_`<br>\(c+d=\dfrac{1}{4}+1=\dfrac{5}{4}\)。`},
  {id:"Q08-9", tag:"Q08", level:"中", cat:"必考題", type:"mc",
   stem:R_`將一顆球鉛直上拋，\(t\) 秒後的高度為 \(h=20t-5t^2\) 公尺。球的高度至少 15 公尺的時間範圍為何？`,
   opts:[R_`\(1\leqq t\leqq 3\)`, R_`\(t\leqq 1\) 或 \(t\geqq 3\)`, R_`\(0\leqq t\leqq 4\)`, R_`\(1\lt t\lt 3\)`], ans:[0],
   reasons:[R_`同除 \(-5\) 後忘了變號`, R_`「至少」要包含等號，卻寫成 \(\lt\)`, "把落地時間當成答案"], key:0,
   exp:R_`\(20t-5t^2\geqq 15\)，同除 \(-5\)（不等號變向）：\(t^2-4t+3\leqq 0\)，即 \((t-1)(t-3)\leqq 0\)，得 \(1\leqq t\leqq 3\)。`},
  {id:"Q08-10", tag:"Q08", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(f(x)\) 是首項係數為 1 的三次多項式，且不等式 \(f(x)\gt 0\) 的解為 \(-2\lt x\lt 1\) 或 \(x\gt 3\)。則 \(f(0)=\)＿＿＿＿。`, ans:"6",
   reasons:["因式的正負號弄反", "以為首項係數要是負的", R_`\(f(0)\) 代入計算時正負號算錯`], key:0,
   exp:R_`\(f(x)=0\) 的根為 \(-2,1,3\)，首項係數為 1，所以 \(f(x)=(x+2)(x-1)(x-3)\)。<br>\(f(0)=2\times(-1)\times(-3)=6\)。`},
  {id:"Q08-11", tag:"Q08", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若不等式 \(ax^2+bx+1\lt 0\) 的解為 \(x\lt -1\) 或 \(x\gt \dfrac{1}{2}\)，則 \(a+b=\)＿＿＿＿。`, ans:"-3",
   reasons:[R_`沒注意 \(a\lt 0\)，直接令 \(a=1\)`, R_`寫成 \((x-1)\left(x+\dfrac{1}{2}\right)\)，根的正負號弄反`, "比較常數項算錯"], key:0,
   exp:R_`\(\lt 0\) 的解在兩根外側，表示開口向下，\(a\lt 0\)。<br>設 \(ax^2+bx+1=a(x+1)\left(x-\dfrac{1}{2}\right)=ax^2+\dfrac{a}{2}x-\dfrac{a}{2}\)。<br>比較常數項：\(-\dfrac{a}{2}=1\Rightarrow a=-2\)，\(b=\dfrac{a}{2}=-1\)。\(a+b=-3\)。`},
  {id:"Q08-12", tag:"Q08", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`若不等式 \(x^2+ax+b\lt 0\) 的解為 \(-3\lt x\lt 2\)，則 \(x^2+ax+b\geqq 0\) 的解為 \(x\lt -3\) 或 \(x\gt 2\)。`, opts:TF, ans:[1],
   reasons:[R_`忘了 \(\geqq\) 要包含兩根`, R_`以為「相反的不等式」就是把範圍外側寫出來`, "沒注意等號"], key:0,
   exp:R_`\(x^2+ax+b=(x+3)(x-2)\)，\(\geqq 0\) 的解為 \(x\leqq -3\) 或 \(x\geqq 2\)，要包含兩根。故錯誤。`},
  {id:"Q08-13", tag:"Q08", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若二次不等式 \(ax^2+5x+b\gt 0\) 的解為 \(\dfrac{1}{3}\lt x\lt \dfrac{1}{2}\)，則 \(a+b=\)＿＿＿＿。`, ans:"-7",
   reasons:[R_`以為 \(a=1\)`, R_`沒注意 \(a\lt 0\)`, "分數的展開計算錯誤"], key:0,
   exp:R_`解在兩根之間且為 \(\gt 0\)，所以 \(a\lt 0\)。設 \(ax^2+5x+b=a\left(x-\dfrac{1}{3}\right)\left(x-\dfrac{1}{2}\right)=ax^2-\dfrac{5a}{6}x+\dfrac{a}{6}\)。<br>比較一次項：\(-\dfrac{5a}{6}=5\Rightarrow a=-6\)；\(b=\dfrac{a}{6}=-1\)。\(a+b=-7\)。`},
  {id:"Q08-14", tag:"Q08", level:"難", cat:"拉分題", type:"num",
   stem:R_`已知 \(f(x)\) 是首項係數為 1 的三次多項式，且不等式 \(f(x)\lt 0\) 的解為 \(x\lt -1\) 或 \(0\lt x\lt 2\)。不等式 \(f(x)+2x\lt 0\) 的整數解中，最大的是＿＿＿＿。`, ans:"-1",
   reasons:[R_`沒有注意 \(x^2(x-1)\lt 0\) 要扣掉 \(x=0\)，答 0`, R_`以為 \(f(x)+2x\lt 0\) 的解和 \(f(x)\lt 0\) 一樣`, R_`\(f(x)\) 的因式寫錯`], key:0,
   exp:R_`由解知 \(f(x)=x(x+1)(x-2)=x^3-x^2-2x\)。<br>\(f(x)+2x=x^3-x^2=x^2(x-1)\lt 0\)。` + ce("x^2(x-1)", [R(0, 2), R(1)], 1, "<") + R_`<br>最大的整數解為 \(-1\)。`},
  {id:"Q08-15", tag:"Q08", level:"難", cat:"拉分題", type:"num",
   stem:R_`某商品每件成本 20 元。若售價為 \(x\) 元，每天可賣出 \((100-x)\) 件。若每天利潤至少 1200 元，售價的範圍為 \(a\leqq x\leqq b\)，則 \(a+b=\)＿＿＿＿。`, ans:"120",
   reasons:[R_`利潤寫成 \(x(100-x)\)，忘了扣成本`, R_`移項同乘 \(-1\) 後忘了變號`, "因式分解錯誤"], key:0,
   exp:R_`利潤 \((x-20)(100-x)\geqq 1200\Rightarrow -x^2+120x-2000\geqq 1200\Rightarrow x^2-120x+3200\leqq 0\)，<br>即 \((x-40)(x-80)\leqq 0\)，\(40\leqq x\leqq 80\)。\(a+b=120\)。`},
  {id:"Q08-V1", tag:"Q08", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["根與因式的正負號弄反", "展開時一次項或常數項算錯", R_`\(a\)、\(b\) 對應錯`], key:0,
   gen: G => {
     const p = G.int(-6, 3), q = p + G.int(1, 6), rel = G.pick(["<", "<=", ">", ">="]), a = -(p + q), b = p * q;
     const sol = solve([R(p), R(q)], 1, rel).text;
     return {stem: R_`若不等式 \(x^2+ax+b${relT(rel)} 0\) 的解為 ${sol}，則 \(a+b=\)＿＿＿＿。`, ans: String(a + b),
       exp: R_`由解知 \(x^2+ax+b=${facs([p, q])}=${poly([1, a, b])}\)。<br>\(a=${a}\)、\(b=${b}\)，\(a+b=${a + b}\)。`};
   }},
  {id:"Q08-V2", tag:"Q08", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["因式的正負號弄反", "以為首項係數是負的", "代入計算時正負號算錯"], key:0,
   gen: G => {
     let r; do { r = G.shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4]).slice(0, 3).sort((a, b) => a - b); } while (false);
     const rel = G.pick([">", "<"]), k = G.pick([-1, 0, 1, 2].filter(x => !r.includes(x)).concat([5])), v = (k - r[0]) * (k - r[1]) * (k - r[2]);
     const sol = solve(r.map(x => R(x)), 1, rel).text;
     return {stem: R_`已知 \(f(x)\) 是首項係數為 1 的三次多項式，且不等式 \(f(x)${relT(rel)} 0\) 的解為 ${sol}。則 \(f(${k})=\)＿＿＿＿。`, ans: String(v),
       exp: R_`\(f(x)=0\) 的根為 \(${r.join(",")}\)，首項係數為 1，所以 \(f(x)=${facs(r)}\)。<br>\(f(${k})=${r.map(x => window.VARY.fPar(k - x)).join("\\times")}=${v}\)。`};
   }}
];
})();
window.BANK11 = [].concat(window.ADD_Q1, window.ADD_Q2);
