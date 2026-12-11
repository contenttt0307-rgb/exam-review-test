/* 第三次段考：學習路線（捷運路線圖）、每站三節、車票、日期戳章；問題回報留言板（學生端）。
   這個檔案要在 app.js「之前」載入：這裡只宣告函式，真正執行時 app.js 的變數（P、S、ME…）都已經準備好。
   進度存在 P.rt：{站號: {s: [第1節通過日期, 第2節, 第3節], n: [各節嘗試次數]}} */

const RT_SEC = [
  {name: "基本分", cats: ["基本分"], tip: "課本例題程度，先拿穩"},
  {name: "必考題", cats: ["必考題"], tip: "段考一定會考的題型"},
  {name: "陷阱＋拉分", cats: ["陷阱題", "拉分題"], tip: "最容易丟分與壓軸等級"}
];
const RT_N = 5, RT_PASS = 4;   // 一節 5 題，答對 4 題過節
const rtEsc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
const rtTags = () => Object.keys(window.CONCEPTS3 || {});
const rtLine = t => (window.UNITS3 || []).find(u => u.prefix === t[0]) || {code: "", name: "", color: "#3b3a37"};
const rtSt = t => { const v = (P.rt || {})[t] || {}; return {s: [...(v.s || [null, null, null])], n: [...(v.n || [0, 0, 0])]}; };
const rtSecs = t => rtSt(t).s.filter(Boolean).length;
const rtDone = t => rtSecs(t) === 3;
const rtDate = t => rtSt(t).s.filter(Boolean).sort().pop() || null;
const rtMD = k => k ? `${+k.slice(5, 7)}.${k.slice(8, 10)}` : "";
const rtPassedN = () => rtTags().filter(rtDone).length;
const rtPool = (t, k) => BANK.filter(q => q.tag === t && RT_SEC[k].cats.includes(q.cat));
/* 建議下一站：依路線順序，第一個還沒通過的站、第一個還沒通過的節 */
function rtNext(){
  for (const t of rtTags()) { const s = rtSt(t).s, k = s.findIndex(x => !x); if (k >= 0) return {t, k}; }
  return null;
}
/* 出題：一節 5 題；還沒答對過（或最近答錯）的優先 */
function secPick(arg){
  const [t, k] = String(arg || "").split("|"), pool = rtPool(t, +k);
  const a = shuffle(pool.filter(need)), b = shuffle(pool.filter(q => !need(q)));
  /* 綜合除法填表題：這一節有的話一定出 1 題，放在最前面 */
  const sy = shuffle(pool.filter(q => q.type === "syn")), rest = [...a, ...b].filter(q => q.type !== "syn");
  return [...sy.slice(0, 1), ...rest].slice(0, RT_N);
}
function rtStart(t, k){
  S.t0 = Date.now();
  startSession("sec", `${t}|${k}`);
}
/* 一節做完：記錄、產生車票 */
function finishSection(){
  const [t, k0] = String(S.arg).split("|"), k = +k0;
  const marks = S.list.map((q, i) => { const l = S.log.find(x => x.i === i); return !!(l && l.right); });
  const right = marks.filter(Boolean).length, pass = right >= RT_PASS, today = STREAK.today();
  const st = rtSt(t), was = rtDone(t), first = pass && !st.s[k];
  st.n[k] = (st.n[k] || 0) + 1;
  if (first) st.s[k] = today;
  P.rt = {...(P.rt || {}), [t]: st}; save();
  const wrong = S.list.map((q, i) => marks[i] ? null : {i: i + 1, why: q.reasons && q.reasons[q.key]}).filter(Boolean);
  S.tk = {t, k, marks, right, pass, first, arrived: !was && rtDone(t), sec: Math.round((Date.now() - (S.t0 || Date.now())) / 1000), wrong, day: today};
  scroller.scrollTo(0, 0);
  set({screen: "ticket"});
}

/* ---------- 共用：頁首、底部導覽 ---------- */
function rtNav(on){
  const items = [["home", "路線"], ["wrong", "錯題本"], ["my", "我的"]];
  const dot = rpNew() ? `<i class="rt-dot" aria-label="有新回覆"></i>` : "";
  return `<nav class="rt-nav">${items.map(([k, l]) => `<button class="${on === k ? "on" : ""}" data-a="${k === "home" ? "home" : k === "wrong" ? "wrong" : "my"}">${l}${k === "my" ? dot : ""}</button>`).join("")}</nav>`;
}
function rtStamp(t, big){
  const d = rtDate(t);
  return `<span class="rt-stamp${big ? " big" : ""}" aria-label="${d ? rtMD(d) + " 通過" : ""}"><small>${t}</small><b>${rtMD(d)}</b></span>`;
}

