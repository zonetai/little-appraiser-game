/* Vercel 函式：/api/rpc/<函式名>，實作在 lib/server/ */
import { handleRpc } from "../../lib/server/rpc.mjs";

const fnName = (req) => decodeURIComponent(new URL(req.url).pathname.split("/").pop() || "");
export const POST = (req) => handleRpc(req, fnName(req));
export const OPTIONS = (req) => handleRpc(req, fnName(req));
export const GET = (req) => handleRpc(req, fnName(req));
