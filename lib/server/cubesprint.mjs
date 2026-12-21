/* CubeSprint 的跨裝置同步：一組 12 碼的家庭同步碼對應一份資料，用版本號避免兩台裝置互蓋。 */
import { fail, jsonSize, limit, randomCode } from "./util.mjs";

const MAX_DATA = 3 * 1024 * 1024;
const clean = (c) => String(c ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

function code(a) {
  const c = clean(a.p_code);
  if (c.length !== 12) fail("BAD_CODE");
  return c;
}

export async function cs_create(c, _a, ctx) {
  await limit(c, "cscreate:" + ctx.ip, 30, 60);
  for (let i = 0; i < 10; i++) {
    const k = randomCode(12);
    const { rows } = await c.query("insert into cs_sync (code) values ($1) on conflict do nothing returning code", [k]);
    if (rows.length) return { code: k };
  }
  fail("BUSY", 503);
}

export async function cs_pull(c, a, ctx) {
  const k = code(a);
  const { rows } = await c.query("select data, version from cs_sync where code = $1", [k]);
  if (!rows.length) { await limit(c, "csbad:" + ctx.ip, 30, 10); fail("BAD_CODE"); }
  return { data: rows[0].data, version: rows[0].version };
}

export async function cs_push(c, a) {
  const k = code(a);
  if (!a.p_data || typeof a.p_data !== "object") fail("BAD_DATA");
  if (jsonSize(a.p_data) > MAX_DATA) fail("TOO_LARGE");
  const { rows } = await c.query(
    `update cs_sync set data = $2, version = version + 1, updated_at = now()
      where code = $1 and version = $3 returning version`, [k, a.p_data, Number(a.p_version) || 0]);
  if (rows.length) return { version: rows[0].version };
  const exists = await c.query("select 1 from cs_sync where code = $1", [k]);
  fail(exists.rows.length ? "CONFLICT" : "BAD_CODE");
}