/* ---------- 首頁：路線圖 ---------- */
function vRoute(){
  rpLoadOnce();
  applyFreeze();
  const i = STREAK.info(P.st), nx = rtNext(), left = Math.max(0, i.goal - i.today);
  const lines = (window.UNITS3 || []).map(u => {
    const tags = rtTags().filter(t => t[0] === u.prefix), done = tags.filter(rtDone).length;
    const rows = tags.map((t, j) => {
      const n = rtSecs(t), cur = nx && nx.t === t, cls = rtDone(t) ? "done" : cur ? "cur" : n ? "part" : "fut";
      return `<button class="rt-st ${cls}${j === 0 ? " first" : ""}${j === tags.length - 1 ? " last" : ""}" style="--c:${u.color}" data-a="station" data-k="${t}">
        <span class="rt-dotc"></span><span class="rt-nm"><small class="num">${t}</small>${CONCEPTS[t]}</span>
        ${rtDone(t) ? rtStamp(t) : `<span class="rt-prog">${[0, 1, 2].map(x => `<i class="${rtSt(t).s[x] ? "on" : ""}"></i>`).join("")}${cur ? `<em>建議</em>` : ""}</span>`}</button>`;
    }).join("");
    return `<section class="rt-line" style="--c:${u.color}"><h2 class="rt-lh"><span class="no num">${u.code}</span><b>${u.name}</b><span class="num">${done}／${tags.length} 站</span></h2>${rows}</section>`;
  }).join("");
  return `${badge()}
  <header class="rt-hd"><div><div class="rt-k">第三次段考　單元 08 ─ 11</div><h1>學習路線</h1></div>
    <div class="rt-meta"><div><b class="num">${rtPassedN()}<small>／${rtTags().length}</small></b>已通過</div></div></header>
  ${chainCard()}
  ${rangeSwitch()}
  <div class="rt-map">${lines}</div>
  <p class="small muted rt-rule">每站 3 節、每節 5 題，答對 ${RT_PASS} 題就過節。三節都過，蓋上到站日期。站與站之間不上鎖，想先練哪站都可以。</p>
  <div class="rt-foot">
    ${nx ? `<button class="rt-cta" data-a="sec" data-k="${nx.t}|${nx.k}"><span class="t"><small>下一站　第 ${nx.k + 1} 節／共 3 節${!i.done ? `　今天還差 ${left} 題` : ""}</small><b>${nx.t}　${CONCEPTS[nx.t]}</b></span><span class="go">出發</span></button>`
      : `<div class="rt-cta"><span class="t"><small>全線通車</small><b>33 站全部到站！</b></span><button class="go" data-a="start" data-k="quick">隨機練</button></div>`}
    ${rtNav("home")}
  </div>`;
}

/* ---------- 一站：三節 ---------- */
function vStation(){
  const t = S.arg, u = rtLine(t), st = rtSt(t), tags = rtTags(), ix = tags.indexOf(t);
  const secs = RT_SEC.map((x, k) => { const pool = rtPool(t, k), ok = pool.filter(q => !need(q)).length;
    return `<div class="rt-sec${st.s[k] ? " ok" : ""}"><span class="no num">${k + 1}</span>
      <div class="grow" style="min-width:0"><b>第 ${k + 1} 節　${x.name}</b><span class="small muted">${x.tip}・題庫 ${pool.length} 題，已答對 ${ok} 題${st.n[k] ? `・挑戰 ${st.n[k]} 次` : ""}</span></div>
      ${st.s[k] ? `<span class="rt-pass num">${rtMD(st.s[k])} 過</span>` : ""}
      <button class="mini${st.s[k] ? "" : " hot"}" data-a="sec" data-k="${t}|${k}">${st.s[k] ? "再練" : "開始"}</button></div>`; }).join("");
  const prev = tags[ix - 1], next = tags[ix + 1];
  return `${badge()}
  <div class="top"><button aria-label="回路線" data-a="home" style="font-size:22px;line-height:1">×</button><b class="grow">${u.code} 線　${u.name}</b><span class="num small muted">${ix + 1}／${tags.length}</span></div>
  <div class="rt-plate" style="--c:${u.color}"><div class="band">${u.code} 線</div><div class="in"><small class="num">${t}</small><h1>${CONCEPTS[t]}</h1>
    ${rtDone(t) ? rtStamp(t, true) : `<span class="small muted">已通過 ${rtSecs(t)}／3 節</span>`}</div></div>
  <div class="stack" style="gap:10px">${secs}</div>
  <p class="small muted" style="margin:0">每節從題庫抽 ${RT_N} 題（還沒答對過的優先），答對 ${RT_PASS} 題就過節。過了的節還是可以再練，答錯的題目會收進錯題本。</p>
  <div class="rt-pn">${prev ? `<button class="mini" data-a="station" data-k="${prev}">← ${prev} ${CONCEPTS[prev]}</button>` : "<span></span>"}${next ? `<button class="mini" data-a="station" data-k="${next}">${next} ${CONCEPTS[next]} →</button>` : ""}</div>`;
}

