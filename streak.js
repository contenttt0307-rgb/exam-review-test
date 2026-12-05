/* 連續天數（仿多鄰國）：學生端 app.js 與老師後台 admin.js 共用。
   ─────────────────────────────────────────────
   ★ 老師要改的只有這一行：段考第一天的日期（格式 "年-月-日"，可以放好幾個）。
     段考前 7 天會自動變成「段考週」，每日加碼目標 15 題。 */
window.EXAM_DATES = [];
/* 例：window.EXAM_DATES = ["2027-01-14"]; */

window.STREAK = (function () {
  const GOAL = 5, EXAM_GOAL = 15, FZ_MAX = 2, KEEP = 150;   // 每日門檻、段考週目標、凍結卡上限、保留幾天紀錄
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = () => key(new Date());
  const addDay = (k, n) => { const [y, m, d] = k.split("-").map(Number); return key(new Date(y, m - 1, d + n)); };
  const norm = st => ({d: {}, fz: 0, fu: [], fe: 0, best: 0, ...(st || {})});
  const done = (st, k) => ((st.d || {})[k] || 0) >= GOAL;
  const kept = (st, k) => done(st, k) || (st.fu || []).includes(k);
  /* 段考週：段考第一天之前的 7 天 */
  function examOf(k = today()) {
    for (const e of (window.EXAM_DATES || [])) if (k < e && k >= addDay(e, -7)) return e;
    return null;
  }
  /* 最近一個「有完成或用了凍結卡」的日子（今天以前） */
  function lastKept(st, t) {
    let k = addDay(t, -1);
    for (let i = 0; i < 400; i++, k = addDay(k, -1)) if (kept(st, k)) return k;
    return null;
  }
  /* 昨天以前漏掉的日子（還沒用凍結卡補的） */
  function gap(st, t) {
    const last = lastKept(st, t); if (!last) return [];
    const out = []; for (let k = addDay(last, 1); k < t; k = addDay(k, 1)) out.push(k);
    return out;
  }
  /* 純計算：目前連續天數（凍結卡夠用就視為已補上，所以老師後台看到的和學生打開 App 後一致） */
  function info(raw, t = today()) {
    const st = norm(raw), g = gap(st, t);
    const canFreeze = g.length > 0 && g.length <= st.fz;
    const isKept = k => kept(st, k) || (canFreeze && g.includes(k));
    let n = 0, k = done(st, t) ? t : addDay(t, -1);
    for (let i = 0; i < 2000 && isKept(k); i++, k = addDay(k, -1)) if (done(st, k)) n++;
    const broken = g.length > 0 && !canFreeze;
    let lostN = 0;   // 斷掉之前的連續天數
    if (broken) { let j = lastKept(st, t); for (let i = 0; i < 2000 && j && kept(st, j); i++, j = addDay(j, -1)) if (done(st, j)) lostN++; }
    const days = Object.keys(st.d).filter(x => done(st, x)).length;
    const exam = examOf(t);
    const examDays = Object.keys(st.d).filter(x => examOf(x) && (st.d[x] || 0) >= EXAM_GOAL).length;
    return {n, today: st.d[t] || 0, done: done(st, t), fz: canFreeze ? st.fz - g.length : st.fz, willFreeze: canFreeze ? g.length : 0,
      best: Math.max(st.best || 0, n, lostN), broken, lostN, days, exam, examDays, goal: GOAL, examGoal: EXAM_GOAL};
  }
  /* 最近 7 天（含今天）的狀態：2 完成、1 凍結、0 沒練 */
  function week(raw, t = today()) {
    const st = norm(raw), g = gap(st, t), canFreeze = g.length > 0 && g.length <= st.fz, out = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDay(t, -i), [y, m, d] = k.split("-").map(Number);
      out.push({k, wd: "日一二三四五六"[new Date(y, m - 1, d).getDay()], s: done(st, k) ? 2 : ((st.fu || []).includes(k) || (canFreeze && g.includes(k))) ? 1 : 0, today: i === 0});
    }
    return out;
  }
  return {GOAL, EXAM_GOAL, FZ_MAX, KEEP, key, today, addDay, norm, done, gap, info, week, examOf};
})();
