/* 產生後台的一次性設定碼：node --env-file=.env.local scripts/admin-setup-code.mjs
   設定碼寫在專案資料夾的「後台設定碼-只能用一次.local.txt」（不進 git），資料庫只存雜湊。
   已經有後台帳號時不產生（後台只能設定一次；要重設請直接在資料庫刪掉 admins 的那一列）。 */
import { writeFileSync } from "node:fs";
import pg from "pg";
import { dbConfig } from "../lib/server/db-config.mjs";
import { randomCode, sha256 } from "../lib/server/util.mjs";

const config = dbConfig();
if (!config) { console.error("沒有 DATABASE_URI"); process.exit(1); }
const c = new pg.Client(config); await c.connect();
await c.query(`set search_path to "${config.schema}"`);
const n = (await c.query("select count(*)::int n from admins")).rows[0].n;
if (n) { console.log(`已經有 ${n} 個後台帳號，不需要設定碼。`); await c.end(); process.exit(0); }
const code = randomCode(4) + "-" + randomCode(4) + "-" + randomCode(4);
await c.query("delete from admin_setup");
await c.query("insert into admin_setup (code_hash) values ($1)", [sha256(code)]);
await c.end();
const file = new URL("../後台設定碼-只能用一次.local.txt", import.meta.url);
writeFileSync(file, `小小估價師大冒險 後台設定碼（只能用一次）\n${code}\n\n到 admin.html 按「第一次使用？建立後台帳號」，輸入這組設定碼。用掉之後這個檔案可以刪除。\n`, "utf8");
console.log("已產生設定碼，寫在「後台設定碼-只能用一次.local.txt」");