/* ---------- 一節做完：車票 ---------- */
function vTicket(){
  const k = S.tk; if (!k) return vRoute();
  const u = rtLine(k.t), i = STREAK.info(P.st), tags = rtTags(), nxt = rtNext();
  const nextSec = !rtDone(k.t) ? rtSt(k.t).s.findIndex(x => !x) : -1;
  const to = nextSec >= 0 ? {code: k.t, sub: `第 ${nextSec + 1} 節`} : nxt ? {code: nxt.t, sub: "下一站"} : {code: "終點", sub: "全線"};
  const stamp = k.pass ? `<div class="rt-bigstamp"><small>${k.arrived ? "到站" : "過節"}</small><b class="num">${rtMD(k.day)}</b><small>${k.t}</small></div>`
    : `<div class="rt-bigstamp no"><small>未過</small><b class="num">${k.right}/${RT_N}</b><small>再一次</small></div>`;
  const note = k.wrong.length ? k.wrong.map(w => `第 ${w.i} 題${w.why ? `：常見卡點是「${w.why}」` : ""}`).join("<br>") + "<br>答錯的題目已收進錯題本。" : "全部答對！";
  const primary = !k.pass ? `<button class="btn" data-a="sec" data-k="${k.t}|${k.k}">再挑戰這一節</button>`
    : nextSec >= 0 ? `<button class="btn" data-a="sec" data-k="${k.t}|${nextSec}">下一節：第 ${nextSec + 1} 節　${RT_SEC[nextSec].name}</button>`
    : nxt ? `<button class="btn" data-a="sec" data-k="${nxt.t}|${nxt.k}">前往下一站：${nxt.t} ${CONCEPTS[nxt.t]}</button>` : "";
  return `${badge()}
  <div class="rt-k" style="margin-top:8px">本日練習紀錄</div>
  <div class="rt-ticket${k.pass ? "" : " fail"}" style="--c:${u.color}">
    <div class="band">${u.code} 線　${u.name}</div>
    <div class="in">
      <div class="route"><div><span>第 ${k.k + 1} 節</span><b class="num">${k.t}</b></div><div class="arrow"></div><div style="text-align:right"><span>${to.sub}</span><b class="num">${to.code}</b></div></div>
      <div class="row"><div class="nm">${CONCEPTS[k.t]}<span class="small muted">${RT_SEC[k.k].name}</span></div>${stamp}</div>
      <div class="marks">${k.marks.map(m => `<i class="${m ? "" : "x"}">${m ? "○" : "×"}</i>`).join("")}</div>
      <div class="foot"><div><b class="num">${k.right}／${RT_N}</b>答對</div><div><b class="num">${mmss(k.sec)}</b>用時</div><div><b class="num">${i.n} 日</b>連續</div></div>
      <span class="punch p1"></span><span class="punch p2"></span>
    </div>
  </div>
  ${k.arrived ? `<p class="note rt-arr">「${CONCEPTS[k.t]}」三節都過了，蓋上到站日期 ${rtMD(k.day)}！</p>` : ""}
  <p class="small rt-tnote">${note}${k.pass ? "" : `<br>要答對 ${RT_PASS} 題才能過節，題目會換一批。`}</p>
  <div class="grow"></div>
  <div class="stack">${primary}<button class="btn ghost" data-a="home">回路線</button></div>`;
}

/* ---------- 我的 ---------- */
function vMy(){
  rpLoadOnce();
  const reps = S.reps || [];
  const stTxt = s => s === "fixed" ? "已修正" : s === "notabug" ? "不是問題" : "未處理";
  const list = reps.length ? reps.map(r => `<div class="rp-item${r.reply && rpUnseen(r) ? " new" : ""}">
      <div class="hrow"><b class="small">${r.qid ? rtEsc(r.qid) : "一般問題"}</b><span class="rp-s ${rtEsc(r.status)}">${stTxt(r.status)}</span></div>
      <p class="small">${rtEsc(r.text)}</p><span class="small muted num">${rpTime(r.t)}</span>
      ${r.reply ? `<div class="rp-reply"><b class="small">老師回覆</b><p class="small">${rtEsc(r.reply)}</p></div>` : ""}</div>`).join("")
    : `<p class="small muted" style="margin:0">${S.repErr ? rtEsc(S.repErr) : S.repLoading ? "讀取中…" : "還沒有回報。作答時發現題目有錯，按題目上方的「回報」就可以告訴老師。"}</p>`;
  rpMarkSeen();
  return `${badge()}
  ${hello()}
  ${chainCard(true)}
  ${msCard()}
  ${rangeSwitch()}
  <div class="card"><h2 class="hrow">問題回報<button class="mini" data-a="report" data-k="">寫一則</button></h2>
    <p class="small muted" style="margin:0">只有你和老師看得到你的回報。</p>${list}</div>
  ${ME ? `<button class="link" data-a="logout">${ME.guest ? "結束試用" : "登出"}</button>` : ""}
  <div class="rt-foot">${rtNav("my")}</div>`;
}

