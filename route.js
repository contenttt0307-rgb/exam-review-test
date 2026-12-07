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
  return [...a, ...b].slice(0, RT_N);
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
    <div class="rt-meta"><div><b class="num">${i.n}</b>連續日</div><div><b class="num">${rtPassedN()}<small>／${rtTags().length}</small></b>已通過</div></div></header>
  <div class="rt-today${i.done ? " ok" : ""}">${flame(i.done)}<div class="grow" style="min-width:0"><b class="num">今天 ${i.today}／${i.exam && i.done ? i.examGoal : i.goal} 題</b><p>${streakLine(i)}</p></div></div>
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
  ${streakCard()}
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
  }
  return false;
}
