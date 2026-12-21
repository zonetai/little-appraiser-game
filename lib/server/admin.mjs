/* 管理後台（admin.html）。後台帳號密碼另外存，和孩子的帳號無關；
   連錯 5 次鎖 10 分鐘，登入後 12 小時自動登出。第一次設定要用一次性設定碼（scripts/admin-setup-code.mjs）。 */
import { fail, sha256, newToken, hashPw, checkPw, limit } from "./util.mjs";

const SCORED = ["quiz", "tf", "price", "estimate", "comp", "city", "mission", "calc"];
const WRONG_GAMES = ["quiz", "tf", "mission"];
const DAY = "to_char(ts at time zone 'Asia/Taipei', 'YYYY-MM-DD')";

async function adminAuth(c, token) {
  if (!token || typeof token !== "string") fail("BAD_ADMIN");
  const { rows } = await c.query(
    "select admin_id from admin_sessions where token_hash = $1 and expires_at > now()", [sha256(token)]);
  if (!rows.length) fail("BAD_ADMIN");
  return rows[0].admin_id;
}

export async function kid_admin_setup(c, a, ctx) {
  await limit(c, "adminsetup:" + ctx.ip, 10, 60);
  if ((await c.query("select 1 from admins limit 1")).rows.length) fail("SETUP_DONE");
  // 錯誤碼照樣會 commit（見 rpc.mjs），所以先檢查帳密格式，最後才用掉設定碼。帳號一律小寫（舊庫也是）
  const user = String(a.p_user ?? "").trim().toLowerCase(), pw = String(a.p_pw ?? "");
  if (user.length < 3 || user.length > 24) fail("USER_LEN");
  if (pw.length < 10 || pw.length > 72) fail("ADMIN_PW_LEN");
  const code = String(a.p_code ?? "").trim();
  const ok = await c.query("delete from admin_setup where code_hash = $1 returning 1", [sha256(code)]);
  if (!ok.rows.length) fail("BAD_CODE");
  await c.query("insert into admins (username, pw_hash) values ($1, $2)", [user, await hashPw(pw)]);
  await c.query("delete from admin_setup");
  return { ok: true };
}

/* 帳密錯誤不丟例外而是回 {ok:false, err}：要讓連錯次數的更新寫進資料庫 */
export async function kid_admin_login(c, a, ctx) {
  await limit(c, "adminlogin:" + ctx.ip, 30, 10, "ADMIN_LOCKED");
  const user = String(a.p_user ?? "").trim().toLowerCase(), pw = String(a.p_pw ?? "");
  const { rows } = await c.query("select id, username, pw_hash, fails, locked_until from admins where username = $1", [user]);
  if (!rows.length) return { ok: false, err: "BAD_ADMIN_LOGIN" };
  const ad = rows[0];
  if (ad.locked_until && new Date(ad.locked_until) > new Date()) return { ok: false, err: "ADMIN_LOCKED" };
  if (!(await checkPw(pw, ad.pw_hash))) {
    const lock = ad.fails + 1 >= 5;
    await c.query(
      `update admins set fails = case when $2 then 0 else fails + 1 end,
              locked_until = case when $2 then now() + interval '10 minutes' else locked_until end where id = $1`, [ad.id, lock]);
    return { ok: false, err: lock ? "ADMIN_LOCKED" : "BAD_ADMIN_LOGIN" };
  }
  await c.query("update admins set fails = 0, locked_until = null where id = $1", [ad.id]);
  await c.query("delete from admin_sessions where expires_at < now()");
  const token = newToken();
  await c.query("insert into admin_sessions (token_hash, admin_id, expires_at) values ($1, $2, now() + interval '12 hours')",
    [sha256(token), ad.id]);
  return { ok: true, token, username: ad.username };
}

export async function kid_admin_logout(c, a) {
  if (a.p_token && typeof a.p_token === "string") await c.query("delete from admin_sessions where token_hash = $1", [sha256(a.p_token)]);
  return { ok: true };
}

