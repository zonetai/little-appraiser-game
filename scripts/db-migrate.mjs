/* 套用 db/migrations/*.sql（照檔名順序，每個檔案只跑一次，記在 schema_migrations）。
   Vercel 建置時自動執行。沒有 DATABASE_URI（Preview 部署）就略過；
   有設定卻連不上或 SQL 有錯就讓建置失敗：這個網站的帳號都在資料庫裡，寧可維持上一版也不要發布壞掉的版本。 */
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";
import { dbConfig } from "../lib/server/db-config.mjs";

const config = dbConfig();
if (!config) { console.log("db-migrate：沒有設定 DATABASE_URI，略過"); process.exit(0); }

const client = new pg.Client(config);
await client.connect();
const dir = new URL("../db/migrations/", import.meta.url);
try {
  await client.query("begin");
  await client.query(`set local search_path to "${config.schema}"`);
  await client.query("select pg_advisory_xact_lock(hashtext($1))", ["migrate:" + config.schema]);
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  await client.query("alter table schema_migrations enable row level security");
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await client.query(readFileSync(new URL(name, dir), "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [name]);
    console.log("db-migrate：已套用 " + name);
  }
  await client.query("commit");
  console.log("db-migrate：資料表是最新的");
} catch (e) {
  await client.query("rollback").catch(() => {});
  console.error("db-migrate：失敗，全部還原：" + e.message);
  process.exitCode = 1;
} finally { await client.end(); }
