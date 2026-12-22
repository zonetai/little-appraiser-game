/* 管理後台（admin.html）。後台帳號密碼另外存，和孩子的帳號無關；
   連錯 5 次鎖 10 分鐘，登入後 12 小時自動登出。第一次設定要用一次性設定碼（scripts/admin-setup-code.mjs）。 */
import { fail, sha256, newToken, hashPw, checkPw, limit } from "./util.mjs";

const SCORED = ["quiz", "tf", "price", "estimate", "comp", "city", "mission", "calc"];
const WRONG_GAMES = ["quiz", "tf", "mission"];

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

/* 儀表板（給老闆和推廣同事看）：p_days 是期間（7／30／90，0＝全部），數字都和「前一個同樣長度的期間」比較。
   時間一律用台灣時間切日子。只讀，不改資料。 */
const TPE = (col) => `(${col} at time zone 'Asia/Taipei')::date`;
const SHARE = ["share", "duel_create", "duel_open", "cert_download"];

async function kpi(c, from, to) {
  const k = (await c.query(`
    with e as (select account_id, ts, ok from events where ts >= $1 and ts < $2),
         f as (select account_id, min(ts) as f from events group by 1)
    select count(distinct account_id)::int as players,
           (select count(*)::int from f where f.f >= $1 and f.f < $2) as new_players,
           count(*) filter (where ok is not null)::int as answers,
           count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng,
           count(distinct (account_id, ${TPE("ts")}))::int as player_days
      from e`, [from, to])).rows[0];
  /* 估計遊玩時間：同一帳號前後兩筆紀錄間隔 30 分鐘內算同一次；每次再加 30 秒（最後一題的作答時間） */
  const s = (await c.query(`
    with e as (select account_id, ts, lag(ts) over (partition by account_id order by ts) as p from events where ts >= $1 and ts < $2),
         g as (select account_id, ts, sum(case when p is null or ts - p > interval '30 minutes' then 1 else 0 end) over (partition by account_id order by ts) as sid from e),
         x as (select account_id, sid, extract(epoch from max(ts) - min(ts)) + 30 as secs from g group by 1, 2)
    select count(*)::int as sessions, coalesce(round(avg(secs)), 0)::int as avg_secs from x`, [from, to])).rows[0];
  return { ...k, ...s };
}

