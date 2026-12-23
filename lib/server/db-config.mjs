/* 資料庫連線設定，API 函式與 scripts/db-migrate.mjs 共用。
   DATABASE_URI、DATABASE_SCHEMA 由中控產生（對外資料庫 zonetai_public，schema little_appraiser），
   放在 Vercel 的環境變數；本機開發用 npm run db:local 產生的 .env.development.local（只連 127.0.0.1，不進 git）。 */
import { SUPABASE_CA } from "./supabase-ca.mjs";

export function dbConfig() {
  const connectionString = process.env.DATABASE_URI?.trim();
  if (!connectionString) return null;
  const local = ["localhost", "127.0.0.1"].includes(new URL(connectionString).hostname);
  // 保險：開發時（next dev）只准連本機資料庫，測試永遠不會寫到正式資料庫；真的要連遠端得另外設 ALLOW_REMOTE_DB=1
  if (process.env.NODE_ENV === "development" && !local && process.env.ALLOW_REMOTE_DB !== "1") return null;
  const schema = process.env.DATABASE_SCHEMA?.trim() || "little_appraiser";
  if (!/^[a-z][a-z0-9_]*$/.test(schema)) throw new Error("DATABASE_SCHEMA 格式不對");
  return { connectionString, schema, ssl: local ? false : { ca: SUPABASE_CA }, connectionTimeoutMillis: 8000 };
}
