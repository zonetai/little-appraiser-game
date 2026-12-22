/* 本機資料庫的假資料：npm run db:seed（只肯對 localhost／127.0.0.1 執行，絕不會寫到正式資料庫）。
   會先清掉之前放的假帳號（暱稱以「測試」開頭的）再重放，可以重跑。
   約 30 個「測試○○」小朋友，過去 30 天各遊戲的作答紀錄，讓後台的總覽、帳號列表、正確率、最多人答錯的題目都有東西看。 */
import pg from "pg";
import { dbConfig } from "../lib/server/db-config.mjs";
import { hashPw } from "../lib/server/util.mjs";
import { QUIZ, TF, MISSIONS, BADGES, CARDS } from "../lib/content/data.js";

const config = dbConfig();
if (!config) { console.error("沒有 DATABASE_URI。先跑 npm run db:local"); process.exit(1); }
const host = new URL(config.connectionString).hostname;
if (!["localhost", "127.0.0.1"].includes(host)) { console.error(`拒絕執行：資料庫主機是 ${host}，不是本機。`); process.exit(1); }

// 固定種子，每次放出來的資料都一樣
let seed = 20261222;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

const NAMES = ["小明", "小華", "小美", "阿哲", "小安", "小宇", "小晴", "阿凱", "小芸", "小傑", "小瑜", "阿寶", "小翔", "小萱", "小豪",
  "小柔", "阿德", "小恩", "小妤", "小睿", "小樂", "小涵", "阿誠", "小彤", "小庭", "小澄", "小喬", "阿樂", "小禾", "小語"];
const TIERS = ["basic", "basic", "basic", "mid", "mid", "adv"];
const DAY = 86400e3, now = Date.now();

const c = new pg.Client(config);
await c.connect();
await c.query(`set search_path to "${config.schema}"`);
await c.query("begin");
const old = await c.query("delete from accounts where nickname like '測試%' returning 1");
const pw = await hashPw("test-password-1234");

let nEv = 0;
for (let i = 0; i < NAMES.length; i++) {
  const nickname = "測試" + NAMES[i];
  const guest = i % 6 === 5;
  const skill = 0.45 + rnd() * 0.45;               // 這個小朋友大概的答對率
  const active = int(1, 18);                        // 過去 30 天玩過幾天
  const tier = pick(TIERS);
  const created = now - int(active, 30) * DAY - int(0, 20) * 3600e3;
  const read = CARDS.slice(0, int(0, Math.min(40, CARDS.length))).map((x) => x.id ?? x.t);
  const missions = Object.fromEntries(MISSIONS.slice(0, int(0, 5)).map((m) => [m.id, int(1, 3)]));
  const badges = BADGES.slice(0, int(0, 6)).map((b) => b.id);
  const xp = int(20, 1800);
  const data = { name: nickname, xp, tier, read, badges, missions, plays: int(3, 60), unlocked: { mid: tier !== "basic", adv: tier === "adv" } };
  const { rows } = await c.query(
    `insert into accounts (nickname, nick_key, pw_hash, guest, data, created_at, saved_at, seen_at)
     values ($1, lower($1), $2, $3, $4, $5, $6, $6) returning id`,
    [nickname, guest ? null : pw, guest, data, new Date(created), new Date(now - int(0, 6) * DAY - int(0, 600) * 60e3)]);
  const id = rows[0].id;

  const ev = [];
  for (let d = 0; d < active; d++) {
    let t = now - int(0, 29) * DAY - int(8 * 60, 21 * 60) * 60e3 + int(0, 600) * 1000;
    const push = (e) => { ev.push({ ts: new Date(t), ...e, extra: { tier, ...(e.extra || {}) } }); t += int(2, 14) * 1000; };
    for (let k = int(4, 16); k > 0; k--) {
      const g = pick(["quiz", "quiz", "tf", "tf", "mission", "price", "estimate", "calc", "city", "card", "match"]);
      // 每個題目難易不同：用題目序號讓某些題特別容易錯，後台「最多人答錯」才會有排名
      if (g === "quiz") { const qi = int(0, QUIZ.length - 1), q = QUIZ[qi], ok = rnd() < skill - (qi % 7 === 0 ? 0.35 : 0); const k2 = ok ? q.a : (q.a + int(1, q.o.length - 1)) % q.o.length;
        push({ game: "quiz", world: q.w, question: q.q, chosen: q.o[k2], correct: q.o[q.a], ok, extra: { mode: pick(["practice", "challenge"]), lv: q.lv } }); }
      else if (g === "tf") { const qi = int(0, TF.length - 1), q = TF[qi], ok = rnd() < skill + 0.1 - (qi % 5 === 0 ? 0.4 : 0);
        push({ game: "tf", question: q.s, chosen: (ok ? q.t : !q.t) ? "真" : "假", correct: q.t ? "真" : "假", ok }); }
      else if (g === "mission") { const m = pick(MISSIONS), si = int(0, m.steps.length - 1), s = m.steps[si], ok = rnd() < skill; const k2 = ok ? s.a : (s.a + 1) % s.o.length;
        push({ game: "mission", question: `${m.title}｜${s.q}`, chosen: s.o[k2], correct: s.o[s.a], ok, extra: { id: m.id, step: si + 1 } }); }
      else if (g === "price") { const ok = rnd() < skill; push({ game: "price", question: "猜猜哪間比較貴", chosen: ok ? "左邊" : "右邊", correct: "左邊", ok }); }
      else if (g === "estimate") { const errPct = Math.round((1 - skill) * 30 * rnd()); push({ game: "estimate", question: "住宅區 公寓 20年 30坪", chosen: "52.0 萬/坪", correct: "50 萬/坪", ok: errPct <= 10, extra: { errPct, stars: errPct <= 5 ? 3 : errPct <= 10 ? 2 : 1 } }); }
      else if (g === "calc") { const ok = rnd() < skill; push({ game: "calc", question: "30 坪 × 每坪 50 萬 = ?", chosen: ok ? "1,500 萬" : "150 萬", correct: "1,500 萬", ok }); }
      else if (g === "city") { const stars = int(1, 3); push({ game: "city", question: "第 1 關", chosen: "總地價 1200", correct: "最佳約 1300", ok: stars >= 2, extra: { stars } }); }
      else if (g === "card") { const w = `w${int(1, 9)}`; push({ game: "card", world: w, question: "知識卡" }); }
      else push({ game: "match", question: "名詞連連看", extra: { moves: int(8, 24) } });
    }
  }
  for (const e of ev)
    await c.query("insert into events (account_id, ts, game, world, question, chosen, correct, ok, extra) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [id, e.ts, e.game, e.world ?? null, e.question ?? null, e.chosen ?? null, e.correct ?? null, e.ok ?? null, e.extra]);
  nEv += ev.length;
}
await c.query("commit");
await c.end();
console.log(`假資料放好了：清掉舊的 ${old.rowCount} 個、新增 ${NAMES.length} 個「測試」帳號、${nEv} 筆作答紀錄。`);
console.log("假帳號（非訪客）的密碼都是 test-password-1234，只在本機資料庫有效。");
