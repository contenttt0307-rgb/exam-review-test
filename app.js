/* 段考複習系統：主程式
   題庫在 unit0X.js，觀念清單在 concepts.js，Firebase 設定在 firebase-config.js。
   未登入時進度暫存在這台裝置；用學校 Google 帳號登入後，進度存到雲端（Firestore）。 */

const ICON = "icon-192.png";
/* 同一套檔案放在兩個網址：網址含 -test 的是「試用站」，其餘是正式站。
   兩站在同一個網域，所以進度用不同的名稱分開保存，互不影響。 */
const IS_TEST = /-test(\/|$)/.test(location.pathname);
if (IS_TEST) document.documentElement.classList.add("test-site");
/* 三個段考範圍：1＝第一次段考（單元 01–04）、2＝第二次段考（單元 05–07）、3＝第三次段考（單元 08–11，學習路線）。首頁可以切換。 */
const mkUnits = list => (list || []).map(u => ({...u, bank: (window[u.key] || []).map(q => ({...q, unit: u.code}))}));
const UNITS1 = mkUnits(window.UNITS), UNITS2 = mkUnits(window.UNITS2), UNITS3 = mkUnits(window.UNITS3);
const UNITS = [...UNITS1, ...UNITS2, ...UNITS3];
const BANK = UNITS.flatMap(u => u.bank);
const unitOf = tag => ({R:"01", A:"02", E:"03", L:"04", S:"05", C:"06", T:"07", P:"08", F:"09", K:"10", Q:"11"})[tag[0]];
const rangeOf = tag => "PFKQ".includes(tag[0]) ? "3" : "SCT".includes(tag[0]) ? "2" : "1";
const CATCH = (window.CATCH_KEYS || []).flatMap(k => (window[k] || []).map(x => ({...x, kind: "catch", unit: unitOf(x.tag)})));
/* 大考題：依歷屆學測改編，獨立一類，不計入觀念攻克與準備度 */
const CEEC = (window.BANK_CEEC || []).map(q => ({...q, kind: "ceec", unit: unitOf(q.tag)}));
const BY_ID = Object.fromEntries([...BANK, ...CATCH, ...CEEC].map(q => [q.id, q]));
const BOSS = (window.BOSS || []).map(q => ({...q, unit: "BOSS"}));   // 魔王關：不算在題庫題數與準備度裡
BOSS.forEach(q => { BY_ID[q.id] = q; });
const BOSS_UNLOCK = 90;
const CONCEPTS = {...window.CONCEPTS, ...(window.CONCEPTS2 || {}), ...(window.CONCEPTS3 || {})};
const SUPP = new Set(window.SUPP_CONCEPTS);
const CORE = Object.keys(window.CONCEPTS).filter(t => !SUPP.has(t));   // 第一次段考的觀念
const CORE2 = Object.keys(window.CONCEPTS2 || {});                    // 第二次段考的觀念
const CORE3 = Object.keys(window.CONCEPTS3 || {});                    // 第三次段考的觀念（學習路線的站）
const CATS = ["基本分", "必考題", "陷阱題", "拉分題"];
const CAT_INFO = {"基本分": "課本例題程度，先拿穩", "必考題": "段考一定會考的題型", "陷阱題": "最容易粗心看錯的地方", "拉分題": "段考壓軸等級"};
const XTYPE = ["正負號", "分數計算", "移項／乘開", "公式或漏步驟"];
const RANGES = {
  "1": {name: "第一次段考", span: "01–04", units: UNITS1, core: CORE},
  "2": {name: "第二次段考", span: "05–07", units: UNITS2, core: CORE2},
  "3": {name: "第三次段考", span: "08–11", units: UNITS3, core: CORE3}
};
if (window.FIG_CSS) { const st = document.createElement("style"); st.textContent = window.FIG_CSS; document.head.appendChild(st); }

/* ---------- 雲端（Firebase） ---------- */
const ENV = IS_TEST ? "test" : "prod";              // 試用站與正式站的資料分開存
const DOMAIN = window.SCHOOL_DOMAIN;
let auth = null, db = null, ME = null;             // ME：目前登入的人
try {
  firebase.initializeApp(window.FIREBASE_CONFIG);
  auth = firebase.auth(); db = firebase.firestore();
} catch (e) { console.warn("Firebase 無法啟動", e); }
const isTeacherEmail = e => (window.TEACHERS || []).map(x => x.toLowerCase()).includes((e || "").toLowerCase());
const isSchoolEmail = e => (e || "").toLowerCase().endsWith("@" + DOMAIN);