/* 儀表板：帳號列表、每日狀況、各遊戲與各世界正確率、最多人答錯的題目 */
export async function kid_admin_overview(c, a) {
  await adminAuth(c, a.p_token);
  const accounts = (await c.query(`
    with ev as (
      select account_id, ts, ok, game,
             lag(ts) over (partition by account_id order by ts) as prev_ts
        from events where game = any($1) and ok is not null
    ),
    fast as (
      select account_id, count(*) filter (where ts - prev_ts < interval '1.5 seconds')::int as fast
        from ev group by account_id
    ),
    agg as (
      select account_id, count(*)::int as ev,
             count(*) filter (where ok is true)::int as ok,
             count(*) filter (where ok is false)::int as ng,
             max(ts) as last_ev
        from events group by account_id
    )
    select a.id, a.nickname, a.guest,
           coalesce((a.data->>'xp')::numeric, 0)::int as xp,
           coalesce(a.data->>'tier', 'basic') as tier,
           case when jsonb_typeof(a.data->'badges') = 'array' then a.data->'badges' else '[]'::jsonb end as badges,
           case when jsonb_typeof(a.data->'read') = 'array' then jsonb_array_length(a.data->'read') else 0 end as cards,
           case when jsonb_typeof(a.data->'missions') = 'object' then (select count(*)::int from jsonb_object_keys(a.data->'missions')) else 0 end as missions,
           coalesce(g.ev, 0) as ev, coalesce(g.ok, 0) as ok, coalesce(g.ng, 0) as ng, coalesce(f.fast, 0) as fast,
           a.created_at as created,
           greatest(a.seen_at, a.saved_at, g.last_ev, a.created_at) as last
      from accounts a left join agg g on g.account_id = a.id left join fast f on f.account_id = a.id
     order by last desc nulls last`, [SCORED])).rows;

  const daily = (await c.query(`
    select ${DAY} as day, count(distinct account_id)::int as players, count(*)::int as ev,
           count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng
      from events where ts > now() - interval '30 days' group by 1 order by 1`)).rows;

  const newacc = (await c.query(`
    select to_char(created_at at time zone 'Asia/Taipei', 'YYYY-MM-DD') as day,
           count(*) filter (where guest)::int as guest, count(*) filter (where not guest)::int as named
      from accounts where created_at > now() - interval '30 days' group by 1 order by 1`)).rows;

  const games = (await c.query(`
    select game, coalesce(extra->>'tier', 'basic') as tier, count(*)::int as n,
           count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng,
           count(distinct account_id)::int as players
      from events group by 1, 2`)).rows;

  const worlds = (await c.query(`
    select world, count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng
      from events where world is not null group by 1`)).rows;

  const wrong = (await c.query(`
    select game, coalesce(extra->>'tier', 'basic') as tier, question, correct,
           count(*) filter (where ok is false)::int as ng, count(*)::int as n, count(distinct account_id)::int as players
      from events where game = any($1) and question is not null and ok is not null
     group by 1, 2, 3, 4 having count(*) filter (where ok is false) > 0
     order by ng desc, n desc limit 100`, [WRONG_GAMES])).rows;

  const now = (await c.query("select now() as now")).rows[0].now;
  return { now, accounts, daily, newacc, games, worlds, wrong };
}

export async function kid_admin_events(c, a) {
  await adminAuth(c, a.p_token);
  const n = Math.min(Math.max(Number(a.p_limit) || 2000, 1), 5000);
  const acc = await c.query("select data from accounts where id::text = $1", [String(a.p_account ?? "")]);
  if (!acc.rows.length) fail("NO_ACCOUNT");
  const { rows } = await c.query(
    `select ts, game, world, question, chosen, correct, ok, extra from events
      where account_id::text = $1 order by ts desc limit $2`, [String(a.p_account), n]);
  return { events: rows, progress: acc.rows[0].data || {} };
}

export async function kid_admin_reset_pw(c, a) {
  await adminAuth(c, a.p_token);
  const pw = String(a.p_pw ?? "");
  if (pw.length < 6 || pw.length > 64) fail("PW_LEN");
  const { rows } = await c.query(
    "update accounts set pw_hash = $2 where id::text = $1 and not guest returning id", [String(a.p_account ?? ""), await hashPw(pw)]);
  if (!rows.length) fail("NO_ACCOUNT");
  return { ok: true };
}
