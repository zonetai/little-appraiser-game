/* 本機資料庫的假資料：npm run db:seed（只肯對 localhost／127.0.0.1 執行，絕不會寫到正式資料庫）。
   會先清掉之前放的假帳號（暱稱以「測試」開頭的）再重放，可以重跑；固定亂數種子，每次結果一樣。

   讓後台每一區都看得出差異：
   - 過去 90 天陸續有新玩家加入，最近一個月比較多（期間比較有升有降）
   - 有只玩一天的、偶爾回來的、天天來的（回訪率、天數分布）
   - 進度逐步流失：開始玩 → 玩完一輪 → 徽章 → Lv.2 → 任務 → 證書
   - 越玩越準、同一題再答的答對率比第一次高
   - 幾題特別難（而且錯的人多半選同一個誘答選項）、幾題太簡單、草稿題有人作答
   - 分享、對戰連結、證書列印，還有被對戰連結帶進來的新玩家 */
import pg from "pg";
import { dbConfig } from "../lib/server/db-config.mjs";
import { hashPw } from "../lib/server/util.mjs";
import { QUIZ, TF, MISSIONS, BADGES, CARDS, CERTS, LEVELS } from "../lib/content/data.js";
import { EASY } from "../lib/content/easy.ts";
import { EASY_TF } from "../lib/content/easyTf.ts";

const config = dbConfig();
if (!config) { console.error("沒有 DATABASE_URI。先跑 npm run db:local"); process.exit(1); }
const host = new URL(config.connectionString).hostname;
if (!["localhost", "127.0.0.1"].includes(host)) { console.error(`拒絕執行：資料庫主機是 ${host}，不是本機。`); process.exit(1); }

let seed = 20261222;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const DAY = 86400e3, MIN = 60e3, now = Date.now();

const NAMES = ["小明", "小華", "小美", "阿哲", "小安", "小宇", "小晴", "阿凱", "小芸", "小傑", "小瑜", "阿寶", "小翔", "小萱", "小豪",
  "小柔", "阿德", "小恩", "小妤", "小睿", "小樂", "小涵", "阿誠", "小彤", "小庭", "小澄", "小喬", "阿樂", "小禾", "小語",
  "小光", "小真", "阿遠", "小葵", "小廷", "小茵", "阿峰", "小蓁", "小謙", "小妮", "阿朗", "小綺", "小楷", "小沛", "阿穎",
  "小澔", "小琪", "阿鈞", "小苡", "小承", "小舒", "阿岳", "小宜", "小勳", "小嵐", "阿翰", "小筠", "小磊", "小菲", "阿崴"];

/* 題庫（初階多用生活題，草稿題會被作答到） */
const QP = [...EASY, ...QUIZ];
const TP = [...EASY_TF, ...TF];
/* 特別難的題目：答對率低，而且錯的人多半選同一個誘答選項 */
// 從常被抽到的題目裡挑（初階生活題一半、題庫前 70 題一半），作答人次才夠
const HARD = new Set([EASY[4], EASY[13], QP[EASY.length + 3], QP[EASY.length + 11]].filter(Boolean).map((q) => q.q));
const LURE = (q) => (q.a + 1) % q.o.length;
const EASYQ = new Set([EASY[0], EASY[7], QP[EASY.length + 1]].filter(Boolean).map((q) => q.q));
const HARD_TF = new Set([TF[2], TF[9], TF[17]].filter(Boolean).map((q) => q.s));

/* 每個孩子：什麼時候第一次來、會玩幾天、程度 */
function kid(i) {
  // 越近的日子新玩家越多：最近 30 天約佔一半
  const ago = Math.floor(Math.pow(rnd(), 1.6) * 88) + 1;
  const r = rnd();
  const kind = r < 0.38 ? "once" : r < 0.66 ? "casual" : r < 0.88 ? "regular" : "fan";
  const nDays = { once: 1, casual: int(2, 3), regular: int(4, 8), fan: int(9, 22) }[kind];
  return { i, nickname: "測試" + NAMES[i], guest: rnd() < 0.3, ago, kind, nDays, base: 0.45 + rnd() * 0.3, tier: "basic" };
}

const K = NAMES.map((_, i) => kid(i));
// 幾個孩子是被對戰連結帶進來的
const viaDuel = new Set(K.filter((k) => k.ago < 60).slice(0, 6).map((k) => k.i));

const c = new pg.Client(config);
await c.connect();
await c.query(`set search_path to "${config.schema}"`);
await c.query("begin");
const old = await c.query("delete from accounts where nickname like '測試%' returning 1");
const pw = await hashPw("test-password-1234");