/* ---------- 進度 ---------- */
const KEY = IS_TEST ? "exam-review-test-guest" : "exam-review-guest";   // 未登入時的暫存
const OLD_KEY = IS_TEST ? "exam-review-test-v1" : "exam-review-v1";   // 舊版（免登入版）存在手機的進度，登入時一併帶進帳號
let P = loadGuest();
function emptyP(){ return {c: {}, answered: 0, qs: {}, boss: {}, x: {}, ch: {}, wb: {}, st: {}, rt: {}, range: "3", r3: 1}; }
function loadGuest(){
  for (const k of [KEY, OLD_KEY]) {
    try { const v = JSON.parse(localStorage.getItem(k)); if (v && v.c) return {...emptyP(), c: v.c, answered: v.answered || 0, qs: v.qs || {}, boss: v.boss || {}, x: v.x || {}, ch: v.ch || {}, wb: v.wb || {}, st: v.st || {}, rt: v.rt || {}, range: v.r3 ? (v.range || "3") : "3", r3: 1}; } catch (_) {}
  }
  return emptyP();
}
const RG = () => P.range === "1" ? "1" : P.range === "2" ? "2" : "3";   // 目前首頁選的段考範圍
function clearGuest(){ try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (_) {} }
let dirty = false;
function save(){
  if (!ME || ME.guest) { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (_) {} return; }
  try { localStorage.setItem(KEY + "-" + ME.uid, JSON.stringify(P)); } catch (_) {}   // 先存在手機，避免斷線遺失
  dirty = true;
}
/* 為了節省免費額度：每練完一回、回到首頁、或離開 App 時才上傳一次 */
function pushCloud(force){
  if (!ME || ME.guest || !db || (!dirty && !force)) return Promise.resolve();
  dirty = false;
  return db.doc(`envs/${ENV}/students/${ME.uid}`).set({
    uid: ME.uid, email: ME.email, sid: ME.sid, name: ME.name, cls: ME.cls, seat: ME.seat,
    c: P.c, qs: P.qs, answered: P.answered, boss: P.boss || {}, x: P.x || {}, ch: P.ch || {}, wb: P.wb || {}, range: RG(),
    st: P.st || {}, streak: STREAK.info(P.st).n, rt: P.rt || {}, r3: 1, route: rtPassedN(), routeSec: CORE3.reduce((n, t) => n + rtSecs(t), 0),
    readiness: readiness("1"), mastered: mastered("1").length, todo: todo("1"),
    readiness2: readiness("2"), mastered2: mastered("2").length, todo2: todo("2"), readiness3: readiness("3"),
    lastActive: firebase.firestore.FieldValue.serverTimestamp()
  }, {merge: true}).catch(e => { dirty = true; console.error(e); toast("進度暫時沒有上傳成功，下次會再試一次"); });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") pushCloud(); });
const cs = tag => P.c[tag] || {s: 0, m: false, w: false};       // s 連續答對次數、m 已攻克、w 待攻克
/* 錯題本：答錯的題目自動收進來；之後在不同回合連續答對 2 次才移出（同一回合答對只算一次） */
const SESS = Math.random().toString(36).slice(2, 8);   // 這一回合的代號
function wbMark(q, right){
  const wb = {...(P.wb || {})}, e = wb[q.id];
  if (!right) wb[q.id] = {t: Date.now(), n: ((e && e.n) || 0) + 1, ok: 0, s: q.seed || null, sess: ""};
  else if (e) {
    const sess = (S.sid || SESS);
    if (e.sess !== sess) { const ok = (e.ok || 0) + 1; if (ok >= 2) delete wb[q.id]; else wb[q.id] = {...e, ok, sess}; }
  }
  P.wb = wb;
}
const wbIds = (r = RG()) => Object.keys(P.wb || {}).filter(id => BY_ID[id] && rangeOf(BY_ID[id].tag) === r && !BY_ID[id].supp);
/* ---------- 連續天數（仿多鄰國；規則在 streak.js） ---------- */
function mergeSt(a, b){   // 雲端與這台裝置的紀錄合併：每天取較多的題數
  const x = STREAK.norm(a), y = STREAK.norm(b), d = {...y.d};
  for (const [k, n] of Object.entries(x.d)) d[k] = Math.max(n, d[k] || 0);
  return {...x, d, fu: [...new Set([...x.fu, ...y.fu])], best: Math.max(x.best, y.best), ms: [...new Set([...(x.ms || []), ...(y.ms || [])])]};
}
/* 漏掉的日子：凍結卡夠用就自動補上（只在學生端真的扣卡） */
function applyFreeze(){
  const st = STREAK.norm(P.st), t = STREAK.today(), g = STREAK.gap(st, t);
  if (!g.length) return false;
  if (g.length <= st.fz) { st.fu = [...st.fu, ...g].slice(-40); st.fz -= g.length; st.froze = {k: t, n: g.length}; }
  else {   // 凍結卡不夠：紀錄斷了（同一次中斷只記一次，提醒只在當天出現）
    const from = g[0];
    if (st.lost && st.lost.from === from) return false;
    st.lost = {k: t, n: STREAK.info(st, t).lostN, from};
  }
  P.st = st; save(); return true;
}
function streakAdd(){
  applyFreeze();
  const st = STREAK.norm(P.st), t = STREAK.today(), n = (st.d[t] || 0) + 1;
  st.d = {...st.d, [t]: n};
  const ks = Object.keys(st.d).sort(); if (ks.length > STREAK.KEEP) ks.slice(0, ks.length - STREAK.KEEP).forEach(k => delete st.d[k]);
  P.st = st;
  const i = STREAK.info(st, t);
  if (n === STREAK.GOAL) {
    let msg = `今天的目標完成！連續 ${i.n} 天`;
    /* 里程碑：連續 7、14、30、50、100 天（之後每 50 天）蓋章、換 1 張凍結卡；章永久保留在 st.ms */
    const isMs = MSD.includes(i.n) || (i.n > 100 && i.n % 50 === 0);
    if (isMs && st.fe !== t) {
      st.fe = t; st.ms = [...new Set([...(st.ms || []), i.n])];
      S.msFz = st.fz < STREAK.FZ_MAX; if (S.msFz) st.fz += 1;
      S.msCele = i.n; msg = "";
    }
    st.best = Math.max(st.best || 0, i.n);
    if (msg) S.toastQ = msg;
  } else if (i.exam && n === STREAK.EXAM_GOAL) S.toastQ = "段考週加碼完成！今天練了 15 題";
}
/* 首頁的提醒文字：平實的語氣，晚上還沒練會提醒紀錄快中斷（每天換一句） */
function streakLine(i){
  const h = new Date().getHours(), left = Math.max(0, i.goal - i.today), pick = arr => arr[new Date().getDate() % arr.length];
  const st = STREAK.norm(P.st), t = STREAK.today();
  if (i.done) {
    if (i.exam && i.today < i.examGoal) return `今天的 5 題完成了。段考週加碼：再 ${i.examGoal - i.today} 題就達成今天的 ${i.examGoal} 題。`;
    return pick(["今天的 5 題完成了，明天見。", `連續 ${i.n} 天，明天繼續。`, "今天完成了。想多練的話，路線上的下一節還在等你。"]);
  }
  if (st.froze && st.froze.k === t) return `昨天沒有練習，用掉 ${st.froze.n} 張凍結卡保住了紀錄。今天記得做 ${left} 題。`;
  if (st.lost && st.lost.k === t && st.lost.n >= 2 && !i.n) return pick([`連續 ${st.lost.n} 天的紀錄中斷了。今天做 5 題，重新開始累積。`, `最長紀錄是 ${i.best} 天。今天起再累積一次。`]);
  if (!i.n) return i.days ? "今天做 5 題，重新開始累積連續天數。" : "每天做 5 題，就會開始累積連續天數。";
  if (h >= 21) return pick([`連續 ${i.n} 天的紀錄，今晚 12 點會中斷。還差 ${left} 題。`, `還差 ${left} 題，大約 3 分鐘。今天還沒結束。`, `${i.n} 天的紀錄，就差今天這 ${left} 題。`]);
  if (h >= 18) return pick([`今天還沒練習。再 ${left} 題，就是連續第 ${i.n + 1} 天。`, `連續 ${i.n} 天的紀錄今晚 12 點會中斷，還差 ${left} 題。`]);
  return pick([`再 ${left} 題，就是連續第 ${i.n + 1} 天。`, `今天的 ${left} 題，做完就可以了。`, `連續 ${i.n} 天，今天繼續。`]);
}
function flame(on){ return `<svg class="flame${on ? " on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z"/></svg>`; }
function streakCard(){
  applyFreeze();
  const i = STREAK.info(P.st), w = STREAK.week(P.st), left = Math.max(0, i.goal - i.today);
  const goal = i.exam && i.done ? i.examGoal : i.goal, p = Math.min(100, Math.round(i.today / goal * 100));
  const danger = !i.done && i.n > 0 && new Date().getHours() >= 18;
  return `<div class="card streak${i.done ? " ok" : ""}${danger ? " danger" : ""}">
    <div class="srow">${flame(i.done)}<div class="grow" style="min-width:0"><div class="sn"><b class="num">${i.n}</b><span>天連續練習</span></div>
      <div class="small muted">最長 ${i.best} 天｜凍結卡 <span class="num">${"❄".repeat(i.fz) || "0"}</span> / ${STREAK.FZ_MAX}${i.examDays ? `｜段考週徽章 ${i.examDays}` : ""}</div></div>
      ${i.done ? `<span class="sdone">今天 ✓</span>` : `<button class="btn sgo" data-a="start" data-k="quick">練 ${left} 題</button>`}</div>
    <div class="sweek">${w.map(d => `<span class="d s${d.s}${d.today ? " t" : ""}"><i>${d.s === 2 ? "✓" : d.s === 1 ? "❄" : ""}</i>${d.wd}</span>`).join("")}</div>
    <div class="sbar"><i style="width:${p}%"></i></div>
    <div class="small"><span class="num">今天 ${i.today} / ${goal} 題</span>${i.exam ? `　<b class="examtag">段考週加碼</b>` : ""}</div>
    <p class="sline">${streakLine(i)}</p>
  </div>`;
}
/* 路線進度合併：每一節取較早通過的日期、較多的嘗試次數 */
function mergeRt(a, b){
  const out = {...(b || {})};
  for (const [t, v] of Object.entries(a || {})) { const w = out[t] || {};
    out[t] = {s: [0, 1, 2].map(k => [((v.s || [])[k]), ((w.s || [])[k])].filter(Boolean).sort()[0] || null), n: [0, 1, 2].map(k => Math.max((v.n || [])[k] || 0, (w.n || [])[k] || 0))}; }
  return out;
}
function record(q, right){
  streakAdd();
  if (!q.boss && q.kind !== "catch") wbMark(q, right);
  if (q.boss) {   // 魔王題只記錄有沒有擊敗，不影響觀念攻克
    P.answered += 1;
    const st = P.qs[q.id] || {a: 0, w: 0, r: [0, 0, 0, 0]};
    P.qs[q.id] = {...st, a: st.a + 1, w: st.w + (right ? 0 : 1)};
    if (right) P.boss = {...(P.boss || {}), [q.id]: true};
    save(); return;
  }
  if (q.kind === "ceec") {   // 大考題：記錄對錯，不影響觀念攻克
    P.answered += 1;
    const st = P.qs[q.id] || {a: 0, w: 0, r: [0, 0, 0]};
    P.qs[q.id] = {...st, a: st.a + 1, w: st.w + (right ? 0 : 1), l: right ? 1 : 0};
    save(); return;
  }
  if (q.kind === "catch") {   // 抓錯題：只記錄練習次數，不影響觀念攻克
    P.answered += 1;
    const st = (P.x || {})[q.id] || {a: 0, w: 0};
    P.x = {...(P.x || {}), [q.id]: {a: st.a + 1, w: st.w + (right ? 0 : 1)}};
    save(); return;
  }
  const st = P.qs[q.id] || {a: 0, w: 0, r: [0, 0, 0]};
  P.qs[q.id] = {...st, a: st.a + 1, w: st.w + (right ? 0 : 1), l: right ? 1 : 0};   // l：最近一次是否答對
  const c = {...cs(q.tag)};
  if (rangeOf(q.tag) !== "1") {
    /* 第二、三次段考：平常練習只累積「已答對題數」（最多算到 80%），
       要通過這個觀念的「限時挑戰」才算攻克（見 finishExam）。 */
    c.s = okCount(q.tag);
    if (!right && !c.m) c.w = true;
  }
  else if (right) { c.s += 1; if (c.s >= 2 && !c.m) { c.m = true; c.w = false; S.newly.push(q.tag); } }
  else { c.s = 0; c.m = false; c.w = true; }
  P.c[q.tag] = c; P.answered += 1;
  save();
}
function recordWhy(q, k){
  const st = P.qs[q.id] || {a: 0, w: 0, r: [0, 0, 0, 0]};
  const r = [...(st.r || [0, 0, 0, 0])]; r[k] = (r[k] || 0) + 1;
  P.qs[q.id] = {...st, r}; save();
}

/* ---------- 登入 ---------- */
/* LINE、IG、FB 等 App 內建的瀏覽器，Google 不允許在裡面登入 */
const IN_APP = /\bLine\/|Instagram|FBAN|FBAV|FB_IAB|Messenger|MicroMessenger|Threads/i.test(navigator.userAgent || "");
/* 從手機主畫面的圖示開啟（加入主畫面）時，Google 登入視窗打不開 */
const STANDALONE = !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
function copyLink(){
  const url = location.origin + location.pathname;
  const done = () => toast("已複製網址，請貼到 Safari 或 Chrome 開啟");
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => prompt("請複製這個網址：", url));
  else prompt("請複製這個網址：", url);
}
async function login(){
  if (!auth) { toast("目前無法連線登入，請檢查網路後重新整理"); return; }
  const p = new firebase.auth.GoogleAuthProvider();
  p.setCustomParameters({prompt: "select_account"});
  try { await auth.signInWithPopup(p); }
  catch (e) {
    /* 不改用「跳轉登入」：Safari、新版 Chrome 會擋掉跨網站的暫存資料，跳轉回來會出現 missing initial state 的錯誤 */
    if (e.code === "auth/popup-blocked") toast("登入視窗被擋住了，請允許這個網站開啟彈出式視窗後再試一次");
    else if (e.code === "auth/operation-not-supported-in-this-environment") toast("這裡無法登入，請用 Safari 或 Chrome 開啟網址");
    else if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code)) toast("登入失敗：" + e.code);
  }
}
/* 試用站可以免登入試用：進度只存在這台裝置，不會上傳、老師後台也看不到 */
const GUEST_FLAG = "exam-review-test-guest-mode";
function enterGuest(){
  if (!IS_TEST) return;
  try { localStorage.setItem(GUEST_FLAG, "1"); } catch (_) {}
  ME = {uid: "guest", guest: true, email: "", sid: "", name: "試用者", cls: "", seat: "", teacher: false};
  P = loadGuest(); S.err = "";
  set({screen: (S.screen === "quiz" || S.screen === "exam") ? S.screen : "home", loading: false, sheet: null});
}
const guestOn = () => { try { return IS_TEST && localStorage.getItem(GUEST_FLAG) === "1"; } catch (_) { return false; } };
async function logout(){
  if (ME && ME.guest) { try { localStorage.removeItem(GUEST_FLAG); } catch (_) {} ME = null; set({screen: "welcome", sheet: null}); return; }
  if (ME) await pushCloud();
  if (auth) await auth.signOut();
}
if (auth) auth.onAuthStateChanged(async u => {
  if (!u) { if (guestOn()) { enterGuest(); return; } ME = null; P = loadGuest(); set({screen: "welcome", loading: false, sheet: null}); return; }   // 正式站只開放登入使用
  const email = (u.email || "").toLowerCase();
  if (!isSchoolEmail(email) && !isTeacherEmail(email)) {
    S.err = `請改用 ${DOMAIN} 的學校帳號登入。`; await auth.signOut(); return;
  }
  try { localStorage.removeItem(GUEST_FLAG); } catch (_) {}
  const sid = email.split("@")[0];
  ME = {uid: u.uid, email, sid, name: u.displayName || sid, cls: "", seat: "", teacher: isTeacherEmail(email)};
  set({loading: true, sheet: null});
  try {
    if (!ME.teacher) {   // 只有名單上的學生可以使用
      const r = await db.doc(`envs/${ENV}/roster/${sid}`).get();
      if (!r.exists) { ME = null; S.err = "這個帳號不在名單上。本系統只開放汪陽老師任教班級的同學使用，若有興趣請洽詢汪陽老師（0346@sssh.tp.edu.tw）。"; await auth.signOut(); return; }
      const d = r.data(); ME.name = d.name || ME.name; ME.cls = d.cls || ""; ME.seat = d.seat || "";
    }
    const doc = await db.doc(`envs/${ENV}/students/${u.uid}`).get();
    const cloud = doc.exists ? doc.data() : null;
    const guest = P;
    P = cloud
      ? {c: {...guest.c, ...(cloud.c || {})}, answered: cloud.answered || 0, qs: {...guest.qs, ...(cloud.qs || {})}, boss: {...(guest.boss || {}), ...(cloud.boss || {})},
         x: {...(guest.x || {}), ...(cloud.x || {})}, ch: {...(guest.ch || {}), ...(cloud.ch || {})}, wb: {...(guest.wb || {}), ...(cloud.wb || {})}, st: mergeSt(cloud.st, guest.st), rt: mergeRt(cloud.rt, guest.rt), range: cloud.r3 ? (cloud.range || "3") : "3", r3: 1}
      : {...guest};
    clearGuest();
    await pushCloud(true);
  } catch (e) { console.error(e); toast("讀取雲端進度失敗，請檢查網路後重新整理"); }
  S.err = "";
  set({loading: false, screen: (S.screen === "quiz" || S.screen === "exam") ? S.screen : "home"});
});