export async function kid_admin_overview(c, a) {
  await adminAuth(c, a.p_token);
  const days = [7, 30, 90].includes(Number(a.p_days)) ? Number(a.p_days) : 0;
  const now = (await c.query("select now() as now")).rows[0].now;
  const to = new Date(now);
  const first = (await c.query("select min(ts) as t from events")).rows[0].t;
  const from = days ? new Date(+to - days * 864e5) : new Date(first ?? to);
  const prevFrom = days ? new Date(+from - days * 864e5) : from;
  const P = [from, to];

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
             count(*) filter (where ts >= $2 and ts < $3)::int as ev_p,
             count(*) filter (where game like '%\\_done' or game in ('match', 'city', 'survey'))::int as rounds,
             count(distinct ${TPE("ts")})::int as days,
             min(ts) as first_ev, max(ts) as last_ev
        from events group by account_id
    )
    select a.id, a.nickname, a.guest,
           coalesce((a.data->>'xp')::numeric, 0)::int as xp,
           coalesce(a.data->>'tier', 'basic') as tier,
           case when jsonb_typeof(a.data->'badges') = 'array' then a.data->'badges' else '[]'::jsonb end as badges,
           case when jsonb_typeof(a.data->'read') = 'array' then jsonb_array_length(a.data->'read') else 0 end as cards,
           case when jsonb_typeof(a.data->'missions') = 'object' then (select count(*)::int from jsonb_object_keys(a.data->'missions')) else 0 end as missions,
           coalesce(g.ev, 0) as ev, coalesce(g.ok, 0) as ok, coalesce(g.ng, 0) as ng, coalesce(f.fast, 0) as fast,
           coalesce(g.ev_p, 0) as ev_p, coalesce(g.rounds, 0) as rounds, coalesce(g.days, 0) as days, g.first_ev,
           a.created_at as created,
           greatest(a.seen_at, a.saved_at, g.last_ev, a.created_at) as last
      from accounts a left join agg g on g.account_id = a.id left join fast f on f.account_id = a.id
     order by last desc nulls last`, [SCORED, from, to])).rows;

  const cur = await kpi(c, from, to);
  const prev = days ? await kpi(c, prevFrom, from) : null;

  /* 每日玩家、新玩家（第一次玩的那天） */
  const daily = (await c.query(`
    with f as (select account_id, min(ts) as f from events group by 1)
    select d.day::text as day, d.players, d.ev, d.ok, d.ng, coalesce(n.n, 0)::int as new_players from (
      select ${TPE("ts")} as day, count(distinct account_id)::int as players, count(*)::int as ev,
             count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng
        from events where ts >= $1 and ts < $2 group by 1) d
    left join (select ${TPE("f")} as day, count(*) as n from f where f >= $1 and f < $2 group by 1) n on n.day = d.day
    order by 1`, P)).rows;

  /* 他們會回來嗎：期間內玩了幾天；新玩家第一次玩後 7 天內有沒有再來（只算已經滿 7 天的） */
  const ret = (await c.query(`
    with d as (select account_id, ${TPE("ts")} as day from events group by 1, 2),
         f as (select account_id, min(day) as first from d group by 1),
         p as (select account_id, count(*)::int as n from d where day >= ${TPE("$1::timestamptz")} and day <= ${TPE("$2::timestamptz")} group by 1),
         today as (select ${TPE("$2::timestamptz")} as t)
    select count(*) filter (where n = 1)::int as d1, count(*) filter (where n between 2 and 3)::int as d2,
           count(*) filter (where n between 4 and 7)::int as d4, count(*) filter (where n >= 8)::int as d8,
           (select count(*)::int from f where first >= ${TPE("$1::timestamptz")} and first <= (select t from today) - 7) as cohort,
           (select count(*)::int from f where first >= ${TPE("$1::timestamptz")} and first <= (select t from today) - 7
              and exists (select 1 from d where d.account_id = f.account_id and d.day > f.first and d.day <= f.first + 7)) as back7
      from p`, P)).rows[0];

  /* 各遊戲（本期、前期）：玩家數、紀錄數、答對答錯、平均星數 */
  const gamesQ = (f, t) => c.query(`
    select game, count(*)::int as n, count(distinct account_id)::int as players,
           count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng,
           round(avg((extra->>'stars')::numeric), 2)::float as stars
      from events where ts >= $1 and ts < $2 group by 1`, [f, t]);
  const games = (await gamesQ(from, to)).rows;
  const gamesPrev = days ? (await gamesQ(prevFrom, from)).rows : [];

  /* 有沒有學到東西：同一題第一次作答 vs 之後再答（第幾次用全部歷史算，只看本期的作答） */
  const learn = (await c.query(`
    with s as (select account_id, game, world, ok, ts,
                      row_number() over (partition by account_id, game, question order by ts) as rn
                 from events where game = any($3) and question is not null and ok is not null)
    select coalesce(world, game) as grp, (rn = 1) as first,
           count(*) filter (where ok)::int as ok, count(*) filter (where not ok)::int as ng, count(distinct account_id)::int as players
      from s where ts >= $1 and ts < $2 group by 1, 2`, [from, to, WRONG_GAMES])).rows;

  const worlds = (await c.query(`
    select world, count(*) filter (where ok is true)::int as ok, count(*) filter (where ok is false)::int as ng
      from events where world is not null and ts >= $1 and ts < $2 group by 1`, P)).rows;

  /* 哪些題目要修：每題作答統計＋答錯時選了什麼 */
  const wrong = (await c.query(`
    select game, coalesce(extra->>'tier', 'basic') as tier, question, correct,
           count(*) filter (where ok is false)::int as ng, count(*)::int as n, count(distinct account_id)::int as players
      from events where game = any($3) and question is not null and ok is not null and ts >= $1 and ts < $2
     group by 1, 2, 3, 4 order by n desc limit 1500`, [from, to, WRONG_GAMES])).rows;
  const picks = (await c.query(`
    select game, question, chosen, count(*)::int as n
      from events where game = any($3) and ok is false and question is not null and chosen is not null and ts >= $1 and ts < $2
     group by 1, 2, 3`, [from, to, WRONG_GAMES])).rows;

  /* 有分享出去嗎 */
  const shareQ = (f, t) => c.query(`
    select game, coalesce(extra->>'kind', '') as kind, count(*)::int as n, count(distinct account_id)::int as players,
           count(*) filter (where extra->>'fresh' = 'true')::int as fresh
      from events where game = any($3) and ts >= $1 and ts < $2 group by 1, 2`, [f, t, SHARE]);
  const share = (await shareQ(from, to)).rows;
  const sharePrev = days ? (await shareQ(prevFrom, from)).rows : [];

  return { now, days, from, prevFrom: days ? prevFrom : null, accounts, cur, prev, daily, ret, games, gamesPrev, learn, worlds, wrong, picks, share, sharePrev };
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
