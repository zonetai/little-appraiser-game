/* 孩子的帳號、進度與答題紀錄。函式名稱與參數沿用舊的 Supabase 資料庫函式（kid_*），前端只換呼叫的網址。
   登入方式：暱稱＋密碼，不需要 email；第一次進站自動建立「訪客-1234」帳號，之後可以設定暱稱密碼（kid_claim）。 */
import { fail, sha256, newToken, hashPw, checkPw, str, jsonSize, limit, hits, randomCode } from "./util.mjs";

const MAX_DATA = 512 * 1024;      // 一個帳號的進度 JSON 上限
const MAX_BATCH = 200;            // 一次上傳的答題紀錄筆數上限

function checkNick(nick) {
  const n = String(nick ?? "").trim();
  if (n.length < 2 || n.length > 12) fail("NICK_LEN");
  if (/\s/.test(n)) fail("NICK_SPACE");
  if (/^訪客-/.test(n)) fail("NICK_RESERVED");
  return n;
}
function checkPwLen(pw) {
  const p = String(pw ?? "");
  if (p.length < 6) fail("PW_LEN");
  if (p.length > 64) fail("PW_LEN");
  return p;
}
const nickKey = (n) => n.toLowerCase();

async function newSession(c, accountId) {
  const token = newToken();
  await c.query("insert into sessions (token_hash, account_id) values ($1, $2)", [sha256(token), accountId]);
  return token;
}

/* 用 token 找到帳號，順便記下最後活動時間 */
async function auth(c, token) {
  if (!token || typeof token !== "string") fail("BAD_TOKEN");
  const { rows } = await c.query(
    `update sessions s set used_at = now() from accounts a
      where s.token_hash = $1 and a.id = s.account_id
      returning a.id, a.nickname, a.guest`, [sha256(token)]);
  if (!rows.length) fail("BAD_TOKEN");
  await c.query("update accounts set seen_at = now() where id = $1", [rows[0].id]);
  return rows[0];
}

export async function kid_guest(c, _a, ctx) {
  await limit(c, "guest:" + ctx.ip, 300, 60);
  for (let i = 0; i < 20; i++) {
    const digits = i < 10 ? 4 : 6;
    const nickname = "訪客-" + randomCode(digits, "0123456789");
    const { rows } = await c.query(
      `insert into accounts (nickname, nick_key, guest, seen_at) values ($1, $2, true, now())
       on conflict (nick_key) do nothing returning id`, [nickname, nickKey(nickname)]);
    if (rows.length) {
      const token = await newSession(c, rows[0].id);
      return { id: rows[0].id, nickname, token, guest: true };
    }
  }
  fail("BUSY", 503);
}

export async function kid_signup(c, a, ctx) {
  const nickname = checkNick(a.p_nick), pw = checkPwLen(a.p_pw);
  await limit(c, "signup:" + ctx.ip, 100, 60);
  const { rows } = await c.query(
    `insert into accounts (nickname, nick_key, pw_hash, seen_at) values ($1, $2, $3, now())
     on conflict (nick_key) do nothing returning id`, [nickname, nickKey(nickname), await hashPw(pw)]);
  if (!rows.length) fail("NICK_TAKEN");
  const token = await newSession(c, rows[0].id);
  return { id: rows[0].id, nickname, token, guest: false };
}

export async function kid_login(c, a, ctx) {
  const nick = String(a.p_nick ?? "").trim(), pw = String(a.p_pw ?? "");
  const key = nickKey(nick);
  // 同一個暱稱 10 分鐘內錯 10 次、同一個網路位址 10 分鐘內錯 100 次（一個班級共用學校網路）就先擋
  if (await hits(c, "loginfail:" + key, 10) >= 10 || await hits(c, "loginfail-ip:" + ctx.ip, 10) >= 100) fail("LOGIN_LOCKED", 429);
  const { rows } = await c.query("select id, nickname, pw_hash from accounts where nick_key = $1 and not guest", [key]);
  if (!rows.length || !(await checkPw(pw, rows[0].pw_hash))) {
    await c.query("insert into rate_hits (k) values ($1), ($2)", ["loginfail:" + key, "loginfail-ip:" + ctx.ip]);
    fail("BAD_LOGIN");
  }
  await c.query("update accounts set seen_at = now() where id = $1", [rows[0].id]);
  const token = await newSession(c, rows[0].id);
  return { id: rows[0].id, nickname: rows[0].nickname, token, guest: false };
}