let nEv = 0;
for (const k of K) {
  const ev = [];
  const seen = new Map();          // 這個孩子每題答過幾次（再答答對率比較高）
  let answered = 0, correct = 0, rounds = 0, missionsDone = {}, xp = 0, shared = 0;
  // 玩的日子：第一天＋之後散開的幾天（不超過今天）
  const first = now - k.ago * DAY;
  const dayOffsets = [0];
  for (let d = 1; d < k.nDays; d++) dayOffsets.push(Math.min(k.ago - 1, dayOffsets[d - 1] + (k.kind === "fan" ? int(1, 3) : int(1, 9))));
  const playDays = [...new Set(dayOffsets)].filter((o) => o < k.ago);

  for (const [di, off] of playDays.entries()) {
    let t = first + off * DAY + int(15 * 60, 21 * 60) * MIN - 8 * 60 * MIN;   // 台灣時間下午到晚上
    const step = (a, b) => { t += int(a, b) * 1000; return new Date(t); };
    const push = (e) => { ev.push({ ts: step(3, 14), ...e, extra: { tier: k.tier, ...(e.extra || {}) } }); };
    if (di === 0 && viaDuel.has(k.i)) push({ game: "duel_open", question: "打開對戰連結", extra: { fresh: true } });
    const sessions = k.kind === "fan" ? int(1, 2) : 1;
    for (let s = 0; s < sessions; s++) {
      if (s) t += int(2, 4) * 60 * MIN;
      const skill = () => Math.min(0.95, k.base + 0.25 * Math.min(1, answered / 80));
      const games = k.kind === "once" ? int(1, 2) : int(2, 4);
      for (let g = 0; g < games; g++) {
        const which = pick(["quiz", "quiz", "quiz", "tf", "tf", "mission", "price", "estimate", "calc", "city", "card", "match", "comp"]);
        const quit = k.kind === "once" && g === 0 && rnd() < 0.35;     // 有些孩子第一輪沒玩完就走了
        if (which === "quiz") {
          const n = quit ? int(2, 6) : 10;
          let sc = 0;
          for (let q = 0; q < n; q++) {
            // 初階先抽生活題；題庫抽在前 70 題，讓同一題有機會再遇到
            const Q = k.tier === "basic" && rnd() < 0.5 ? pick(EASY) : QP[int(0, Math.min(QP.length, 70) - 1)];
            const times = seen.get(Q.q) || 0; seen.set(Q.q, times + 1);
            let p = HARD.has(Q.q) ? 0.28 : EASYQ.has(Q.q) ? 0.985 : skill();
            if (times) p = Math.min(0.97, p + 0.18);
            const ok = rnd() < p;
            const ch = ok ? Q.a : HARD.has(Q.q) && rnd() < 0.8 ? LURE(Q) : (Q.a + int(1, Q.o.length - 1)) % Q.o.length;
            push({ game: "quiz", world: Q.w, question: Q.q, chosen: Q.o[ch], correct: Q.o[Q.a], ok, extra: { mode: pick(["practice", "challenge"]), lv: Q.lv } });
            answered++; if (ok) { correct++; sc++; }
          }
          if (!quit) { push({ game: "quiz_done", question: "練習模式（初階）", extra: { score: sc, n } }); rounds++; xp += sc * 10; }
        } else if (which === "tf") {
          const n = quit ? int(3, 6) : int(8, 16);
          let sc = 0;
          for (let q = 0; q < n; q++) {
            const Q = rnd() < 0.5 ? pick(EASY_TF) : TP[int(0, Math.min(TP.length, 60) - 1)];
            const times = seen.get(Q.s) || 0; seen.set(Q.s, times + 1);
            let p = HARD_TF.has(Q.s) ? 0.3 : skill() + 0.08;
            if (times) p = Math.min(0.97, p + 0.15);
            const ok = rnd() < p;
            push({ game: "tf", question: Q.s, chosen: (ok ? Q.t : !Q.t) ? "真" : "假", correct: Q.t ? "真" : "假", ok });
            answered++; if (ok) { correct++; sc++; }
          }
          if (!quit) { push({ game: "tf_done", question: "60 秒真假快答", extra: { correct: sc, wrong: n - sc } }); rounds++; xp += sc * 5; }
        } else if (which === "mission") {
          const m = pick(MISSIONS.slice(0, 6));
          let sc = 0;
          const steps = quit ? m.steps.slice(0, 2) : m.steps;
          for (const [si, st] of steps.entries()) {
            const key = `${m.title}｜${st.q}`;
            const times = seen.get(key) || 0; seen.set(key, times + 1);
            const ok = rnd() < Math.min(0.97, skill() + (times ? 0.18 : 0));
            push({ game: "mission", question: key, chosen: st.o[ok ? st.a : (st.a + 1) % st.o.length], correct: st.o[st.a], ok, extra: { id: m.id, step: si + 1 } });
            answered++; if (ok) { correct++; sc++; }
          }
          if (!quit) { const stars = sc === steps.length ? 3 : sc >= steps.length - 1 ? 2 : 1; push({ game: "mission_done", question: m.title, extra: { id: m.id, stars, correct: sc } }); rounds++; missionsDone[m.id] = Math.max(missionsDone[m.id] || 0, stars); xp += 40; }
        } else if (which === "price" || which === "comp" || which === "calc") {
          const n = quit ? 2 : 5;
          let sc = 0;
          for (let q = 0; q < n; q++) {
            const ok = rnd() < skill() + (which === "price" ? 0.05 : which === "calc" ? -0.1 : 0);
            const Q = { price: ["兩間房子，哪一間每坪比較貴？", "左邊", "右邊"], comp: ["用比較法選出最像的成交案例", "案例 2", "案例 1"], calc: ["30 坪 × 每坪 50 萬 = ?", "1,500 萬", "150 萬"] }[which];
            push({ game: which, question: Q[0], chosen: ok ? Q[1] : Q[2], correct: Q[1], ok });
            answered++; if (ok) { correct++; sc++; }
          }
          if (which === "calc" && !quit) { push({ game: "calc_done", question: "估價計算所（初階）", extra: { score: sc, n } }); rounds++; }
          xp += sc * 8;
        } else if (which === "estimate") {
          const errPct = Math.round((1 - skill()) * 25 * rnd());
          const stars = errPct <= 5 ? 3 : errPct <= 10 ? 2 : 1;
          push({ game: "estimate", question: "住宅區 公寓 20年 30坪", chosen: "52.0 萬/坪", correct: "50 萬/坪", ok: stars >= 2, extra: { errPct, stars } });
          answered++; if (stars >= 2) correct++; xp += stars * 10;
        } else if (which === "city") {
          const stars = rnd() < skill() ? int(2, 3) : 1;
          push({ game: "city", question: "第 1 關", chosen: "總地價 1200", correct: "最佳約 1300", ok: stars >= 2, extra: { stars } });
          answered++; if (stars >= 2) correct++; rounds++; xp += stars * 10;
        } else if (which === "match") {
          push({ game: "match", question: "名詞連連看", extra: { moves: int(10, 26) } }); rounds++; xp += 15;
        } else {
          for (let r = int(1, 4); r > 0; r--) { const cd = pick(CARDS); push({ game: "card", world: cd.w, question: cd.t }); xp += 5; }
        }
        if (quit) break;
      }
      // 分享：常來的孩子比較會分享、約朋友對戰
      if (k.kind !== "once" && rnd() < (k.kind === "fan" ? 0.35 : 0.12)) {
        if (rnd() < 0.6) { push({ game: "duel_create", question: "建立對戰" }); push({ game: "share", question: "分享對戰連結", extra: { kind: "duel", how: pick(["share", "copy"]) } }); }
        else push({ game: "share", question: "分享今日委託成績卡", extra: { kind: "survey", how: pick(["share", "copy", "download"]) } });
        shared++;
      }
      // 別人打開對戰連結（不是新玩家）
      if (k.kind === "fan" && rnd() < 0.3) push({ game: "duel_open", question: "打開對戰連結", extra: { fresh: false } });
    }
  }

  // 進度（accounts.data）跟作答一致：徽章、等級、任務、證書逐步變少
  const badges = [];
  if (rounds >= 1) badges.push(BADGES[0].id);
  if (answered >= 30) badges.push(BADGES[1].id);
  if (correct >= 60) badges.push(BADGES[2].id, BADGES[3].id);
  if (Object.keys(missionsDone).length >= 2) badges.push(BADGES[4].id);
  const gotCert = k.kind === "fan" && correct >= 150;
  if (gotCert) badges.push(CERTS[0].badge);
  if (gotCert && correct >= 260) { badges.push(CERTS[1].badge); }
  const tier = gotCert ? (correct >= 260 ? "adv" : "mid") : "basic";
  if (gotCert) ev.push({ ts: new Date(Math.min(now - 60e3, +ev[ev.length - 1].ts + 60e3)), game: "cert_download", question: "列印證書", extra: { tier } });

  const data = { name: k.nickname, xp, tier, read: CARDS.slice(0, Math.min(CARDS.length, Math.floor(xp / 40))).map((x) => x.t), badges, missions: missionsDone, plays: rounds, unlocked: { mid: tier !== "basic", adv: tier === "adv" } };
  const last = ev.length ? +ev[ev.length - 1].ts : first;
  const { rows } = await c.query(
    `insert into accounts (nickname, nick_key, pw_hash, guest, data, created_at, saved_at, seen_at)
     values ($1, lower($1), $2, $3, $4, $5, $6, $6) returning id`,
    [k.nickname, k.guest ? null : pw, k.guest, data, new Date(first - 5 * MIN), new Date(last)]);
  const id = rows[0].id;
  for (const e of ev)
    await c.query("insert into events (account_id, ts, game, world, question, chosen, correct, ok, extra) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [id, e.ts, e.game, e.world ?? null, e.question ?? null, e.chosen ?? null, e.correct ?? null, e.ok ?? null, e.extra]);
  nEv += ev.length;
}
await c.query("commit");
await c.end();
console.log(`假資料放好了：清掉舊的 ${old.rowCount} 個、新增 ${K.length} 個「測試」帳號、${nEv} 筆紀錄（橫跨 90 天）。`);
console.log("假帳號（非訪客）的密碼都是 test-password-1234，只在本機資料庫有效。LEVELS 參考：Lv.2 需要 " + LEVELS[1].xp + " XP");
