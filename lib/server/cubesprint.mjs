/* CubeSprint 的跨裝置同步：一組 12 碼的家庭同步碼對應一份資料，用版本號避免兩台裝置互蓋。
   資料庫只存同步碼的雜湊（和舊 Supabase 的 cs_hash 一樣），所以舊的同步碼搬過來照樣能用。 */
import { fail, jsonSize, limit, randomCode, sha256 } from "./util.mjs";

const MAX_DATA = 4_000_000;       // 和舊庫一樣；API 收的整包上限是 4.4MB（rpc.mjs）
const clean = (c) => String(c ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

function codeHash(a) {
  const c = clean(a.p_code);
  if (c.length !== 12) fail("BAD_CODE");
  return sha256(c);
}

export async function cs_create(c, _a, ctx) {
  await limit(c, "cscreate:" + ctx.ip, 30, 60);
  for (let i = 0; i < 10; i++) {
    const k = randomCode(12);
    const { rows } = await c.query("insert into cs_sync (code_hash) values ($1) on conflict do nothing returning 1", [sha256(k)]);
    if (rows.length) return { code: k, version: 0 };
  }
  fail("BUSY", 503);
}

export async function cs_pull(c, a, ctx) {
  const h = codeHash(a);
  const { rows } = await c.query("select data, version, updated_at from cs_sync where code_hash = $1", [h]);
  if (!rows.length) { await limit(c, "csbad:" + ctx.ip, 30, 10); fail("BAD_CODE"); }
  return rows[0];
}

export async function cs_push(c, a) {
  const h = codeHash(a);
  if (!a.p_data || typeof a.p_data !== "object" || Array.isArray(a.p_data)) fail("BAD_DATA");
  if (jsonSize(a.p_data) > MAX_DATA) fail("TOO_LARGE");
  const { rows } = await c.query(
    `update cs_sync set data = $2, version = version + 1, updated_at = now()
      where code_hash = $1 and version = $3 returning version, updated_at`, [h, a.p_data, Number(a.p_version) || 0]);
  if (rows.length) return rows[0];
  const exists = await c.query("select 1 from cs_sync where code_hash = $1", [h]);
  fail(exists.rows.length ? "CONFLICT" : "BAD_CODE");
}
