/* API 共用的小工具：錯誤碼、亂數、雜湊、次數限制 */
import { createHash, randomBytes, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";

/* 回給前端的錯誤：message 是錯誤碼（NICK_TAKEN、BAD_TOKEN…），前端自己翻成中文 */
export class AppError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}
export const fail = (code, status) => { throw new AppError(code, status); };

export const sha256 = (s) => createHash("sha256").update(String(s)).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");
export function randomCode(len, alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789") {
  let s = "";
  for (let i = 0; i < len; i++) s += alphabet[randomInt(alphabet.length)];
  return s;
}

export const hashPw = (pw) => bcrypt.hash(pw, 10);
export const checkPw = (pw, hash) => (hash ? bcrypt.compare(pw, hash) : Promise.resolve(false));

/* 文字欄位：轉成字串、截斷長度；null／undefined 保留為 null */
export function str(v, max) {
  if (v === null || v === undefined) return null;
  return String(v).slice(0, max);
}
export function jsonSize(v) { return Buffer.byteLength(JSON.stringify(v ?? null), "utf8"); }

/* 網路位址只存雜湊；同一個 key 在 windowMin 分鐘內超過 max 次就擋 */
export function clientKey(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  return sha256("la-rate:" + ip).slice(0, 24);
}
export async function limit(c, key, max, windowMin, code = "TOO_MANY") {
  if (Math.random() < 0.02) await c.query("delete from rate_hits where at < now() - interval '1 day'");
  const { rows } = await c.query(
    "select count(*)::int n from rate_hits where k = $1 and at > now() - make_interval(mins => $2)", [key, windowMin]);
  if (rows[0].n >= max) fail(code, 429);
  await c.query("insert into rate_hits (k) values ($1)", [key]);
}
export async function hits(c, key, windowMin) {
  const { rows } = await c.query(
    "select count(*)::int n from rate_hits where k = $1 and at > now() - make_interval(mins => $2)", [key, windowMin]);
  return rows[0].n;
}