/* 準備度：第一次段考每個觀念答對 1 次算一半、攻克算滿；第二次段考依連續答對的必考題／拉分題數（0～3 題）計分 */
/* 第二次段考：每個觀念要有 80% 的題目「最近一次答對」 */
const TAG_QS = {}; BANK.forEach(q => { if (!q.supp) (TAG_QS[q.tag] = TAG_QS[q.tag] || []).push(q.id); });
const okCount = t => (TAG_QS[t] || []).filter(id => P.qs[id] && P.qs[id].l === 1).length;
const needCount = t => Math.ceil((TAG_QS[t] || []).length * 0.8);
const practiceRatio = t => Math.min(1, okCount(t) / (needCount(t) || 1));
/* 第二次段考的五個等級：0 未開始、1 練習中、2 會做、3 熟練、4 穩定 */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const LV = [{name: "未開始", c: "l0"}, {name: "練習中", c: "l1"}, {name: "會做", c: "l2"}, {name: "熟練", c: "l3"}, {name: "穩定", c: "l4"}];
function level(t){
  const ch = (P.ch || {})[t];
  if (ch && ch.stable) return 4;
  if (cs(t).m) return 3;
  if (practiceRatio(t) >= 1) return 2;
  return (TAG_QS[t] || []).some(id => P.qs[id]) ? 1 : 0;
}
const levelCounts = tags => { const n = [0, 0, 0, 0, 0]; tags.forEach(t => n[level(t)]++); return n; };
const levelBar = (tags, h) => { const n = levelCounts(tags), tot = tags.length || 1;
  return `<div class="lvbar"${h ? ` style="height:${h}px"` : ""} role="img" aria-label="${[4, 3, 2, 1, 0].map(k => LV[k].name + " " + n[k]).join("、")}">${[4, 3, 2, 1, 0].map(k => n[k] ? `<i class="${LV[k].c}" style="width:${n[k] / tot * 100}%"></i>` : "").join("")}</div>`; };
function nextStep(t){
  const lv = level(t), done = okCount(t), goal = needCount(t);
  if (lv === 0) return "下一步：開始練習";
  if (lv === 1) return `下一步：再答對 ${goal - done} 題（共 ${goal} / ${(TAG_QS[t] || []).length} 題）→ 會做`;
  const p = examPlan(t);
  if (lv === 2) return `下一步：通過限時挑戰（${p.n} 題 ${minTxt(p.sec)}，錯 ${p.wrong} 題內）→ 熟練`;
  if (lv === 3) { const ch = (P.ch || {})[t]; return ch && ch.passDay === dayKey() ? "下一步：明天以後再通過一次限時挑戰 → 穩定" : "下一步：再通過一次限時挑戰 → 穩定"; }
  return "已經穩定，保持住！";
}
const catStat = (tag, cat) => { const qs = BANK.filter(q => q.tag === tag && q.cat === cat); return {ok: qs.filter(q => !need(q)).length, n: qs.length}; };
const conceptScore = t => { if (rangeOf(t) === "3") return rtSecs(t) / 3; const c = cs(t); if (c.m) return 1; if (rangeOf(t) === "2") return 0.8 * practiceRatio(t); return c.s >= 1 ? 0.5 : 0; };
const readiness = (r = RG()) => { const core = RANGES[r].core; return core.length ? Math.round(core.reduce((s, t) => s + conceptScore(t), 0) / core.length * 100) : 0; };
const mastered = (r = RG()) => RANGES[r].core.filter(t => r === "3" ? rtDone(t) : cs(t).m);
const todo = (r = RG()) => Object.keys(CONCEPTS).filter(t => rangeOf(t) === r && cs(t).w && !cs(t).m);
const ruleText = (r = RG()) => r === "2" ? "平常練習最多累積到 80%，通過觀念的限時挑戰才算攻克。" : "同一個觀念連續答對 2 次就攻克。";

/* ---------- 出題 ---------- */
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rangeQs = () => BANK.filter(q => !q.supp && rangeOf(q.tag) === RG());
/* 出題順序：還沒攻克的觀念優先；第二次段考再優先出「還沒答對過或最近答錯」的題目 */
const need = q => !(P.qs[q.id] && P.qs[q.id].l === 1);
const unmasteredFirst = qs => shuffle(qs).sort((a, b) => ((cs(a.tag).m ? 2 : 0) + (need(a) ? 0 : 1)) - ((cs(b.tag).m ? 2 : 0) + (need(b) ? 0 : 1)));
function pick(mode, arg){
  if (mode === "boss") return BOSS;
  if (mode === "sec") return secPick(arg);
  if (mode === "health") return window.HEALTH_CHECK.map(id => BY_ID[id]).filter(Boolean);
  if (mode === "quick") { // 還沒攻克的觀念優先，每個觀念最多 1 題
    const seen = new Set(), out = [];
    for (const q of unmasteredFirst(rangeQs())) { if (!seen.has(q.tag)) { seen.add(q.tag); out.push(q); } if (out.length === 8) break; }
    return out;
  }
  if (mode === "weak") { const t = new Set(todo()); return unmasteredFirst(BANK.filter(q => t.has(q.tag))).slice(0, 8); }
  if (mode === "cat") return unmasteredFirst(rangeQs().filter(q => q.cat === arg)).slice(0, arg === "拉分題" ? 6 : 8);
  if (mode === "ceec") { const rank = q => !P.qs[q.id] ? 0 : P.qs[q.id].l === 1 ? 2 : 1;   // 沒做過的優先，其次是上次答錯的
    return shuffle(CEEC).sort((a, b) => rank(a) - rank(b)).slice(0, 5); }
  if (mode === "catch") return shuffle(CATCH).sort((a, b) => ((P.x || {})[a.id] ? 1 : 0) - ((P.x || {})[b.id] ? 1 : 0)).slice(0, 5);   // 沒做過的優先
  if (mode === "hard") return shuffle(rangeQs().filter(q => q.level === "難")).slice(0, 6);
  if (mode === "wb") { const ids = wbIds().filter(id => !arg || BY_ID[id].tag === arg); return ids.sort((a, b) => P.wb[a].t - P.wb[b].t).slice(0, 10).map(id => BY_ID[id]); }
  if (mode === "tag") return unmasteredFirst(BANK.filter(q => q.tag === arg && !q.supp)).slice(0, 8);
  if (mode === "unit") return unmasteredFirst(rangeQs().filter(q => q.unit === arg)).slice(0, 8);
  if (mode === "supp") return shuffle(BANK.filter(q => q.supp));
  return [];
}

