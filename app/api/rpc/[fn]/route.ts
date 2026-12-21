/* /api/rpc/<函式名>：前端用 POST JSON 呼叫，名稱與參數沿用舊的 Supabase 資料庫函式。實作在 lib/server/。 */
import { handleRpc } from "@/lib/server/rpc.mjs";

type Ctx = { params: Promise<{ fn: string }> };
const run = async (req: Request, ctx: Ctx) => handleRpc(req, decodeURIComponent((await ctx.params).fn));

export const POST = run;
export const OPTIONS = run;
export const GET = run;