/* ---------- 問題回報（留言板） ---------- */
const RP_SEEN = () => (IS_TEST ? "exam-review-test" : "exam-review") + "-rpseen-" + (ME ? ME.uid : "");
const rpMs = t => t && t.toMillis ? t.toMillis() : (t && t.seconds ? t.seconds * 1000 : +t || 0);
const rpTime = t => { const ms = rpMs(t); if (!ms) return "剛剛"; const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const rpSeen = () => { try { return +localStorage.getItem(RP_SEEN()) || 0; } catch (_) { return 0; } };
const rpUnseen = r => r.reply && rpMs(r.rt) > rpSeen();
const rpNew = () => (S.reps || []).some(rpUnseen);
function rpMarkSeen(){ if (S.screen !== "my") return; const m = Math.max(0, ...(S.reps || []).map(r => rpMs(r.rt))); if (m > rpSeen()) setTimeout(() => { try { localStorage.setItem(RP_SEEN(), String(m)); } catch (_) {} }, 1500); }
async function rpLoad(){
  if (!ME || ME.guest || !db) { S.reps = []; return; }
  S.repLoading = true;
  try {
    const snap = await db.collection(`envs/${ENV}/reports`).where("uid", "==", ME.uid).get();
    S.reps = snap.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => rpMs(b.t) - rpMs(a.t)); S.repErr = "";
  } catch (e) { console.error(e); S.repErr = "讀取回報失敗，請稍後再試。"; }
  S.repLoading = false;
  if (["home", "my"].includes(S.screen)) render();
}
function rpLoadOnce(){ if (!S.repTried && ME && !ME.guest) { S.repTried = true; rpLoad(); } }
function rpOpen(qid){
  const q = S.screen === "quiz" ? S.list[S.i] : null;
  S.rp = {qid: qid || (q && q.id) || "", seed: q && q.seed || null, perm: q && q.perm ? q.perm.map(i => "ABCDE"[i]).join("") : "", ctx: S.screen === "quiz" ? `${S.mode || ""}${S.arg ? " " + S.arg : ""}` : S.screen};
  set({sheet: "report"});
}
function vReportSheet(){
  const r = S.rp || {qid: ""};
  return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-label="回報問題">
    <span class="grab"></span>
    <b>${r.qid ? `回報這一題：${rtEsc(r.qid)}` : "問題回報"}</b>
    <p class="small muted" style="margin:0">${r.qid ? "題目、答案或解析有錯，或看不懂哪裡，都可以寫。" : "系統的任何問題都可以寫。"}只有你和老師看得到。</p>
    <textarea id="rptext" maxlength="1000" rows="5" placeholder="例如：第 2 個選項好像也對，因為……"></textarea>
    ${ME && ME.guest ? `<p class="note" style="margin:0">免登入試用無法送出回報，請用學校帳號登入。</p>` : ""}
    <button class="btn" data-a="repsend" ${ME && !ME.guest ? "" : "disabled"}>送出</button>
    <button class="btn ghost" data-a="close">取消</button>
  </div></div>`;
}
async function rpSend(){
  const el = document.getElementById("rptext"), text = (el && el.value || "").trim().slice(0, 1000);
  if (!text) { toast("請先寫下問題"); return; }
  if (!ME || ME.guest || !db) { toast("要登入才能回報"); return; }
  const r = S.rp || {};
  const doc = {uid: ME.uid, sid: ME.sid || "", name: ME.name || "", cls: ME.cls || "", seat: ME.seat || "", qid: r.qid || "",
    ctx: (r.ctx || "") + (r.seed ? ` seed ${r.seed}` : "") + (r.perm ? ` 順序 ${r.perm}` : ""), text, t: firebase.firestore.FieldValue.serverTimestamp(), status: "open"};
  try {
    const ref = await db.collection(`envs/${ENV}/reports`).add(doc);
    S.reps = [{id: ref.id, ...doc, t: Date.now()}, ...(S.reps || [])];
    set({sheet: null}); toast("已送出，謝謝你！老師回覆後會出現在「我的」");
  } catch (e) { console.error(e); toast("送出失敗，請稍後再試"); }
}

/* ---------- 詳解裡的選項編號：(1)(2)… 換成畫面上的 A、B… ---------- */
const OPTREF = /(^|[^A-Za-z0-9_\\}])\((\d)\)/g;
function hasOptRef(q){ if (!q || !q.opts || q.type === "tf" || q.type === "num") return false; return String(q.exp || "").replace(/\\\([\s\S]*?\\\)/g, "").search(/\(\d\)/) >= 0; }
function fixOptRef(q, html){
  if (!hasOptRef(q)) return html;
  return String(html).split(/(\\\([\s\S]*?\\\)|<[^>]*>)/).map(seg => /^(\\\(|<)/.test(seg) ? seg : seg.replace(OPTREF, (m, p, d) => +d >= 1 && +d <= q.opts.length ? `${p}(${"ABCDE"[+d - 1]})` : m)).join("");
}

/* ---------- 路線頁的點擊 ---------- */
function routeClick(a, k){
  switch (a) {
    case "station": scroller.scrollTo(0, 0); set({screen: "station", arg: k, sheet: null}); return true;
    case "sec": { const [t, s] = String(k).split("|"); rtStart(t, +s); return true; }
    case "my": scroller.scrollTo(0, 0); set({screen: "my", sheet: null}); return true;
    case "report": rpOpen(k); return true;
    case "repsend": rpSend(); return true;
    case "mscl": S.msCele = null; S.msFz = false; render(); return true;
    case "noop": return true;
    case "sycell": set({sel: [+k]}); return true;
    case "sykey": synKey(k); return true;
  }
  return false;
}

/* ---------- 連續天數：集點卡（每天 5 題蓋一個章，集滿 7 格換 1 張凍結卡） ---------- */
const SC_WD = k => { const [y, m, d] = k.split("-").map(Number); return "日一二三四五六"[new Date(y, m - 1, d).getDay()]; };
/* 這一次連續的格子（由舊到新）：s 2＝完成、1＝凍結卡 */
function scRun(raw, t = STREAK.today()){
  const st = STREAK.norm(raw), g = STREAK.gap(st, t), canFz = g.length > 0 && g.length <= st.fz;
  const isFz = k => (st.fu || []).includes(k) || (canFz && g.includes(k));
  const out = []; let k = STREAK.done(st, t) ? t : STREAK.addDay(t, -1);
  for (let i = 0; i < 400; i++, k = STREAK.addDay(k, -1)) { if (STREAK.done(st, k)) out.unshift({k, s: 2}); else if (isFz(k)) out.unshift({k, s: 1}); else break; }
  return out;
}
/* 歷來集滿的卡片數：每一段連續紀錄每 7 格算一張 */
function scFilled(raw){
  const st = STREAK.norm(raw), ks = [...new Set([...Object.keys(st.d).filter(k => STREAK.done(st, k)), ...(st.fu || [])])].sort();
  let n = 0, run = 0, prev = null;
  for (const k of ks) { run = prev && STREAK.addDay(prev, 1) === k ? run + 1 : 1; if (run % 7 === 0) n++; prev = k; }
  return n;
}
function scState(raw){
  const t = STREAK.today(), run = scRun(raw, t), i = STREAK.info(raw), L = run.length;
  const just = i.done && L > 0 && L % 7 === 0;
  const cells = just ? run.slice(-7) : run.slice(L - L % 7);
  return {i, cells, just, filled: scFilled(raw), today: t};
}
/* 首頁的小集點卡：中間是連續天數，下面 5 格是今天的 5 題 */
function stampIcon(i){
  const on = Math.min(i.today, i.goal), done = i.done, ink = done ? "#3b3a37" : "#857f75";
  const sq = [0, 1, 2, 3, 4].map(k => k < on ? `<rect x="${6 + k * 8}" y="33" width="6" height="6" fill="#8c1c2b"/>` : `<rect x="${6.5 + k * 8}" y="33.5" width="5" height="5" fill="none" stroke="#857f75"/>`).join("");
  return `<svg class="scicon" width="48" height="46" viewBox="0 0 48 46" role="img" aria-label="連續 ${i.n} 天，今天 ${on}／${i.goal} 題"><rect x="1.5" y="1.5" width="45" height="43" fill="#fbfaf7" stroke="${ink}"/><text x="24" y="25" text-anchor="middle" font-family="Noto Serif TC,Noto Serif CJK TC,serif" font-size="${i.n >= 100 ? 15 : 18}" font-weight="600" fill="${done ? "#8c1c2b" : "#857f75"}">${i.n}</text>${sq}</svg>`;
}
/* 「我的」與一、二次段考首頁的集點卡 */
function stampCard(withBtn){
  applyFreeze();
  const {i, cells, just, filled, today} = scState(P.st), left = Math.max(0, i.goal - i.today);
  const cardNo = just ? filled : filled + 1, rot = k => -6 - (parseInt(k.slice(8), 10) * 7) % 9;
  let html = cells.map(c => `<div class="sc-cell"><span class="wd">${SC_WD(c.k)}</span><div class="sc-st${c.s === 1 ? " fz" : ""}" style="--r:${rot(c.k)}deg"><b class="num">${rtMD(c.k)}</b><small>${c.s === 1 ? "凍結卡" : "完成"}</small></div></div>`).join("");
  if (!just) html += `<div class="sc-cell today"><span class="wd">${SC_WD(today)}</span><div class="t">今天<span class="dots">${[0, 1, 2, 3, 4].map(k => `<i class="${k < Math.min(i.today, i.goal) ? "on" : ""}"></i>`).join("")}</span><span class="num">${Math.min(i.today, i.goal)}／${i.goal}</span></div></div>`;
  const n = just ? 7 : cells.length + 1;
  for (let k = n; k < 7; k++) html += `<div class="sc-cell empty"></div>`;
  html += just ? `<div class="sc-cell prize got"><div><b>已兌換</b>凍結卡<br>＋1 張</div></div>` : `<div class="sc-cell prize"><div><b>集滿 7 格</b>換 1 張<br>凍結卡</div></div>`;
  const need = 7 - cells.length;
  const msg = just ? `集滿第 ${cardNo} 張了${(P.st && P.st.fe) === today ? "，換到 1 張凍結卡" : ""}。明天開始第 ${cardNo + 1} 張。`
    : i.done ? `今天的章蓋好了。這張卡還差 ${need - 1} 格。` : need === 1 ? `再 ${left} 題蓋今天的章，這張卡就集滿了。` : streakLine(i);
  return `<div class="sc-card${!i.done && i.n > 0 && new Date().getHours() >= 21 ? " danger" : ""}"><span class="punch p1"></span><span class="punch p2"></span>
    <div class="sc-band"><b>練習集點卡</b><span>第 ${cardNo} 張・${just ? "集滿了" : "每天 5 題蓋一個章"}</span></div>
    <div class="sc-grid">${html}</div>
    <div class="sc-foot"><div><b class="num">${i.n} 日</b>連續</div><div><b class="num">${i.best} 日</b>最長</div><div><b class="num">${i.fz}／${STREAK.FZ_MAX}</b>凍結卡</div></div>
    <p class="sc-msg">${msg}${i.exam ? `<br><b class="examtag">段考週</b>：今天加碼到 ${i.examGoal} 題（${i.today}／${i.examGoal}）` : ""}</p>
    ${withBtn && !i.done ? `<button class="btn" data-a="start" data-k="quick">練 ${left} 題</button>` : ""}
  </div>
  ${filled ? `<div class="sc-hist">已集滿的卡：${"<i></i>".repeat(Math.min(filled, 12))}${filled > 12 ? "…" : ""} <span class="num">${filled} 張</span></div>` : ""}`;
}