/* 訪客設定暱稱與密碼，變成正式帳號（進度與紀錄都留著） */
export async function kid_claim(c, a) {
  const me = await auth(c, a.p_token);
  const nickname = checkNick(a.p_nick), pw = checkPwLen(a.p_pw);
  if (!me.guest) fail("NOT_GUEST");
  const taken = await c.query("select 1 from accounts where nick_key = $1 and id <> $2", [nickKey(nickname), me.id]);
  if (taken.rows.length) fail("NICK_TAKEN");
  await c.query("update accounts set nickname = $2, nick_key = $3, pw_hash = $4, guest = false where id = $1",
    [me.id, nickname, nickKey(nickname), await hashPw(pw)]);
  return { id: me.id, nickname, guest: false };
}

export async function kid_load(c, a) {
  const me = await auth(c, a.p_token);
  const { rows } = await c.query("select data from accounts where id = $1", [me.id]);
  return { id: me.id, nickname: me.nickname, guest: me.guest, data: rows[0].data || {} };
}

export async function kid_save(c, a) {
  const me = await auth(c, a.p_token);
  const data = a.p_data;
  if (!data || typeof data !== "object" || Array.isArray(data)) fail("BAD_DATA");
  if (jsonSize(data) > MAX_DATA) fail("TOO_LARGE");
  await c.query("update accounts set data = $2, saved_at = now() where id = $1", [me.id, data]);
  return { ok: true };
}

function cleanEvent(e) {
  if (!e || typeof e !== "object") return null;
  const t = Number(e.t);
  const ts = Number.isFinite(t) && t > 1.5e12 && t < Date.now() + 864e5 ? new Date(t) : new Date();
  const game = str(e.game, 40);
  if (!game) return null;
  let extra = e.extra && typeof e.extra === "object" && !Array.isArray(e.extra) ? e.extra : {};
  if (jsonSize(extra) > 4096) extra = { truncated: true };
  return [ts, game, str(e.world, 40), str(e.question, 600), str(e.chosen, 300), str(e.correct, 300),
    typeof e.ok === "boolean" ? e.ok : null, extra];
}

/* 逐題紀錄 */
export async function kid_log(c, a) {
  const me = await auth(c, a.p_token);
  if (!Array.isArray(a.p_events)) fail("BAD_DATA");
  const list = a.p_events.slice(0, MAX_BATCH).map(cleanEvent).filter(Boolean);
  if (!list.length) return { n: 0 };
  const cols = 8, vals = [], params = [me.id];
  list.forEach((row, i) => {
    const b = 2 + i * cols;
    vals.push(`($1, $${b}, $${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7})`);
    params.push(...row);
  });
  await c.query(
    `insert into events (account_id, ts, game, world, question, chosen, correct, ok, extra) values ${vals.join(",")}`, params);
  return { n: list.length };
}

export async function kid_events_list(c, a) {
  const me = await auth(c, a.p_token);
  const n = Math.min(Math.max(Number(a.p_limit) || 1000, 1), 3000);
  const { rows } = await c.query(
    `select ts, game, world, question, chosen, correct, ok, extra from events
      where account_id = $1 order by ts desc limit $2`, [me.id, n]);
  return rows;
}

export async function kid_logout(c, a) {
  if (a.p_token && typeof a.p_token === "string") await c.query("delete from sessions where token_hash = $1", [sha256(a.p_token)]);
  return { ok: true };
}
