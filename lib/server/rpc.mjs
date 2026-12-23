/* /api/rpc/<函式名>：前端用 POST JSON 呼叫，名稱與參數沿用舊的 Supabase 資料庫函式。
   成功回 200 與結果；失敗回 4xx 與 {message: 錯誤碼}，前端把錯誤碼翻成中文。 */
import { tx, dbReady } from "./db.mjs";
import { AppError, clientKey } from "./util.mjs";
import * as kid from "./kid.mjs";
import * as admin from "./admin.mjs";
import * as cs from "./cubesprint.mjs";
import * as handoff from "./handoff.mjs";

const FNS = { ...kid, ...admin, ...cs, ...handoff };
const MAX_BODY = 4.4 * 1024 * 1024;

/* 只有舊網址的搬家頁可以跨網域呼叫 handoff_put */
const OLD_ORIGIN = "https://zonetai.github.io";
const CORS_FNS = new Set(["handoff_put"]);

const json = (status, body, extra = {}) => new Response(JSON.stringify(body ?? null), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
});

export async function handleRpc(req, fnName) {
  const cors = CORS_FNS.has(fnName) && req.headers.get("origin") === OLD_ORIGIN
    ? { "access-control-allow-origin": OLD_ORIGIN, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", "vary": "origin" }
    : {};
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json(405, { message: "METHOD" });
  const fn = Object.hasOwn(FNS, fnName) ? FNS[fnName] : null;
  if (!fn) return json(404, { message: "NO_FUNCTION" }, cors);
  /* 沒設定資料庫：正式站回 503；開發時回 200（內容一樣是 NO_DB），瀏覽器 console 不會一直出現紅字。
     前端收到 NO_DB 之後，這個分頁就不再打雲端 API（lib/game/cloud.ts） */
  if (!dbReady()) return json(process.env.NODE_ENV === "production" ? 503 : 200, { message: "NO_DB" }, cors);

  let args = {};
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return json(413, { message: "TOO_LARGE" }, cors);
    args = text ? JSON.parse(text) : {};
    if (!args || typeof args !== "object" || Array.isArray(args)) args = {};
  } catch { return json(400, { message: "BAD_JSON" }, cors); }

  const ctx = { ip: clientKey(req) };
  try {
    // 帳密錯誤的鎖定次數要寫進資料庫，所以錯誤碼在交易外丟出：交易本身照樣 commit
    const out = await tx(async (c) => {
      try { return { ok: true, value: await fn(c, args, ctx) }; }
      catch (e) { if (e instanceof AppError) return { ok: false, e }; throw e; }
    });
    if (out.ok) return json(200, out.value, cors);
    return json(out.e.status, { message: out.e.code }, cors);
  } catch (e) {
    console.error(`rpc ${fnName} 失敗`, e);
    return json(500, { message: "SERVER" }, cors);
  }
}