/* ---------- 數字填充：可輸入負號、分數、根號，依數值判斷對錯 ---------- */
function parseNum(s){
  const m = String(s).match(/^(-)?(\d+(?:\.\d+)?)?(?:√(\d+(?:\.\d+)?))?(?:\/(\d+(?:\.\d+)?))?$/);
  if (!m || (!m[2] && !m[3]) || (m[4] !== undefined && +m[4] === 0)) return null;
  return (m[1] ? -1 : 1) * (m[2] ? +m[2] : 1) * (m[3] ? Math.sqrt(+m[3]) : 1) / (m[4] ? +m[4] : 1);
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function isSimplest(s){   // 分數要約分、根號裡不能有平方因數、分母不能是 1
  const m = String(s).match(/^(-)?(\d+(?:\.\d+)?)?(?:√(\d+(?:\.\d+)?))?(?:\/(\d+(?:\.\d+)?))?$/);
  if (!m) return false;
  const [, , a, r, d] = m;
  if (a && /^0\d/.test(a)) return false;
  if (r !== undefined) { const n = +r; if (!Number.isInteger(n) || n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % (k * k) === 0) return false; if (a === "1") return false; }
  if (d !== undefined) {
    if (+d === 1 || /\./.test(d) || /\./.test(a || "")) return false;
    if (gcd(a ? +a : 1, +d) > 1) return false;
    if (r === undefined && a && +a % +d === 0) return false;
  }
  return true;
}
/* 顯示：根號加上橫線，負號用長一點的 − */
function fmtNum(s){
  return String(s).replace(/^-/, "−").replace(/√([\d.]+)/, '<span class="rt">√<span>$1</span></span>');
}

/* ---------- 畫面狀態 ---------- */
let S = {screen: "welcome", loading: !!auth, err: "", mode: null, arg: null, list: [], i: 0, sel: [], typed: "", done: false, why: null, log: [], newly: [], sheet: null};
const app = document.getElementById("app");
const scroller = document.getElementById("scroller") || document.scrollingElement;
/* 作答中的這一回也存起來：不小心重新整理或切換 App，回來可以接著做 */
const SKEY = (IS_TEST ? "exam-review-test" : "exam-review") + "-session";
/* 選擇題每回合打亂選項順序（題庫裡正解多在 A，避免學生猜位置） */
function withPerm(q, perm){
  if (!perm || (q.type !== "mc" && q.type !== "multi")) return q;
  return {...q, perm, opts: perm.map(i => q.opts[i]), ans: q.ans.map(a => perm.indexOf(a))};
}
/* 數字變形題：用 seed 產生這一次的數字（同一個 seed 一定得到同一題，重新整理也不會變） */
function instQ(q, seed){
  if (!q || typeof q.gen !== "function" || !window.VARY) return q;
  if (!seed) seed = 1 + Math.floor(Math.random() * 2e9);
  try { return {...q, ...q.gen(VARY.mk(seed)), seed}; } catch (e) { console.error(q.id, e); return null; }
}
/* 依題號、seed、選項順序還原一題（作答中重新整理、看結果時用） */
const rebuild = (id, seed, perm) => { const q = instQ(BY_ID[id], seed); return q && withPerm(q, perm); };
function shuffledQ(q){
  q = instQ(q, q && q.seed);
  if (!q) return q;
  if (q.type !== "mc" && q.type !== "multi") return q;
  if (hasOptRef(q)) return q;   // 詳解有用 (1)(2) 指選項的題目不打亂，編號換成 A、B 顯示
  const perm = q.opts.map((_, i) => i);
  for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  return withPerm(q, perm);
}
function persistSession(){
  try {
    if (S.screen === "exam" && S.ex) localStorage.setItem(SKEY, JSON.stringify({t: Date.now(), mode: "exam", ex: {...S.ex, ans: S.ex.ans.map((a, k) => k === S.i ? {sel: S.sel, typed: S.typed} : a)}, ids: S.list.map(q => q.id), perms: S.list.map(q => q.perm || null), seeds: S.list.map(q => q.seed || null), i: S.i}));
    else if (S.screen === "quiz") localStorage.setItem(SKEY, JSON.stringify({t: Date.now(), t0: S.t0 || null, mode: S.mode, arg: S.arg, ids: S.list.map(q => q.id), perms: S.list.map(q => q.perm || null), seeds: S.list.map(q => q.seed || null), i: S.i, sel: S.sel, typed: S.typed, done: S.done, why: S.why, log: S.log, newly: S.newly}));
    else localStorage.removeItem(SKEY);
  } catch (_) {}
}
function restoreSession(){
  try {
    const v = JSON.parse(localStorage.getItem(SKEY));
    if (!v || Date.now() - v.t > 3 * 3600e3) return;
    const list = v.ids.map((id, k) => BY_ID[id] && rebuild(id, v.seeds && v.seeds[k], v.perms && v.perms[k])).filter(Boolean);
    if (!list.length || list.length !== v.ids.length) return;
    if (v.mode === "exam" && v.ex) {   // 限時挑戰：時間照算，回來時如果已經超時就直接交卷
      const a = v.ex.ans[v.i] || {sel: [], typed: ""};
      Object.assign(S, {screen: "exam", mode: "exam", ex: v.ex, list, i: v.i, sel: a.sel, typed: a.typed, done: false});
      setTimeout(tickExam, 0);
      return;
    }
    Object.assign(S, {screen: "quiz", t0: v.t0 || null, mode: v.mode, arg: v.arg || null, list, i: v.i, sel: v.sel, typed: v.typed, done: v.done, why: v.why, log: v.log, newly: v.newly});
  } catch (_) {}
}
const set = p => { Object.assign(S, p); render(); persistSession(); if (p.screen && p.screen !== "quiz" && p.screen !== "exam") pushCloud(); };
const badge = () => IS_TEST ? `<span class="proto test">試用站　這裡的改動不會影響學生</span>` : "";
const tagLabel = t => `${t}　${CONCEPTS[t] || ""}`;

function startSession(mode, arg){
  S.sid = Math.random().toString(36).slice(2, 8);
  if (!ME) { set({screen: "welcome"}); return; }   // 只開放登入使用
  if (mode === "boss" && readiness("1") < BOSS_UNLOCK) { toast(`準備度達到 ${BOSS_UNLOCK}% 才能挑戰魔王關`); return; }
  const list = pick(mode, arg).map(shuffledQ).filter(Boolean);
  if (!list.length) { toast(mode === "weak" ? "目前沒有待攻克的觀念，先去快刷吧" : "這裡還沒有題目"); return; }
  scroller.scrollTo(0, 0);
  set({screen: "quiz", mode, arg: arg || null, list, i: 0, sel: [], typed: "", done: false, why: null, log: [], newly: [], sheet: null});
}
function isRight(q){
  if (q.kind === "catch") return S.sel[0] === q.bad;
  if (q.type === "syn") return synRight(q);
  if (q.type === "num") { const a = parseNum(S.typed), b = parseNum(q.ans); return a !== null && b !== null && Math.abs(a - b) < 1e-9; }
  return [...S.sel].sort().join() === [...q.ans].sort().join();
}

/* ---------- 歡迎頁 ---------- */
function vWelcome(){
  return `${badge()}
  <div class="hero">
    <img src="${ICON}" alt="">
    <span class="eyebrow">高一數學・段考複習　單元 01–11</span>
    <h1>段考前，<br>把會的<span class="hl">拿穩</span>、不會的補起來</h1>
    <p class="muted">用學校 Google 帳號登入就能開始。進度存在雲端，換手機也不會不見。</p>
  </div>
  <div class="facts">
    <div class="fact"><b>${BANK.length}</b><span>道試題</span></div>
    <div class="fact"><b>${UNITS.length}</b><span>個單元</span></div>
    <div class="fact"><b>${CORE.length + CORE2.length + CORE3.length}</b><span>個觀念</span></div>
  </div>
  ${S.err ? `<p class="note" role="alert">${S.err}</p>` : ""}
  <div class="grow"></div>
  <div class="stack">
    ${STANDALONE && !IN_APP ? `<div class="card" style="gap:8px"><b>從主畫面圖示開啟可能無法登入</b>
      <p class="small muted" style="margin:0">如果按了登入沒有反應或出現錯誤，請複製網址，改用 Safari 或 Chrome 開啟登入。</p>
      <button class="btn ghost" data-a="copylink">複製網址</button></div>` : ""}
    ${IN_APP ? `<div class="card" style="gap:8px"><b>請改用 Safari 或 Chrome 開啟</b>
      <p class="small muted" style="margin:0">你現在是在 LINE、IG 等 App 裡面開啟網頁，Google 不允許在這裡登入。請點右上角「⋯」選「用瀏覽器開啟」，或複製網址貼到 Safari／Chrome。</p></div>
      <button class="btn" data-a="copylink">複製網址</button>` : `<button class="gbtn" data-a="login">${gIcon()}使用學校 Google 帳號登入</button>`}
    ${IS_TEST ? `<button class="btn ghost" data-a="guest">免登入試用</button>
    <p class="small muted" style="text-align:center;margin:0">免登入試用的進度只存在這台裝置，不會上傳。</p>` : ""}
    <p class="small muted" style="text-align:center;margin:0">本系統只開放任教班級的同學使用<br>若有興趣請洽詢汪陽老師，<a class="mail" href="mailto:0346@sssh.tp.edu.tw">0346@sssh.tp.edu.tw</a></p>
  </div>
  <p class="credit">系統製作：汪陽老師</p>`;
}

/* ---------- 作答 ---------- */
function optHTML(q, k, txt){
  let c = "opt";
  if (S.done) { if (q.ans.includes(k)) c += " right"; else if (S.sel.includes(k)) c += " wrong"; }
  else if (S.sel.includes(k)) c += " sel";
  const mk = q.type === "tf" ? "" : `<span class="mk">${q.type === "multi" && S.sel.includes(k) && !S.done ? "✓" : "ABCDE"[k]}</span>`;
  return `<button class="${c}" data-a="pick" data-k="${k}" ${S.done ? "disabled" : ""}>${mk}<span>${txt}</span></button>`;
}
function answerBody(q, right){
  let body = "";
  if (q.type === "syn") body = synBody(q);
  else if (q.type === "tf") body = `<div class="tfrow">${q.opts.map((t, k) => optHTML(q, k, t)).join("")}</div>`;
  else if (q.type === "num") {
    const cls = S.done ? (right ? " right" : " wrong") : "";
    const KEYS = [["1"],["2"],["3"],["⌫","刪除"],["4"],["5"],["6"],["√","根號"],["7"],["8"],["9"],["/","分數線"],["−","正負號"],["0"],["."],["C","全部清除"]];
    body = `<div class="numbox${cls}"><span class="num">${fmtNum(S.typed)}${S.done ? "" : '<span class="caret"></span>'}</span><span class="unit">${q.unitWord || ""}</span></div>
    ${S.done
      ? (right ? (isSimplest(S.typed) ? "" : `<p class="note">答對了！不過還沒化到最簡，最簡形式是 <b class="num">${fmtNum(q.ans)}</b>，段考要寫最簡喔。</p>`)
               : `<p class="small muted">正確答案：<b class="num">${fmtNum(q.ans)}</b> ${q.unitWord || ""}</p>`)
      : `<div class="keys k4">${KEYS.map(([x, l]) => `<button data-a="key" data-k="${x}" aria-label="${l || x}" class="${/[0-9.]/.test(x) ? "" : "fn"}">${x}</button>`).join("")}</div>
         <p class="small muted" style="margin:-4px 0 0">分數用 <b>/</b>，例如 −3/2、3√2/2；要寫成最簡形式。</p>`}`;
  }
  else body = `<div class="opts ${q.type === "multi" ? "multi" : ""}">${q.opts.map((t, k) => optHTML(q, k, t)).join("")}</div>`;

  return body;
}
function vQuiz(){
  const q = S.list[S.i], right = S.done && isRight(q), n = S.list.length;
  if (q.kind === "catch") return vCatch(q, right, n);
  const body = answerBody(q, right);

  const answered = q.type === "syn" ? synFilled(q) : q.type === "num" ? S.typed.length > 0 : S.sel.length > 0;
  let fb = "";
  if (S.done) {
    const peers = typeof q.stuck === "number" ? `<div class="peers"><span class="dots"><i></i><i></i><i></i></span>全班有 <b class="num">${q.stuck}%</b> 的人也在這題卡過</div>` : `<p class="small">卡住很正常，弄懂它就是一個新攻克的觀念。</p>`;
    const why = right ? "" : `<div class="why"><span class="small">你覺得錯在哪？</span>
      ${[...q.reasons, "我不知道錯在哪"].map((r, k) => { let c = k === 3 ? "idk" : ""; if (S.why !== null) { if (k === q.key) c += " key"; else if (k === S.why) c += " pick"; } return `<button class="${c}" data-a="why" data-k="${k}" ${S.why !== null ? "disabled" : ""}>${r}</button>`; }).join("")}</div>`;
    const showExp = right || S.why !== null;
    const card = (window.CARDS || {})[q.tag] || (window.CARDS2 || {})[q.tag];
    const whyMsg = (right || S.why === null) ? "" : S.why === 3
      ? `<p class="small">沒關係，先想想這題最常卡在：「${q.reasons[q.key]}」。</p>${card ? `<div class="cardx"><b>觀念小卡｜${CONCEPTS[q.tag]}</b><p>${card.pt}</p><p class="cex"><b>例</b>${card.ex}</p></div>` : ""}`
      : `<p class="small">${S.why === q.key ? "對，關鍵就在這裡。" : "最常見的卡點其實是：「" + q.reasons[q.key] + "」。"}</p>`;
    const c = cs(q.tag);
    const okMsg = q.boss ? "你擊敗了這一題魔王！" : q.kind === "ceec" ? "學測等級的題目也拿下了！大考題不計入觀念攻克。" : S.newly.includes(q.tag) ? `攻克了「${CONCEPTS[q.tag]}」！` : c.m && rangeOf(q.tag) !== "2" ? "這個觀念已經攻克，保持住！"
      : rangeOf(q.tag) === "2" && q.kind !== "ceec" ? `「${CONCEPTS[q.tag]}」目前等級：${LV[level(q.tag)].name}。${nextStep(q.tag)}` : rangeOf(q.tag) === "2" ? (okCount(q.tag) >= needCount(q.tag) ? `這個觀念已答對 ${okCount(q.tag)} / ${(TAG_QS[q.tag] || []).length} 題，可以去挑戰限時檢測了！` : `這個觀念已答對 ${okCount(q.tag)} / ${(TAG_QS[q.tag] || []).length} 題，答對 ${needCount(q.tag)} 題後建議去挑戰限時檢測。`)
      : "答對一次，這個觀念再答對一次就攻克。";
    fb = `<div class="fb ${right ? "ok" : "no"}">
      <h2>${right ? "答對了" : "這題你還沒掌握"}</h2>
      ${right ? `<p class="small">${okMsg}</p>` : peers}
      ${why}${whyMsg}
      ${showExp ? `<div class="exp"><b>解析</b><div>${fixOptRef(q, q.exp)}</div>${q.fast ? `<div class="fast">${q.fast}</div>` : ""}</div>` : ""}
    </div>`;
  }
  const canNext = S.done && (right || S.why !== null);
  return `
  <div class="top"><button aria-label="離開" data-a="home" style="font-size:22px;line-height:1">×</button>
    <div class="bar"><i style="width:${(S.i + (S.done ? 1 : 0)) / n * 100}%"></i></div>
    <span class="num small muted">${S.i + 1}/${n}</span>${q.boss ? "" : `<button class="rp-btn" data-a="report" data-k="${q.id}" aria-label="回報這一題的問題">回報</button>`}</div>
  <div class="stack" style="gap:8px"><div style="display:flex;gap:6px;flex-wrap:wrap">${S.mode === "sec" ? `<span class="chip rtchip">${S.arg.split("|")[0]} 第 ${+S.arg.split("|")[1] + 1} 節</span>` : ""}${q.boss ? '<span class="chip bosschip">魔王關</span>' : `${q.kind === "ceec" ? '<span class="chip cat c3">大考題</span>' : ""}${q.cat && q.kind !== "ceec" ? `<span class="chip cat c${CATS.indexOf(q.cat)}">${q.cat}</span>` : ""}<span class="chip">單元${q.unit}</span><span class="chip">${tagLabel(q.tag)}</span>`}${q.supp ? '<span class="chip supp">補充</span>' : ""}${q.type === "multi" && !/多選/.test(q.stem) ? '<span class="chip supp">多選</span>' : ""}</div>
  <div class="stem">${q.stem}</div>${q.fig && window.figSVG ? figSVG(q.fig) : ""}</div>
  ${body}
  ${fb}
  <div class="grow"></div>
  <div class="dock">${S.done
    ? `<button class="btn" data-a="next" ${canNext ? "" : "disabled"}>${S.i === n - 1 ? (S.mode === "sec" ? "看車票" : "看結果") : "下一題"}</button>`
    : `<button class="btn" data-a="submit" ${answered ? "" : "disabled"}>送出</button>`}</div>`;
}

/* ---------- 練習檢查錯誤（抓錯題） ---------- */
const mx = s => ("\\(" + s + "\\)").replace(/\\text\{([^}]*)\}/g, "\\)$1\\(").replace(/\\\(\s*\\\)/g, "");   // 中文移到數學式外面
function vCatch(q, right, n){
  const lineCls = k => { let c = "ln"; if (S.done) { if (k === q.bad) c += " bad"; else if (S.sel.includes(k)) c += " wrong"; } else if (S.sel.includes(k)) c += " sel"; return c; };
  const lines = q.lines.map((l, k) => `<button class="${lineCls(k)}" data-a="pick" data-k="${k}" ${S.done ? "disabled" : ""}><span class="no num">${k + 1}</span><span class="lt">${mx(l)}</span></button>`).join("");
  const okAll = `<button class="${lineCls(-1)}${S.done && q.bad === -1 ? " bad good" : ""} allok" data-a="pick" data-k="-1" ${S.done ? "disabled" : ""}><span class="no">✓</span><span class="lt">全部都算對了</span></button>`;
  let fb = "";
  if (S.done) {
    const where = q.bad === -1 ? `<p>這份計算<b>全部正確</b>，沒有錯。</p>`
      : `<p>錯在第 <b class="num">${q.bad + 1}</b> 行<span class="chip" style="margin-left:6px">${XTYPE[q.type] || ""}</span></p>
         <div>${q.why}</div>
         <div class="exp"><b>改正</b><div class="fixl">${mx(q.fix)}</div></div>`;
    fb = `<div class="fb ${right ? "ok" : "no"}"><h2>${right ? (q.bad === -1 ? "答對了，真的沒錯" : "抓到了！") : "差一點"}</h2>
      ${where}
      <div class="exp"><b>正確答案</b><div>${mx(q.ans)}</div></div></div>`;
  }
  return `
  <div class="top"><button aria-label="離開" data-a="home" style="font-size:22px;line-height:1">×</button>
    <div class="bar"><i style="width:${(S.i + (S.done ? 1 : 0)) / n * 100}%"></i></div>
    <span class="num small muted">${S.i + 1}/${n}</span></div>
  <div class="stack" style="gap:8px"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip cat cx">檢查錯誤</span><span class="chip">${tagLabel(q.tag)}</span></div>
    <div class="stem">${q.q}</div>
    <p class="small muted">下面是一位同學的計算。從哪一行開始算錯？點那一行；如果都對，選「全部都算對了」。</p></div>
  <div class="lines">${lines}${okAll}</div>
  ${fb}
  <div class="grow"></div>
  <div class="dock">${S.done
    ? `<button class="btn" data-a="next">${S.i === n - 1 ? "看結果" : "下一題"}</button>`
    : `<button class="btn" data-a="submit" ${S.sel.length ? "" : "disabled"}>送出</button>`}</div>`;
}

