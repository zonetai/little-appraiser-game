/* 把舊 Supabase（Zonetai_Dev_DB／kids-island）的資料搬到新的對外資料庫：
   帳號（含密碼雜湊）、進度、答題紀錄、登入狀態、後台帳號、CubeSprint 同步資料。

   用法（在本機跑，不會在 Vercel 上執行）：
     node --env-file=.env.local --env-file=.env.supabase scripts/import-supabase.mjs --dry   ← 只算數字，最後還原
     node --env-file=.env.local --env-file=.env.supabase scripts/import-supabase.mjs         ← 真的寫入
   .env.supabase 放一行 SUPABASE_DB_URL=（舊庫 Connect → Session pooler 的連線字串），不進 git。

   舊庫只讀（read only 交易）。新庫全部在一個交易裡寫，失敗就整個還原。可以重跑：
   - 帳號用原本的 id；新庫已經有的帳號，只在新庫還是訪客時才用舊庫的暱稱／密碼蓋過（孩子在新網站設定的不會被蓋掉）
   - 進度：誰的上傳時間比較新就用誰的
   - 登入狀態：舊庫存的是 token 原文，新庫只存 sha256，孩子裝置上的 token 帶到新網址後照樣有效
   - 答題紀錄用 src_id（sb:舊 id）避免重複；CubeSprint 同步資料版本比較新才蓋過
   - 舊庫的密碼雜湊是 pgcrypto 的 bcrypt（$2a$），bcryptjs 可以直接比對，不用孩子重設密碼 */
import pg from "pg";
import { dbConfig } from "../lib/server/db-config.mjs";
import { SUPABASE_CA } from "../lib/server/supabase-ca.mjs";
import { sha256 } from "../lib/server/util.mjs";

const dry = process.argv.includes("--dry");
const oldUrl = process.env.SUPABASE_DB_URL;
if (!oldUrl) throw new Error("沒有 SUPABASE_DB_URL（放在 .env.supabase）");
const config = dbConfig();
if (!config) throw new Error("沒有 DATABASE_URI（放在 .env.local）");

/* ---------- 讀舊庫（同一個快照） ---------- */
const src = new pg.Client({ connectionString: oldUrl, ssl: { ca: SUPABASE_CA }, connectionTimeoutMillis: 10000 });
await src.connect();
let old;
try {
  await src.query("begin isolation level repeatable read read only");
  const q = async (sql) => (await src.query(sql)).rows;
  old = {
    accounts: await q(`
      select a.id, a.nickname, a.nickname_key, a.pw_hash, a.is_guest, a.created_at, a.last_login,
             p.data, p.updated_at as saved_at,
             (select max(s.last_seen) from kid_sessions s where s.account_id = a.id) as last_seen
        from kid_accounts a left join kid_progress p on p.account_id = a.id`),
    sessions: await q("select token, account_id, created_at, last_seen from kid_sessions"),
    events: await q(`
      select id, account_id, coalesce(client_ts, ts) as ts, game, world, question, chosen, correct, is_correct as ok, extra
        from kid_events order by id`),
    admins: await q("select username, pw_hash, created_at from kid_admins"),
    cs: await q("select code_hash, data, version, created_at, updated_at from cs_sync"),
  };
  await src.query("commit");
} finally { await src.end(); }
console.log(`舊庫：帳號 ${old.accounts.length}、登入狀態 ${old.sessions.length}、答題紀錄 ${old.events.length}、後台帳號 ${old.admins.length}、同步碼 ${old.cs.length}`);