/* 首頁的集點卡（一列七格）：不佔太多空間，但一進來就看到自己蓋了多少章 */
function stampStrip(){
  applyFreeze();
  const {i, cells, just, filled, today} = scState(P.st), on = Math.min(i.today, i.goal);
  const total = Object.keys(STREAK.norm(P.st).d).filter(k => STREAK.done(STREAK.norm(P.st), k)).length;
  let h = cells.map(c => `<span class="ss-c"><i class="ss-st${c.s === 1 ? " fz" : ""}" style="--r:${-6 - (parseInt(c.k.slice(8), 10) * 7) % 9}deg"><b class="num">${+c.k.slice(8)}</b></i></span>`).join("");
  if (!just) h += `<span class="ss-c today"><span class="dots">${[0, 1, 2, 3, 4].map(k => `<i class="${k < on ? "on" : ""}"></i>`).join("")}</span><small class="num">${on}/${i.goal}</small></span>`;
  for (let k = (just ? 7 : cells.length + 1); k < 7; k++) h += `<span class="ss-c empty"></span>`;
  h += `<span class="ss-c prize${just ? " got" : ""}">${just ? "＋1<br>凍結卡" : "集滿<br>換卡"}</span>`;
  return `<button class="ss${i.done ? " ok" : ""}${!i.done && i.n > 0 && new Date().getHours() >= 21 ? " danger" : ""}" data-a="my">
    <span class="ss-top"><b>練習集點卡</b><span class="num">第 ${just ? filled : filled + 1} 張</span><span class="grow"></span><span class="ss-sum num">累計 <b>${total}</b> 個章・集滿 <b>${filled}</b> 張</span></span>
    <span class="ss-row">${h}</span>
    <span class="ss-line">${just ? `第 ${filled} 張集滿了！${(P.st && P.st.fe) === today ? "換到 1 張凍結卡，" : ""}明天開始第 ${filled + 1} 張。` : streakLine(i)}</span></button>`;
}