/* ---------- 限時挑戰（觀念完成度檢測） ----------
   每個觀念一回：最多 10 題，每題 1.5 分鐘（10 題 15 分鐘），錯題不超過 20% 就通過＝攻克這個觀念。
   作答中不顯示對錯、可以跳題回頭改，按「交卷」或時間到才批改。 */
const EXAM_MIX = [["基本分", 2], ["必考題", 4], ["陷阱題", 2], ["拉分題", 2]];
const examPlan = tag => { const n = Math.min(10, (TAG_QS[tag] || []).length); return {n, sec: n * 90, wrong: Math.floor(n * 0.2)}; };
const minTxt = s => { const m = s / 60; return Number.isInteger(m) ? `${m} 分鐘` : `${Math.floor(m)} 分半`; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;
let examTimer = null;
function examLeft(){ return S.ex ? Math.ceil(S.ex.sec - (Date.now() - S.ex.t0) / 1000) : 0; }
function tickExam(){
  clearInterval(examTimer); examTimer = null;
  if (S.screen !== "exam" || !S.ex) return;
  examTimer = setInterval(() => {
    if (S.screen !== "exam" || !S.ex) { clearInterval(examTimer); examTimer = null; return; }
    const left = examLeft(), el = document.getElementById("clock");
    if (el) { el.textContent = mmss(left); el.classList.toggle("low", left <= 60); }
    if (left <= 0 && ME && !S.loading) { clearInterval(examTimer); examTimer = null; toast("時間到，自動交卷"); finishExam(); }
  }, 500);
}
function startExam(tag){
  if (!ME) { set({screen: "welcome"}); return; }
  const plan = examPlan(tag);
  /* 固定配題：基本分 2、必考題 4、陷阱題 2、拉分題 2，依這個順序排（像段考由易到難）；某類不夠時用必考題補 */
  const pool = BANK.filter(q => q.tag === tag && !q.supp), used = new Set(), picked = [];
  for (const [c, k] of EXAM_MIX) { const got = shuffle(pool.filter(q => q.cat === c)).slice(0, k); got.forEach(q => used.add(q.id)); picked.push(...got); }
  if (picked.length < plan.n) picked.push(...shuffle(pool.filter(q => !used.has(q.id))).slice(0, plan.n - picked.length));
  const list = picked.slice(0, plan.n).map(shuffledQ).filter(Boolean);
  if (!list.length) { toast("這個觀念還沒有題目"); return; }
  scroller.scrollTo(0, 0);
  S.ex = {tag, sec: plan.sec, allow: plan.wrong, t0: Date.now(), ans: list.map(() => ({sel: [], typed: ""}))};
  set({screen: "exam", mode: "exam", list, i: 0, sel: [], typed: "", done: false, sheet: null});
  tickExam();
}
function examGo(i){
  S.ex.ans[S.i] = {sel: [...S.sel], typed: S.typed};
  const a = S.ex.ans[i] || {sel: [], typed: ""};
  scroller.scrollTo(0, 0);
  set({i, sel: [...a.sel], typed: a.typed, sheet: null});
}
function finishExam(){
  if (!S.ex) return;
  S.ex.ans[S.i] = {sel: [...S.sel], typed: S.typed};
  const used = Math.min(S.ex.sec, Math.round((Date.now() - S.ex.t0) / 1000));
  const res = S.list.map((q, k) => {
    const a = S.ex.ans[k]; const blank = q.type === "num" ? !a.typed : !a.sel.length;
    S.sel = a.sel; S.typed = a.typed;
    const right = !blank && isRight(q);
    record(q, right);
    return {right, blank, sel: a.sel, typed: a.typed};
  });
  const ok = res.filter(r => r.right).length, n = S.list.length, pass = n - ok <= S.ex.allow;
  const tag = S.ex.tag, prev = (P.ch || {})[tag] || {};
  const better = !prev.best || ok > prev.best.ok || (ok === prev.best.ok && used < prev.best.sec);
  /* 穩定：第一次通過之後，隔天以後再通過一次 */
  const today = dayKey(), passDay = prev.passDay || (pass ? today : null);
  const stable = !!prev.stable || (pass && !!prev.passDay && today > prev.passDay);
  P.ch = {...(P.ch || {}), [tag]: {tries: (prev.tries || 0) + 1, pass: !!prev.pass || pass, passDay, stable, best: better ? {ok, n, sec: used} : prev.best, last: Date.now()}};
  const c = {...cs(tag)}, newly = pass && !c.m;
  if (pass) { c.m = true; c.w = false; } else c.w = true;
  P.c[tag] = c; save();
  S.exres = {tag, res, ok, n, used, pass, newly, nowStable: stable && !prev.stable, allow: S.ex.allow, sec: S.ex.sec, ids: S.list.map(q => q.id), perms: S.list.map(q => q.perm || null), seeds: S.list.map(q => q.seed || null)};
  S.ex = null; clearInterval(examTimer); examTimer = null;
  scroller.scrollTo(0, 0);
  set({screen: "examres", sheet: null, sel: [], typed: ""});
}
function vExam(){
  const q = S.list[S.i], n = S.list.length, left = examLeft();
  const done = k => { const a = k === S.i ? {sel: S.sel, typed: S.typed} : S.ex.ans[k]; return S.list[k].type === "num" ? !!a.typed : a.sel.length > 0; };
  const dots = S.list.map((_, k) => `<button class="qdot${k === S.i ? " cur" : ""}${done(k) ? " ans" : ""}" data-a="exgo" data-k="${k}" aria-label="第 ${k + 1} 題">${k + 1}</button>`).join("");
  return `
  <div class="top"><span class="chip cat c1">限時挑戰</span><span class="grow small muted" style="min-width:0">${tagLabel(S.ex.tag)}</span>
    <span class="clock num${left <= 60 ? " low" : ""}" id="clock">${mmss(left)}</span></div>
  <div class="qdots">${dots}</div>
  <div class="stack" style="gap:8px"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip num">第 ${S.i + 1} / ${n} 題</span>${q.type === "multi" && !/多選/.test(q.stem) ? '<span class="chip supp">多選</span>' : ""}</div>
    <div class="stem">${q.stem}</div>${q.fig && window.figSVG ? figSVG(q.fig) : ""}</div>
  ${answerBody(q, false)}
  <div class="grow"></div>
  <div class="dock exdock">
    <button class="btn ghost" data-a="exgo" data-k="${S.i - 1}" ${S.i === 0 ? "disabled" : ""}>上一題</button>
    ${S.i < n - 1 ? `<button class="btn ghost" data-a="exgo" data-k="${S.i + 1}">下一題</button>` : ""}
    <button class="btn" data-a="exsubmit">交卷</button></div>`;
}
function ansText(q, r){
  if (q.type === "num") return r.typed ? fmtNum(r.typed) : "（沒作答）";
  if (!r.sel.length) return "（沒作答）";
  return r.sel.map(k => q.type === "tf" ? q.opts[k] : "ABCDE"[k]).join("、");
}
function vExamRes(){
  const R = S.exres, list = R.ids.map((id, k) => rebuild(id, R.seeds && R.seeds[k], R.perms[k]));
  const rows = list.map((q, k) => { const r = R.res[k];
    const right = q.type === "num" ? fmtNum(q.ans) : q.ans.map(a => q.type === "tf" ? q.opts[a] : "ABCDE"[a]).join("、");
    return `<details class="rv ${r.right ? "ok" : "no"}"><summary><span class="mk">${r.right ? "✓" : "✕"}</span><span class="grow">第 ${k + 1} 題${r.blank ? "（沒作答）" : ""}</span><span class="small muted">看解析</span></summary>
      <div class="stem small-stem">${q.stem}</div>${q.fig && window.figSVG ? figSVG(q.fig) : ""}
      ${q.opts && q.type !== "tf" ? `<ol class="ropts">${q.opts.map((o, i) => `<li class="${q.ans.includes(i) ? "ok" : r.sel.includes(i) ? "no" : ""}"><b>${"ABCDE"[i]}</b><span>${o}</span></li>`).join("")}</ol>` : ""}
      <p class="small">你的答案：<b>${ansText(q, r)}</b>　正確答案：<b class="num">${right}</b></p>
      <div class="exp"><b>解析</b><div>${q.exp}</div></div></details>`; }).join("");
  return `${badge()}
  <div class="card ${R.pass ? "win" : ""}" style="align-items:flex-start">
    <span class="chip cat c1">限時挑戰｜${tagLabel(R.tag)}</span>
    <h1>${R.pass ? (R.nowStable ? "通過！這個觀念升到「穩定」" : R.newly ? "通過！這個觀念升到「熟練」" : "通過！") : "這次沒通過"}</h1>
    <p>答對 <b class="num">${R.ok} / ${R.n}</b>　用時 <b class="num">${mmss(R.used)}</b>（限時 ${mmss(R.sec)}）</p>
    <p class="small muted">${R.pass ? "在時間內錯 " + R.allow + " 題以內，代表這個觀念你真的會了。" : `通過條件：${mmss(R.sec)} 內最多錯 ${R.allow} 題。看完下面的解析再挑戰一次。`}</p>
  </div>
  <div class="stack" style="gap:8px">${rows}</div>
  <div class="grow"></div>
  <div class="stack">
    <button class="btn" data-a="exstart" data-k="${R.tag}">${R.pass ? "再挑戰一次（刷新最佳紀錄）" : "再挑戰一次"}</button>
    <button class="btn ghost" data-a="chal">回到挑戰列表</button>
  </div>`;
}
/* 挑戰列表：依單元列出每個觀念的練習進度與挑戰紀錄 */
function vChal(){
  const units = RANGES["2"].units.map(u => {
    const rows = CORE2.filter(t => unitOf(t) === u.code).map(t => {
      const ch = (P.ch || {})[t], plan = examPlan(t), pr = Math.round(practiceRatio(t) * 100), m = cs(t).m;
      const stat = m ? `<span class="pass">✓ 已攻克</span>${ch && ch.best ? `<span class="small muted num">最佳 ${ch.best.ok}/${ch.best.n}・${mmss(ch.best.sec)}</span>` : ""}`
        : ch && ch.best ? `<span class="small muted num">最佳 ${ch.best.ok}/${ch.best.n}・挑戰 ${ch.tries} 次</span>` : `<span class="small muted">練習進度 ${pr}%${pr >= 100 ? "，可以挑戰了" : ""}</span>`;
      return `<button class="chrow${m ? " done" : ""}" data-a="exask" data-k="${t}"><span class="grow" style="min-width:0"><b>${tagLabel(t)}</b>${stat}<span class="bar"><i style="width:${m ? 100 : pr * 0.8}%"></i></span></span><span class="go num">${plan.n} 題<br>${minTxt(plan.sec)}</span></button>`;
    }).join("");
    return `<div class="card"><h2>${u.code} ${u.name}</h2><div class="stack" style="gap:8px">${rows}</div></div>`;
  }).join("");
  const n = CORE2.filter(t => cs(t).m).length;
  return `${badge()}
  <div class="top"><button aria-label="返回" data-a="home" style="font-size:22px;line-height:1">×</button><b class="grow">限時挑戰</b><span class="num small muted">已攻克 ${n} / ${CORE2.length}</span></div>
  <div class="card"><p class="small" style="margin:0">每個觀念一回 10 題：<b>基本分 2、必考題 4、陷阱題 2、拉分題 2</b>，共 15 分鐘，<b>錯題不超過 2 成</b>就通過，這個觀念才算攻克。作答中不會顯示對錯，可以跳題回頭改，時間到會自動交卷。</p>
    <p class="small muted" style="margin:0">建議先把觀念練到「練習進度 100%」（答對 8 成題目）再來挑戰。</p></div>
  ${units}`;
}

/* ---------- 結果 ---------- */
function ring(p, label = "段考準備度"){
  const C = 2 * Math.PI * 52;
  return `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="10"/>
  <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * p / 100} ${C}"/></svg>
  <div class="v"><div><b>${p}<small>%</small></b><br><span>${label}</span></div></div></div>`;
}
function vResult(){
  const right = S.log.filter(l => l.right).length, n = S.log.length;
  const wrongTags = [...new Set(S.log.filter(l => !l.right).map(l => S.list[l.i].tag))];
  if (S.mode === "health") {
    const p = Math.round(right / n * 100);
    const rows = UNITS.map(u => { const ls = S.log.filter(l => S.list[l.i].unit === u.code), r = ls.filter(l => l.right).length;
      return `<div class="urow"><span>${u.code} ${u.name}</span><div class="bar"><i style="width:${ls.length ? r / ls.length * 100 : 0}%"></i></div><span class="num">${r}/${ls.length}</span></div>`; }).join("");
    return `${badge()}
    <h1>你的健檢結果</h1>
    <div class="score">${ring(p, "健檢答對率")}<div class="units grow" style="min-width:0">${rows}</div></div>
    <div class="card"><h2>最該先補的觀念</h2>
      ${wrongTags.length ? `<ul class="todo">${wrongTags.map(t => `<li>${tagLabel(t)}</li>`).join("")}</ul>` : `<p class="muted">6 題全對！登入後挑戰更多題目。</p>`}
    </div>
    <div class="grow"></div>
    <div class="stack">
      ${ME ? `<button class="btn" data-a="home">回到首頁</button>` : `<p class="small muted">登入後會保存結果，並幫你排好複習路線。</p>
      <button class="gbtn" data-a="loginsheet">${gIcon()}使用學校 Google 帳號登入</button>
      <button class="btn ghost" data-a="home">先不登入，繼續練習</button>`}
    </div>`;
  }
  if (S.mode === "catch") {
    const missed = S.log.filter(l => !l.right).map(l => S.list[l.i]);
    const types = {}; missed.forEach(x => { if (x.type >= 0) types[x.type] = (types[x.type] || 0) + 1; });
    const top = Object.entries(types).sort((x, y) => y[1] - x[1])[0];
    const done = CATCH.filter(x => (P.x || {})[x.id]).length;
    return `${badge()}
    <h1>這回抓對 <span class="num">${right}</span> / <span class="num">${n}</span></h1>
    <div class="card"><h2>${missed.length ? "下次計算時特別留意" : "全部抓到了"}</h2>
      <p class="small" style="margin:0">${missed.length ? (top ? `這回漏掉最多的是「<b>${XTYPE[top[0]]}</b>」類的錯誤。自己算完也用同樣的眼光檢查一次。` : "有幾題其實全部都對，別太快下結論，每一行都要驗算。") : "檢查得很仔細！段考算完也這樣逐行檢查。"}</p>
      <p class="small muted" style="margin:0">已練過 <span class="num">${done} / ${CATCH.length}</span> 題。這個練習不計入準備度。</p></div>
    <div class="grow"></div>
    <div class="stack"><button class="btn" data-a="again">再來一回</button><button class="btn ghost" data-a="home">回到首頁</button></div>`;
  }
  return `${badge()}
  <h1>這回答對 <span class="num">${right}</span> / <span class="num">${n}</span></h1>
  ${n - right > 0 && S.mode !== "boss" ? `<p class="small muted" style="margin:0">答錯的 ${n - right} 題已收進<button class="link" data-a="wrong" style="padding:0 2px">錯題本</button>。</p>` : ""}
  ${S.mode === "ceec" ? `<div class="card"><h2>大考題</h2><p class="small" style="margin:0">累計答對 <b class="num">${CEEC.filter(q => P.qs[q.id] && P.qs[q.id].l === 1).length} / ${CEEC.length}</b> 題（看最近一次作答）。大考題不計入觀念攻克，答錯的題目下一回會優先再出。</p></div>` : ""}
  ${S.mode === "boss" ? `<div class="card"><h2>魔王關</h2><p class="small" style="margin:0">累計擊敗 <b class="num">${BOSS.filter(q => P.boss && P.boss[q.id]).length} / ${BOSS.length}</b> 題。答錯的題目可以再來一回，直到全部擊敗。</p></div>` : ""}
  ${S.newly.length ? `<div class="card win"><h2>這回攻克了</h2><ul class="todo done">${S.newly.map(t => `<li>${tagLabel(t)}</li>`).join("")}</ul></div>` : ""}
  ${wrongTags.length ? `<div class="card"><h2>加入待攻克</h2><ul class="todo">${wrongTags.map(t => `<li>${tagLabel(t)}</li>`).join("")}</ul></div>` : ""}
  ${RG() === "2" ? `<div class="card lvcard"><h2 class="hrow">觀念練到哪了<span class="small muted num">熟練以上 ${CORE2.filter(t => level(t) >= 3).length} / ${CORE2.length}</span></h2>${levelBar(CORE2, 12)}
    <div class="legend">${[4, 3, 2, 1, 0].map(k => `<div><b class="num">${levelCounts(CORE2)[k]}</b><span><i class="${LV[k].c}"></i>${LV[k].name}</span></div>`).join("")}</div>
    ${[...new Set(S.list.map(q => q.tag))].filter(t => rangeOf(t) === "2").slice(0, 4).map(t => `<p class="small" style="margin:0">${tagLabel(t)}：<b>${LV[level(t)].name}</b>　<span class="muted">${nextStep(t)}</span></p>`).join("")}</div>`
  : `<div class="score">${ring(readiness())}<div class="grow stack" style="gap:6px;min-width:0"><b>已攻克 <span class="num">${mastered().length}</span> / <span class="num">${RANGES[RG()].core.length}</span> 個觀念</b><span class="small muted">${ruleText()}</span></div></div>`}
  <div class="grow"></div>
  <div class="stack">
    <button class="btn" data-a="again">再來一回</button>
    <button class="btn ghost" data-a="home">回到首頁</button>
  </div>`;
}
function gIcon(){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6c-.3 1.4-1 2.5-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1.1-3.8 1.1-2.9 0-5.4-2-6.3-4.6H2.1v2.8C3.9 20.5 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.7 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7.1H2.1C1.4 8.6 1 10.2 1 12s.4 3.4 1.1 4.9l3.6-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.5 2.1 15 1 12 1 7.7 1 3.9 3.5 2.1 7.1l3.6 2.8c.9-2.6 3.4-4.5 6.3-4.5z"/></svg>`}

/* ---------- 魔王關入口 ---------- */
function bossCard(){
  const rd = readiness("1"), beat = BOSS.filter(q => P.boss && P.boss[q.id]).length;
  if (!BOSS.length) return "";
  if (rd < BOSS_UNLOCK) return `<div class="boss locked"><span class="bic"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg></span><div class="grow" style="min-width:0"><b>魔王關</b>
    <span class="small">準備度達到 <b class="num">${BOSS_UNLOCK}%</b> 解鎖，目前 <span class="num">${rd}%</span></span>
    <span class="bar"><i style="width:${Math.min(100, rd / BOSS_UNLOCK * 100)}%"></i></span></div></div>`;
  return `<button class="boss" data-a="start" data-k="boss"><span class="bic">♛</span><div class="grow" style="min-width:0"><b>魔王關</b>
    <span class="small">${BOSS.length} 題段考範圍的綜合難題，已擊敗 <span class="num">${beat} / ${BOSS.length}</span></span></div><span class="go">挑戰</span></button>`;
}

/* ---------- 首頁 ---------- */
const rangeSwitch = () => `<div class="seg rng" role="tablist" aria-label="段考範圍">${["3", "2", "1"].map(r => `<button role="tab" class="${RG() === r ? "on" : ""}" data-a="range" data-k="${r}" aria-selected="${RG() === r}">${RANGES[r].name}<small class="num">單元 ${RANGES[r].span}</small></button>`).join("")}</div>`;
const hello = () => ME ? `<div class="hello"><div class="av">${(ME.name || "我").slice(0, 1)}</div><div class="grow"><p>${ME.guest ? "免登入試用（進度只存在這台裝置）" : (ME.cls ? `${ME.cls} 班 ${ME.seat} 號　` : "") + ME.name}</p><p style="font-weight:700">今天想怎麼複習？</p></div></div>` : "";
const unitRows = r => RANGES[r].units.map(u => { const tags = RANGES[r].core.filter(x => unitOf(x) === u.code), done = tags.filter(x => cs(x).m).length;
  return `<button class="unitrow" data-a="start" data-k="unit" data-u="${u.code}"><span class="un">${u.code}</span><span class="grow" style="min-width:0"><b>${u.name}</b><span class="bar"><i style="width:${tags.length ? done / tags.length * 100 : 0}%"></i></span></span><span class="num small muted">${done}/${tags.length}</span></button>`; }).join("");
const scoreCard = () => { const t = todo(); return `<div class="score">${ring(readiness())}<div class="grow stack" style="gap:6px;min-width:0"><b>已攻克 <span class="num">${mastered().length}</span> / <span class="num">${RANGES[RG()].core.length}</span> 個觀念</b><span class="small muted">${t.length ? `還有 <span class="num">${t.length}</span> 個待攻克。` : "還沒有待攻克的觀念。"}${ruleText()}</span></div></div>`; };
const todoCard = () => { const t = todo(); return t.length ? `<div class="card"><h2>待攻克</h2><ul class="todo">${t.map(x => `<li>${tagLabel(x)}</li>`).join("")}</ul></div>` : ""; };
function vHome(){ return RG() === "3" ? vRoute() : RG() === "1" ? vHome1() : vHome2(); }
/* 第二次段考：依題型練習＋練習檢查錯誤 */
function vHome2(){
  const qs = rangeQs(), xdone = CATCH.filter(x => (P.x || {})[x.id]).length, n = levelCounts(CORE2);
  const pct = c => { const a = qs.filter(q => q.cat === c); return {ok: a.filter(q => !need(q)).length, n: a.length, p: a.length ? Math.round(a.filter(q => !need(q)).length / a.length * 100) : 0}; };
  const st = Object.fromEntries(CATS.map(c => [c, pct(c)]));
  /* 建議下一步：先把基本分練到 8 成，再顧必考題與陷阱題中較弱的，必考題到 8 成再碰拉分題 */
  let tip;
  if (!P.answered) tip = "先從<b>基本分</b>開始，把課本例題程度的題目拿穩。";
  else if (st["基本分"].p < 80) tip = `先把<b style="color:var(--good)">基本分</b>練到 8 成（目前 ${st["基本分"].p}%），這是段考最不該丟的分數。`;
  else if (st["必考題"].p < 80 || st["陷阱題"].p < 80) { const w = st["陷阱題"].p < st["必考題"].p ? "陷阱題" : "必考題";
    tip = `基本分很穩了。先練<b style="color:${w === "陷阱題" ? "var(--pink)" : "var(--accent)"}">${w}</b>${w === "陷阱題" ? "，這類題段考最容易白白丟分" : "，段考一定會考"}；拉分題等必考題到 8 成再挑戰。`; }
  else if (st["拉分題"].p < 80) tip = `必考題和陷阱題都到 8 成了，可以挑戰<b style="color:#9CC8FF">拉分題</b>。`;
  else tip = "四類題目都到 8 成了！去限時挑戰把觀念升到「熟練」吧。";
  const cats = CATS.map((c, i) => `<button class="catbtn c${i}" data-a="start" data-k="cat" data-u="${c}"><span class="t"><b>${c}</b><span class="pct num">${st[c].p}%</span></span>
    <span class="bar"><i style="width:${st[c].p}%"></i></span><span class="num cnt">${st[c].ok} / ${st[c].n} 題　${CAT_INFO[c]}</span></button>`).join("");
  const units = RANGES["2"].units.map(u => { const tags = CORE2.filter(x => unitOf(x) === u.code), hi = tags.filter(x => level(x) >= 3).length;
    return `<button class="unitrow" data-a="unitlv" data-k="${u.code}"><span class="un">${u.code}</span><span class="grow" style="min-width:0"><b>${u.name}</b>${levelBar(tags)}</span><span class="num small muted">${hi} / ${tags.length}</span></button>`; }).join("");
  const canChal = CORE2.filter(t => level(t) === 2).length;
  return `${badge()}
  ${hello()}
  ${chainCard()}
  ${rangeSwitch()}
  <div class="card lvcard">
    <h2 class="hrow">觀念練到哪了<span class="small muted num">共 ${CORE2.length} 個</span></h2>
    <div class="headline"><b class="num">${n[3] + n[4]}</b><span>個觀念已經熟練以上（通過限時挑戰）</span></div>
    ${levelBar(CORE2, 12)}
    <div class="legend">${[4, 3, 2, 1, 0].map(k => `<div><b class="num">${n[k]}</b><span><i class="${LV[k].c}"></i>${LV[k].name}</span></div>`).join("")}</div>
    <p class="small muted" style="margin:0">會做＝練習答對 8 成；熟練＝通過限時挑戰；穩定＝隔天以後再通過一次。</p>
  </div>
  <div class="modes two">
    <button class="mode main" data-a="start" data-k="quick"><span class="ic">5</span><b>5 分鐘快刷</b><span>8 題，混合各單元</span></button>
    <button class="mode" data-a="start" data-k="weak"><span class="ic">!</span><b>攻弱點</b><span>${todo().length ? `只練待攻克的 ${todo().length} 個` : "只練待攻克"}</span></button>
  </div>
  <div class="card"><h2 class="hrow">依題型練習<span class="small muted">最近一次答對的比例</span></h2><div class="cats">${cats}</div>
    <p class="note" style="margin:0"><b>建議下一步：</b>${tip}</p></div>
  <button class="xbtn chalbtn" data-a="chal"><span class="bic">⏱</span><div class="grow" style="min-width:0"><b>限時挑戰</b>
    <span class="small">${canChal ? `「會做」的觀念有 <span class="num">${canChal}</span> 個可以挑戰` : "每個觀念 10 題 15 分鐘，錯 2 題以內升到「熟練」"}</span></div><span class="go">挑戰</span></button>
  ${CEEC.length ? `<button class="xbtn ceecbtn" data-a="start" data-k="ceec"><span class="bic">學測</span><div class="grow" style="min-width:0"><b>大考題</b>
    <span class="small">改編自歷屆學測，一回 5 題。已答對 <span class="num">${CEEC.filter(q => P.qs[q.id] && P.qs[q.id].l === 1).length} / ${CEEC.length}</span></span></div><span class="go">開始</span></button>` : ""}
${`<button class="xbtn wbbtn" data-a="wrong"><span class="bic">錯</span><div class="grow" style="min-width:0"><b>錯題本</b>
    <span class="small">${wbIds().length ? `有 <span class="num">${wbIds().length}</span> 題還沒弄懂，重做答對 2 次就移出` : "目前沒有錯題，答錯的題目會自動收進來"}</span></div><span class="go">打開</span></button>`}
  <button class="xbtn" data-a="start" data-k="catch"><span class="bic">✓?</span><div class="grow" style="min-width:0"><b>練習檢查錯誤</b>
    <span class="small">找出同學的計算從哪一行開始錯。已練 <span class="num">${xdone} / ${CATCH.length}</span></span></div><span class="go">開始</span></button>
  <div class="card"><h2>依單元練習</h2><div class="stack" style="gap:8px">${units}</div>
    <p class="small muted" style="margin:0">右邊數字＝熟練以上的觀念數。點單元可以看每個觀念的等級。</p></div>
  ${ME ? `<button class="link" data-a="logout">${ME.guest ? "結束試用" : "登出"}</button>` : ""}`;
}
/* 錯題本：依單元、觀念列出答錯還沒「答對 2 次」的題目 */
function vWrong(){
  const r = RG(), ids = wbIds(r), units = RANGES[r].units;
  const reasonTop = id => { const q = BY_ID[id], st = P.qs[id]; if (!st || !st.r || !q.reasons) return ""; const m = Math.max(...st.r); if (!m) return ""; const k = st.r.indexOf(m); return k === 3 ? "不知道錯在哪" : q.reasons[k]; };
  const item = id => { const e = P.wb[id], q0 = BY_ID[id], q = instQ(q0, e.s) || q0, why = reasonTop(id);
    return `<details class="wbitem"><summary><span class="grow" style="min-width:0"><b class="small">${id}</b>${q0.kind === "ceec" ? '<span class="chip cat c3">大考題</span>' : q0.cat ? `<span class="chip cat c${CATS.indexOf(q0.cat)}">${q0.cat}</span>` : ""}${q0.gen ? '<span class="chip">數字變形</span>' : ""}</span><span class="small muted num">錯 ${e.n} 次${e.ok ? "・已答對 1 次" : ""}</span></summary>
      <div class="stem small-stem">${q.stem}</div>${q.fig && window.figSVG ? figSVG(q.fig) : ""}
      ${why ? `<p class="small" style="margin:0">你上次覺得錯在：<b>${why}</b></p>` : ""}
      <p class="small" style="margin:0">正確答案：<b class="num">${q.type === "syn" ? "見下方解析的直式" : q.type === "num" ? fmtNum(q.ans) : q.ans.map(a => q.opts[a]).join("、")}</b>${q0.gen ? '<span class="muted">（這是你答錯時的那組數字，重做時會換新數字）</span>' : ""}</p>
      <div class="exp"><b>解析</b><div>${fixOptRef(q, q.exp)}</div></div></details>`; };
  const groups = [...units.map(u => ({name: `${u.code} ${u.name}`, ids: ids.filter(id => unitOf(BY_ID[id].tag) === u.code && BY_ID[id].kind !== "ceec")})),
    {name: "大考題", ids: ids.filter(id => BY_ID[id].kind === "ceec")}].filter(g => g.ids.length);
  const body = groups.map(g => { const tags = [...new Set(g.ids.map(id => BY_ID[id].tag))];
    return `<div class="card"><h2 class="hrow">${g.name}<span class="small muted num">${g.ids.length} 題</span></h2>
      ${tags.map(t => { const its = g.ids.filter(id => BY_ID[id].tag === t); return `<div class="wbtag"><div class="hrow"><b class="small">${tagLabel(t)}</b><button class="mini" data-a="start" data-k="wb" data-u="${t}">重做這 ${its.length} 題</button></div>${its.map(item).join("")}</div>`; }).join("")}</div>`; }).join("");
  return `${badge()}
  <div class="top"><button aria-label="返回" data-a="home" style="font-size:22px;line-height:1">×</button><b class="grow">錯題本｜${RANGES[r].name}</b><span class="num small muted">${ids.length} 題</span></div>
  <p class="small muted" style="margin:0">答錯的題目會自動收進來。之後在<b>不同回合</b>再答對 2 次，就會從錯題本移出。數字變形題重做時會換一組新數字。</p>
  ${ids.length ? `<button class="btn" data-a="start" data-k="wb">重做錯題（最早錯的 ${Math.min(10, ids.length)} 題）</button>${body}` : `<div class="card"><h2>目前沒有錯題</h2><p class="small muted" style="margin:0">去練習吧！答錯的題目會自動出現在這裡。</p></div>`}
  ${r === "3" ? `<div class="rt-foot">${rtNav("wrong")}</div>` : ""}`;
}
/* 單元裡的觀念清單：等級、四類題各答對幾題、下一步 */
function vUnitLv(){
  const u = RANGES["2"].units.find(x => x.code === S.arg) || RANGES["2"].units[0];
  const tags = CORE2.filter(x => unitOf(x) === u.code);
  const rows = tags.map(t => { const lv = level(t);
    return `<div class="citem lv${lv}">
      <div class="r1"><span class="nm">${tagLabel(t)}</span><span class="pill ${LV[lv].c}">${LV[lv].name}</span></div>
      <div class="steps">${[1, 2, 3, 4].map(k => `<i class="${lv >= k ? LV[lv].c : ""}"></i>`).join("")}</div>
      <div class="r3">${CATS.map((c, i) => { const s = catStat(t, c); return s.n ? `<em class="t${i}">${c} ${s.ok}/${s.n}</em>` : ""; }).join("")}</div>
      <span class="next">${nextStep(t)}</span>
      <div class="r4"><button class="mini" data-a="start" data-k="tag" data-u="${t}">練這個觀念</button>${lv >= 2 ? `<button class="mini hot" data-a="exask" data-k="${t}">限時挑戰</button>` : ""}</div>
    </div>`; }).join("");
  return `${badge()}
  <div class="top"><button aria-label="返回" data-a="home" style="font-size:22px;line-height:1">×</button><b class="grow">${u.code} ${u.name}</b><span class="num small muted">熟練以上 ${tags.filter(x => level(x) >= 3).length} / ${tags.length}</span></div>
  ${levelBar(tags, 10)}
  <button class="btn" data-a="start" data-k="unit" data-u="${u.code}">練這個單元（8 題）</button>
  <div class="stack" style="gap:8px">${rows}</div>`;
}
/* 第一次段考：維持原本的配置 */
function vHome1(){
  return `${badge()}
  ${hello()}
  ${chainCard()}
  ${rangeSwitch()}
  ${!P.answered ? `<div class="card"><h2>先花 60 秒做個健檢</h2>
    <p class="small muted" style="margin:0">6 題快速檢查，做完馬上知道最該補哪些觀念。</p>
    <button class="btn" data-a="start" data-k="health">開始健檢</button></div>` : ""}
  ${scoreCard()}
  <div class="modes">
    <button class="mode main" data-a="start" data-k="quick"><span class="ic">5</span><b>5 分鐘快刷</b><span>8 題，混合各單元</span></button>
    <button class="mode" data-a="start" data-k="weak"><span class="ic">!</span><b>攻弱點</b><span>只練待攻克</span></button>
    <button class="mode" data-a="start" data-k="hard"><span class="ic">↑</span><b>挑戰難題</b><span>段考壓軸等級</span></button>
  </div>
  ${bossCard()}
  <button class="xbtn wbbtn" data-a="wrong"><span class="bic">錯</span><div class="grow" style="min-width:0"><b>錯題本</b>
    <span class="small">${wbIds().length ? `有 <span class="num">${wbIds().length}</span> 題還沒弄懂，重做答對 2 次就移出` : "目前沒有錯題，答錯的題目會自動收進來"}</span></div><span class="go">打開</span></button>
  <div class="card"><h2>依單元練習</h2><div class="stack" style="gap:8px">${unitRows("1")}</div>
    <button class="unitrow supp" data-a="start" data-k="supp"><span class="un">+</span><span class="grow" style="min-width:0"><b>補充：對數律</b><span class="small muted">課綱外，不計入準備度</span></span></button></div>
  ${todoCard()}
  ${ME ? `<button class="link" data-a="logout">${ME.guest ? "結束試用" : "登出"}</button>` : ""}`;
}

/* ---------- 底部面板 ---------- */
function vSheet(){
  if (S.sheet === "report") return vReportSheet();
  if (S.sheet === "login") return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-label="登入">
    <span class="grab"></span>
    <b>用學校 Google 帳號登入</b>
    <p class="small muted">請選 <b>學號@${DOMAIN}</b> 的帳號。登入後進度會存到雲端，換手機也不會不見。</p>
    ${IN_APP ? `<div class="card" style="gap:8px"><b>請改用 Safari 或 Chrome 開啟</b>
      <p class="small muted" style="margin:0">你現在是在 LINE、IG 等 App 裡面開啟網頁，Google 不允許在這裡登入。請點右上角「⋯」或分享按鈕，選「用瀏覽器開啟」；或複製網址貼到 Safari / Chrome。</p></div>
    <button class="btn" data-a="copylink">複製網址</button>` : `<button class="gbtn" data-a="login">${gIcon()}使用 Google 帳號登入</button>`}
  </div></div>`;
  if (S.sheet && S.sheet.startsWith("exask:")) { const tg = S.sheet.slice(6), pl = examPlan(tg), ch = (P.ch || {})[tg];
    return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-label="開始限時挑戰">
    <span class="grab"></span>
    <b>限時挑戰｜${tagLabel(tg)}</b>
    <div class="facts"><div class="fact"><b>${pl.n}</b><span>題</span></div><div class="fact"><b>${mmss(pl.sec)}</b><span>限時</span></div><div class="fact"><b>${pl.wrong}</b><span>最多可錯</span></div></div>
    <p class="small muted">題目配置：基本分 2、必考題 4、陷阱題 2、拉分題 2，由易到難排列。開始後計時不會暫停；作答中不顯示對錯，可以跳題回頭改。按「交卷」或時間到就批改。${ch && ch.best ? `<br>你的最佳紀錄：${ch.best.ok}/${ch.best.n}，${mmss(ch.best.sec)}` : ""}</p>
    ${practiceRatio(tg) < 1 && !cs(tg).m ? `<p class="note">這個觀念的練習進度還沒到 100%，建議先多練幾題再挑戰。</p>` : ""}
    <button class="btn" data-a="exstart" data-k="${tg}">開始計時</button>
    <button class="btn ghost" data-a="close">先不要</button>
  </div></div>`; }
  if (S.sheet === "exsubmit") { const left = S.list.filter((q, k) => { const a = k === S.i ? {sel: S.sel, typed: S.typed} : S.ex.ans[k]; return q.type === "num" ? !a.typed : !a.sel.length; }).length;
    return `<div class="scrim" data-a="close"><div class="sheet" role="dialog" aria-label="交卷">
    <span class="grab"></span>
    <b>確定要交卷嗎？</b>
    <p class="small muted">${left ? `還有 <b class="num">${left}</b> 題沒作答，沒作答算錯。` : "全部都作答了。"}剩下時間 ${mmss(examLeft())}。</p>
    <button class="btn" data-a="exfinish">交卷</button>
    <button class="btn ghost" data-a="close">回去檢查</button>
  </div></div>`; }
  return "";
}

/* ---------- 繪製與事件 ---------- */
function render(){
  if (!ME && !S.loading && S.screen !== "welcome") S.screen = "welcome";   // 只開放登入使用
  if (S.loading) { app.innerHTML = `<div class="grow" style="display:grid;place-items:center"><p class="muted">讀取你的進度中…</p></div>`; return; }
  const v = ({welcome: vWelcome, quiz: vQuiz, result: vResult, home: vHome, exam: vExam, examres: vExamRes, chal: vChal, unitlv: vUnitLv, wrong: vWrong,
    station: vStation, ticket: vTicket, my: vMy}[S.screen] || vHome)();
  document.documentElement.classList.toggle("r3", RG() === "3");
  app.innerHTML = v + vSheet() + vMsCover();
  chainAfterRender();
  flushToast();
  if (window.MathJax && MathJax.typesetPromise) {
    try { MathJax.typesetClear && MathJax.typesetClear([app]); } catch (_) {}
    MathJax.typesetPromise([app]).catch(() => {});
  }
}
function flushToast(){ if (S.toastQ) { const m = S.toastQ; S.toastQ = null; setTimeout(() => toast(m), 300); } }
function toast(t){ const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }

app.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const a = b.dataset.a, k = b.dataset.k;
  if (a === "close" && e.target !== b) return;
  const q = S.list[S.i];
  switch (a) {
    case "start": startSession(k, b.dataset.u); break;
    case "again": startSession(S.mode, S.arg || (S.list[0] && S.list[0].unit)); break;
    case "range": P.range = ["1", "2", "3"].includes(k) ? k : "3"; save(); scroller.scrollTo(0, 0); set({screen: "home"}); break;
    case "pick": { const n = +k;
      if (q.type === "multi") set({sel: S.sel.includes(n) ? S.sel.filter(x => x !== n) : [...S.sel, n]}); else set({sel: [n]}); break; }
    case "key": { let t = S.typed;
      if (k === "⌫") t = t.slice(0, -1);
      else if (k === "C") t = "";
      else if (k === "−") t = t.startsWith("-") ? t.slice(1) : "-" + t;
      else if (k === "√") { if (!/[√/.]/.test(t) && t.length < 9) t += "√"; }
      else if (k === "/") { if (!t.includes("/") && /\d$/.test(t)) t += "/"; }
      else if (k === ".") { const seg = t.split(/[√/]/).pop(); if (!seg.includes(".") && !t.includes("√") && t.length < 9) t += seg === "" || seg === "-" ? "0." : "."; }
      else if (t.length < 10) t += k;
      set({typed: t}); break; }
    case "submit": if (q.type === "num" && parseNum(S.typed) === null) { toast("這個寫法看不懂，例如：−3/2、2√3、3√2/2"); break; } { const r = isRight(q); S.log.push({i: S.i, right: r}); record(q, r); set({done: true}); break; }
    case "why": recordWhy(q, +k); set({why: +k}); break;
    case "next": scroller.scrollTo(0, 0);
      if (S.i === S.list.length - 1) { if (S.mode === "sec") finishSection(); else set({screen: "result"}); } else set({i: S.i + 1, sel: [], typed: "", done: false, why: null}); break;
    case "home":
      if (S.screen === "exam") { toast("限時挑戰進行中，要離開請先交卷"); break; }
      set({screen: "home", sheet: null}); break;
    case "chal": scroller.scrollTo(0, 0); set({screen: "chal", sheet: null}); break;
    case "wrong": scroller.scrollTo(0, 0); set({screen: "wrong", sheet: null}); break;
    case "unitlv": scroller.scrollTo(0, 0); set({screen: "unitlv", arg: k, sheet: null}); break;
    case "exask": set({sheet: "exask:" + k}); break;
    case "exstart": startExam(k); break;
    case "exgo": { const n = +k; if (n >= 0 && n < S.list.length) examGo(n); break; }
    case "exsubmit": set({sheet: "exsubmit"}); break;
    case "exfinish": finishExam(); break;
    case "loginsheet": set({sheet: "login"}); break;
    case "close": set({sheet: null}); break;
    case "login": login(); break;
    case "copylink": copyLink(); break;
    case "logout": logout(); break;
    case "guest": enterGuest(); break;
    default: routeClick(a, k);
  }
});
restoreSession();
render();
