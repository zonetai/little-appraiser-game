/* 本機資料庫：用電腦上已裝的 PostgreSQL 程式，在專案的 .local-db/ 另開一個只給這個專案用的資料庫。
   不裝系統服務、不碰電腦原本的 PostgreSQL（通常在 5432）或其他專案的資料庫。

     npm run db:local        第一次會建立資料庫、建資料表並啟動；之後只負責啟動（已經在跑就什麼都不做）
     npm run db:local:stop   停止
     npm run db:seed         放假資料（只肯對 localhost 執行）

   連線字串寫在 .env.development.local（不進 git），next dev 會自動讀；密碼是隨機產生的，存在 .local-db/（不進 git）。
   重開機後資料庫不會自己啟動：雙擊 試玩.bat 或再跑一次 npm run db:local。 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, ".local-db");
const DATA = join(DIR, "data");
const LOG = join(DIR, "postgres.log");
const SECRET = join(DIR, "secret.json");
const ENV = join(ROOT, ".env.development.local");
const PORT = Number(process.env.LOCAL_DB_PORT || 5440);
const DB = "little_appraiser_dev", USER = "little_dev", SCHEMA = "little_appraiser";
const exe = (n) => (process.platform === "win32" ? n + ".exe" : n);

/* 找 PostgreSQL 的程式：資料夾已經建過就用同一版（資料庫不能跨大版本開），否則用最新裝的那一版 */
function pgBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const roots = [join(process.env.ProgramFiles || "C:\\Program Files", "PostgreSQL")];
  const want = existsSync(join(DATA, "PG_VERSION")) ? readFileSync(join(DATA, "PG_VERSION"), "utf8").trim() : null;
  for (const r of roots) {
    if (!existsSync(r)) continue;
    const vers = readdirSync(r).filter((v) => existsSync(join(r, v, "bin", exe("pg_ctl")))).sort((a, b) => parseInt(b) - parseInt(a));
    const v = want ? vers.find((x) => x === want) : vers[0];
    if (v) return join(r, v, "bin");
  }
  const which = spawnSync(process.platform === "win32" ? "where" : "which", ["pg_ctl"], { encoding: "utf8" });
  if (which.status === 0) return dirname(which.stdout.split(/\r?\n/)[0].trim());
  console.error("找不到 PostgreSQL 的程式。請先安裝 PostgreSQL（不需要開它的系統服務），或設定 PG_BIN。");
  process.exit(2);
}
const BIN = pgBin();
const run = (n, args, opts = {}) => execFileSync(join(BIN, exe(n)), args, { stdio: "pipe", encoding: "utf8", ...opts });
const running = () => spawnSync(join(BIN, exe("pg_ctl")), ["status", "-D", DATA]).status === 0;

if (process.argv[2] === "stop") {
  if (existsSync(DATA) && running()) { run("pg_ctl", ["stop", "-D", DATA, "-m", "fast", "-w"]); console.log("本機資料庫已停止"); }
  else console.log("本機資料庫沒有在跑");
  process.exit(0);
}

mkdirSync(DIR, { recursive: true });
const fresh = !existsSync(join(DATA, "PG_VERSION"));
let secret = existsSync(SECRET) ? JSON.parse(readFileSync(SECRET, "utf8")) : null;
if (fresh) {
  secret = { superuser: randomBytes(18).toString("base64url"), app: randomBytes(18).toString("base64url") };
  writeFileSync(SECRET, JSON.stringify(secret, null, 2));
  const pwfile = join(DIR, "pw.tmp");
  writeFileSync(pwfile, secret.superuser);
  try {
    run("initdb", ["-D", DATA, "-U", "postgres", "--pwfile", pwfile, "-E", "UTF8", "--locale=C", "--auth-local=scram-sha-256", "--auth-host=scram-sha-256"]);
  } finally { rmSync(pwfile, { force: true }); }
  console.log("已建立本機資料庫：" + DATA);
}

if (!running()) {
  // 只聽 127.0.0.1：區網的其他電腦連不進來
  run("pg_ctl", ["start", "-D", DATA, "-l", LOG, "-w", "-o", `-p ${PORT} -c listen_addresses=127.0.0.1`], { stdio: "ignore" });
  console.log(`本機資料庫已啟動（127.0.0.1:${PORT}）`);
} else console.log(`本機資料庫已經在跑（127.0.0.1:${PORT}）`);

const url = `postgresql://${USER}:${secret.app}@127.0.0.1:${PORT}/${DB}`;
if (fresh) {
  const pg = (await import("pg")).default;
  const su = new pg.Client({ connectionString: `postgresql://postgres:${secret.superuser}@127.0.0.1:${PORT}/postgres`, ssl: false });
  await su.connect();
  await su.query(`create role ${USER} login password '${secret.app}'`);
  await su.query(`create database ${DB} owner ${USER}`);
  await su.end();
  const app = new pg.Client({ connectionString: url, ssl: false });
  await app.connect();
  await app.query(`create schema ${SCHEMA}`);
  await app.end();
}

// .env.development.local：只寫本機資料庫這兩行，其他內容保留
const lines = existsSync(ENV) ? readFileSync(ENV, "utf8").split(/\r?\n/).filter((l) => l && !/^(DATABASE_URI|DATABASE_SCHEMA)=/.test(l)) : [];
writeFileSync(ENV, [...lines, "# 本機資料庫（scripts/local-db.mjs 產生；只連 127.0.0.1）", `DATABASE_URI=${url}`, `DATABASE_SCHEMA=${SCHEMA}`].join("\n") + "\n");

if (fresh) {
  execFileSync(process.execPath, ["--env-file=" + ENV, join(ROOT, "scripts", "db-migrate.mjs")], { stdio: "inherit" });
  console.log("資料表建好了。要放假資料：npm run db:seed");
}