/* ---------- 連續天數：一條不斷的鏈＋里程碑（12-08 定案，取代格子集點卡） ----------
   鏈條＝這一次連續的每一天（凍結卡補的那天是灰藍色，鏈子不斷）。
   連續天數只算有練的日子；走到 7、14、30、50、100…天是里程碑：蓋章、換 1 張凍結卡，章永久保留。 */
const MSD = [7, 14, 30, 50, 100];
const msNext = n => MSD.find(m => m > n) || (Math.floor(n / 50) + 1) * 50;
const msGot = () => [...new Set([...(STREAK.norm(P.st).ms || [])])].sort((a, b) => a - b);
function chainHTML(i, anim){
  const run = scRun(P.st), todayDone = i.done, all = run.map(c => c.s);
  if (!todayDone) all.push(0);   // 今天還沒完成：最後一節是虛線（依今天題數填一部分）
  const n = i.n, goal = msNext(n);
  const posOf = m => { let c = 0; for (let k = 0; k < all.length; k++) { if (all[k] === 2) c++; if (c === m) return k + 1; } return all.length + (m - c); };
  const span = Math.max(posOf(goal), all.length, 1), W = 100 / span;
  let h = `<span class="ch-track"></span>`;
  all.forEach((s, k) => {
    if (s === 0) { const p = Math.min(i.today, i.goal) / i.goal; h += `<span class="ch-seg part" style="left:${k * W}%;width:${W + .3}%"></span>${p ? `<span class="ch-seg${anim ? " grow" : ""}" style="left:${k * W}%;width:${W * p}%;--d:${k * .04}s"></span>` : ""}`; }
    else h += `<span class="ch-seg${s === 1 ? " f" : ""}${anim ? " grow" : ""}" style="left:${k * W}%;width:${W + .3}%;--d:${k * .04}s"></span>`;
  });
  const marks = MSD.filter(m => m <= goal);
  h += `<span class="ch-dot on" style="left:0"></span>` + marks.map(m => `<span class="ch-dot${m <= n ? " on" : ""}" style="left:${posOf(m) * W}%"></span>`).join("");
  const lab = `<span style="left:0;transform:none">第 1 天</span>` + marks.map(m => `<span style="left:${Math.min(posOf(m) * W, 92)}%">${m} 天${m <= n ? " ✓" : ""}</span>`).join("");
  return `<div class="ch">${h}</div><div class="ch-lab">${lab}</div>`;
}
function chainCard(full){
  applyFreeze();
  const i = STREAK.info(P.st), n = i.n, goal = msNext(n), on = Math.min(i.today, i.goal), left = i.goal - on;
  const anim = !S.chAnim; S.chAnim = true;
  const sub = i.done ? `今天完成了，明天就到 ${n + 1} 天` : `今天 ${on}／${i.goal} 題，再 ${left} 題就是第 ${n + 1} 天`;
  const line = i.done ? (MSD.includes(n + 1) ? `明天再練 5 題，就拿到 <b>${n + 1} 天</b>的章。` : `下一個里程碑：<b>${goal} 天</b>，還差 ${goal - n} 天。`)
    : (!n ? streakLine(i) : `${streakLine(i)}`);
  return `<button class="chc${i.done ? " ok" : ""}${!i.done && n > 0 && new Date().getHours() >= 21 ? " danger" : ""}" data-a="${full ? "noop" : "my"}">
    <span class="ch-top"><span class="ch-n${i.done ? " on" : ""}"><b class="num${anim ? " cnt" : ""}" data-to="${n}">${n}</b><small>天</small></span>
      <span class="ch-r"><span class="a">連續練習・最長紀錄 ${Math.max(i.best, n)} 天${i.fz ? `・凍結卡 ${i.fz}` : ""}</span><span class="b">${sub}</span>
      <span class="ch-today">${[0, 1, 2, 3, 4].map(k => `<i class="${k < on ? "on" : ""}"></i>`).join("")}</span></span></span>
    ${chainHTML(i, anim)}
    <span class="ch-line">${line}${i.exam ? `<br><b class="examtag">段考週</b>：今天加碼到 ${i.examGoal} 題（${i.today}／${i.examGoal}）` : ""}</span></button>`;
}
/* 「我的」頁：鏈條＋里程碑章收藏＋累計 */
function msCard(){
  const i = STREAK.info(P.st), got = msGot(), list = [...new Set([...MSD, ...got])].sort((a, b) => a - b);
  return `<div class="card"><h2 class="hrow">我的里程碑<span class="small muted">拿到的章會一直留著</span></h2>
    <div class="ms-row">${list.map((m, k) => `<span class="ms-b${got.includes(m) ? "" : " off"}" style="--r:${-4 - (m * 7) % 9}deg"><b class="num">${m}</b><small>天</small></span>`).join("")}</div>
    <div class="ms-st"><div><b class="num">${Math.max(i.best, i.n)}</b>最長紀錄（天）</div><div><b class="num">${i.days}</b>累計練習（天）</div><div><b class="num">${i.fz}／${STREAK.FZ_MAX}</b>凍結卡</div></div>
    <p class="small muted" style="margin:0">每天答 5 題算一天。走到 7、14、30、50、100 天會蓋上里程碑的章，並換 1 張凍結卡；漏掉一天時自動用凍結卡補上，紀錄不會斷。</p></div>`;
}
/* 走到里程碑那一刻：蓋章 */
function vMsCover(){
  const m = S.msCele; if (!m) return "";
  return `<div class="ms-cover" data-a="mscl"><div class="ms-stamp"><b class="num">${m}</b><small>天</small></div>
    <p class="t">連續 ${m} 天！</p><p>蓋上里程碑的章${S.msFz ? "，也換到 1 張凍結卡" : ""}。</p><button class="btn" data-a="mscl" style="width:auto;padding:0 28px">收下</button></div>`;
}
/* 進場動畫：數字從 0 數上來（只在這次開啟 App 的第一次） */
function chainAfterRender(){
  document.querySelectorAll(".ch-n b.cnt").forEach(el => { const to = +el.dataset.to; if (!to) return; let v = 0; el.textContent = "0";
    const st = () => { v = Math.min(to, v + Math.max(1, Math.round(to / 12))); el.textContent = v; if (v < to) setTimeout(st, 45); }; setTimeout(st, 120); el.classList.remove("cnt"); });
}

