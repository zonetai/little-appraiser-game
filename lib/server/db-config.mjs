/* 資料庫連線設定，API 函式與 scripts/db-migrate.mjs 共用。
   DATABASE_URI、DATABASE_SCHEMA 由中控產生（對外資料庫 zonetai_public，schema little_appraiser），
   放在 Vercel 的環境變數；本機是 .env.local（不進 git）。 */
import { SUPABASE_CA } from "./supabase-ca.mjs";

export function dbConfig() {
  const connectionString = process.env.DATABASE_URI?.trim();
  if (!connectionString) return null;
  const schema = process.env.DATABASE_SCHEMA?.trim() || "little_appraiser";
  if (!/^[a-z][a-z0-9_]*$/.test(schema)) throw new Error("DATABASE_SCHEMA 格式不對");
  const local = ["localhost", "127.0.0.1"].includes(new URL(connectionString).hostname);
  return { connectionString, schema, ssl: local ? false : { ca: SUPABASE_CA }, connectionTimeoutMillis: 8000 };
}
