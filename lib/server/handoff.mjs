/* 從舊網址（zonetai.github.io/little-appraiser-game）搬到新網址時，帶走這台裝置的本機資料。
   舊網址的頁面把自己的 localStorage（只限本遊戲的 key）放上來換一個一次性代碼，轉址到新網址時帶著代碼，
   新網址拿代碼取回資料寫進自己的 localStorage。代碼只能用一次，一天後失效。 */
import { fail, jsonSize, limit, newToken } from "./util.mjs";

const KEY_OK = /^(kid-appraiser|cubesprint)[\w-]*$/;
const MAX = 4 * 1024 * 1024;

export async function handoff_put(c, a, ctx) {
  await limit(c, "handoff:" + ctx.ip, 120, 60);
  const keys = a.keys;
  if (!keys || typeof keys !== "object" || Array.isArray(keys)) fail("BAD_DATA");
  const clean = {};
  for (const [k, v] of Object.entries(keys)) if (KEY_OK.test(k) && typeof v === "string") clean[k] = v;
  if (!Object.keys(clean).length) return { code: null };
  if (jsonSize(clean) > MAX) fail("TOO_LARGE");
  await c.query("delete from handoffs where created_at < now() - interval '1 day'");
  const code = newToken();
  await c.query("insert into handoffs (code, payload) values ($1, $2)", [code, clean]);
  return { code };
}

export async function handoff_take(c, a) {
  const { rows } = await c.query(
    "delete from handoffs where code = $1 and created_at > now() - interval '1 day' returning payload", [String(a.code ?? "")]);
  return { keys: rows.length ? rows[0].payload : null };
}
