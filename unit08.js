/* 第三次段考 單元08 多項式的除法原理（P01–P10）。直式工具 SYNDIV、POLYTEX、SYNANS 也在這裡，單元10 會用到。 */
/* 第三次段考 單元 08 多項式的除法原理：P01–P05 */
(function () {
const R_ = String.raw;
/* 多項式 LaTeX：cs 由高次到低次，例如 [2,0,-1,5] → 2x^3-x+5 */
function poly(cs, v = "x") {
  const V = window.VARY, n = cs.length - 1; let s = "";
  cs.forEach((c, i) => { const d = n - i; s += V.term(c, d === 0 ? "" : d === 1 ? v : `${v}^{${d}}`, !s); });
  return s || "0";
}
/* 綜合除法填表題的正確答案：cs 係數、A 用來乘的數（分數物件）、layers 做幾層（連續綜合除法）、k 除式的一次項係數、miss 缺項位置
   格子代號：z{i} 第一列缺項；p{層}_{i} 乘積列；r{層}_{i} 結果列；q{i} 商式除以 k 之後的係數 */
window.SYNANS = function (cs, A, layers, k, miss) {
  const V = window.VARY, ans = {}, rows = []; let cur = cs.map(c => V.F(c));
  (miss || []).forEach(i => { ans["z" + i] = "0"; });
  for (let L = 1; L <= layers; L++) {
    const prod = [null], res = [cur[0]];
    for (let i = 1; i < cur.length; i++) { prod.push(V.mul(A, res[i - 1])); res.push(V.add(cur[i], prod[i])); }
    res.forEach((x, i) => { ans[`r${L}_${i}`] = V.fAns(x); if (i) ans[`p${L}_${i}`] = V.fAns(prod[i]); });
    rows.push({prod, res}); cur = res.slice(0, res.length - 1);
    if (layers > 1 && k && k !== 1) { cur = cur.map(x => V.div(x, V.F(k))); cur.forEach((x, i) => { ans[`q${L}_${i}`] = V.fAns(x); }); }
  }
  const quot = rows[0].res.slice(0, cs.length - 1).map(x => V.div(x, V.F(k || 1)));
  if (k && k !== 1 && layers === 1) quot.forEach((x, i) => { ans["q" + i] = V.fAns(x); });
  return {ans, rows, quot};
};
window.POLYTEX = poly;
/* 長除法的「)」形符號：左邊那根微微往右彎，上面接橫線 */
const BRK = `<svg viewBox="0 0 10 100" preserveAspectRatio="none" style="position:absolute;left:0;top:-1px;width:10px;height:calc(100% + 1px);overflow:visible" aria-hidden="true"><path d="M1.5 0 Q 9 50 1.5 100" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
/* 長除法直式（HTML 表格，每一次方一欄，對齊同次項；線用框線畫） */
function longDiv(f, g) {
  /* 依課本：商式寫在被除式「對應那一步」的上方（第一項對齊被除式首項），每一步只拉下需要的項 */
  const V = window.VARY, n = f.length - 1, m = g.length - 1, F = V.F;
  const pw = d => d === 0 ? "" : d === 1 ? "x" : `x^{${d}}`;
  const TD = "padding:1px 5px;text-align:right;white-space:nowrap;";
  const cell = (c, d, first) => { const t = V.term(c, pw(d), first); return "\\(" + (first ? t : "{}" + t) + "\\)"; };
  const row = (coef, hi, lo, kind) => {   // kind：u 底線、o 頂線（被除式）
    let first = true, out = "";
    for (let d = n; d >= 0; d--) {
      let t = ""; const inR = d <= hi && d >= lo;
      if (inR && coef[d] && coef[d].n !== 0) { t = cell(coef[d], d, first); first = false; }
      let st = TD;
      if (kind === "u" && inR) st += "border-bottom:1.5px solid currentColor;";
      if (kind === "o") st += "border-top:1.5px solid currentColor;" + (d === n ? "position:relative;padding-left:14px;" : "");
      out += `<td style="${st}">${kind === "o" && d === n ? BRK : ""}${t}</td>`;
    }
    return out;
  };
  const r = {}; for (let d = 0; d <= n; d++) r[d] = F(f[n - d]);
  const fc = {}; for (let d = 0; d <= n; d++) fc[d] = F(f[n - d]);
  const q = {}, lines = [], lead = F(g[0]);
  let top = n; while (top >= m && r[top].n === 0) top--;
  while (top >= m) {
    const c = V.div(r[top], lead); q[top] = c;
    const prod = {}; for (let j = 0; j <= m; j++) prod[top - j] = V.mul(c, F(g[j]));
    lines.push(row(prod, top, top - m, "u"));
    for (let j = 0; j <= m; j++) r[top - j] = V.sub(r[top - j], prod[top - j]);
    let nt = top - 1; while (nt >= m && r[nt].n === 0) nt--;
    if (nt >= m) lines.push(row(r, nt, nt - m));
    else { let any = false; for (let d = m - 1; d >= 0; d--) if (r[d].n !== 0) any = true;
      lines.push(any ? row(r, m - 1, 0) : row({}, -1, -1).replace(/<\/td>$/, "\\(0\\)</td>")); }
    top = nt;
  }
  const td0 = `<td style="${TD}"></td>`;
  let qr = "", qf = true;
  for (let d = n; d >= 0; d--) { let t = ""; if (q[d] && q[d].n !== 0) { t = cell(q[d], d - m, qf); qf = false; } qr += `<td style="${TD}">${t}</td>`; }
  return `<table style="border-collapse:collapse;margin:6px 0;line-height:1.5"><tr>${td0}${qr}</tr>` +
    `<tr><td style="${TD}">\\(${poly(g)}\\)</td>${row(fc, n, 0, "o")}</tr>` + lines.map(l => `<tr>${td0}${l}</tr>`).join("") + `</table>`;
}
window.LONGDIV = longDiv;
/* 綜合除法直式（依課本）：
   單次：第一列係數｜除數；第二列「+)」乘積；畫線；第三列結果，餘式左邊一條直線。
   連續（times＞1）：每一層的結果列就是下一層的第一列，直線一層一層往左縮，右邊標出各係數。 */
function synDiv(cs, a, times = 1, labels, k = 1) {
  const V = window.VARY, F = V.F, A = typeof a === "number" ? F(a) : a, N = cs.length, chain = times > 1, K = k || 1, showLab = !chain || K !== 1;
  const TD = "padding:1px 6px;text-align:right;white-space:nowrap;", LN = "1.5px solid currentColor";
  const num = (x, signed) => { const t = V.fTex(x).replace("dfrac", "tfrac"); return `\\(${signed && x.n >= 0 ? "+" : ""}${t}\\)`; };
  const grid = [];   // 每列：{lab, cells:[{t, st}] × N, d: 除數欄內容, dst}
  const mk = () => ({lab: "", cells: Array.from({length: N}, () => ({t: "", st: ""})), d: "", dst: ""});
  let cur = cs.map(c => typeof c === "number" ? F(c) : c);
  let top = mk(); cur.forEach((c, i) => top.cells[i].t = num(c, i > 0)); top.cells[N - 1].st += `border-right:${LN};`; top.d = num(A, false); grid.push(top);
  const nb = chain ? Math.min(times, N - 1) : 1;
  for (let t = 0; t < nb; t++) {
    const w = N - t, out = [], prod = mk();
    if (!chain) prod.lab = "\\(+)\\)";
    cur.forEach((c, i) => { if (i === 0) out.push(c); else { const m = V.mul(A, out[i - 1]); prod.cells[i].t = num(m, true); out.push(V.add(c, m)); } });
    prod.cells[w - 1].st += `border-right:${LN};`;
    grid.push(prod);
    const res = mk();
    out.forEach((c, i) => { res.cells[i].t = num(c, i > 0); res.cells[i].st += `border-top:${LN};`; });
    res.cells[w - 1].st += `border-left:${LN};`;
    if (labels && labels[t]) { if (w === N) res.d = `\\(\\leftarrow ${labels[t]}\\)`; else res.cells[w].t = `\\(\\leftarrow ${labels[t]}\\)`; }
    if (!chain) res.d = res.d || "";
    grid.push(res);
    cur = out.slice(0, -1);
    if (chain && K !== 1) {   // 每一層做完：商式係數除以 K，再拿去做下一層
      const qr = mk(); qr.lab = `\\(\\div ${K}\\)`; cur = cur.map(x => V.div(x, F(K)));
      cur.forEach((x, i) => qr.cells[i].t = num(x, i > 0)); if (cur.length > 1) qr.cells[cur.length - 1].st += `border-right:${LN};`;
      if (t === nb - 1 && labels && labels[nb]) qr.cells[1].t = `\\(\\leftarrow ${labels[nb]}\\)`;
      grid.push(qr);
    }
  }
  if (chain && K === 1) { const last = mk(); last.cells[0].t = num(cur[0], false); if (labels && labels[nb]) last.cells[1].t = `\\(\\leftarrow ${labels[nb]}\\)`; grid.push(last); }
  const body = grid.map(g => (!showLab ? "" : `<td style="${TD}">${g.lab}</td>`) + g.cells.map(c => `<td style="${TD}${c.st}">${c.t}</td>`).join("") + `<td style="${TD}text-align:left;${g.dst}">${g.d}</td>`).map(r => `<tr>${r}</tr>`).join("");
  return `<table style="border-collapse:collapse;margin:6px 0;line-height:1.6">${body}</table>`;
}
window.SYNDIV = synDiv;
/* 帶文字係數的長除法直式：qc／rows 的 cells 依「次方」放，u＝[高,低] 畫底線 */
function divTable(n, gTex, qc, fc, rows) {
  const TD = "padding:1px 5px;text-align:right;white-space:nowrap;";
  const line = (cells, kind, u) => { let h = ""; for (let d = n; d >= 0; d--) { let st = TD; if (kind === "o") st += "border-top:1.5px solid currentColor;" + (d === n ? "position:relative;padding-left:14px;" : ""); if (u && d <= u[0] && d >= u[1]) st += "border-bottom:1.5px solid currentColor;"; h += `<td style="${st}">${kind === "o" && d === n ? BRK : ""}${cells[d] ? `\\(${cells[d]}\\)` : ""}</td>`; } return h; };
  const td0 = `<td style="${TD}"></td>`;
  return `<table style="border-collapse:collapse;margin:6px 0;line-height:1.5"><tr>${td0}${line(qc)}</tr><tr><td style="${TD}">\\(${gTex}\\)</td>${line(fc, "o")}</tr>` + rows.map(r => `<tr>${td0}${line(r.c, "", r.u)}</tr>`).join("") + `</table>`;
}
const TF = ["○ 正確", "✕ 錯誤"];
const VF = (n, d) => window.VARY.F(n, d);
window.ADD_P1 = [
  // ===== P01 多項式的名詞 =====
  {id:"P01-1", tag:"P01", level:"易", cat:"基本分", type:"num",
   stem:R_`將多項式 \(f(x)=2x^3-5x^4+x-7\) 依降冪排列後，其首項係數為＿＿＿＿。`, ans:"-5",
   reasons:["沒有先依降冪排列，直接拿寫在最前面的項，答成 2", "漏了負號，答成 5", "把次數 4 當成首項係數"], key:0,
   exp:R_`依降冪排列：\(f(x)=-5x^4+2x^3+x-7\)。<br>首項是次數最高的項 \(-5x^4\)，所以首項係數為 \(-5\)。`},
  {id:"P01-2", tag:"P01", level:"易", cat:"基本分", type:"mc",
   stem:R_`下列哪一個是 \(x\) 的多項式？`,
   opts:[R_`\(x^2+\dfrac{1}{x}\)`, R_`\(\sqrt{x}+1\)`, R_`\(\dfrac{1}{2}x^3-\sqrt{2}\,x\)`, R_`\(2^x+1\)`], ans:[2],
   reasons:[R_`看到係數有 \(\sqrt{2}\) 或分數就以為不是多項式`, R_`沒注意 \(\dfrac{1}{x}=x^{-1}\) 的次方是負數`, R_`沒注意 \(\sqrt{x}=x^{\frac{1}{2}}\) 的次方不是整數`], key:0,
   exp:R_`多項式每一項都要是「實數 \(\times x^{n}\)」，\(n\) 是正整數或 0；係數可以是分數或根號。<br>(1) \(\dfrac{1}{x}=x^{-1}\)，次方是負數，不是。<br>(2) \(\sqrt{x}=x^{\frac{1}{2}}\)，次方不是整數，不是。<br>(3) 係數 \(\dfrac{1}{2}\)、\(-\sqrt{2}\) 都是實數，次方 3、1 都是正整數，是多項式。<br>(4) \(2^x\) 的 \(x\) 在指數上，不是。`},
  {id:"P01-3", tag:"P01", level:"易", cat:"基本分", type:"num",
   stem:R_`多項式 \(f(x)=(x^2+1)(3x^3-2x+5)\) 的次數為＿＿＿＿。`, ans:"5",
   reasons:["把兩個多項式的次數相乘，算成 6", "只看其中一個因式的次數", "以為要先全部展開才能判斷，展開時漏項"], key:0,
   exp:R_`兩個多項式相乘，次數相加：首項 \(x^2\cdot3x^3=3x^5\)。<br>所以次數為 \(2+3=5\)。`},
  {id:"P01-4", tag:"P01", level:"易", cat:"基本分", type:"num",
   stem:R_`多項式 \(f(x)=4x^3-x^2+6\) 中，\(x\) 項的係數為＿＿＿＿。`, ans:"0",
   reasons:[R_`以為沒寫出來的項就「沒有係數」，答不出來`, R_`把 \(x^2\) 項的係數 \(-1\) 當成 \(x\) 項的係數`, R_`把常數項 6 當成 \(x\) 項係數`], key:0,
   exp:R_`\(f(x)=4x^3-x^2+0\cdot x+6\)，係數為 0 的項可以省略不寫。<br>所以 \(x\) 項的係數為 \(0\)。`},
  {id:"P01-5", tag:"P01", level:"易", cat:"基本分", type:"tf",
   stem:R_`常數多項式 \(f(x)=5\) 的次數為 \(0\)。`, opts:TF, ans:[0],
   reasons:["把常數多項式和零多項式搞混", R_`以為沒有 \(x\) 就沒有次數`, R_`以為次數是 5`], key:0,
   exp:R_`\(f(x)=5=5x^0\)，不為 0 的常數多項式，次數為 \(0\)。<br>（只有零多項式 \(f(x)=0\) 不定義次數。）故正確。`},
  {id:"P01-6", tag:"P01", level:"中", cat:"必考題", type:"mc",
   stem:R_`若 \(f(x)=(a-2)x^3+(b+1)x^2+3x-1\) 為二次多項式，則下列何者正確？`,
   opts:[R_`\(a=2\) 且 \(b=-1\)`, R_`\(a\neq2\)`, R_`\(a=2\)，\(b\) 為任意實數`, R_`\(a=2\) 且 \(b\neq-1\)`], ans:[3],
   reasons:[R_`只想到三次項要消失，忘了二次項係數不能為 0`, R_`把「二次」誤以為要 \(b+1=0\)`, R_`三次項係數為 0 的條件寫反成 \(a\neq2\)`], key:0,
   exp:R_`二次多項式：三次項要消失，且二次項係數不為 0。<br>\(a-2=0\Rightarrow a=2\)；\(b+1\neq0\Rightarrow b\neq-1\)。<br>若 \(b=-1\)，\(f(x)=3x-1\) 只剩一次。選 (4)。`},
  {id:"P01-7", tag:"P01", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(f(x)=(a+3)x^2+(b-2)x+(c+1)\) 為零多項式，則 \(a+b+c=\)＿＿＿＿。`, ans:"-2",
   reasons:["不知道零多項式代表每一項係數都是 0", R_`解出 \(a\)、\(b\)、\(c\) 時正負號弄錯`, "只令常數項為 0"], key:0,
   exp:R_`零多項式：所有係數都是 0。<br>\(a+3=0\Rightarrow a=-3\)；\(b-2=0\Rightarrow b=2\)；\(c+1=0\Rightarrow c=-1\)。<br>\(a+b+c=-3+2-1=-2\)。`},
  {id:"P01-8", tag:"P01", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(f(x)\) 為三次多項式，\(g(x)\) 為五次多項式，則 \(\deg\big(f(x)g(x)\big)+\deg\big(f(x)+g(x)\big)=\)＿＿＿＿。`, ans:"13",
   reasons:[R_`把相乘的次數算成 \(3\times 5=15\)`, R_`以為相加的次數是 \(3+5=8\)`, "相加時取了較小的次數 3"], key:0,
   exp:R_`相乘：次數相加，\(\deg(fg)=3+5=8\)。<br>相加：次數不同時，取較大的，\(\deg(f+g)=5\)。<br>合計 \(8+5=13\)。`},
  {id:"P01-9", tag:"P01", level:"中", cat:"必考題", type:"multi",
   stem:R_`設 \(f(x)=x^3-2x+1\)，\(g(x)=-x^3+4x^2+x\)。下列哪些敘述正確？`,
   opts:[R_`\(\deg\big(f(x)+g(x)\big)=3\)`, R_`\(f(x)+g(x)\) 的首項係數為 \(4\)`, R_`\(\deg\big(f(x)g(x)\big)=6\)`, R_`\(f(x)-g(x)\) 的首項係數為 \(0\)`, R_`\(f(x)+g(x)\) 的常數項為 \(1\)`], ans:[1, 2, 4],
   reasons:[R_`以為兩個三次多項式相加一定還是三次`, R_`算 \(f-g\) 時沒有把 \(g\) 的每一項都變號`, "相乘時次數用乘的"], key:0,
   exp:R_`\(f+g=4x^2-x+1\)：次數 2，首項係數 4，常數項 1。(1) 錯，(2)(5) 對。<br>(3) 首項 \(x^3\cdot(-x^3)=-x^6\)，次數 6，對。<br>(4) \(f-g=2x^3-4x^2-3x+1\)，首項係數 2，錯。<br>故選 (2)(3)(5)。`},
  {id:"P01-10", tag:"P01", level:"中", cat:"必考題", type:"num",
   stem:R_`多項式 \(f(x)=(2x-1)^3\) 的首項係數與常數項的和為＿＿＿＿。`, ans:"7",
   reasons:[R_`首項係數算成 2，忘了 \(2^3\)`, R_`常數項算成 1，忘了 \((-1)^3=-1\)`, "以為要整個展開，展開時算錯"], key:0,
   exp:R_`首項：\((2x)^3=8x^3\)，首項係數 8。<br>常數項：\((-1)^3=-1\)。<br>和為 \(8+(-1)=7\)。`},
  {id:"P01-11", tag:"P01", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若 \(f(x)=(k^2-4)x^3+(k-2)x^2+5x-1\) 為一次多項式，則 \(k=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`只解 \(k^2-4=0\) 得 \(k=\pm2\)，沒有再檢查二次項`, R_`代 \(k=-2\) 時沒發現二次項係數 \(-4\neq0\)`, R_`以為 \(k^2-4=0\) 只有 \(k=2\)`], key:0,
   exp:R_`一次多項式：三次項、二次項都要消失。<br>\(k^2-4=0\Rightarrow k=\pm2\)；\(k-2=0\Rightarrow k=2\)。<br>兩個條件同時成立只有 \(k=2\)。（\(k=-2\) 時 \(f(x)=-4x^2+5x-1\) 是二次。）`},
  {id:"P01-12", tag:"P01", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`零多項式 \(f(x)=0\) 的次數為 \(0\)。`, opts:TF, ans:[1],
   reasons:["和不為 0 的常數多項式搞混", "以為 0 是常數，所以次數也是 0", "以為零多項式不是多項式"], key:0,
   exp:R_`零多項式的所有係數都是 0，找不到「不為 0 的最高次項」，所以<b>不定義次數</b>。<br>不為 0 的常數多項式（例如 5）次數才是 0。故錯誤。`},
  {id:"P01-13", tag:"P01", level:"易", cat:"陷阱題", type:"mc",
   stem:R_`下列何者<b>不是</b> \(x\) 的多項式？`,
   opts:[R_`\(0\)`, R_`\(\sqrt{3}\,x^2\)`, R_`\(\dfrac{x}{\sqrt{2}}\)`, R_`\(3x^{-2}+1\)`], ans:[3],
   reasons:["以為 0 不是多項式", "看到根號就以為不是多項式（根號在係數上沒關係）", R_`沒注意 \(x^{-2}\) 的次方是負數`], key:0,
   exp:R_`(1) 0 是零多項式。<br>(2)(3) 根號在係數上，\(x\) 的次方是 2、1，都是多項式。<br>(4) \(x^{-2}\) 的次方是負數，不是多項式。選 (4)。`},
  {id:"P01-14", tag:"P01", level:"難", cat:"拉分題", type:"num",
   stem:R_`已知 \(f(x)\) 為三次多項式，\(g(x)\) 為二次多項式，則 \(\big(f(x)\big)^2-x\big(g(x)\big)^3\) 的次數為＿＿＿＿。`, ans:"7",
   reasons:[R_`算 \(x\big(g(x)\big)^3\) 時忘了乘上 \(x\) 會多一次`, R_`以為兩項次數相減`, R_`\(\big(f(x)\big)^2\) 的次數算成 \(3^2=9\)`], key:0,
   exp:R_`\(\big(f(x)\big)^2\) 的次數為 \(3+3=6\)。<br>\(x\big(g(x)\big)^3\) 的次數為 \(1+2\times3=7\)。<br>次數不同，相減後次數取較大的 7。`},
  {id:"P01-15", tag:"P01", level:"難", cat:"拉分題", type:"multi",
   stem:R_`下列關於多項式次數的敘述，哪些<b>一定</b>正確？`,
   opts:[R_`若 \(f(x)\)、\(g(x)\) 皆為二次多項式，則 \(f(x)+g(x)\) 為二次多項式`, R_`若 \(f(x)\) 為二次、\(g(x)\) 為三次多項式，則 \(f(x)+g(x)\) 為三次多項式`, R_`若 \(f(x)\)、\(g(x)\) 皆為二次多項式，則 \(f(x)g(x)\) 為四次多項式`, R_`若 \(f(x)\) 為三次多項式，則 \(f(x)-f(-x)\) 為三次多項式`, R_`若 \(f(x)\) 為三次多項式，則 \(f(x)+f(-x)\) 為二次多項式`], ans:[1, 2, 3],
   reasons:["沒想到兩個二次式的首項可能互相抵消", R_`沒有把 \(f(-x)\) 實際寫出來比較`, R_`忘了 \(f(x)+f(-x)\) 的二次項係數可能是 0`], key:0,
   exp:R_`(1) 反例：\(x^2+(-x^2+1)=1\)，不是二次。錯。<br>(2) 次數不同，取大的 3。對。<br>(3) 首項係數相乘不為 0，次數 \(2+2=4\)。對。<br>設 \(f(x)=ax^3+bx^2+cx+d\)（\(a\neq0\)）：<br>(4) \(f(x)-f(-x)=2ax^3+2cx\)，\(a\neq0\)，是三次。對。<br>(5) \(f(x)+f(-x)=2bx^2+2d\)，若 \(b=0\) 就不是二次。錯。<br>故選 (2)(3)(4)。`},
  {id:"P01-V1", tag:"P01", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["沒有先依降冪排列，直接拿寫在最前面的項", "漏看負號", "把次數和係數搞混"], key:0,
   gen: R => { const V = window.VARY;
     const deg = R.pick([3, 4, 5]), terms = [];
     for (let d = deg; d >= 0; d--) if (d === deg || d === 0 || R.rand() < 0.6) terms.push([R.nz(-9, 9), d]);
     if (terms.length < 3) terms.splice(1, 0, [R.nz(-9, 9), 1]);
     const order = R.shuffle(terms.slice());
     if (order[0][1] === deg) order.push(order.shift());   // 首項不要放最前面
     const txt = order.map((t, i) => V.term(t[0], t[1] === 0 ? "" : t[1] === 1 ? "x" : `x^{${t[1]}}`, i === 0)).join("");
     const ask = R.pick(["lead", "const", "deg"]);
     const lead = terms.find(t => t[1] === deg)[0], cst = terms.find(t => t[1] === 0)[0];
     const ans = ask === "lead" ? lead : ask === "const" ? cst : deg;
     const q = ask === "lead" ? "首項係數" : ask === "const" ? "常數項" : "次數";
     return {stem: ask === "lead" ? R_`將多項式 \(f(x)=${txt}\) 依降冪排列後，其首項係數為＿＿＿＿。` : R_`多項式 \(f(x)=${txt}\) 的${q}為＿＿＿＿。`, ans: String(ans),
       exp: R_`依降冪排列：\(f(x)=${poly((() => { const a = Array(deg + 1).fill(0); terms.forEach(t => a[deg - t[1]] = t[0]); return a; })())}\)。<br>` +
         (ask === "lead" ? R_`次數最高的項是 \(${V.term(lead, deg === 1 ? "x" : `x^{${deg}}`, true)}\)，首項係數為 \(${lead}\)。` : ask === "const" ? R_`不含 \(x\) 的項是 \(${cst}\)，常數項為 \(${cst}\)。` : R_`次數最高的項是 \(${V.term(lead, `x^{${deg}}`, true)}\)，次數為 \(${deg}\)。`)};
   }},
  {id:"P01-V2", tag:"P01", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["首項係數忘了把兩個因式的首項係數相乘", "常數項的正負號算錯", "以為要全部展開，展開時出錯"], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-4, 4), b = R.nz(-6, 6), p = R.nz(-3, 3), q = R.int(-5, 5), r = R.nz(-6, 6);
     const lead = a * p, cst = b * r;
     return {stem: R_`多項式 \(f(x)=(${poly([a, b])})(${poly([p, q, r])})\) 的首項係數與常數項的和為＿＿＿＿。`, ans: String(lead + cst),
       exp: R_`首項：\(${V.term(a, "x", true)}\cdot(${V.term(p, "x^2", true)})\)，首項係數 \(${a}\times${V.fPar(p)}=${lead}\)。<br>常數項：\(${b}\times${V.fPar(r)}=${cst}\)。<br>和為 \(${lead}+${V.fPar(cst)}=${lead + cst}\)。`};
   }},

  // ===== P02 多項式的加減乘 =====
  {id:"P02-1", tag:"P02", level:"易", cat:"基本分", type:"num",
   stem:R_`設 \(f(x)=3x^2-2x+5\)，\(g(x)=x^2+4x-1\)，則 \(f(x)-g(x)\) 的 \(x\) 項係數為＿＿＿＿。`, ans:"-6",
   reasons:[R_`減 \(g(x)\) 時只變了第一項的號，\(4x\) 沒有變號`, "把減法做成加法", "看錯成常數項"], key:0,
   exp:R_`\(f(x)-g(x)=(3-1)x^2+(-2-4)x+(5-(-1))=2x^2-6x+6\)。<br>\(x\) 項係數為 \(-6\)。`},
  {id:"P02-2", tag:"P02", level:"易", cat:"基本分", type:"mc",
   stem:R_`\((2x-3)(x+4)\) 展開後為何？`,
   opts:[R_`\(2x^2-5x-12\)`, R_`\(2x^2+11x-12\)`, R_`\(2x^2+5x-12\)`, R_`\(2x^2+5x+12\)`], ans:[2],
   reasons:[R_`中間項 \(8x\) 與 \(-3x\) 合併時正負號弄錯`, R_`常數項 \((-3)\times 4\) 的正負號算錯`, "只把頭尾相乘，漏掉交叉相乘的項"], key:0,
   exp:R_`\((2x-3)(x+4)=2x^2+8x-3x-12=2x^2+5x-12\)。選 (3)。`},
  {id:"P02-3", tag:"P02", level:"易", cat:"基本分", type:"num",
   stem:R_`設 \(f(x)=2x^3-x+4\)，\(g(x)=-x^3+3x^2+x-6\)，則 \(f(x)+g(x)\) 的常數項為＿＿＿＿。`, ans:"-2",
   reasons:["常數項相加時正負號算錯", R_`把 \(x\) 項也當成常數項加進去`, "以為缺項的多項式不能直接相加"], key:0,
   exp:R_`同次項係數相加：常數項 \(4+(-6)=-2\)。<br>（\(f(x)+g(x)=x^3+3x^2-2\)。）`},
  {id:"P02-4", tag:"P02", level:"易", cat:"基本分", type:"num",
   stem:R_`\((x^2+2x-3)(x-1)\) 展開後，\(x^2\) 項的係數為＿＿＿＿。`, ans:"1",
   reasons:[R_`只找到 \(x^2\cdot (-1)\) 一組，漏了 \(2x\cdot x\)`, "正負號算錯", R_`直接把兩個式子的 \(x^2\) 係數相乘`], key:0,
   exp:R_`會乘出 \(x^2\) 的組合：\(x^2\cdot(-1)\) 與 \(2x\cdot x\)。<br>係數 \(-1+2=1\)。`},
  {id:"P02-5", tag:"P02", level:"易", cat:"基本分", type:"tf",
   stem:R_`對所有實數 \(x\)，\((x+2)^2=x^2+4\)。`, opts:TF, ans:[1],
   reasons:[R_`把 \((a+b)^2\) 當成 \(a^2+b^2\)，漏了 \(2ab\)`, R_`只代 \(x=0\) 檢查就以為恆成立`, "以為平方可以分配到每一項"], key:0,
   exp:R_`\((x+2)^2=x^2+4x+4\)，多了中間項 \(4x\)。<br>例如 \(x=1\)：左邊 9，右邊 5。故錯誤。`},
  {id:"P02-6", tag:"P02", level:"中", cat:"必考題", type:"num",
   stem:R_`\((x^2-3x+2)(2x^2+x-4)\) 展開後，\(x^2\) 項的係數為＿＿＿＿。`, ans:"-3",
   reasons:[R_`只找了一兩組會乘出 \(x^2\) 的項，漏掉其他組`, R_`\(-3x\cdot x\) 的正負號算錯`, R_`把兩個 \(x^2\) 項的係數直接相乘`], key:0,
   exp:R_`會乘出 \(x^2\) 的組合有三組：<br>\(x^2\cdot(-4)=-4x^2\)、\((-3x)\cdot x=-3x^2\)、\(2\cdot2x^2=4x^2\)。<br>係數 \(-4-3+4=-3\)。`},
  {id:"P02-7", tag:"P02", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \((2x^2-x+3)(x^3+ax+1)\) 展開後 \(x^2\) 項的係數為 \(-7\)，則 \(a=\)＿＿＿＿。`, ans:"9",
   reasons:[R_`漏了 \((-x)\cdot ax\) 這組`, "列式後移項時正負號錯", R_`以為 \(3\) 乘某一項也會產生 \(x^2\)`], key:0,
   exp:R_`會乘出 \(x^2\) 的組合：\(2x^2\cdot1\)、\((-x)\cdot ax\)（第二個式子沒有 \(x^2\) 項，所以常數 3 不會產生 \(x^2\)）。<br>\(2-a=-7\Rightarrow a=9\)。`},
  {id:"P02-8", tag:"P02", level:"中", cat:"必考題", type:"mc",
   stem:R_`設 \(f(x)=x^2+1\)，\(g(x)=x-2\)，則 \(f(x)g(x)-2f(x)\) 為何？`,
   opts:[R_`\(x^3-2x^2+x-4\)`, R_`\(x^3-4x^2+x-4\)`, R_`\(x^3-4x^2-x-4\)`, R_`\(x^3-2x^2+x-2\)`], ans:[1],
   reasons:[R_`忘了把 \(2f(x)\) 的每一項都乘 2`, "減的時候只變了第一項的號", R_`沒想到可以先提出 \(f(x)\)`], key:0,
   exp:R_`提出 \(f(x)\)：\(f(x)\big(g(x)-2\big)=(x^2+1)(x-4)=x^3-4x^2+x-4\)。選 (2)。`},
  {id:"P02-9", tag:"P02", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \((ax+3)(2x-b)=6x^2-9x-15\) 對所有實數 \(x\) 都成立，則 \(a+b=\)＿＿＿＿。`, ans:"8",
   reasons:["展開時中間項漏了一組", R_`常數項 \(3\cdot (-b)\) 的正負號弄錯`, "只比較了一個係數就下結論"], key:0,
   exp:R_`展開：\(2ax^2+(6-ab)x-3b\)。<br>比較係數：\(2a=6\Rightarrow a=3\)；\(-3b=-15\Rightarrow b=5\)。<br>檢查 \(x\) 項：\(6-15=-9\) ✔。\(a+b=8\)。`},
  {id:"P02-10", tag:"P02", level:"中", cat:"必考題", type:"num",
   stem:R_`\((x+1)(x+2)(x+3)\) 展開後，\(x^2\) 項的係數為＿＿＿＿。`, ans:"6",
   reasons:["只乘了兩個括號就停", R_`把三個常數相乘 \(1\times 2\times 3\) 當成 \(x^2\) 係數`, "展開過程合併同類項時漏項"], key:0,
   exp:R_`\(x^2\) 項來自「兩個括號取 \(x\)、一個括號取常數」：\(1+2+3=6\)。<br>（展開：\(x^3+6x^2+11x+6\)。）`},
  {id:"P02-11", tag:"P02", level:"中", cat:"陷阱題", type:"num",
   stem:R_`\((3x-2)^2\) 展開後，\(x\) 項的係數為＿＿＿＿。`, ans:"-12",
   reasons:[R_`漏了 \(2ab\) 的 2，算成 \(-6\)`, R_`把 \((a-b)^2\) 寫成 \(a^2-b^2\)，以為沒有 \(x\) 項`, "正負號弄錯，答成 12"], key:0,
   exp:R_`\((3x-2)^2=9x^2-2\cdot3x\cdot2+4=9x^2-12x+4\)。<br>\(x\) 項係數為 \(-12\)。`},
  {id:"P02-12", tag:"P02", level:"中", cat:"陷阱題", type:"num",
   stem:R_`設 \(f(x)=x^3-2x^2+5\)，\(g(x)=2x^3+x-1\)，則 \(2f(x)-3g(x)\) 的 \(x\) 項係數為＿＿＿＿。`, ans:"-3",
   reasons:[R_`忘了 \(f(x)\) 的 \(x\) 項係數是 0`, R_`\(-3\) 沒有分配到 \(g(x)\) 的每一項`, "乘上倍數後減法變號出錯"], key:0,
   exp:R_`\(f(x)\) 的 \(x\) 項係數為 0，\(g(x)\) 的 \(x\) 項係數為 1。<br>\(2\times0-3\times1=-3\)。`},
  {id:"P02-13", tag:"P02", level:"易", cat:"陷阱題", type:"mc",
   stem:R_`\(-(x-3)(x+2)\) 展開後為何？`,
   opts:[R_`\(-x^2-x-6\)`, R_`\(-x^2+x-6\)`, R_`\(-x^2-x+6\)`, R_`\(-x^2+x+6\)`], ans:[3],
   reasons:["前面的負號只乘到第一項", R_`\((x-3)(x+2)\) 的中間項算成 \(+x\)`, R_`常數項 \((-3)\times 2\) 的正負號弄錯`], key:0,
   exp:R_`\((x-3)(x+2)=x^2-x-6\)。<br>再整個乘以 \(-1\)：\(-x^2+x+6\)。選 (4)。`},
  {id:"P02-14", tag:"P02", level:"難", cat:"拉分題", type:"num",
   stem:R_`\((x^2+x+1)(x^2-x+1)\) 展開後，\(x^2\) 項的係數為＿＿＿＿。`, ans:"1",
   reasons:[R_`會乘出 \(x^2\) 的三組只找到兩組`, R_`\(x\cdot(-x)\) 的負號忘了`, R_`以為可以用 \((a+b)(a-b)\) 但配錯 \(a\)、\(b\)`], key:0,
   exp:R_`會乘出 \(x^2\) 的組合：\(x^2\cdot1\)、\(x\cdot(-x)\)、\(1\cdot x^2\)，係數 \(1-1+1=1\)。<br>另解：\(\big((x^2+1)+x\big)\big((x^2+1)-x\big)=(x^2+1)^2-x^2=x^4+x^2+1\)。`},
  {id:"P02-15", tag:"P02", level:"難", cat:"拉分題", type:"num",
   stem:R_`若 \((x^2+ax+2)(x^2-3x+b)\) 展開後，\(x^3\) 項與 \(x\) 項的係數都是 \(0\)，則 \(ab=\)＿＿＿＿。`, ans:"6",
   reasons:[R_`\(x^3\) 項只找到一組`, R_`\(x\) 項漏了 \(2\cdot(-3x)\) 這組`, "解聯立時正負號弄錯"], key:0,
   exp:R_`\(x^3\) 項：\(x^2\cdot(-3x)+ax\cdot x^2\)，係數 \(-3+a=0\Rightarrow a=3\)。<br>\(x\) 項：\(ax\cdot b+2\cdot(-3x)\)，係數 \(ab-6=0\Rightarrow ab=6\)。<br>（\(b=2\)。）`},
  {id:"P02-V1", tag:"P02", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["交叉相乘只算了一組", "正負號算錯", "把頭尾相乘當成中間項"], key:0,
   gen: R => { const V = window.VARY;
     const p = R.nz(-5, 5), q = R.nz(-7, 7), r = R.nz(-5, 5), s = R.nz(-7, 7), m = p * s + q * r;
     return {stem: R_`\((${poly([p, q])})(${poly([r, s])})\) 展開後，\(x\) 項的係數為＿＿＿＿。`, ans: String(m),
       exp: R_`會乘出 \(x\) 的組合：\(${V.term(p, "x", true)}\times${V.fPar(s)}\) 與 \(${q}\cdot(${V.term(r, "x", true)})\)。<br>係數 \(${p * s}+${V.fPar(q * r)}=${m}\)。`};
   }},
  {id:"P02-V2", tag:"P02", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:[R_`會乘出 \(x^2\) 的三組只找到一兩組`, "正負號算錯", R_`把兩個 \(x^2\) 項係數直接相乘`], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-5, 5), b = R.nz(-6, 6), c = R.nz(-5, 5), d = R.nz(-6, 6), m = d + a * c + b;
     return {stem: R_`\((${poly([1, a, b])})(${poly([1, c, d])})\) 展開後，\(x^2\) 項的係數為＿＿＿＿。`, ans: String(m),
       exp: R_`會乘出 \(x^2\) 的組合：\(x^2\cdot${V.fPar(d)}\)、\(${V.term(a, "x", true)}\cdot${V.term(c, "x", true)}\)、\(${b}\cdot x^2\)。<br>係數 \(${d}+${V.fPar(a * c)}+${V.fPar(b)}=${m}\)。`};
   }},

  // ===== P03 長除法與除法原理 =====
  {id:"P03-1", tag:"P03", level:"易", cat:"基本分", type:"mc",
   stem:R_`\(2x^3+3x^2-x+5\) 除以 \(x^2+1\)，商式與餘式分別為何？`,
   opts:[R_`商式 \(2x+3\)，餘式 \(-x+2\)`, R_`商式 \(2x+3\)，餘式 \(-3x+2\)`, R_`商式 \(2x-3\)，餘式 \(-3x+8\)`, R_`商式 \(2x+3\)，餘式 \(3x+2\)`], ans:[1],
   reasons:["長除法相減時沒有每一項都變號", R_`除式 \(x^2+1\) 缺 \(x\) 項，沒有對齊`, "商的第二項正負號弄錯"], key:0,
   exp:longDiv([2, 3, -1, 5], [1, 0, 1]) + R_`<br>商式 \(2x+3\)，餘式 \(-3x+2\)。選 (2)。`},
  {id:"P03-2", tag:"P03", level:"易", cat:"基本分", type:"num",
   stem:R_`\(x^3-5x^2+3x+4\) 除以 \(x-2\)，商式的常數項為＿＿＿＿。`, ans:"-3",
   reasons:["相減時正負號弄錯", "把餘式當成商式的常數項", "商的每一項沒有對齊次數"], key:0,
   exp:longDiv([1, -5, 3, 4], [1, -2]) + R_`<br>商式 \(x^2-3x-3\)，常數項 \(-3\)（餘式 \(-2\)）。`},
  {id:"P03-3", tag:"P03", level:"易", cat:"基本分", type:"tf",
   stem:R_`某多項式除以 \(x^2-1\) 時，餘式可能是 \(3x+2\)。`, opts:TF, ans:[0],
   reasons:["以為餘式一定是常數", "把餘式的次數限制記成「小於等於除式次數」", "以為除式有因式時餘式一定是 0"], key:0,
   exp:R_`除法原理：餘式為 0，或餘式的次數<b>小於</b>除式的次數。<br>除式 \(x^2-1\) 是二次，餘式可以是一次式 \(3x+2\)。故正確。`},
  {id:"P03-4", tag:"P03", level:"易", cat:"基本分", type:"num",
   stem:R_`已知 \(f(x)=(x^2-x+2)(x+3)+(2x-1)\)，則 \(f(x)\) 除以 \(x^2-x+2\) 的餘式的常數項為＿＿＿＿。`, ans:"-1",
   reasons:[R_`以為要先展開 \(f(x)\) 再做長除法，算錯`, R_`把商式 \(x+3\) 的常數項 3 當成答案`, R_`沒有檢查 \(2x-1\) 的次數比除式低`], key:0,
   exp:R_`除式 \(x^2-x+2\) 是二次，\(2x-1\) 是一次，次數比除式低，符合除法原理。<br>所以商式 \(x+3\)、餘式 \(2x-1\)，常數項為 \(-1\)。`},
  {id:"P03-5", tag:"P03", level:"易", cat:"基本分", type:"mc",
   stem:R_`某多項式 \(f(x)\) 除以 \(x^2+2\) 的商式為 \(x-1\)，餘式為 \(3x+4\)，則 \(f(x)\) 為何？`,
   opts:[R_`\(x^3-x^2+5x-2\)`, R_`\(x^3+x^2+5x+2\)`, R_`\(x^3-x^2+5x+2\)`, R_`\(x^3-x^2+2x+2\)`], ans:[2],
   reasons:["忘了把餘式加回去", R_`\((x^2+2)(x-1)\) 展開時漏項`, R_`常數項 \(-2+4\) 算錯`], key:0,
   exp:R_`被除式 = 除式 × 商式 + 餘式：<br>\(f(x)=(x^2+2)(x-1)+(3x+4)=x^3-x^2+2x-2+3x+4=x^3-x^2+5x+2\)。選 (3)。`},
  {id:"P03-6", tag:"P03", level:"中", cat:"必考題", type:"num",
   stem:R_`\(6x^3-x^2+4x+1\) 除以 \(2x^2+x-1\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans:"8",
   reasons:["相減時只有第一項變號", "商的第二項正負號弄錯", "餘式還沒除完（次數沒有比除式低）就停"], key:0,
   exp:longDiv([6, -1, 4, 1], [2, 1, -1]) + R_`<br>商式 \(3x-2\)，餘式 \(9x-1\)，\(a+b=9-1=8\)。`},
  {id:"P03-7", tag:"P03", level:"中", cat:"必考題", type:"num",
   stem:R_`\(x^4+2x^2-3x+1\) 除以 \(x^2-x+1\)，商式為 \(x^2+ax+b\)，餘式為 \(cx+d\)，則 \(a+b+c+d=\)＿＿＿＿。`, ans:"0",
   reasons:[R_`被除式缺 \(x^3\) 項，沒有補 0 就對齊`, "相減時沒有每一項都變號", "商式算對但餘式漏算一步"], key:0,
   exp:R_`被除式缺 \(x^3\) 項，直式中要空出那一欄對齊：<br>` + longDiv([1, 0, 2, -3, 1], [1, -1, 1]) + R_`<br>商式 \(x^2+x+2\)，餘式 \(-2x-1\)，\(a+b+c+d=1+2-2-1=0\)。`},
  {id:"P03-8", tag:"P03", level:"中", cat:"必考題", type:"mc",
   stem:R_`\(f(x)\) 除以三次多項式 \(g(x)\) 的餘式為 \(r(x)\)。下列何者<b>可能</b>是 \(r(x)\)？`,
   opts:[R_`\(x^3+1\)`, R_`\(2x^2-x+5\)`, R_`\(x^4\)`, R_`\(3x^3-x\)`], ans:[1],
   reasons:["以為餘式次數可以和除式一樣", "以為餘式一定是常數", "把除式和商式的次數搞混"], key:0,
   exp:R_`除法原理：\(r(x)=0\) 或 \(\deg r(x)\lt\deg g(x)=3\)。<br>只有 \(2x^2-x+5\)（二次）符合。選 (2)。`},
  {id:"P03-9", tag:"P03", level:"中", cat:"必考題", type:"num",
   stem:R_`\(x^3+ax^2+bx+3\) 除以 \(x^2+1\) 的餘式為 \(2x+5\)，則 \(a+b=\)＿＿＿＿。`, ans:"1",
   reasons:["長除法帶著文字係數時合併錯", R_`把餘式 \((b-1)x+(3-a)\) 的常數項寫成 \(3+a\)`, "只用了一個條件"], key:0,
   exp:divTable(3, "x^2+1", {3: "x", 2: "{}+a"}, {3: "x^3", 2: "{}+ax^2", 1: "{}+bx", 0: "{}+3"}, [{c: {3: "x^3", 1: "{}+x"}, u: [3, 1]}, {c: {2: "ax^2", 1: "{}+(b-1)x", 0: "{}+3"}}, {c: {2: "ax^2", 0: "{}+a"}, u: [2, 0]}, {c: {1: "(b-1)x", 0: "{}+(3-a)"}}]) + R_`餘式 \((b-1)x+(3-a)\)。<br>比較：\(b-1=2\Rightarrow b=3\)；\(3-a=5\Rightarrow a=-2\)。\(a+b=1\)。`},
  {id:"P03-10", tag:"P03", level:"中", cat:"必考題", type:"mc",
   stem:R_`五次多項式除以二次多項式，下列敘述何者正確？`,
   opts:[R_`商式為三次，餘式必為一次`, R_`商式為二次`, R_`商式為十次`, R_`商式為三次，餘式為 0 或次數小於 2`], ans:[3],
   reasons:["以為餘式一定比除式少一次", "以為商式次數是兩者相除", "把商式次數算成相加"], key:0,
   exp:R_`商式次數 \(=5-2=3\)。餘式為 0，或次數小於 2（可能是一次或常數）。選 (4)。`},
  {id:"P03-11", tag:"P03", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`\(x^3-8\) 除以 \(x-2\) 的商式為何？`,
   opts:[R_`\(x^2-2x+4\)`, R_`\(x^2+4\)`, R_`\(x^2+2x+4\)`, R_`\(x^2+2x-4\)`], ans:[2],
   reasons:[R_`被除式缺 \(x^2\)、\(x\) 項沒有補 0`, R_`和 \(x^3+8\) 的分解公式搞混`, "長除法相減時正負號弄錯"], key:0,
   exp:R_`被除式缺 \(x^2\)、\(x\) 項，直式中要空出那兩欄：<br>` + longDiv([1, 0, 0, -8], [1, -2]) + R_`<br>商式 \(x^2+2x+4\)。選 (3)。`},
  {id:"P03-12", tag:"P03", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`因為 \(x^3+2x+5=(x+1)(x^2-x)+(3x+5)\)，所以 \(x^3+2x+5\) 除以 \(x+1\) 的餘式為 \(3x+5\)。`, opts:TF, ans:[1],
   reasons:["只檢查等式成立，沒有檢查餘式的次數", "以為任何寫成「除式×某式＋某式」的形式都是除法結果", R_`沒發現 \(3x+5\) 還可以再除以 \(x+1\)`], key:0,
   exp:R_`等式本身成立，但 \(3x+5\) 是一次，<b>沒有小於</b>除式 \(x+1\) 的次數，還可以再除：\(3x+5=3(x+1)+2\)。<br>真正的商式 \(x^2-x+3\)、餘式 \(2\)。故錯誤。`},
  {id:"P03-13", tag:"P03", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`因為 \(2x^3+x-1=(x^2+1)(2x)+(-x-1)\)，所以 \(2x^3+x-1\) 除以 \(x^2+1\) 的餘式為 \(-x-1\)。`, opts:TF, ans:[0],
   reasons:["看到餘式有負號就以為錯", "沒有實際展開檢查等式", "以為餘式要是常數"], key:0,
   exp:R_`檢查等式：\((x^2+1)(2x)+(-x-1)=2x^3+2x-x-1=2x^3+x-1\) ✔。<br>餘式 \(-x-1\) 是一次，小於除式的二次 ✔。故正確。`},
  {id:"P03-14", tag:"P03", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(f(x)\) 除以 \(x^2+x-2\) 的餘式為 \(2x+3\)，則 \(f(x)\) 除以 \(x+2\) 的餘式為＿＿＿＿。`, ans:"-1",
   reasons:[R_`沒想到 \(x^2+x-2=(x+2)(x-1)\)`, R_`代入時用 \(x=2\) 而不是 \(x=-2\)`, R_`以為兩個餘式一樣，答 \(2x+3\)`], key:0,
   exp:R_`\(f(x)=(x+2)(x-1)q(x)+2x+3\)。<br>第一項是 \(x+2\) 的倍式，所以除以 \(x+2\) 的餘式就是 \(2x+3\) 除以 \(x+2\) 的餘式：<br>\(2x+3=2(x+2)-1\)，餘式為 \(-1\)。`},
  {id:"P03-15", tag:"P03", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(f(x)\) 除以 \((x-1)^2\) 的商式為 \(x+2\)，餘式為 \(3x-1\)。若 \(f(x)\) 除以 \(x-1\) 的商式為 \(g(x)\)，則 \(g(2)=\)＿＿＿＿。`, ans:"7",
   reasons:[R_`以為 \(g(x)\) 就是 \(x+2\)`, R_`\(3x-1\) 沒有再拆成 \(3(x-1)+2\)`, "展開後重新做除法時算錯"], key:0,
   exp:R_`\(f(x)=(x-1)^2(x+2)+3x-1=(x-1)(x-1)(x+2)+3(x-1)+2\)<br>\(=(x-1)\big[(x-1)(x+2)+3\big]+2\)。<br>所以 \(g(x)=(x-1)(x+2)+3=x^2+x+1\)，\(g(2)=7\)。`},
  {id:"P03-V1", tag:"P03", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["忘了把餘式加回去", "展開除式×商式時漏項", "同次項合併時正負號錯"], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-5, 5), b = R.nz(-5, 5), c = R.nz(-6, 6), d = R.int(-6, 6);
     const cx = a + c;   // (x^2+a)(x+b) + (cx+d) 的 x 項係數
     return {stem: R_`某多項式 \(f(x)\) 除以 \(${poly([1, 0, a])}\) 的商式為 \(${poly([1, b])}\)，餘式為 \(${poly([c, d])}\)，則 \(f(x)\) 的 \(x\) 項係數為＿＿＿＿。`, ans: String(cx),
       exp: R_`\(f(x)=(${poly([1, 0, a])})(${poly([1, b])})+(${poly([c, d])})=${poly([1, b, a + c, a * b + d])}\)。<br>\(x\) 項係數 \(=${a}+${V.fPar(c)}=${cx}\)。`};
   }},
  {id:"P03-V2", tag:"P03", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["長除法相減時沒有每一項都變號", "商的第二項正負號錯", "餘式還沒除完就停"], key:0,
   gen: R => { const V = window.VARY;
     const p = R.nz(-5, 5), q = R.nz(-6, 6), r = R.int(-8, 8), k = R.nz(-4, 4);
     const m = q - k, n = r - p * k;   // x^3+px^2+qx+r 除以 x^2+k：商 x+p，餘 (q-k)x+(r-pk)
     return {stem: R_`\(${poly([1, p, q, r])}\) 除以 \(${poly([1, 0, k])}\) 的餘式為 \(mx+n\)，則 \(m+n=\)＿＿＿＿。`, ans: String(m + n),
       exp: longDiv([1, p, q, r], [1, 0, k]) + R_`<br>餘式 \(${poly([m, n])}\)，\(m=${m}\)，\(n=${n}\)，\(m+n=${m + n}\)。`};
   }},

  // ===== P04 綜合除法 =====
  {id:"P04-1", tag:"P04", level:"易", cat:"基本分", type:"num",
   stem:R_`用綜合除法求 \(2x^3-3x^2+x-5\) 除以 \(x-2\) 的餘式為＿＿＿＿。`, ans:"1",
   reasons:[R_`用 \(-2\) 去乘加（除以 \(x-2\) 要用 \(2\)）`, "乘完沒有加，而是減", "係數抄錯順序"], key:0,
   exp:synDiv([2, -3, 1, -5], 2) + R_`商式 \(2x^2+x+3\)，餘式 \(1\)。`},
  {id:"P04-2", tag:"P04", level:"易", cat:"基本分", type:"mc",
   stem:R_`用綜合除法求 \(x^3+4x^2-7\) 除以 \(x+3\)，商式與餘式分別為何？`,
   opts:[R_`商式 \(x^2+7x+21\)，餘式 \(56\)`, R_`商式 \(x+1\)，餘式 \(-10\)`, R_`商式 \(x^2+x-3\)，餘式 \(2\)`, R_`商式 \(x^2-x+3\)，餘式 \(-16\)`], ans:[2],
   reasons:[R_`缺 \(x\) 項沒有補 0`, R_`除以 \(x+3\) 卻用 \(3\) 去乘加`, "乘加時正負號弄錯"], key:0,
   exp:R_`缺 \(x\) 項要補 0：` + synDiv([1, 4, 0, -7], -3) + R_`商式 \(x^2+x-3\)，餘式 \(2\)。選 (3)。`},
  {id:"P04-3", tag:"P04", level:"易", cat:"基本分", type:"num",
   stem:R_`用綜合除法求 \(3x^3+x^2-4\) 除以 \(x-1\)，商式的常數項為＿＿＿＿。`, ans:"4",
   reasons:["缺項沒有補 0", "把餘式當成商式的常數項", "最後一個數字的位置讀錯"], key:0,
   exp:R_`缺 \(x\) 項補 0：` + synDiv([3, 1, 0, -4], 1) + R_`商式 \(3x^2+4x+4\)，常數項 \(4\)（餘式 0）。`},
  {id:"P04-4", tag:"P04", level:"易", cat:"基本分", type:"tf",
   stem:R_`用綜合除法計算 \(f(x)\) 除以 \(x+2\) 時，要用 \(2\) 去乘加。`, opts:TF, ans:[1],
   reasons:[R_`看到「\(+2\)」就直接用 2`, R_`不知道 \(x+2=x-(-2)\)`, "以為正負號不影響"], key:0,
   exp:R_`除式 \(x-a\) 才用 \(a\) 乘加。\(x+2=x-(-2)\)，所以要用 \(-2\)。故錯誤。`},
  {id:"P04-5", tag:"P04", level:"易", cat:"基本分", type:"num",
   stem:R_`用綜合除法求 \(x^4-3x^3+2x-1\) 除以 \(x-3\) 的餘式為＿＿＿＿。`, ans:"5",
   reasons:[R_`缺 \(x^2\) 項沒有補 0`, "乘加時抄錯數字", R_`用 \(-3\) 去乘加`], key:0,
   exp:R_`缺 \(x^2\) 項補 0：` + synDiv([1, -3, 0, 2, -1], 3) + R_`餘式 \(5\)。`},
  {id:"P04-6", tag:"P04", level:"中", cat:"必考題", type:"mc",
   stem:R_`\(4x^3-2x^2+6x+1\) 除以 \(2x-1\)，商式與餘式分別為何？`,
   opts:[R_`商式 \(4x^2+6\)，餘式 \(4\)`, R_`商式 \(2x^2+3\)，餘式 \(2\)`, R_`商式 \(2x^2+3\)，餘式 \(4\)`, R_`商式 \(4x^2+6\)，餘式 \(2\)`], ans:[2],
   reasons:[R_`用 \(\dfrac{1}{2}\) 做完綜合除法後，忘了把商式除以 2`, "把餘式也除以 2", R_`用 \(2\) 而不是 \(\dfrac{1}{2}\) 做綜合除法`], key:0,
   exp:R_`先用 \(\dfrac{1}{2}\) 做綜合除法：` + synDiv([4, -2, 6, 1], VF(1, 2)) + R_`得 \(f(x)=\left(x-\dfrac{1}{2}\right)(4x^2+6)+4=(2x-1)(2x^2+3)+4\)。<br>商式 \(2x^2+3\)，餘式 \(4\)（餘式不變）。選 (3)。`},
  {id:"P04-7", tag:"P04", level:"中", cat:"必考題", type:"num",
   stem:R_`\(3x^3+5x^2-x+2\) 除以 \(3x+2\) 的餘式為＿＿＿＿。`, ans:"4",
   reasons:[R_`用 \(\dfrac{2}{3}\) 而不是 \(-\dfrac{2}{3}\)`, "分數乘加時通分算錯", "把餘式也除以 3"], key:0,
   exp:R_`\(3x+2=3\left(x+\dfrac{2}{3}\right)\)，用 \(-\dfrac{2}{3}\) 做綜合除法：` + synDiv([3, 5, -1, 2], VF(-2, 3)) + R_`餘式 \(4\)（對 \(3x+2\) 的商式為 \(x^2+x-1\)）。`},
  {id:"P04-8", tag:"P04", level:"中", cat:"必考題", type:"num",
   stem:R_`用綜合除法求 \(2x^4-x^3+3x-6\) 除以 \(x+1\)，商式各項係數的和為＿＿＿＿。`, ans:"2",
   reasons:[R_`缺 \(x^2\) 項沒補 0`, "把餘式也算進商式的係數和", R_`用 \(1\) 而不是 \(-1\) 乘加`], key:0,
   exp:R_`缺 \(x^2\) 項補 0：` + synDiv([2, -1, 0, 3, -6], -1) + R_`商式 \(2x^3-3x^2+3x\)，係數和 \(2-3+3+0=2\)（餘式 \(-6\) 不算）。`},
  {id:"P04-9", tag:"P04", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^3+ax^2+bx-6\) 除以 \(x-2\) 的商式為 \(x^2+3x+4\)，則餘式為＿＿＿＿。`, ans:"2",
   reasons:[R_`以為餘式是商式的常數項 4`, R_`展開 \((x-2)(x^2+3x+4)\) 時常數項算錯`, R_`把被除式常數項 \(-6\) 當餘式`], key:0,
   exp:R_`\((x-2)(x^2+3x+4)=x^3+x^2-2x-8\)。<br>被除式常數項 \(-6=-8+r\Rightarrow r=2\)。<br>（同時得 \(a=1\)、\(b=-2\)。）`},
  {id:"P04-10", tag:"P04", level:"中", cat:"必考題", type:"num",
   stem:R_`\(2x^3+7x^2-5\) 除以 \(2x+1\) 的餘式為＿＿＿＿。`, ans:"-7/2",
   reasons:["分數乘加時算錯", "以為餘式也要除以 2", R_`缺 \(x\) 項沒有補 0`], key:0,
   exp:R_`缺 \(x\) 項補 0，用 \(-\dfrac{1}{2}\) 做綜合除法：` + synDiv([2, 7, 0, -5], VF(-1, 2)) + R_`餘式 \(-\dfrac{7}{2}\)（對 \(2x+1\) 的商式為 \(x^2+3x-\dfrac{3}{2}\)）。`},
  {id:"P04-11", tag:"P04", level:"中", cat:"陷阱題", type:"num",
   stem:R_`用綜合除法求 \(x^3-2x+4\) 除以 \(x+2\) 的餘式為＿＿＿＿。`, ans:"0",
   reasons:[R_`缺 \(x^2\) 項沒有補 0，算成 12`, R_`用 \(2\) 乘加`, "以為餘式是 0 一定算錯"], key:0,
   exp:R_`缺 \(x^2\) 項補 0：` + synDiv([1, 0, -2, 4], -2) + R_`餘式 \(0\)，所以 \(x+2\) 是 \(x^3-2x+4\) 的因式。`},
  {id:"P04-12", tag:"P04", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`\(6x^2+x-2\) 除以 \(2x-1\) 的商式為何？`,
   opts:[R_`\(6x+4\)`, R_`\(3x+2\)`, R_`\(12x+8\)`, R_`\(3x+4\)`], ans:[1],
   reasons:[R_`用 \(\dfrac{1}{2}\) 做完綜合除法後，忘了把商式除以 2`, "把商式乘以 2", "乘加時算錯"], key:0,
   exp:R_`用 \(\dfrac{1}{2}\) 做綜合除法：` + synDiv([6, 1, -2], VF(1, 2)) + R_`\(6x^2+x-2=\left(x-\dfrac{1}{2}\right)(6x+4)=(2x-1)(3x+2)\)。<br>商式 \(3x+2\)。選 (2)。`},
  {id:"P04-13", tag:"P04", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`以 \(2x-1\) 除 \(f(x)\) 時，可以先用 \(\dfrac{1}{2}\) 做綜合除法；得到的<b>餘式</b>要再除以 2 才是正確的餘式。`, opts:TF, ans:[1],
   reasons:["把商式要除以 2 和餘式搞混", "以為兩個都要除以 2", "沒有寫出等式檢查"], key:0,
   exp:R_`\(f(x)=\left(x-\dfrac{1}{2}\right)q(x)+r=(2x-1)\cdot\dfrac{q(x)}{2}+r\)。<br><b>商式</b>要除以 2，<b>餘式</b> \(r\) 不變。故錯誤。`},
  {id:"P04-14", tag:"P04", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(2x^3-5x^2+ax+b\) 除以 \(x-3\) 的商式為 \(2x^2+x+4\)，餘式為 \(3\)，則 \(a+b=\)＿＿＿＿。`, ans:"-8",
   reasons:[R_`展開 \((x-3)(2x^2+x+4)\) 時漏項`, "忘了加上餘式 3", R_`\(a\)、\(b\) 的正負號弄錯`], key:0,
   exp:R_`\((x-3)(2x^2+x+4)+3=2x^3+x^2+4x-6x^2-3x-12+3=2x^3-5x^2+x-9\)。<br>\(a=1\)，\(b=-9\)，\(a+b=-8\)。`},
  {id:"P04-15", tag:"P04", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(x^4+1\) 除以 \(2x+1\) 的商式的常數項為＿＿＿＿。`, ans:"-1/16",
   reasons:["缺項沒有全部補 0", R_`用 \(-\dfrac{1}{2}\) 做完綜合除法後，忘了把商式除以 2`, "分數乘加時正負號錯"], key:0,
   exp:R_`缺項都補 0，用 \(-\dfrac{1}{2}\) 做綜合除法：` + synDiv([1, 0, 0, 0, 1], VF(-1, 2)) + R_`對 \(x+\dfrac{1}{2}\) 的商式為 \(x^3-\dfrac{1}{2}x^2+\dfrac{1}{4}x-\dfrac{1}{8}\)，再除以 2 得對 \(2x+1\) 的商式，常數項 \(-\dfrac{1}{16}\)。`},
  {id:"P04-V1", tag:"P04", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:[R_`除以 \(x+a\) 時用 \(a\) 去乘加（正負號用反）`, "缺項沒有補 0", "乘完沒有加"], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-3, 3), c = [R.nz(-3, 3), R.int(-5, 5), R.int(-6, 6), R.int(-9, 9)];
     if (R.rand() < 0.4) c[2] = 0;   // 有時缺項
     const row = []; c.forEach((x, i) => row.push(i === 0 ? x : x + a * row[i - 1]));
     return {stem: R_`用綜合除法求 \(${poly(c)}\) 除以 \(${poly([1, -a])}\) 的餘式為＿＿＿＿。`, ans: String(row[3]),
       exp: (c[2] === 0 ? R_`缺 \(x\) 項補 0：` : "") + synDiv(c, a) + R_`餘式 \(${row[3]}\)。`};
   }},
  /* ===== 綜合除法填表題（type:"syn"）：學生照課本格式把直式填完 =====
     P04-S1～S3：除以 x−a；S4、S5：除以 ax−b（a≠1），最後一列要把商式係數除以 a；
     P06-S1～S3（在 p2.js）：連續綜合除法。格子代號見 window.SYNANS。 */
  ...[["P04-S1", "易", "基本分", 0], ["P04-S2", "中", "必考題", 1], ["P04-S3", "中", "陷阱題", 2], ["P04-S5", "中", "必考題", 4], ["P04-S4", "難", "拉分題", 3]].map(([id, level, cat, kind]) => ({
    id, tag: "P04", level, cat, type: "syn", vary: true,
    reasons: kind >= 3 ? [R_`用 \(\dfrac{b}{a}\) 做完綜合除法後，忘了把商式除以 \(a\)`, "乘加時正負號或分數算錯", R_`把餘式也除以 \(a\)`] :
      kind === 2 ? ["缺項沒有補 0，係數往前擠", R_`除以 \(x+a\) 時用 \(a\) 去乘（正負號用反）`, "乘完沒有加，直接寫下乘積"] :
      [R_`除以 \(x+a\) 時用 \(a\) 去乘（正負號用反）`, "乘完沒有加，直接寫下乘積", "第一個係數沒有直接拉下來"],
    key: 0,
    gen: R => { const V = window.VARY;
      let cs, A, miss = [], k = 1, div;
      if (kind === 0) { A = V.F(R.pick([1, 2, 3, -1, -2])); cs = [R.pick([1, 2, 3]), R.nz(-5, 5), R.nz(-6, 6), R.int(-9, 9)]; }
      else if (kind === 1) { A = V.F(R.pick([-1, -2, -3, 2, 3])); const d = R.pick([3, 4]); cs = [R.pick([1, -1, 2, -2])]; for (let i = 0; i < d; i++) cs.push(R.nz(-6, 6)); cs[d] = R.int(-9, 9); }
      else if (kind === 2) { A = V.F(R.pick([-1, -2, 1, 2, 3])); const d = R.pick([3, 4]); cs = [R.pick([1, 2, -1])]; for (let i = 0; i < d; i++) cs.push(R.nz(-5, 5));
        const m = 1 + Math.floor(R.rand() * (d - 1)); cs[m] = 0; miss = [m]; if (d === 4 && R.rand() < 0.4) { const m2 = m === 1 ? 3 : 1; cs[m2] = 0; miss.push(m2); } }
      else {   // 除以 kx−b：設計成商式係數是整數，f = (kx−b)Q + r
        k = kind === 4 ? 2 : R.pick([2, 3]); const b = R.pick([-2, -1, 1, 2].filter(x => V.gcd(x, k) === 1));
        const Q = [R.nz(-3, 3), R.int(-4, 4), R.nz(-4, 4)]; if (kind === 3 && R.rand() < 0.5) Q.push(R.int(-4, 4));
        const r = R.int(-6, 6), f = new Array(Q.length + 1).fill(0);
        Q.forEach((q, i) => { f[i] += k * q; f[i + 1] -= b * q; }); f[f.length - 1] += r;
        cs = f; A = V.F(b, k);
      }
      const T = window.SYNANS(cs, A, 1, k, miss), n = cs.length - 1;
      div = k === 1 ? poly([1, -A.n]) : poly([k, -A.n * k / A.d]);
      const Qtex = poly(T.quot), rem = T.rows[0].res[n];
      return {stem: R_`用綜合除法求 \(${poly(cs)}\) 除以 \(${div}\) 的商式與餘式。請把下面的直式填完${miss.length ? "（缺項要自己補上）" : ""}${k !== 1 ? R_`，最後一列填「除以 \(${k}\)」之後的商式係數` : ""}。`,
        syn: {cs, a: A, miss, layers: 1, k}, ans: T.ans,
        exp: (miss.length ? R_`缺項補 0：` : "") + (k === 1 ? "" : R_`\(${div}=${k}\left(x${A.n < 0 ? "+" : "-"}${V.fTex(V.F(Math.abs(A.n), A.d))}\right)\)，先用 \(${V.fTex(A)}\) 做綜合除法：`) + synDiv(cs, A) +
          (k === 1 ? R_`商式 \(${Qtex}\)，餘式 \(${V.fTex(rem)}\)。` : R_`得到的是除以 \(x${A.n < 0 ? "+" : "-"}${V.fTex(V.F(Math.abs(A.n), A.d))}\) 的商式 \(${poly(T.rows[0].res.slice(0, n))}\)；再把每個係數除以 \(${k}\)，得除以 \(${div}\) 的商式 \(${Qtex}\)，餘式 \(${V.fTex(rem)}\)（餘式不用除）。`)};
    }
  })),
  {id:"P04-V2", tag:"P04", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:[R_`用 \(\dfrac{b}{a}\) 做完綜合除法後，忘了把商式除以 \(a\)`, "乘加時正負號弄錯", R_`把餘式也除以 \(a\)`], key:0,
   gen: R => { const V = window.VARY;
     const a = R.pick([2, 3]), b = R.pick([-2, -1, 1, 2].filter(x => V.gcd(x, a) === 1)), p = R.nz(-3, 3), q = R.int(-4, 4), r = R.nz(-5, 5), s = R.int(-6, 6);
     // f = (ax-b)(px^2+qx+r) + s
     const f = [a * p, a * q - b * p, a * r - b * q, -b * r + s];
     const k = V.F(b, a), up = [a * p, a * q, a * r];   // 對 x-b/a 的商式係數
     return {stem: R_`\(${poly(f)}\) 除以 \(${poly([a, -b])}\) 的商式的常數項為＿＿＿＿。`, ans: String(r),
       exp: R_`\(${poly([a, -b])}=${a}\left(x-${V.fPar(k)}\right)\)，先用 \(${V.fTex(k)}\) 做綜合除法：` + synDiv(f, k) + R_`得商式 \(${poly(up)}\)、餘式 \(${s}\)。<br>再把商式除以 \(${a}\)：\(${poly([p, q, r])}\)，常數項 \(${r}\)。`};
   }},

  // ===== P05 除法原理求未知係數 =====
  {id:"P05-1", tag:"P05", level:"易", cat:"基本分", type:"num",
   stem:R_`若 \(x^2+5x+a=(x+2)(x+b)\) 對所有實數 \(x\) 都成立，則 \(a=\)＿＿＿＿。`, ans:"6",
   reasons:["展開右邊時一次項算錯", R_`直接令 \(a=2b\) 卻沒先求 \(b\)`, "只比較了一組係數"], key:0,
   exp:R_`右邊 \(=x^2+(2+b)x+2b\)。<br>比較 \(x\) 項：\(2+b=5\Rightarrow b=3\)；比較常數項：\(a=2b=6\)。`},
  {id:"P05-2", tag:"P05", level:"易", cat:"基本分", type:"num",
   stem:R_`若 \(3x^2-x+c=(x-1)(3x+2)+4\) 對所有實數 \(x\) 都成立，則 \(c=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`\((x-1)(3x+2)\) 的常數項算成 2`, "忘了加 4", "比較係數時看錯項"], key:0,
   exp:R_`右邊 \(=3x^2-x-2+4=3x^2-x+2\)，所以 \(c=2\)。<br>（也可以代 \(x=1\)：\(3-1+c=4\Rightarrow c=2\)。）`},
  {id:"P05-3", tag:"P05", level:"易", cat:"基本分", type:"mc",
   stem:R_`若 \(2x^3+ax^2+bx+1=(x^2+1)(2x-3)+(x+4)\) 對所有實數 \(x\) 都成立，則數對 \((a,b)\) 為何？`,
   opts:[R_`\((3,-3)\)`, R_`\((-3,2)\)`, R_`\((-3,1)\)`, R_`\((-3,3)\)`], ans:[3],
   reasons:[R_`忘了把餘式 \(x+4\) 加進去`, R_`展開 \((x^2+1)(2x-3)\) 時漏了 \(2x\)`, "比較係數時正負號弄錯"], key:0,
   exp:R_`右邊 \(=2x^3-3x^2+2x-3+x+4=2x^3-3x^2+3x+1\)。<br>\(a=-3\)，\(b=3\)。選 (4)。`},
  {id:"P05-4", tag:"P05", level:"易", cat:"基本分", type:"num",
   stem:R_`\(x^2-4x+k\) 除以 \(x-1\) 的商式為 \(x-3\)，餘式為 \(2\)，則 \(k=\)＿＿＿＿。`, ans:"5",
   reasons:["忘了加上餘式", R_`\((x-1)(x-3)\) 的常數項算成 \(-3\)`, R_`把商式的常數項當成 \(k\)`], key:0,
   exp:R_`被除式 = 除式 × 商式 + 餘式：\((x-1)(x-3)+2=x^2-4x+3+2=x^2-4x+5\)。<br>\(k=5\)。`},
  {id:"P05-5", tag:"P05", level:"易", cat:"基本分", type:"tf",
   stem:R_`若 \(ax^2+bx+c=2x^2-3x+1\) 對所有實數 \(x\) 都成立，則 \(a=2\)、\(b=-3\)、\(c=1\)。`, opts:TF, ans:[0],
   reasons:[R_`以為恆等式和方程式一樣只要某些 \(x\) 成立`, R_`沒注意 \(b\) 的正負號`, "以為係數不一定要相等"], key:0,
   exp:R_`兩多項式對<b>所有</b>實數 \(x\) 都相等，則同次項係數相等。<br>故 \(a=2\)、\(b=-3\)、\(c=1\)，正確。`},
  {id:"P05-6", tag:"P05", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^3+ax^2+bx+1=(x^2+2x-1)(x+c)+(2x+3)\) 對所有實數 \(x\) 都成立，則 \(a+b=\)＿＿＿＿。`, ans:"9",
   reasons:[R_`沒有先由常數項求出 \(c\)`, R_`展開右邊時 \(x\) 項漏了一組`, "忘了加上餘式"], key:0,
   exp:R_`右邊 \(=x^3+(c+2)x^2+(2c-1)x-c+2x+3=x^3+(c+2)x^2+(2c+1)x+(3-c)\)。<br>常數項：\(3-c=1\Rightarrow c=2\)。<br>\(a=c+2=4\)，\(b=2c+1=5\)，\(a+b=9\)。`},
  {id:"P05-7", tag:"P05", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^2+2x+3=a(x-1)^2+b(x-1)+c\) 對所有實數 \(x\) 都成立，則 \(a+b+c=\)＿＿＿＿。`, ans:"11",
   reasons:[R_`代 \(x=1\) 只得到 \(c\)，不知道該代什麼才得到 \(a+b+c\)`, R_`代 \(x=0\) 得到 \(a-b+c\)`, "展開比較係數時算錯"], key:0,
   exp:R_`要讓右邊變成 \(a+b+c\)，需要 \(x-1=1\)，即代 \(x=2\)：<br>左邊 \(4+4+3=11\)，所以 \(a+b+c=11\)。`},
  {id:"P05-8", tag:"P05", level:"中", cat:"必考題", type:"num",
   stem:R_`\(2x^3-x^2+ax+b\) 除以 \(x^2-1\) 的餘式為 \(3x+2\)，則 \(ab=\)＿＿＿＿。`, ans:"3",
   reasons:["長除法帶著文字係數時合併錯", R_`把餘式的常數項寫成 \(b+1\)`, "只用了一個條件"], key:0,
   exp:divTable(3, "x^2-1", {3: "2x", 2: "{}-1"}, {3: "2x^3", 2: "{}-x^2", 1: "{}+ax", 0: "{}+b"}, [{c: {3: "2x^3", 1: "{}-2x"}, u: [3, 1]}, {c: {2: "-x^2", 1: "{}+(a+2)x", 0: "{}+b"}}, {c: {2: "-x^2", 0: "{}+1"}, u: [2, 0]}, {c: {1: "(a+2)x", 0: "{}+(b-1)"}}]) + R_`餘式 \((a+2)x+(b-1)\)。<br>比較：\(a+2=3\Rightarrow a=1\)；\(b-1=2\Rightarrow b=3\)。\(ab=3\)。`},
  {id:"P05-9", tag:"P05", level:"中", cat:"必考題", type:"mc",
   stem:R_`\(f(x)\) 除以 \(x-2\) 的商式為 \(x^2+1\)，餘式為 \(3\)，則 \(f(x)\) 除以 \(x^2+1\) 的餘式為何？`,
   opts:[R_`\(x-2\)`, R_`\(3\)`, R_`\(3x-6\)`, R_`\(x+1\)`], ans:[1],
   reasons:["以為商式和除式互換後餘式也會跟著變", "以為要重新展開再做長除法而算錯", "把原來的除式當成新的餘式"], key:0,
   exp:R_`\(f(x)=(x-2)(x^2+1)+3=(x^2+1)(x-2)+3\)。<br>以 \(x^2+1\) 為除式時，商式 \(x-2\)，餘式 \(3\)（次數 0，小於 2 ✔）。選 (2)。`},
  {id:"P05-10", tag:"P05", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \((a-1)x^2+(b+2)x+(c-3)=0\) 對所有實數 \(x\) 都成立，則 \(a+b+c=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`以為只要代某個 \(x\) 值成立就好`, R_`解出 \(a\)、\(b\)、\(c\) 時正負號錯`, "以為方程式有解就夠了"], key:0,
   exp:R_`對所有 \(x\) 都成立，表示左邊是零多項式，各係數都是 0。<br>\(a=1\)，\(b=-2\)，\(c=3\)，\(a+b+c=2\)。`},
  {id:"P05-11", tag:"P05", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`若方程式 \(ax^2+bx+c=0\) 有一個解 \(x=1\)，則 \(a=b=c=0\)。`, opts:TF, ans:[1],
   reasons:[R_`把「有一個解」和「對所有 \(x\) 都成立」搞混`, "以為等號右邊是 0 就是零多項式", "沒有舉例檢查"], key:0,
   exp:R_`有一個解 \(x=1\) 只表示 \(a+b+c=0\)。<br>例如 \(x^2-1=0\) 有解 \(x=1\)，但 \(a=1\neq0\)。<br>只有「對所有 \(x\) 都成立」才能推出係數全為 0。故錯誤。`},
  {id:"P05-12", tag:"P05", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`若 \((x+1)(x+a)\) 與 \(x^2+bx-6\) 為同一個多項式，則數對 \((a,b)\) 為何？`,
   opts:[R_`\((6,7)\)`, R_`\((-6,5)\)`, R_`\((-6,-5)\)`, R_`\((6,-5)\)`], ans:[2],
   reasons:[R_`常數項 \(a=-6\) 的正負號沒注意`, R_`一次項 \(1+a\) 算成 \(1-a\)`, "只比較了常數項"], key:0,
   exp:R_`\((x+1)(x+a)=x^2+(1+a)x+a\)。<br>常數項：\(a=-6\)；一次項：\(b=1+a=-5\)。選 (3)。`},
  {id:"P05-13", tag:"P05", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若 \(x^2-3x+5=a(x+1)^2+b(x+1)+c\) 對所有實數 \(x\) 都成立，則 \(c=\)＿＿＿＿。`, ans:"9",
   reasons:[R_`代 \(x=0\) 而不是 \(x=-1\)，得到 5`, R_`代 \(x=-1\) 時 \((-1)^2\) 或 \(-3\times(-1)\) 的正負號算錯`, R_`以為 \(c\) 就是左邊的常數項`], key:0,
   exp:R_`要讓 \(a\)、\(b\) 兩項消失，代 \(x+1=0\)，即 \(x=-1\)：<br>左邊 \(1+3+5=9\)，所以 \(c=9\)。`},
  {id:"P05-14", tag:"P05", level:"難", cat:"拉分題", type:"num",
   stem:R_`若 \(x^4+ax^2+b\) 能被 \(x^2+x+1\) 整除，則 \(a+b=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`設商式時漏了 \(x\) 項`, R_`比較係數時 \(x^3\) 或 \(x\) 項沒有令為 0`, "以為整除只要常數項相等"], key:0,
   exp:R_`商式為二次，且首項 \(x^2\)。由 \(x^3\) 項係數為 0，可設商式 \(x^2-x+k\)：<br>\((x^2+x+1)(x^2-x+k)=x^4+kx^2+(k-1)x+k\)。<br>\(x\) 項：\(k-1=0\Rightarrow k=1\)，所以 \(a=1\)、\(b=1\)，\(a+b=2\)。`},
  {id:"P05-15", tag:"P05", level:"難", cat:"拉分題", type:"num",
   stem:R_`設 \(f(x)=x^3+ax^2+bx+c\)。已知 \(f(x)\) 除以 \(x^2-1\) 的餘式為 \(2x+3\)，且 \(f(0)=1\)，則 \(a+b+c=\)＿＿＿＿。`, ans:"4",
   reasons:["長除法帶著文字係數時合併錯", R_`沒用到 \(f(0)=c\) 這個條件`, R_`餘式常數項寫成 \(c-a\)`], key:0,
   exp:divTable(3, "x^2-1", {3: "x", 2: "{}+a"}, {3: "x^3", 2: "{}+ax^2", 1: "{}+bx", 0: "{}+c"}, [{c: {3: "x^3", 1: "{}-x"}, u: [3, 1]}, {c: {2: "ax^2", 1: "{}+(b+1)x", 0: "{}+c"}}, {c: {2: "ax^2", 0: "{}-a"}, u: [2, 0]}, {c: {1: "(b+1)x", 0: "{}+(c+a)"}}]) + R_`餘式 \((b+1)x+(c+a)\)。<br>\(b+1=2\Rightarrow b=1\)；\(c+a=3\)；又 \(f(0)=c=1\Rightarrow a=2\)。\(a+b+c=4\)。`},
  {id:"P05-V1", tag:"P05", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["展開右邊時一次項算錯", "常數項正負號錯", "只比較了一組係數"], key:0,
   gen: R => { const V = window.VARY;
     let m = 0, n = 0; do { m = R.nz(-7, 7); n = R.nz(-7, 7); } while (m + n === 0);
     const B = m + n, k = m * n;
     return {stem: R_`若 \(x^2${V.term(B, "x")}+k=(${poly([1, m])})(x+n)\) 對所有實數 \(x\) 都成立，則 \(k=\)＿＿＿＿。`, ans: String(k),
       exp: R_`右邊 \(=x^2+(${m}+n)x+${V.fPar(m)}n\)。<br>比較 \(x\) 項：\(${m}+n=${B}\Rightarrow n=${n}\)。<br>比較常數項：\(k=${m}\times${V.fPar(n)}=${k}\)。`};
   }},
  {id:"P05-V2", tag:"P05", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:[R_`不知道要代哪個 \(x\) 值`, R_`代 \(x=h\) 只得到 \(c\)`, "代值計算時正負號錯"], key:0,
   gen: R => { const V = window.VARY;
     const h = R.nz(-3, 3), p = R.int(-6, 6), q = R.int(-6, 6), t = h + 1, val = t * t + p * t + q;
     return {stem: R_`若 \(${poly([1, p, q])}=a${V.sq("x", h)}+b(${poly([1, -h])})+c\) 對所有實數 \(x\) 都成立，則 \(a+b+c=\)＿＿＿＿。`, ans: String(val),
       exp: R_`要讓右邊變成 \(a+b+c\)，需要 \(x-${V.fPar(h)}=1\)，即代 \(x=${t}\)：<br>左邊 \(=${V.fPar(t)}^2+${V.fPar(p)}\times${V.fPar(t)}+${V.fPar(q)}=${val}\)。`};
   }}
];
})();
/* 第三次段考 單元 08 多項式的除法原理：P06–P10 */
(function () {
const R_ = String.raw, poly = window.POLYTEX, synDiv = window.SYNDIV, TF = ["○ 正確", "✕ 錯誤"];
/* (x-h) 的多項式：cs 由高到低 → a(x-h)^3+b(x-h)^2+... */
function shiftTex(cs, h) {
  const V = window.VARY, n = cs.length - 1, base = h === 0 ? "x" : `(${poly([1, -h])})`; let s = "";
  cs.forEach((c, i) => { const d = n - i; s += V.term(c, d === 0 ? "" : d === 1 ? base : `${base}^{${d}}`, !s); });
  return s || "0";
}
/* 把 f(x) 表成 (x-h) 的多項式：回傳由高到低的係數 */
function shift(f, h) { const out = []; let cur = f.slice();
  while (cur.length) { const row = []; cur.forEach((c, i) => row.push(i === 0 ? c : c + h * row[i - 1])); out.unshift(row.pop()); cur = row; }
  return out; }
const evalP = (f, x) => f.reduce((a, c) => a * x + c, 0);
window.ADD_P2 = [
  // ===== P06 表成 (x−a) 的多項式 =====
  {id:"P06-1", tag:"P06", level:"易", cat:"基本分", type:"num",
   stem:R_`將 \(f(x)=x^2+3x+5\) 表成 \(a(x-1)^2+b(x-1)+c\) 的形式，則 \(b=\)＿＿＿＿。`, ans:"5",
   reasons:[R_`用 \(-1\) 做綜合除法`, R_`把第一次的餘式當成 \(b\)`, R_`以為 \(b\) 就是原式的 \(x\) 項係數 3`], key:0,
   exp:R_`用 \(1\) 連續做綜合除法：` + synDiv([1, 3, 5], 1, 2, ["c", "b", "a"]) + R_`\(f(x)=(x-1)^2+5(x-1)+9\)。`},
  {id:"P06-2", tag:"P06", level:"易", cat:"基本分", type:"num",
   stem:R_`將 \(f(x)=2x^2-x+3\) 表成 \(a(x+1)^2+b(x+1)+c\) 的形式，則 \(c=\)＿＿＿＿。`, ans:"6",
   reasons:[R_`代 \(x=1\) 而不是 \(x=-1\)`, R_`以為 \(c\) 就是原式的常數項 3`, R_`\(-(-1)\) 的正負號算錯`], key:0,
   exp:R_`代 \(x=-1\)，右邊只剩 \(c\)：\(c=f(-1)=2+1+3=6\)。`},
  {id:"P06-3", tag:"P06", level:"易", cat:"基本分", type:"mc",
   stem:R_`將 \(x^3\) 表成 \(x-1\) 的多項式，下列何者正確？`,
   opts:[R_`\((x-1)^3+1\)`, R_`\((x-1)^3+3(x-1)^2+3(x-1)\)`, R_`\((x-1)^3-3(x-1)^2+3(x-1)-1\)`, R_`\((x-1)^3+3(x-1)^2+3(x-1)+1\)`], ans:[3],
   reasons:[R_`以為 \(x^3\) 直接等於 \((x-1)^3+1\)`, "連續綜合除法時漏了最後一個餘式", R_`把 \((t+1)^3\) 和 \((t-1)^3\) 搞混`], key:0,
   exp:R_`用 \(1\) 連續做綜合除法（缺項補 0）：` + synDiv([1, 0, 0, 0], 1, 3) + R_`\(x^3=(x-1)^3+3(x-1)^2+3(x-1)+1\)。選 (4)。`},
  {id:"P06-4", tag:"P06", level:"易", cat:"基本分", type:"tf",
   stem:R_`將 \(f(x)\) 用連續綜合除法表成 \(x-a\) 的多項式時，第一次綜合除法得到的餘式，就是展開式的常數項。`, opts:TF, ans:[0],
   reasons:["把各次餘式對應的位置記反", "以為最後一次的商才是常數項", R_`不知道常數項就是 \(f(a)\)`], key:0,
   exp:R_`\(f(x)=\cdots+c(x-a)+d\)，代 \(x=a\) 得 \(d=f(a)\)，正好是第一次除以 \(x-a\) 的餘式。故正確。`},
  {id:"P06-5", tag:"P06", level:"易", cat:"基本分", type:"num",
   stem:R_`將 \(f(x)=x^3-2x+4\) 表成 \(a(x-2)^3+b(x-2)^2+c(x-2)+d\) 的形式，則 \(d=\)＿＿＿＿。`, ans:"8",
   reasons:[R_`代 \(x=-2\)`, R_`缺 \(x^2\) 項，綜合除法沒有補 0`, R_`以為 \(d\) 是原式的常數項 4`], key:0,
   exp:R_`\(d=f(2)=8-4+4=8\)。`},
  {id:"P06-6", tag:"P06", level:"中", cat:"必考題", type:"num",
   stem:R_`將 \(f(x)=x^3-2x+4\) 表成 \(a(x-2)^3+b(x-2)^2+c(x-2)+d\) 的形式，則 \(c=\)＿＿＿＿。`, ans:"10",
   reasons:[R_`缺 \(x^2\) 項沒有補 0`, "把第一次與第二次的餘式位置弄反", "第二次綜合除法用錯了係數列"], key:0,
   exp:R_`缺 \(x^2\) 項補 0，用 \(2\) 連續做綜合除法：` + synDiv([1, 0, -2, 4], 2, 3, ["d", "c", "b", "a"]) + R_`\(f(x)=(x-2)^3+6(x-2)^2+10(x-2)+8\)。`},
  {id:"P06-7", tag:"P06", level:"中", cat:"必考題", type:"num",
   stem:R_`將 \(f(x)=2x^3+x^2-3x+1\) 表成 \(a(x+1)^3+b(x+1)^2+c(x+1)+d\) 的形式，則 \(b=\)＿＿＿＿。`, ans:"-5",
   reasons:[R_`用 \(1\) 而不是 \(-1\) 做綜合除法`, R_`把 \(b\)、\(c\) 的位置弄反`, "乘加時正負號錯"], key:0,
   exp:R_`用 \(-1\) 連續做綜合除法：` + synDiv([2, 1, -3, 1], -1, 3, ["d", "c", "b", "a"]) + R_`\(f(x)=2(x+1)^3-5(x+1)^2+(x+1)+3\)。`},
  {id:"P06-8", tag:"P06", level:"中", cat:"必考題", type:"num",
   stem:R_`設 \(f(x)=x^3-3x^2+4x-1\)。先把 \(f(x)\) 表成 \(x-1\) 的多項式，再求 \(f(1.1)=\)＿＿＿＿。`, ans:"1.101",
   reasons:["展開式的係數算錯", R_`代入時用 \(x-1=1.1\) 而不是 \(0.1\)`, R_`\(0.1^3\) 算成 0.01`], key:0,
   exp:R_`用 \(1\) 連續做綜合除法：` + synDiv([1, -3, 4, -1], 1, 3) + R_`得 \(f(x)=(x-1)^3+0\cdot(x-1)^2+(x-1)+1\)。<br>\(x=1.1\) 時 \(x-1=0.1\)：\(f(1.1)=0.001+0.1+1=1.101\)。`},
  {id:"P06-9", tag:"P06", level:"中", cat:"必考題", type:"mc",
   stem:R_`將 \(x^2-x+1\) 表成 \(x-2\) 的多項式，下列何者正確？`,
   opts:[R_`\((x-2)^2+5(x-2)+3\)`, R_`\((x-2)^2+3(x-2)+1\)`, R_`\((x-2)^2+3(x-2)+3\)`, R_`\((x-2)^2-3(x-2)+3\)`], ans:[2],
   reasons:["連續綜合除法時第二次用錯係數列", R_`代 \(x=t+2\) 展開時漏項`, "常數項只用了原式的常數項"], key:0,
   exp:R_`用 \(2\) 連續做綜合除法：` + synDiv([1, -1, 1], 2, 2) + R_`\(x^2-x+1=(x-2)^2+3(x-2)+3\)。選 (3)。`},
  {id:"P06-10", tag:"P06", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^3+px^2+qx+r=(x-1)^3+2(x-1)^2-3(x-1)+4\) 對所有實數 \(x\) 都成立，則 \(p+q+r=\)＿＿＿＿。`, ans:"3",
   reasons:["沒想到用代值，硬展開算錯", R_`代 \(x=1\) 後忘了左邊還有 \(1\)（\(x^3\) 項）`, R_`代 \(x=0\) 而不是 \(x=1\)`], key:0,
   exp:R_`代 \(x=1\)：左邊 \(1+p+q+r\)，右邊 \(4\)。<br>\(1+p+q+r=4\Rightarrow p+q+r=3\)。`},
  {id:"P06-11", tag:"P06", level:"中", cat:"陷阱題", type:"num",
   stem:R_`將 \(f(x)=x^2+4x+1\) 表成 \(a(x+2)^2+b(x+2)+c\) 的形式，則 \(b=\)＿＿＿＿。`, ans:"0",
   reasons:[R_`用 \(2\) 而不是 \(-2\) 做綜合除法`, R_`以為 \(b\) 不可能是 0，懷疑算錯而改答案`, R_`把 \(b\)、\(c\) 的位置弄反`], key:0,
   exp:R_`用 \(-2\) 連續做綜合除法：` + synDiv([1, 4, 1], -2, 2, ["c", "b", "a"]) + R_`\(f(x)=(x+2)^2+0\cdot(x+2)-3\)，所以 \(b=0\)（就是配方 \((x+2)^2-3\)）。`},
  {id:"P06-12", tag:"P06", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`將 \(x^3+1\) 表成 \(x-1\) 的多項式，則 \((x-1)^3\) 的係數為 \(1\)，常數項為 \(1\)。`, opts:TF, ans:[1],
   reasons:[R_`以為常數項不會變，仍是原式的 1`, R_`沒有實際代 \(x=1\) 求常數項`, "連續綜合除法時漏掉補 0"], key:0,
   exp:R_`常數項 \(=f(1)=1+1=2\)，不是 1。<br>\(x^3+1=(x-1)^3+3(x-1)^2+3(x-1)+2\)。故錯誤。`},
  {id:"P06-13", tag:"P06", level:"中", cat:"陷阱題", type:"mc",
   stem:R_`用 \(a\) 對三次多項式 \(f(x)\) 連續做綜合除法，依序得到餘式 \(r_1\)、\(r_2\)、\(r_3\)，最後的商為 \(k\)。則 \(f(x)=\)？`,
   opts:[R_`\(k(x-a)^3+r_1(x-a)^2+r_2(x-a)+r_3\)`, R_`\(k(x-a)^3+r_3(x-a)^2+r_2(x-a)+r_1\)`, R_`\(r_1(x-a)^3+r_2(x-a)^2+r_3(x-a)+k\)`, R_`\(r_3(x-a)^3+r_2(x-a)^2+r_1(x-a)+k\)`], ans:[1],
   reasons:["把餘式出現的順序和次數由高到低的順序對錯", "以為最後的商是常數項", R_`沒有用常數項 = \(f(a)\) 來檢查`], key:0,
   exp:R_`第一次的餘式 \(r_1=f(a)\) 是常數項，之後的餘式次數依序升高，最後的商 \(k\) 是 \((x-a)^3\) 的係數。<br>\(f(x)=k(x-a)^3+r_3(x-a)^2+r_2(x-a)+r_1\)。選 (2)。`},
  {id:"P06-14", tag:"P06", level:"難", cat:"拉分題", type:"num",
   stem:R_`設 \(f(x)=x^4-4x^3+6x^2-4x+5\)，則 \(f(1.1)=\)＿＿＿＿。`, ans:"4.0001",
   reasons:[R_`沒看出 \(f(x)=(x-1)^4+4\)，直接代 1.1 算錯`, R_`\(0.1^4\) 算成 0.001`, "連續綜合除法時係數算錯"], key:0,
   exp:R_`用 \(1\) 連續做綜合除法：` + synDiv([1, -4, 6, -4, 5], 1, 4) + R_`\(f(1.1)=0.1^4+4=0.0001+4=4.0001\)。`},
  {id:"P06-15", tag:"P06", level:"難", cat:"拉分題", type:"num",
   stem:R_`將 \(f(x)=2x^3-9x^2+12x-3\) 表成 \(a(x-2)^3+b(x-2)^2+c(x-2)+d\) 的形式，則 \(a+b+c+d=\)＿＿＿＿。`, ans:"6",
   reasons:["沒想到代值，四個係數逐一算錯", R_`代 \(x=2\) 只得到 \(d\)`, R_`代 \(x=1\) 得到 \(-a+b-c+d\)`], key:0,
   exp:R_`要讓右邊變成 \(a+b+c+d\)，需要 \(x-2=1\)，代 \(x=3\)：<br>\(f(3)=54-81+36-3=6\)。`},
  {id:"P06-V1", tag:"P06", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["綜合除法用的數正負號弄反", R_`把第一次的餘式當成 \(b\)`, R_`以為 \(b\) 是原式的 \(x\) 項係數`], key:0,
   gen: R => { const V = window.VARY;
     const h = R.nz(-3, 3), p = R.int(-6, 6), q = R.int(-6, 6), f = [1, p, q], s = shift(f, h);
     return {stem: R_`將 \(f(x)=${poly(f)}\) 表成 \(a${V.sq("x", h)}+b(${poly([1, -h])})+c\) 的形式，則 \(b=\)＿＿＿＿。`, ans: String(s[1]),
       exp: R_`用 \(${h}\) 連續做綜合除法：` + synDiv(f, h, 2, ["c", "b", "a"]) + R_`\(f(x)=${shiftTex(s, h)}\)。`};
   }},
  {id:"P06-V2", tag:"P06", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["缺項沒有補 0", "把各次餘式的位置對錯", "綜合除法用的數正負號弄反"], key:0,
   gen: R => { const V = window.VARY;
     const h = R.nz(-2, 2), f = [1, R.int(-5, 5), R.int(-6, 6), R.int(-6, 6)], s = shift(f, h);
     const r1 = [], c1 = f; c1.forEach((c, i) => r1.push(i === 0 ? c : c + h * r1[i - 1]));
     const q1 = r1.slice(0, 3), r2 = []; q1.forEach((c, i) => r2.push(i === 0 ? c : c + h * r2[i - 1]));
     return {stem: R_`將 \(f(x)=${poly(f)}\) 表成 \(a${h === 0 ? "x" : `(${poly([1, -h])})`}^3+b${V.sq("x", h)}+c(${poly([1, -h])})+d\) 的形式，則 \(c=\)＿＿＿＿。`, ans: String(s[2]),
       exp: R_`用 \(${h}\) 連續做綜合除法（缺項補 0）：` + synDiv(f, h, 3, ["d", "c", "b", "a"]) + R_`\(f(x)=${shiftTex(s, h)}\)。`};
   }},
  /* ===== 連續綜合除法填表題（type:"syn"，layers＝做幾層） ===== */
  ...[["P06-S1", "易", "基本分", 0], ["P06-S2", "中", "必考題", 1], ["P06-S3", "中", "陷阱題", 2], ["P06-S4", "難", "拉分題", 3]].map(([id, level, cat, kind]) => ({
    id, tag: "P06", level, cat, type: "syn", vary: true,
    reasons: kind === 3 ? ["做完一層綜合除法後，忘了把商式除以 2 就做下一層", "把餘式也除以 2", "綜合除法用的數正負號弄反"] : kind === 2 ? ["缺項沒有補 0", "每一層的餘式對應錯位置", "綜合除法用的數正負號弄反"] :
      ["綜合除法用的數正負號弄反", "下一層沒有用上一層的商式（把餘式也帶下去）", "每一層的餘式對應錯位置"],
    key: 0,
    gen: R => { const V = window.VARY;
      let h, cs, miss = [];
      if (kind === 3) {   // 表成 (2x−b) 的多項式：f = a(2x−b)³ + b(2x−b)² + c(2x−b) + d，係數取小整數
        const b0 = R.pick([1, -1]), A = V.F(b0, 2), dv = poly([2, -b0]);
        const co = [R.pick([1, -1]), R.int(-3, 3), R.nz(-3, 3), R.int(-5, 5)];   // a, b, c, d
        const mulp = (p, q) => { const r = Array(p.length + q.length - 1).fill(0); p.forEach((x, i) => q.forEach((y, j) => { r[i + j] += x * y; })); return r; };
        cs = [0, 0, 0, 0]; let pw = [1];
        for (let e = 0; e <= 3; e++) { const c = co[3 - e]; pw.forEach((x, i) => { cs[3 - (pw.length - 1 - i)] += c * x; }); pw = mulp(pw, [2, -b0]); }
        const T = window.SYNANS(cs, A, 3, 2, []), labs = ["d", "c", "b", "a"];
        let res = ""; co.forEach((c, i) => { const d = 3 - i; res += V.term(c, d === 0 ? "" : d === 1 ? `(${dv})` : `(${dv})^{${d}}`, !res); });
        const hT = V.fTex(A);
        return {stem: R_`用連續綜合除法把 \(f(x)=${poly(cs)}\) 表成 \(a(${dv})^{3}+b(${dv})^{2}+c(${dv})+d\) 的形式。請把下面的直式填完：每一層用 \(${hT}\) 做完綜合除法後，把商式係數各除以 2 填在「\(\div 2\)」那一列，再拿它做下一層。`,
          syn: {cs, a: A, miss: [], layers: 3, k: 2, labels: labs}, ans: T.ans,
          exp: R_`因為 \(f(x)=\left(x${b0 > 0 ? "-" : "+"}\dfrac{1}{2}\right)Q(x)+r=(${dv})\cdot\dfrac{Q(x)}{2}+r\)，所以每一層做完綜合除法，商式要除以 2 再做下一層（餘式不用除）：` + synDiv(cs, A, 3, labs, 2) + R_`所以 \(f(x)=${res}\)。`};
      }
      if (kind === 0) { h = R.pick([1, 2, -1]); cs = [1, R.int(-5, 5), R.int(-6, 6), R.int(-6, 6)]; }
      else if (kind === 1) { h = R.pick([-2, -1, 2, 3]); cs = [R.pick([1, 2, -1]), R.nz(-6, 6), R.int(-6, 6), R.int(-8, 8)]; if (R.rand() < 0.35) cs.push(R.int(-6, 6)); }
      else { h = R.pick([1, -1, 2, -2]); cs = [1, 0, R.nz(-5, 5), R.int(-6, 6)]; miss = [1]; if (R.rand() < 0.5) { cs = [1, R.nz(-4, 4), 0, R.nz(-6, 6)]; miss = [2]; } }
      const n = cs.length - 1, T = window.SYNANS(cs, V.F(h), n, 1, miss), sh = shift(cs, h);
      const letters = "abcde".slice(0, n + 1).split(""), form = letters.map((L, i) => { const d = n - i; return d === 0 ? L : `${L}${d === 1 ? `(${poly([1, -h])})` : `(${poly([1, -h])})^{${d}}`}`; }).join("+");
      return {stem: R_`用連續綜合除法把 \(f(x)=${poly(cs)}\) 表成 \(${form}\) 的形式。請把下面的直式填完${miss.length ? "（缺項要自己補上）" : ""}。`,
        syn: {cs, a: V.F(h), miss, layers: n, k: 1, labels: letters.slice().reverse()}, ans: T.ans,
        exp: R_`用 \(${h}\) 連續做綜合除法${miss.length ? "（缺項補 0）" : ""}：` + synDiv(cs, h, n, letters.slice().reverse()) + R_`所以 \(f(x)=${shiftTex(sh, h)}\)。`};
    }
  })),

  // ===== P07 餘式定理 =====
  {id:"P07-1", tag:"P07", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)=x^3-2x^2+5x-3\) 除以 \(x-2\) 的餘式為＿＿＿＿。`, ans:"7",
   reasons:[R_`代 \(x=-2\)`, "代入計算時次方算錯", "以為要做長除法，過程中算錯"], key:0,
   exp:R_`餘式定理：餘式 \(=f(2)=8-8+10-3=7\)。`},
  {id:"P07-2", tag:"P07", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)=2x^3+x^2-4\) 除以 \(x+1\) 的餘式為＿＿＿＿。`, ans:"-5",
   reasons:[R_`代 \(x=1\)`, R_`\((-1)^3\) 的正負號算錯`, R_`\((-1)^2\) 算成 \(-1\)`], key:0,
   exp:R_`\(x+1=x-(-1)\)，餘式 \(=f(-1)=-2+1-4=-5\)。`},
  {id:"P07-3", tag:"P07", level:"易", cat:"基本分", type:"tf",
   stem:R_`多項式 \(f(x)\) 除以 \(2x-1\) 的餘式為 \(f\left(\dfrac{1}{2}\right)\)。`, opts:TF, ans:[0],
   reasons:[R_`以為要代 \(x=2\) 或 \(x=1\)`, "以為餘式要再除以 2", R_`以為餘式定理只能用在 \(x-a\)`], key:0,
   exp:R_`\(f(x)=(2x-1)q(x)+r\)，代 \(x=\dfrac{1}{2}\) 得 \(r=f\left(\dfrac{1}{2}\right)\)。故正確。`},
  {id:"P07-4", tag:"P07", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)=x^{100}-3x+2\) 除以 \(x-1\) 的餘式為＿＿＿＿。`, ans:"0",
   reasons:["以為次數很高就要做長除法", R_`\(1^{100}\) 算成 100`, R_`代 \(x=-1\)`], key:0,
   exp:R_`餘式 \(=f(1)=1-3+2=0\)。（所以 \(x-1\) 是 \(f(x)\) 的因式。）`},
  {id:"P07-5", tag:"P07", level:"易", cat:"基本分", type:"mc",
   stem:R_`\(f(x)=4x^2-3x+1\) 除以 \(2x+1\) 的餘式為何？`,
   opts:[R_`\(\dfrac{3}{2}\)`, R_`\(2\)`, R_`\(\dfrac{7}{2}\)`, R_`\(-\dfrac{1}{2}\)`], ans:[2],
   reasons:[R_`代 \(x=\dfrac{1}{2}\) 而不是 \(-\dfrac{1}{2}\)`, R_`代 \(x=-1\)`, R_`\(-3\times\left(-\dfrac{1}{2}\right)\) 的正負號算錯`], key:0,
   exp:R_`餘式 \(=f\left(-\dfrac{1}{2}\right)=4\cdot\dfrac{1}{4}+\dfrac{3}{2}+1=\dfrac{7}{2}\)。選 (3)。`},
  {id:"P07-6", tag:"P07", level:"中", cat:"必考題", type:"num",
   stem:R_`\(f(x)=x^3+ax^2-2x+1\) 除以 \(x+2\) 的餘式為 \(9\)，則 \(a=\)＿＿＿＿。`, ans:"3",
   reasons:[R_`代 \(x=2\)`, R_`\(-2\times(-2)\) 的正負號算錯`, "移項時算錯"], key:0,
   exp:R_`\(f(-2)=-8+4a+4+1=4a-3=9\Rightarrow a=3\)。`},
  {id:"P07-7", tag:"P07", level:"中", cat:"必考題", type:"num",
   stem:R_`\((2x^2-x-2)^3\) 展開後，所有係數的和為＿＿＿＿。`, ans:"-1",
   reasons:[R_`以為係數和要代 \(x=0\)`, R_`\((-1)^3\) 算成 1`, "以為要真的展開"], key:0,
   exp:R_`係數和 \(=f(1)=(2-1-2)^3=(-1)^3=-1\)。`},
  {id:"P07-8", tag:"P07", level:"中", cat:"必考題", type:"num",
   stem:R_`設 \(f(x)=2x^4-7x^3+3x^2+5x-4\)，則 \(f(3)=\)＿＿＿＿。（提示：可用綜合除法）`, ans:"11",
   reasons:["乘加時抄錯數字", R_`\(3^4\)、\(3^3\) 算錯`, R_`用 \(-3\) 做綜合除法`], key:0,
   exp:R_`\(f(3)\) 就是 \(f(x)\) 除以 \(x-3\) 的餘式。用 \(3\) 做綜合除法：` + synDiv([2, -7, 3, 5, -4], 3) + R_`\(f(3)=11\)。`},
  {id:"P07-9", tag:"P07", level:"中", cat:"必考題", type:"num",
   stem:R_`\(f(x)=ax^3+bx+5\) 除以 \(x-2\) 的餘式為 \(3\)，則 \(f(x)\) 除以 \(x+2\) 的餘式為＿＿＿＿。`, ans:"7",
   reasons:[R_`以為一個條件解不出 \(a\)、\(b\) 就放棄`, R_`沒發現 \(f(-2)\) 的前兩項正好是 \(f(2)\) 的相反數`, "常數項 5 也跟著變號"], key:0,
   exp:R_`\(f(2)=8a+2b+5=3\Rightarrow8a+2b=-2\)。<br>\(f(-2)=-8a-2b+5=-(8a+2b)+5=2+5=7\)。`},
  {id:"P07-10", tag:"P07", level:"中", cat:"必考題", type:"mc",
   stem:R_`\(f(x)=x^3-4x+7\) 除以 \(x+3\) 的餘式等於下列何者？`,
   opts:[R_`\(f(3)\)`, R_`\(f(-3)\)`, R_`\(-f(3)\)`, R_`\(f\left(\dfrac{1}{3}\right)\)`], ans:[1],
   reasons:[R_`看到 \(+3\) 就代 \(3\)`, "以為餘式要加負號", "把除式的常數當成倒數"], key:0,
   exp:R_`\(x+3=x-(-3)\)，餘式 \(=f(-3)=-27+12+7=-8\)。選 (2)。`},
  {id:"P07-11", tag:"P07", level:"中", cat:"陷阱題", type:"num",
   stem:R_`\(f(x)=x^3+2x-1\) 除以 \(2x-4\) 的餘式為＿＿＿＿。`, ans:"11",
   reasons:["以為除式有係數 2，餘式要除以 2", R_`代 \(x=4\) 或 \(x=-2\)`, R_`代 \(x=\dfrac{1}{2}\)`], key:0,
   exp:R_`令 \(2x-4=0\Rightarrow x=2\)。餘式 \(=f(2)=8+4-1=11\)（餘式不用除以 2）。`},
  {id:"P07-12", tag:"P07", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`多項式 \(f(x)\) 除以 \(x+2\) 的餘式為 \(f(2)\)。`, opts:TF, ans:[1],
   reasons:[R_`看到 \(+2\) 就代 2`, R_`不知道要令除式 \(=0\) 找代入的值`, "以為正負號不影響"], key:0,
   exp:R_`令 \(x+2=0\Rightarrow x=-2\)，餘式為 \(f(-2)\)。故錯誤。`},
  {id:"P07-13", tag:"P07", level:"中", cat:"陷阱題", type:"num",
   stem:R_`\(f(x)=x^3-3x^2+4\) 除以 \(3-x\) 的餘式為＿＿＿＿。`, ans:"4",
   reasons:[R_`以為除式 \(3-x\) 要代 \(x=-3\)`, "以為除式寫反，餘式要變號", R_`代入時 \(-3x^2\) 算錯`], key:0,
   exp:R_`令 \(3-x=0\Rightarrow x=3\)。餘式 \(=f(3)=27-27+4=4\)。`},
  {id:"P07-14", tag:"P07", level:"難", cat:"拉分題", type:"num",
   stem:R_`\((x^2+2x-2)^3\) 展開後，所有<b>奇次項</b>係數的和為＿＿＿＿。`, ans:"14",
   reasons:[R_`只算了 \(f(1)\)，沒有搭配 \(f(-1)\)`, R_`把 \(\dfrac{f(1)+f(-1)}{2}\)（偶次項和）當成奇次項和`, R_`\(f(-1)=(-3)^3\) 算錯`], key:0,
   exp:R_`設 \(f(x)=(x^2+2x-2)^3\)。<br>\(f(1)=1^3=1\)＝偶次項和＋奇次項和；\(f(-1)=(1-2-2)^3=-27\)＝偶次項和－奇次項和。<br>奇次項和 \(=\dfrac{f(1)-f(-1)}{2}=\dfrac{1+27}{2}=14\)。`},
  {id:"P07-15", tag:"P07", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(f(x)=x^{2026}+x^{2025}-x+3\) 除以 \(x+1\) 的餘式為＿＿＿＿。`, ans:"4",
   reasons:[R_`\((-1)^{2026}\)、\((-1)^{2025}\) 的正負號判斷錯`, R_`代 \(x=1\)`, R_`\(-x\) 代入 \(-1\) 時忘了變號`], key:0,
   exp:R_`餘式 \(=f(-1)=(-1)^{2026}+(-1)^{2025}-(-1)+3=1-1+1+3=4\)。`},
  {id:"P07-V1", tag:"P07", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["代入的值正負號用反", "代入計算時次方算錯", "以為要做長除法而算錯"], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-3, 3), f = [R.nz(-3, 3), R.int(-5, 5), R.int(-6, 6), R.int(-9, 9)], r = evalP(f, a);
     return {stem: R_`\(f(x)=${poly(f)}\) 除以 \(${poly([1, -a])}\) 的餘式為＿＿＿＿。`, ans: String(r),
       exp: R_`令 \(${poly([1, -a])}=0\Rightarrow x=${a}\)。<br>餘式 \(=f(${a})=${V.fPar(f[0])}\cdot${V.fPar(a)}^3+${V.fPar(f[1])}\cdot${V.fPar(a)}^2+${V.fPar(f[2])}\cdot${V.fPar(a)}+${V.fPar(f[3])}=${r}\)。`};
   }},
  {id:"P07-V2", tag:"P07", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["代入的值正負號用反", R_`移項解 \(k\) 時算錯`, R_`忘了 \(k\) 要乘上 \(a^2\)`], key:0,
   gen: R => { const V = window.VARY;
     const a = R.nz(-3, 3), k = R.nz(-5, 5), p = R.int(-6, 6), q = R.int(-9, 9), r = a ** 3 + k * a * a + p * a + q;
     return {stem: R_`\(f(x)=x^3+kx^2${V.term(p, "x")}${V.term(q, "")}\) 除以 \(${poly([1, -a])}\) 的餘式為 \(${r}\)，則 \(k=\)＿＿＿＿。`, ans: String(k),
       exp: R_`\(f(${a})=${V.fPar(a)}^3+k\cdot${V.fPar(a)}^2+${V.fPar(p)}\cdot${V.fPar(a)}+${V.fPar(q)}=${a ** 3 + p * a + q}+${a * a}k=${r}\)<br>\(\Rightarrow ${a * a}k=${r - (a ** 3 + p * a + q)}\Rightarrow k=${k}\)。`};
   }},

  // ===== P08 除以二次式的餘式 =====
  {id:"P08-1", tag:"P08", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)\) 除以 \((x-1)(x-2)\) 的餘式為 \(3x+1\)，則 \(f(2)=\)＿＿＿＿。`, ans:"7",
   reasons:[R_`以為 \(f(2)\) 要知道商式才能算`, R_`代 \(x=2\) 時代錯式子`, R_`以為 \(f(2)=0\)`], key:0,
   exp:R_`\(f(x)=(x-1)(x-2)q(x)+3x+1\)，代 \(x=2\)：第一項為 0，\(f(2)=3\cdot2+1=7\)。`},
  {id:"P08-2", tag:"P08", level:"易", cat:"基本分", type:"tf",
   stem:R_`多項式 \(f(x)\) 除以 \((x-1)(x+3)\) 的餘式，可以設為 \(ax+b\)。`, opts:TF, ans:[0],
   reasons:["以為餘式一定是常數", "以為餘式要設成二次式", "忘了餘式次數要小於除式"], key:0,
   exp:R_`除式是二次，餘式為 0 或次數小於 2，所以可以設為 \(ax+b\)（\(a\)、\(b\) 可以是 0）。故正確。`},
  {id:"P08-3", tag:"P08", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)\) 除以 \(x-1\) 的餘式為 \(4\)，除以 \(x-3\) 的餘式為 \(8\)。若 \(f(x)\) 除以 \((x-1)(x-3)\) 的餘式為 \(ax+b\)，則 \(a=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`列式時把 \(f(1)\)、\(f(3)\) 對應錯`, "解聯立時相減的順序錯", R_`以為餘式就是 \(4+8\)`], key:0,
   exp:R_`\(f(1)=a+b=4\)，\(f(3)=3a+b=8\)。相減：\(2a=4\Rightarrow a=2\)（\(b=2\)）。`},
  {id:"P08-4", tag:"P08", level:"易", cat:"基本分", type:"num",
   stem:R_`\(f(x)\) 除以 \(x^2-4\) 的餘式為 \(2x-3\)，則 \(f(x)\) 除以 \(x+2\) 的餘式為＿＿＿＿。`, ans:"-7",
   reasons:[R_`代 \(x=2\)`, R_`沒想到 \(x^2-4=(x+2)(x-2)\)`, R_`以為餘式還是 \(2x-3\)`], key:0,
   exp:R_`\(f(x)=(x+2)(x-2)q(x)+2x-3\)。<br>除以 \(x+2\) 的餘式 \(=f(-2)=-4-3=-7\)。`},
  {id:"P08-5", tag:"P08", level:"易", cat:"基本分", type:"tf",
   stem:R_`若 \(f(x)\) 除以 \((x-1)(x-2)\) 的餘式為 \(r(x)\)，則 \(r(1)=f(1)\)。`, opts:TF, ans:[0],
   reasons:["沒有寫出除法原理的等式", R_`以為 \(r(1)\) 一定是 0`, R_`把 \(f\) 和 \(r\) 搞混`], key:0,
   exp:R_`\(f(x)=(x-1)(x-2)q(x)+r(x)\)，代 \(x=1\)：\(f(1)=0+r(1)\)。故正確。`},
  {id:"P08-6", tag:"P08", level:"中", cat:"必考題", type:"num",
   stem:R_`\(f(x)\) 除以 \(x+1\) 的餘式為 \(-3\)，除以 \(x-2\) 的餘式為 \(6\)。若 \(f(x)\) 除以 \(x^2-x-2\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans:"3",
   reasons:[R_`沒發現 \(x^2-x-2=(x-2)(x+1)\)`, R_`\(f(-1)=-a+b\) 寫成 \(a+b\)`, "解聯立時算錯"], key:0,
   exp:R_`\(x^2-x-2=(x-2)(x+1)\)。<br>\(f(-1)=-a+b=-3\)，\(f(2)=2a+b=6\)。相減：\(3a=9\Rightarrow a=3\)，\(b=0\)。<br>\(a+b=3\)。`},
  {id:"P08-7", tag:"P08", level:"中", cat:"必考題", type:"num",
   stem:R_`\(f(x)=x^5-2x^3+x+4\) 除以 \(x^2-1\) 的餘式為＿＿＿＿。`, ans:"4",
   reasons:[R_`只算了 \(f(1)\) 就當成餘式`, R_`\(f(-1)\) 的正負號算錯`, "以為要做長除法而算錯"], key:0,
   exp:R_`設餘式 \(ax+b\)。\(f(1)=1-2+1+4=4=a+b\)；\(f(-1)=-1+2-1+4=4=-a+b\)。<br>得 \(a=0\)、\(b=4\)，餘式為 \(4\)。`},
  {id:"P08-8", tag:"P08", level:"中", cat:"必考題", type:"num",
   stem:R_`\(x^{10}+3\) 除以 \(x^2-x\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans:"4",
   reasons:[R_`沒想到 \(x^2-x=x(x-1)\)，要代 \(x=0\) 和 \(x=1\)`, R_`以為 \(x^{10}\) 除以 \(x^2-x\) 一定要長除`, R_`\(a\)、\(b\) 解反`], key:0,
   exp:R_`\(x^2-x=x(x-1)\)。代 \(x=0\)：\(3=b\)；代 \(x=1\)：\(4=a+b\)。<br>所以 \(a+b=4\)（餘式 \(x+3\)）。`},
  {id:"P08-9", tag:"P08", level:"中", cat:"必考題", type:"mc",
   stem:R_`\(f(x)\) 除以 \((x-1)(x+2)\) 的餘式為 \(x+5\)，則 \(f(x)\) 除以 \(x-1\)、\(x+2\) 的餘式分別為何？`,
   opts:[R_`\(4\)、\(3\)`, R_`\(6\)、\(7\)`, R_`\(3\)、\(6\)`, R_`\(6\)、\(3\)`], ans:[3],
   reasons:["兩個餘式對應的除式弄反", R_`代 \(x=-1\)、\(x=2\)`, R_`代入 \(x+5\) 時算錯`], key:0,
   exp:R_`\(f(1)=1+5=6\)，\(f(-2)=-2+5=3\)。選 (4)。`},
  {id:"P08-10", tag:"P08", level:"中", cat:"必考題", type:"num",
   stem:R_`\(f(x)\) 除以 \(x^2+x-6\) 的餘式為 \(2x+3\)，則 \(f(x)\) 除以 \(x-2\) 的餘式為＿＿＿＿。`, ans:"7",
   reasons:[R_`沒發現 \(x^2+x-6=(x+3)(x-2)\)`, R_`代 \(x=-2\)`, R_`以為餘式還是 \(2x+3\)`], key:0,
   exp:R_`\(x^2+x-6=(x+3)(x-2)\)，所以 \(f(x)\) 除以 \(x-2\) 的餘式 \(=f(2)=2\cdot2+3=7\)。`},
  {id:"P08-11", tag:"P08", level:"易", cat:"陷阱題", type:"tf",
   stem:R_`多項式 \(f(x)\) 除以 \((x-1)(x-2)\) 的餘式可能是 \(x^2+1\)。`, opts:TF, ans:[1],
   reasons:["忘了餘式次數要小於除式", "以為餘式和除式可以同次", R_`看到 \(x^2+1\) 不能分解就以為可以`], key:0,
   exp:R_`除式是二次，餘式次數要小於 2。\(x^2+1\) 是二次，不可能是餘式。故錯誤。`},
  {id:"P08-12", tag:"P08", level:"中", cat:"陷阱題", type:"num",
   stem:R_`\(f(x)\) 除以 \((x-1)^2\) 的餘式為 \(3x+2\)，則 \(f(x)\) 除以 \(x-1\) 的餘式為＿＿＿＿。`, ans:"5",
   reasons:[R_`以為餘式還是 \(3x+2\)`, R_`代 \(x=-1\)`, "以為除式有重複因式就不能代值"], key:0,
   exp:R_`\(f(x)=(x-1)^2q(x)+3x+2\)，第一項是 \(x-1\) 的倍式。<br>\(f(1)=3+2=5\)。`},
  {id:"P08-13", tag:"P08", level:"中", cat:"陷阱題", type:"num",
   stem:R_`已知 \(f(1)=2\)、\(f(-1)=6\)。若 \(f(x)\) 除以 \(x^2-1\) 的餘式為 \(ax+b\)，則 \(a=\)＿＿＿＿。`, ans:"-2",
   reasons:[R_`\(f(-1)\) 列成 \(a+b\)`, "解聯立時相減順序錯，得到 2", R_`把 \(a\)、\(b\) 對調`], key:0,
   exp:R_`\(f(1)=a+b=2\)，\(f(-1)=-a+b=6\)。相減：\(2a=-4\Rightarrow a=-2\)（\(b=4\)）。`},
  {id:"P08-14", tag:"P08", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(f(x)\) 除以 \(x-2\) 的商式為 \(q(x)\)，餘式為 \(5\)；\(q(x)\) 除以 \(x+1\) 的餘式為 \(3\)。若 \(f(x)\) 除以 \((x-2)(x+1)\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans:"2",
   reasons:[R_`以為 \(f(-1)=3\)`, R_`沒有把 \(q(x)=(x+1)s(x)+3\) 代回去`, "展開時常數項算錯"], key:0,
   exp:R_`\(q(x)=(x+1)s(x)+3\)，代回：<br>\(f(x)=(x-2)\big[(x+1)s(x)+3\big]+5=(x-2)(x+1)s(x)+3x-1\)。<br>餘式 \(3x-1\)，\(a+b=2\)。`},
  {id:"P08-15", tag:"P08", level:"難", cat:"拉分題", type:"num",
   stem:R_`\(f(x)\) 除以 \((x-1)(x-2)(x-3)\) 的餘式為 \(x^2+x+1\)。若 \(f(x)\) 除以 \((x-1)(x-2)\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans:"3",
   reasons:[R_`以為答案就是 \(x^2+x+1\)`, R_`沒有再把 \(x^2+x+1\) 除以 \((x-1)(x-2)\)`, "代值時只用了一個點"], key:0,
   exp:R_`\(f(1)=3\)、\(f(2)=7\)。<br>\(a+b=3\)，\(2a+b=7\Rightarrow a=4\)，\(b=-1\)。餘式 \(4x-1\)，\(a+b=3\)。<br>（也可以直接看：\(x^2+x+1=(x-1)(x-2)+4x-1\)。）`},
  {id:"P08-V1", tag:"P08", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["代值時把兩個餘式對應錯", "解聯立時相減的順序錯", "以為餘式是兩個餘式相加"], key:0,
   gen: R => { const V = window.VARY;
     let p = 0, q = 0; do { p = R.int(-3, 3); q = R.int(-3, 3); } while (p === q);
     const a = R.nz(-4, 4), b = R.int(-6, 6), u = a * p + b, w = a * q + b;
     return {stem: R_`\(f(x)\) 除以 \(${poly([1, -p])}\) 的餘式為 \(${u}\)，除以 \(${poly([1, -q])}\) 的餘式為 \(${w}\)。若 \(f(x)\) 除以 \((${poly([1, -p])})(${poly([1, -q])})\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans: String(a + b),
       exp: R_`\(f(${p})=${p === 0 ? "b" : V.term(p, "a", true) + "+b"}=${u}\)，\(f(${q})=${q === 0 ? "b" : V.term(q, "a", true) + "+b"}=${w}\)。<br>解得 \(a=${a}\)，\(b=${b}\)，\(a+b=${a + b}\)。`};
   }},
  {id:"P08-V2", tag:"P08", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["沒有先把二次式分解", "代入的值正負號用反", "解聯立時算錯"], key:0,
   gen: R => { const V = window.VARY;
     let m = 1, n = 2, f = [1, 0, 0, 0], fm = 1, fn = 8, a = 7, b = -6;
     for (let i = 0; i < 50; i++) {
       m = R.int(-2, 2); n = R.int(-2, 2); if (m === n || m + n === 0) continue;
       f = [1, R.int(-4, 4), R.int(-5, 5), R.int(-6, 6)]; fm = evalP(f, m); fn = evalP(f, n);
       a = (fm - fn) / (m - n); b = fm - a * m; if (Number.isInteger(a)) break;
       m = 1; n = 2; f = [1, 0, 0, 0]; fm = 1; fn = 8; a = 7; b = -6;
     }
     return {stem: R_`\(${poly(f)}\) 除以 \(${poly([1, -(m + n), m * n])}\) 的餘式為 \(ax+b\)，則 \(a+b=\)＿＿＿＿。`, ans: String(a + b),
       exp: R_`\(${poly([1, -(m + n), m * n])}=(${poly([1, -m])})(${poly([1, -n])})\)。<br>令 \(f(x)=${poly(f)}\)：\(f(${m})=${fm}\)，\(f(${n})=${fn}\)。<br>\(${m}a+b=${fm}\)、\(${n}a+b=${fn}\Rightarrow a=${a}\)，\(b=${b}\)，\(a+b=${a + b}\)。`};
   }},

  // ===== P09 因式定理 =====
  {id:"P09-1", tag:"P09", level:"易", cat:"基本分", type:"tf",
   stem:R_`\(x-2\) 是 \(x^3-3x^2+4\) 的因式。`, opts:TF, ans:[0],
   reasons:[R_`代 \(x=-2\) 檢查`, R_`\(-3\cdot2^2\) 算錯`, "以為要做長除法才能判斷"], key:0,
   exp:R_`因式定理：\(f(2)=8-12+4=0\)，所以 \(x-2\) 是因式。故正確。`},
  {id:"P09-2", tag:"P09", level:"易", cat:"基本分", type:"mc",
   stem:R_`下列何者是 \(f(x)=x^3-7x+6\) 的因式？`,
   opts:[R_`\(x+1\)`, R_`\(x-2\)`, R_`\(x+2\)`, R_`\(x-3\)`], ans:[1],
   reasons:["代入的值正負號用反", "代入計算時算錯", R_`以為常數項 6 的因數 3 一定是根`], key:0,
   exp:R_`\(f(-1)=12\)，\(f(2)=8-14+6=0\)，\(f(-2)=12\)，\(f(3)=12\)。<br>只有 \(x-2\) 是因式。選 (2)。`},
  {id:"P09-3", tag:"P09", level:"易", cat:"基本分", type:"num",
   stem:R_`若 \(x-2\) 是 \(x^3+kx^2-4x+12\) 的因式，則 \(k=\)＿＿＿＿。`, ans:"-3",
   reasons:[R_`代 \(x=-2\)`, "移項時正負號錯", R_`令 \(f(2)=1\) 而不是 0`], key:0,
   exp:R_`\(f(2)=8+4k-8+12=4k+12=0\Rightarrow k=-3\)。`},
  {id:"P09-4", tag:"P09", level:"易", cat:"基本分", type:"num",
   stem:R_`若 \(2x+1\) 是 \(2x^2+kx-3\) 的因式，則 \(k=\)＿＿＿＿。`, ans:"-5",
   reasons:[R_`代 \(x=\dfrac{1}{2}\) 或 \(x=-1\)`, R_`\(2\cdot\left(-\dfrac{1}{2}\right)^2\) 算錯`, "解方程式時移項錯"], key:0,
   exp:R_`\(f\left(-\dfrac{1}{2}\right)=\dfrac{1}{2}-\dfrac{k}{2}-3=0\Rightarrow k=-5\)。<br>檢查：\(2x^2-5x-3=(2x+1)(x-3)\) ✔。`},
  {id:"P09-5", tag:"P09", level:"易", cat:"基本分", type:"tf",
   stem:R_`若 \(f(3)=0\)，則 \(x+3\) 是 \(f(x)\) 的因式。`, opts:TF, ans:[1],
   reasons:[R_`把 \(f(a)=0\) 對應的因式寫成 \(x+a\)`, "以為正負號不影響", R_`以為 \(f(3)=0\) 只代表餘式是 3`], key:0,
   exp:R_`\(f(3)=0\) 表示 \(x-3\) 是因式，不是 \(x+3\)。故錯誤。`},
  {id:"P09-6", tag:"P09", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x-1\) 與 \(x+2\) 都是 \(x^3+ax^2+bx-6\) 的因式，則 \(ab=\)＿＿＿＿。`, ans:"4",
   reasons:[R_`代 \(x=-1\)、\(x=2\)`, "解聯立時算錯", R_`\(f(-2)\) 中 \(-2b\) 的正負號錯`], key:0,
   exp:R_`\(f(1)=1+a+b-6=0\Rightarrow a+b=5\)。<br>\(f(-2)=-8+4a-2b-6=0\Rightarrow 2a-b=7\)。<br>相加：\(3a=12\Rightarrow a=4\)，\(b=1\)，\(ab=4\)。`},
  {id:"P09-7", tag:"P09", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^2-3x+2\) 是 \(x^4+ax^2+b\) 的因式，則 \(a-b=\)＿＿＿＿。`, ans:"-9",
   reasons:[R_`沒想到 \(x^2-3x+2=(x-1)(x-2)\)`, R_`\(2^4\) 算錯`, "解聯立時算錯"], key:0,
   exp:R_`\(x^2-3x+2=(x-1)(x-2)\)，所以 \(f(1)=0\)、\(f(2)=0\)：<br>\(1+a+b=0\)，\(16+4a+b=0\)。相減：\(15+3a=0\Rightarrow a=-5\)，\(b=4\)。<br>\(a-b=-9\)。`},
  {id:"P09-8", tag:"P09", level:"中", cat:"必考題", type:"mc",
   stem:R_`下列何者<b>不是</b> \(f(x)=2x^3-x^2-5x-2\) 的因式？`,
   opts:[R_`\(x+1\)`, R_`\(x-2\)`, R_`\(2x+1\)`, R_`\(2x-1\)`], ans:[3],
   reasons:["代入分數時算錯", R_`把 \(2x+1\) 對應的值用成 \(\dfrac{1}{2}\)`, "只檢查前兩個就下結論"], key:0,
   exp:R_`\(f(-1)=-2-1+5-2=0\)，\(f(2)=16-4-10-2=0\)，\(f\left(-\dfrac{1}{2}\right)=-\dfrac{1}{4}-\dfrac{1}{4}+\dfrac{5}{2}-2=0\)。<br>\(f\left(\dfrac{1}{2}\right)=\dfrac{1}{4}-\dfrac{1}{4}-\dfrac{5}{2}-2\neq0\)。<br>\(f(x)=(x+1)(x-2)(2x+1)\)，\(2x-1\) 不是因式。選 (4)。`},
  {id:"P09-9", tag:"P09", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(x^3-2x^2+ax+b\) 能被 \(x^2-1\) 整除，則 \(ab=\)＿＿＿＿。`, ans:"-2",
   reasons:[R_`只用了 \(f(1)=0\)`, R_`\(f(-1)\) 的正負號算錯`, "解聯立時算錯"], key:0,
   exp:R_`\(x^2-1=(x-1)(x+1)\)。<br>\(f(1)=1-2+a+b=0\Rightarrow a+b=1\)。<br>\(f(-1)=-1-2-a+b=0\Rightarrow b-a=3\)。<br>\(b=2\)，\(a=-1\)，\(ab=-2\)。`},
  {id:"P09-10", tag:"P09", level:"中", cat:"必考題", type:"num",
   stem:R_`若 \(2x-3\) 是 \(4x^3+kx-3\) 的因式，則 \(k=\)＿＿＿＿。`, ans:"-7",
   reasons:[R_`代 \(x=3\) 或 \(x=\dfrac{2}{3}\)`, R_`\(\left(\dfrac{3}{2}\right)^3\) 算錯`, "解方程式時移項錯"], key:0,
   exp:R_`\(f\left(\dfrac{3}{2}\right)=4\cdot\dfrac{27}{8}+\dfrac{3}{2}k-3=\dfrac{27}{2}+\dfrac{3}{2}k-3=0\)<br>\(\Rightarrow\dfrac{3}{2}k=-\dfrac{21}{2}\Rightarrow k=-7\)。`},
  {id:"P09-11", tag:"P09", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`若 \(x-2\) 是 \(f(x)\) 的因式，則 \(f(x)\) 除以 \(2x-4\) 的餘式也是 \(0\)。`, opts:TF, ans:[0],
   reasons:["以為除式乘上常數後餘式會改變", R_`以為要代 \(x=4\)`, R_`沒有用 \(f(2)=0\) 檢查`], key:0,
   exp:R_`\(f(x)\) 除以 \(2x-4\) 的餘式 \(=f(2)=0\)。（\(2x-4=2(x-2)\)，也是 \(f(x)\) 的因式。）故正確。`},
  {id:"P09-12", tag:"P09", level:"中", cat:"陷阱題", type:"num",
   stem:R_`若 \(x+3\) 是 \(x^3+3x^2+kx-6\) 的因式，則 \(k=\)＿＿＿＿。`, ans:"-2",
   reasons:[R_`代 \(x=3\)`, R_`\((-3)^3\)、\(3\cdot(-3)^2\) 的正負號算錯`, R_`\(-3k\) 移項時變號錯`], key:0,
   exp:R_`\(f(-3)=-27+27-3k-6=-3k-6=0\Rightarrow k=-2\)。`},
  {id:"P09-13", tag:"P09", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`若 \(a\neq b\)，且 \(f(a)=0\)、\(f(b)=0\)，則 \((x-a)(x-b)\) 是 \(f(x)\) 的因式。`, opts:TF, ans:[0],
   reasons:[R_`以為兩個因式要分開判斷，不能乘在一起`, R_`以為還要知道 \(f(x)\) 的次數`, R_`沒想到 \(f(x)=(x-a)g(x)\) 之後 \(g(b)=0\)`], key:0,
   exp:R_`\(f(a)=0\Rightarrow f(x)=(x-a)g(x)\)。<br>\(f(b)=(b-a)g(b)=0\)，又 \(b-a\neq0\)，所以 \(g(b)=0\)，\(g(x)=(x-b)h(x)\)。<br>\(f(x)=(x-a)(x-b)h(x)\)。故正確。`},
  {id:"P09-14", tag:"P09", level:"難", cat:"拉分題", type:"mc",
   stem:R_`若 \(x-1\) 是 \(f(x)\) 的因式，則下列何者<b>一定</b>是 \(f(x+2)\) 的因式？`,
   opts:[R_`\(x-1\)`, R_`\(x+1\)`, R_`\(x-3\)`, R_`\(x+3\)`], ans:[1],
   reasons:[R_`以為 \(f(x+2)\) 的因式和 \(f(x)\) 一樣`, R_`把平移方向弄反，答 \(x-3\)`, R_`沒有令 \(g(x)=f(x+2)\) 找 \(g(c)=0\)`], key:0,
   exp:R_`令 \(g(x)=f(x+2)\)。因為 \(f(1)=0\)，取 \(x+2=1\)，即 \(x=-1\)：\(g(-1)=f(1)=0\)。<br>所以 \(x+1\) 是 \(f(x+2)\) 的因式。選 (2)。`},
  {id:"P09-15", tag:"P09", level:"難", cat:"拉分題", type:"num",
   stem:R_`若 \((x-1)^2\) 是 \(x^3+ax+b\) 的因式，則 \(a+b=\)＿＿＿＿。`, ans:"-1",
   reasons:[R_`只用了 \(f(1)=0\) 一個條件`, R_`設 \(x^3+ax+b=(x-1)^2(x+c)\) 後展開比較係數算錯`, R_`以為 \((x-1)^2\) 和 \(x-1\) 的條件一樣`], key:0,
   exp:R_`設 \(x^3+ax+b=(x-1)^2(x+c)=x^3+(c-2)x^2+(1-2c)x+c\)。<br>\(x^2\) 項：\(c-2=0\Rightarrow c=2\)。所以 \(a=1-2c=-3\)，\(b=c=2\)。<br>\(a+b=-1\)。`},
  {id:"P09-V1", tag:"P09", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["代入的值正負號用反", R_`令 \(f(a)\) 等於 1 而不是 0`, R_`移項解 \(k\) 時算錯`], key:0,
   gen: R => { const V = window.VARY;
     const r = R.nz(-3, 3), p = R.int(-4, 4), k = R.nz(-8, 8), q = -(r ** 3 + p * r * r + k * r);
     return {stem: R_`若 \(${poly([1, -r])}\) 是 \(x^3${V.term(p, "x^2")}+kx${V.term(q, "")}\) 的因式，則 \(k=\)＿＿＿＿。`, ans: String(k),
       exp: R_`因式定理：\(f(${r})=0\)。<br>\(${V.fPar(r)}^3+${V.fPar(p)}\cdot${V.fPar(r)}^2+${V.fPar(r)}k+${V.fPar(q)}=${r ** 3 + p * r * r + q}+${V.fPar(r)}k=0\)<br>\(\Rightarrow k=${k}\)。`};
   }},
  {id:"P09-V2", tag:"P09", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["代入的值正負號用反", "解聯立時算錯", "只用了一個因式的條件"], key:0,
   gen: R => { const V = window.VARY;
     let r = 0, s = 0, t = 0; do { r = R.nz(-3, 3); s = R.nz(-3, 3); t = R.nz(-4, 4); } while (r === s);
     const a = -(r + s + t), b = r * s + r * t + s * t, c = -r * s * t;
     return {stem: R_`若 \(${poly([1, -r])}\) 與 \(${poly([1, -s])}\) 都是 \(x^3+ax^2+bx${V.term(c, "")}\) 的因式，則 \(a+b=\)＿＿＿＿。`, ans: String(a + b),
       exp: R_`\(f(${r})=0\)：\(${r * r}a${V.term(r, "b")}=${-(r ** 3) - c}\)；<br>\(f(${s})=0\)：\(${s * s}a${V.term(s, "b")}=${-(s ** 3) - c}\)。<br>解得 \(a=${a}\)，\(b=${b}\)，\(a+b=${a + b}\)。<br>（其實 \(f(x)=(${poly([1, -r])})(${poly([1, -s])})(${poly([1, -t])})\)。）`};
   }},

  // ===== P10 因式定理的應用 =====
  {id:"P10-1", tag:"P10", level:"易", cat:"基本分", type:"mc",
   stem:R_`將 \(x^3-6x^2+11x-6\) 因式分解，結果為何？`,
   opts:[R_`\((x+1)(x+2)(x+3)\)`, R_`\((x-1)(x-2)(x+3)\)`, R_`\((x-1)(x-2)(x-3)\)`, R_`\((x-1)(x+2)(x-3)\)`], ans:[2],
   reasons:["試根時代入的值正負號弄反", "找到一個根後，剩下的二次式分解錯", "沒有驗算展開"], key:0,
   exp:R_`\(f(1)=1-6+11-6=0\)，用 \(1\) 做綜合除法：` + synDiv([1, -6, 11, -6], 1) + R_`商式 \(x^2-5x+6=(x-2)(x-3)\)。<br>所以 \(x^3-6x^2+11x-6=(x-1)(x-2)(x-3)\)。選 (3)。`},
  {id:"P10-2", tag:"P10", level:"易", cat:"基本分", type:"num",
   stem:R_`已知 \(x+1\) 是 \(x^3-4x^2+x+6\) 的因式，則方程式 \(x^3-4x^2+x+6=0\) 的最大根為＿＿＿＿。`, ans:"3",
   reasons:["找到一個根就停", "二次式分解時正負號錯", "把最小根當成最大根"], key:0,
   exp:R_`因為 \(x+1\) 是因式，用 \(-1\) 做綜合除法：` + synDiv([1, -4, 1, 6], -1) + R_`商式 \(x^2-5x+6=(x-2)(x-3)\)。<br>三根為 \(-1,2,3\)，最大根為 \(3\)。`},
  {id:"P10-3", tag:"P10", level:"易", cat:"基本分", type:"num",
   stem:R_`已知 \(x=-1\) 是方程式 \(x^3-3x-2=0\) 的一根，則此方程式所有<b>相異</b>實根的和為＿＿＿＿。`, ans:"1",
   reasons:["把重根算了兩次", "缺項時綜合除法沒補 0", "只找到一個根"], key:0,
   exp:R_`\(x=-1\) 是根，所以 \(x+1\) 是因式。用 \(-1\) 做綜合除法（缺項補 0）：` + synDiv([1, 0, -3, -2], -1) + R_`商式 \(x^2-x-2=(x-2)(x+1)\)。<br>\(x^3-3x-2=(x+1)^2(x-2)\)，相異實根 \(-1,2\)，和為 \(1\)。`},
  {id:"P10-4", tag:"P10", level:"易", cat:"基本分", type:"tf",
   stem:R_`已知 \(x=2\) 是 \(x^3-2x^2-x+2=0\) 的根，則 \(x^3-2x^2-x+2=(x-2)(x^2-1)\)。`, opts:TF, ans:[0],
   reasons:["以為知道一個根還不能分解", "沒有用綜合除法求商式", "展開驗算時正負號錯"], key:0,
   exp:R_`用 \(2\) 做綜合除法：` + synDiv([1, -2, -1, 2], 2) + R_`餘式 0，商式 \(x^2-1\)。<br>所以 \(x^3-2x^2-x+2=(x-2)(x^2-1)\)。故正確。`},
  {id:"P10-5", tag:"P10", level:"易", cat:"基本分", type:"num",
   stem:R_`已知 \(x=1\) 是 \(x^3+2x^2-5x+2=0\) 的一根，則另外兩根的和為＿＿＿＿。`, ans:"-3",
   reasons:["綜合除法求商式時算錯", R_`另外兩根不是整數就以為算錯`, "把三根的和當成答案"], key:0,
   exp:R_`用 \(1\) 做綜合除法：` + synDiv([1, 2, -5, 2], 1) + R_`商式 \(x^2+3x-2\)。<br>\(x^2+3x-2=0\) 的兩根為 \(\dfrac{-3\pm\sqrt{17}}{2}\)，和為 \(-3\)。`},
  {id:"P10-6", tag:"P10", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(x=2\) 是方程式 \(2x^3-3x^2-3x+2=0\) 的一根，則此方程式三根的和為＿＿＿＿。`, ans:"3/2",
   reasons:["找到一個根後，二次式分解錯", R_`漏了 \(\dfrac{1}{2}\) 這個分數根`, "把根的正負號弄反"], key:0,
   exp:R_`\(x=2\) 是根，用 \(2\) 做綜合除法：` + synDiv([2, -3, -3, 2], 2) + R_`商式 \(2x^2+x-1=(2x-1)(x+1)\)。<br>三根 \(2,\dfrac{1}{2},-1\)，和為 \(\dfrac{3}{2}\)。`},
  {id:"P10-7", tag:"P10", level:"中", cat:"必考題", type:"mc",
   stem:R_`將 \(x^4-5x^2+4\) 因式分解，結果為何？`,
   opts:[R_`\((x^2-1)(x^2-4)\)`, R_`\((x-1)(x+1)(x-2)(x+2)\)`, R_`\((x-1)^2(x-2)^2\)`, R_`\((x+1)(x+2)(x^2+2)\)`], ans:[1],
   reasons:[R_`只分解到 \((x^2-1)(x^2-4)\) 就停`, "以為四次式要用試根法而算錯", "平方差公式用錯"], key:0,
   exp:R_`把 \(x^2\) 當成一個整體：\(x^4-5x^2+4=(x^2-1)(x^2-4)=(x-1)(x+1)(x-2)(x+2)\)。<br>(1) 還能再分解，不是最完整的結果。選 (2)。`},
  {id:"P10-8", tag:"P10", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(x-2\) 是 \(x^3-2x^2-5x+k\) 的因式，則方程式 \(x^3-2x^2-5x+k=0\) 的最大根為＿＿＿＿。`, ans:"√5",
   reasons:[R_`沒有先求 \(k\)`, R_`以為最大根就是 2`, R_`\(x^2-5=0\) 只取了負根`], key:0,
   exp:R_`\(f(2)=8-8-10+k=0\Rightarrow k=10\)。用 \(2\) 做綜合除法：` + synDiv([1, -2, -5, 10], 2) + R_`\(x^3-2x^2-5x+10=(x-2)(x^2-5)\)。<br>三根 \(2,\sqrt{5},-\sqrt{5}\)，因為 \(\sqrt{5}\approx2.24\gt2\)，最大根為 \(\sqrt{5}\)。`},
  {id:"P10-9", tag:"P10", level:"中", cat:"必考題", type:"num",
   stem:R_`已知 \(x+2\) 是 \(x^3+x^2-8x-12\) 的因式，則方程式 \(x^3+x^2-8x-12=0\) 有幾個<b>相異</b>實根？＿＿＿＿`, ans:"2",
   reasons:["把重根算了兩次，答 3", "只找到一個根", "二次式分解時正負號錯"], key:0,
   exp:R_`用 \(-2\) 做綜合除法：` + synDiv([1, 1, -8, -12], -2) + R_`商式 \(x^2-x-6=(x-3)(x+2)\)。<br>\(x^3+x^2-8x-12=(x+2)^2(x-3)\)，相異實根 \(-2,3\)，共 2 個。`},
  {id:"P10-10", tag:"P10", level:"中", cat:"必考題", type:"num",
   stem:R_`一個長方體的底面是邊長 \(x\) 公分的正方形，高比底邊多 \(2\) 公分，體積為 \(96\) 立方公分，可列出方程式 \(x^3+2x^2-96=0\)。已知 \(x-4\) 是 \(x^3+2x^2-96\) 的因式，則方程式 \(x^3+2x^2-96=0\) 共有幾個實根？＿＿＿＿`, ans:"1",
   reasons:["以為三次方程式一定有三個實根", R_`沒有檢查商式 \(x^2+6x+24\) 的判別式`, "綜合除法缺項沒有補 0，商式算錯"], key:0,
   exp:R_`用 \(4\) 做綜合除法（缺項補 0）：` + synDiv([1, 2, 0, -96], 4) + R_`\(x^3+2x^2-96=(x-4)(x^2+6x+24)\)。<br>\(x^2+6x+24=0\) 的判別式 \(36-96\lt0\)，沒有實根。<br>所以只有 1 個實根 \(x=4\)，也就是底邊長 4 公分。`},
  {id:"P10-11", tag:"P10", level:"中", cat:"陷阱題", type:"tf",
   stem:R_`因為 \(x^3-8=(x-2)(x^2+2x+4)\)，所以方程式 \(x^3-8=0\) 有三個實根。`, opts:TF, ans:[1],
   reasons:["以為三次方程式一定有三個實根", R_`沒有檢查 \(x^2+2x+4\) 的判別式`, R_`以為 \(x^2+2x+4=0\) 一定有解`], key:0,
   exp:R_`\(x^2+2x+4=0\) 的判別式 \(4-16\lt0\)，沒有實根。<br>所以 \(x^3-8=0\) 只有一個實根 \(x=2\)。故錯誤。`},
  {id:"P10-12", tag:"P10", level:"中", cat:"陷阱題", type:"num",
   stem:R_`方程式 \(x^3-x^2-x+1=0\) 有幾個<b>相異</b>實根？＿＿＿＿`, ans:"2",
   reasons:["把重根算了兩次，答 3", "分組分解時正負號錯", R_`只找到 \(x=1\)`], key:0,
   exp:R_`\(x^3-x^2-x+1=x^2(x-1)-(x-1)=(x-1)(x^2-1)=(x-1)^2(x+1)\)。<br>相異實根 \(1,-1\)，共 2 個。`},
  {id:"P10-13", tag:"P10", level:"易", cat:"陷阱題", type:"mc",
   stem:R_`將 \(x^3+1\) 因式分解，結果為何？`,
   opts:[R_`\((x+1)(x^2+x+1)\)`, R_`\((x+1)(x^2-x+1)\)`, R_`\((x-1)(x^2+x+1)\)`, R_`\((x+1)^3\)`], ans:[1],
   reasons:["立方和、立方差公式的正負號記反", R_`以為 \(x^3+1=(x+1)^3\)`, "綜合除法時缺項沒補 0"], key:0,
   exp:R_`\(f(-1)=0\)，用 \(-1\) 做綜合除法（缺項補 0）：` + synDiv([1, 0, 0, 1], -1) + R_`\(x^3+1=(x+1)(x^2-x+1)\)。選 (2)。`},
  {id:"P10-14", tag:"P10", level:"難", cat:"拉分題", type:"num",
   stem:R_`方程式 \(x^4-2x^3-x^2+2x=0\) 所有<b>不為 0</b> 的根的乘積為＿＿＿＿。（提示：先提出 \(x\)，再分組分解）`, ans:"-2",
   reasons:[R_`忘了先提出 \(x\)`, "分組分解時正負號弄錯", "把 0 也乘進去"], key:0,
   exp:R_`先提出 \(x\)：\(x^4-2x^3-x^2+2x=x(x^3-2x^2-x+2)\)。<br>分組分解：\(x^3-2x^2-x+2=x^2(x-2)-(x-2)=(x-2)(x^2-1)=(x-2)(x-1)(x+1)\)。<br>四根 \(0,2,1,-1\)，不為 0 的根乘積 \(2\times1\times(-1)=-2\)。`},
  {id:"P10-15", tag:"P10", level:"難", cat:"拉分題", type:"num",
   stem:R_`若方程式 \(x^3+ax^2+bx-4=0\) 的三根為 \(1\)、\(2\)、\(k\)，則 \(a+b=\)＿＿＿＿。`, ans:"3",
   reasons:[R_`沒有寫成 \((x-1)(x-2)(x-k)\) 比較常數項`, R_`展開時 \(x\) 項係數漏算`, R_`常數項 \(-2k=-4\) 的正負號弄錯`], key:0,
   exp:R_`\(x^3+ax^2+bx-4=(x-1)(x-2)(x-k)\)，常數項：\(-2k=-4\Rightarrow k=2\)。<br>\((x-1)(x-2)^2=x^3-5x^2+8x-4\)，\(a=-5\)，\(b=8\)，\(a+b=3\)。<br>（也可以：\(f(1)=1+a+b-4=0\Rightarrow a+b=3\)。）`},
  {id:"P10-V1", tag:"P10", level:"易", cat:"基本分", type:"num", vary:true,
   reasons:["綜合除法用的數正負號弄反", "商式的二次式分解錯", "把最小根當成最大根"], key:0,
   gen: R => { const V = window.VARY;
     let r = [0, 0, 0]; do { r = [R.int(-4, 4), R.int(-4, 4), R.int(-4, 4)]; } while (new Set(r).size < 3);
     const [a, b, c] = r, f = [1, -(a + b + c), a * b + a * c + b * c, -a * b * c], s = r.slice().sort((x, y) => x - y);
     return {stem: R_`已知 \(x=${a}\) 是方程式 \(${poly(f)}=0\) 的一根，則此方程式的最大根為＿＿＿＿。`, ans: String(s[2]),
       exp: R_`\(x=${a}\) 是根，用 \(${a}\) 做綜合除法：` + synDiv(f, a) + R_`商式 \(${poly([1, -(b + c), b * c])}=(${poly([1, -b])})(${poly([1, -c])})\)。<br>三根為 \(${s.join(",")}\)，最大根為 \(${s[2]}\)。`};
   }},
  {id:"P10-V2", tag:"P10", level:"中", cat:"必考題", type:"num", vary:true,
   reasons:["沒有先求出未知係數", R_`以為最大根就是整數根`, R_`\(x^2=m\) 只取了一個根`], key:0,
   gen: R => { const V = window.VARY;
     const r = R.nz(-3, 3), m = R.pick([2, 3, 5, 6, 7, 10, 11]), k = m * r;   // (x-r)(x^2-m)=x^3-rx^2-mx+mr
     const sq = Math.sqrt(m), big = sq > r ? V.sAns(V.surd(1, m)) : String(r);
     return {stem: R_`已知 \(${poly([1, -r])}\) 是 \(x^3${V.term(-r, "x^2")}${V.term(-m, "x")}+k\) 的因式，則方程式 \(x^3${V.term(-r, "x^2")}${V.term(-m, "x")}+k=0\) 的最大根為＿＿＿＿。`, ans: big,
       exp: R_`\(f(${r})=${V.fPar(r)}^3-${V.fPar(r)}\cdot${V.fPar(r)}^2-${m}\cdot${V.fPar(r)}+k=${-m * r}+k=0\Rightarrow k=${k}\)。用 \(${r}\) 做綜合除法：` + synDiv([1, -r, -m, k], r) + R_`得 \(f(x)=(${poly([1, -r])})(x^2-${m})\)。<br>三根 \(${r},\sqrt{${m}},-\sqrt{${m}}\)，\(\sqrt{${m}}\approx${sq.toFixed(2)}\)，最大根為 \(${sq > r ? `\\sqrt{${m}}` : r}\)。`};
   }}
];
})();
window.BANK08 = [].concat(window.ADD_P1, window.ADD_P2);