/* ---------- 寫新庫 ---------- */
const J = (rows) => JSON.stringify(rows);
const dst = new pg.Client(config);
await dst.connect();
try {
  await dst.query("begin");
  await dst.query(`set local search_path to "${config.schema}"`);
  const mig = await dst.query("select 1 from schema_migrations where name = '002_cs_code_hash.sql'");
  if (!mig.rows.length) throw new Error("新庫還沒套用 002_cs_code_hash.sql：先跑 node --env-file=.env.local scripts/db-migrate.mjs");

  // 暱稱已經被新庫另一個帳號用掉的，跳過（只會發生在新網站上線後才重跑的時候）
  const clash = (await dst.query(`
    select x.id from jsonb_to_recordset($1::jsonb) x(id uuid, nickname_key text)
      join accounts a on a.nick_key = x.nickname_key and a.id <> x.id`, [J(old.accounts)])).rows.map((r) => r.id);
  const accounts = old.accounts.filter((a) => !clash.includes(a.id));

  const acc = await dst.query(`
    insert into accounts (id, nickname, nick_key, pw_hash, guest, data, created_at, saved_at, seen_at)
    select id, nickname, nickname_key, case when is_guest then null else pw_hash end, is_guest,
           coalesce(data, '{}'), created_at, saved_at, greatest(last_login, last_seen, saved_at)
      from jsonb_to_recordset($1::jsonb) x(id uuid, nickname text, nickname_key text, pw_hash text, is_guest boolean,
           data jsonb, created_at timestamptz, saved_at timestamptz, last_login timestamptz, last_seen timestamptz)
    on conflict (id) do update set
      nickname = case when accounts.guest then excluded.nickname else accounts.nickname end,
      nick_key = case when accounts.guest then excluded.nick_key else accounts.nick_key end,
      pw_hash  = case when accounts.guest then excluded.pw_hash  else accounts.pw_hash  end,
      guest    = case when accounts.guest then excluded.guest    else accounts.guest    end,
      data     = case when excluded.saved_at > coalesce(accounts.saved_at, '-infinity') then excluded.data else accounts.data end,
      saved_at = greatest(accounts.saved_at, excluded.saved_at),
      seen_at  = greatest(accounts.seen_at, excluded.seen_at)
    returning (xmax = 0) as inserted`, [J(accounts)]);
  const accNew = acc.rows.filter((r) => r.inserted).length;

  const ses = await dst.query(`
    insert into sessions (token_hash, account_id, created_at, used_at)
    select token_hash, account_id, created_at, last_seen
      from jsonb_to_recordset($1::jsonb) x(token_hash text, account_id uuid, created_at timestamptz, last_seen timestamptz)
     where exists (select 1 from accounts a where a.id = x.account_id)
    on conflict (token_hash) do update set used_at = greatest(sessions.used_at, excluded.used_at)
    returning (xmax = 0) as inserted`,
    [J(old.sessions.map((s) => ({ token_hash: sha256(s.token), account_id: s.account_id, created_at: s.created_at, last_seen: s.last_seen })))]);

  const ev = await dst.query(`
    insert into events (account_id, ts, game, world, question, chosen, correct, ok, extra, src_id)
    select account_id, ts, game, world, question, chosen, correct, ok, coalesce(extra, '{}'), 'sb:' || id
      from jsonb_to_recordset($1::jsonb) x(id bigint, account_id uuid, ts timestamptz, game text, world text,
           question text, chosen text, correct text, ok boolean, extra jsonb)
     where exists (select 1 from accounts a where a.id = x.account_id)
    on conflict (src_id) do nothing`, [J(old.events)]);

  const adm = await dst.query(`
    insert into admins (username, pw_hash, created_at)
    select lower(username), pw_hash, created_at from jsonb_to_recordset($1::jsonb) x(username text, pw_hash text, created_at timestamptz)
    on conflict (username) do update set pw_hash = excluded.pw_hash
    returning (xmax = 0) as inserted`, [J(old.admins)]);

  const cs = await dst.query(`
    insert into cs_sync (code_hash, data, version, created_at, updated_at)
    select code_hash, data, version, created_at, updated_at
      from jsonb_to_recordset($1::jsonb) x(code_hash text, data jsonb, version int, created_at timestamptz, updated_at timestamptz)
    on conflict (code_hash) do update set data = excluded.data, version = excluded.version, updated_at = excluded.updated_at
     where excluded.version > cs_sync.version
    returning (xmax = 0) as inserted`, [J(old.cs)]);

  const n = (await dst.query(`select (select count(*) from accounts)::int acc, (select count(*) from sessions)::int ses,
    (select count(*) from events)::int ev, (select count(*) from events where src_id like 'sb:%')::int ev_old,
    (select count(*) from admins)::int adm, (select count(*) from cs_sync)::int cs`)).rows[0];

  console.log(`帳號：新增 ${accNew}、更新 ${acc.rowCount - accNew}、暱稱衝突跳過 ${clash.length}${clash.length ? "（" + clash.join(", ") + "）" : ""}`);
  console.log(`登入狀態：新增 ${ses.rows.filter((r) => r.inserted).length}、更新 ${ses.rows.filter((r) => !r.inserted).length}`);
  console.log(`答題紀錄：新增 ${ev.rowCount}（已經搬過的略過）`);
  console.log(`後台帳號：新增 ${adm.rows.filter((r) => r.inserted).length}、更新 ${adm.rows.filter((r) => !r.inserted).length}`);
  console.log(`同步碼：新增 ${cs.rows.filter((r) => r.inserted).length}、更新 ${cs.rows.filter((r) => !r.inserted).length}`);
  console.log(`新庫現在：帳號 ${n.acc}、登入狀態 ${n.ses}、答題紀錄 ${n.ev}（其中從舊庫來的 ${n.ev_old}）、後台帳號 ${n.adm}、同步碼 ${n.cs}`);

  await dst.query(dry ? "rollback" : "commit");
  console.log(dry ? "試跑：全部還原，沒有寫入" : "完成，已寫入新庫");
} catch (e) {
  await dst.query("rollback").catch(() => {});
  console.error("搬移失敗，新庫全部還原：" + e.message);
  process.exitCode = 1;
} finally { await dst.end(); }