/* ---------- 綜合除法填表題（type:"syn"） ----------
   學生的答案存在 S.typed（JSON：{格子代號: 字串}），目前選到的格子是 S.sel[0]。
   填的順序照實際算的順序：第一列缺項 → 第三列第 1 格 → 第二列第 2 格 → 第三列第 2 格 → … */
const synL = q => q.syn.layers || 1, synK = q => q.syn.k || 1;
const synOrder = q => { const n = q.syn.cs.length, o = (q.syn.miss || []).map(i => "z" + i);
  for (let L = 1; L <= synL(q); L++) { for (let i = 0; i <= n - L; i++) { if (i) o.push(`p${L}_${i}`); o.push(`r${L}_${i}`); }
    if (synL(q) > 1 && synK(q) !== 1) for (let i = 0; i < n - L; i++) o.push(`q${L}_${i}`); }
  if (synL(q) === 1 && synK(q) !== 1) for (let i = 0; i < n - 1; i++) o.push("q" + i);
  return o; };
const synGet = () => { try { return JSON.parse(S.typed || "{}") || {}; } catch (_) { return {}; } };
const synFilled = q => { const c = synGet(); return synOrder(q).every(k => (c[k] || "").length && c[k] !== "-"); };
const synOk = (v, w) => { const a = parseNum(v || ""), b = parseNum(w); return a !== null && b !== null && Math.abs(a - b) < 1e-9; };
function synRight(q){ const c = synGet(); return synOrder(q).every(k => synOk(c[k], q.ans[k])); }
function synBody(q){
  const n = q.syn.cs.length, c = synGet(), order = synOrder(q), cur = order[S.sel[0] || 0], LAY = synL(q), K = synK(q);
  const V = window.VARY, aTex = V.fTex(q.syn.a), labs = q.syn.labels || [];
  const cell = k => {
    const v = c[k] || "", ok = S.done && synOk(v, q.ans[k]);
    if (S.done) return `<span class="sy-c ${ok ? "ok" : "no"}">${ok ? fmtNum(v) : `${v ? `<s>${fmtNum(v)}</s>` : ""}<b>${fmtNum(q.ans[k])}</b>`}</span>`;
    return `<button class="sy-c in${k === cur ? " cur" : ""}" data-a="sycell" data-k="${order.indexOf(k)}" aria-label="格子">${v ? fmtNum(v) : ""}</button>`;
  };
  /* 第一列：係數（缺項由學生填）；右邊是除數，直線往下延伸到每一層的乘積列 */
  let h = `<tr><td class="lab"></td>${q.syn.cs.map((x, i) => `<td>${(q.syn.miss || []).includes(i) ? cell("z" + i) : `<span class="sy-g">${i && x >= 0 ? "+" : ""}${fmtNum(String(x))}</span>`}</td>`).join("")}<td class="dv">\\(${aTex}\\)</td><td class="lb"></td></tr>`;
  for (let L = 1; L <= LAY; L++) {
    const w = n - L + 1;   // 這一層有幾格
    h += `<tr><td class="lab">${LAY === 1 ? "+)" : ""}</td>${q.syn.cs.map((x, i) => `<td>${i && i < w ? cell(`p${L}_${i}`) : ""}</td>`).join("")}<td class="dv"></td><td class="lb"></td></tr>`;
    h += `<tr class="rr"><td class="lab"></td>${q.syn.cs.map((x, i) => i < w ? `<td class="sy-ln${i === w - 1 ? " rem" : ""}">${cell(`r${L}_${i}`)}</td>` : `<td></td>`).join("")}<td${L < LAY ? ' class="dv"' : ""}></td><td class="lb">${labs[L - 1] ? `← \\(${labs[L - 1]}\\)` : ""}</td></tr>`;
    if (LAY > 1 && K !== 1) h += `<tr class="qq"><td class="lab">\\(\\div ${K}\\)</td>${q.syn.cs.map((x, i) => `<td>${i < w - 1 ? cell(`q${L}_${i}`) : ""}</td>`).join("")}<td${L < LAY ? ' class="dv"' : ""}></td><td class="lb">${L === LAY && labs[LAY] ? `← \\(${labs[LAY]}\\)` : ""}</td></tr>`;
  }
  if (LAY > 1 && K === 1 && labs[LAY]) h += `<tr><td class="lab"></td><td><span class="sy-g">${fmtNum(String(q.syn.cs[0]))}</span></td>${q.syn.cs.slice(1).map(() => "<td></td>").join("")}<td></td><td class="lb">← \\(${labs[LAY]}\\)</td></tr>`;
  if (LAY === 1 && K !== 1) h += `<tr class="qq"><td class="lab">\\(\\div ${K}\\)</td>${q.syn.cs.map((x, i) => `<td>${i < n - 1 ? cell("q" + i) : ""}</td>`).join("")}<td></td><td class="lb">商式</td></tr>`;
  const keys = [["1"], ["2"], ["3"], ["⌫", "刪除"], ["4"], ["5"], ["6"], ["−", "正負號"], ["7"], ["8"], ["9"], ["/", "分數線"], ["←", "上一格"], ["0"], ["→", "下一格"], ["C", "清除這格"]];
  const tip = LAY > 1 && K !== 1 ? `每一層做完，把結果列的商式係數（不含最右邊的餘式）各除以 ${K}，填在「÷${K}」那一列，再拿它做下一層。` : LAY > 1 ? "每一層的結果列（去掉最右邊的餘式）就是下一層要除的係數。" : K !== 1 ? `最後一列把第三列的商式係數各除以 ${K}（餘式不用除）。` : "";
  return `<div class="sy-wrap"><table class="sy${LAY > 1 ? " chain" : ""}">${h}</table></div>
    ${S.done ? (synRight(q) ? "" : `<p class="small muted" style="margin:0">紅色格子是算錯或沒填的，粗體是正確的數。</p>`)
      : `<p class="small muted" style="margin:0">點格子選位置，用下面的鍵盤填數字；按 → 到下一格。${(q.syn.miss || []).length ? "第一列有缺項的位置要自己補上。" : ""}${tip}</p>
      <div class="keys k4 sy-keys">${keys.map(([x, l]) => `<button data-a="sykey" data-k="${x}" aria-label="${l || x}" class="${/[0-9]/.test(x) ? "" : "fn"}">${x}</button>`).join("")}</div>`}`;
}
function synKey(k){
  const q = S.list[S.i]; if (!q || q.type !== "syn" || S.done) return;
  const order = synOrder(q), c = synGet(); let i = S.sel[0] || 0, key = order[i], t = c[key] || "";
  if (k === "→") i = Math.min(order.length - 1, i + 1);
  else if (k === "←") i = Math.max(0, i - 1);
  else if (k === "⌫") t = t.slice(0, -1);
  else if (k === "C") t = "";
  else if (k === "−") t = t.startsWith("-") ? t.slice(1) : "-" + t;
  else if (k === "/") { if (!t.includes("/") && /\d$/.test(t)) t += "/"; }
  else if (t.replace("-", "").length < 6) t += k;
  if (!["→", "←"].includes(k)) c[key] = t;
  set({typed: JSON.stringify(c), sel: [i]});
}
