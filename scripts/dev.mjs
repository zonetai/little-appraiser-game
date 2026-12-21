/* 本機測試：npm run dev（讀 .env.local 的 DATABASE_URI），網址 http://localhost:3310
   靜態檔直接從專案資料夾讀，/api/rpc/* 交給和 Vercel 相同的程式。 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { isSiteFile } from "./site-files.mjs";

try { process.loadEnvFile(".env.local"); } catch {}
const { handleRpc } = await import("../lib/server/rpc.mjs");
const PORT = Number(process.env.PORT) || 3310;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".json": "application/json", ".webp": "image/webp", ".ogg": "audio/ogg", ".wav": "audio/wav" };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname.startsWith("/api/rpc/")) {
      const chunks = []; for await (const ch of req) chunks.push(ch);
      const headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
      const r = await handleRpc(new Request(url, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), decodeURIComponent(url.pathname.split("/").pop()));
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    if (rel === "" || rel.endsWith("/")) rel += "index.html";
    rel = normalize(rel).replaceAll("\\", "/");
    if (rel.startsWith("..") || !isSiteFile(rel)) { res.writeHead(404); res.end("not found"); return; }
    const body = await readFile(join(process.cwd(), rel));
    res.writeHead(200, { "content-type": TYPES[extname(rel)] || "application/octet-stream" }); res.end(body);
  } catch (e) {
    res.writeHead(e.code === "ENOENT" ? 404 : 500); res.end(e.code === "ENOENT" ? "not found" : String(e));
  }
}).listen(PORT, () => console.log(`本機測試：http://localhost:${PORT}`));
