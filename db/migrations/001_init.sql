-- 小小估價師大冒險：帳號、進度、答題紀錄、後台、CubeSprint 同步、搬家交接
-- 在對外資料庫 zonetai_public 的 schema little_appraiser；只有 API 函式（Vercel）用 little_appraiser_app 連進來。
-- 每張表都開 RLS 而不給任何 policy：資料表的擁有者（API 用的帳號）不受影響，其他角色一律讀不到。

create table accounts (
  id          uuid primary key default gen_random_uuid(),
  nickname    text not null,
  nick_key    text not null unique,          -- lower(nickname)，比對暱稱用
  pw_hash     text,                          -- bcrypt；訪客沒有密碼
  guest       boolean not null default false,
  data        jsonb not null default '{}',   -- 遊戲進度（前端的 S）
  created_at  timestamptz not null default now(),
  saved_at    timestamptz,                   -- 最後一次上傳進度
  seen_at     timestamptz                    -- 最後一次有任何動作
);

create table sessions (
  token_hash  text primary key,              -- sha256(token) 的十六進位；token 本身只在孩子的裝置上
  account_id  uuid not null references accounts(id) on delete cascade,
  created_at  timestamptz not null default now(),
  used_at     timestamptz not null default now()
);
create index sessions_account on sessions(account_id);

create table events (
  id          bigint generated always as identity primary key,
  account_id  uuid not null references accounts(id) on delete cascade,
  ts          timestamptz not null,
  game        text not null,
  world       text,
  question    text,
  chosen      text,
  correct     text,
  ok          boolean,
  extra       jsonb not null default '{}',
  src_id      text unique                    -- 從舊 Supabase 搬來的紀錄原本的 id，重跑搬家不會重複
);
create index events_account_ts on events(account_id, ts desc);
create index events_ts on events(ts);

create table admins (
  id           serial primary key,
  username     text not null unique,
  pw_hash      text not null,
  fails        int not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);

create table admin_sessions (
  token_hash  text primary key,
  admin_id    int not null references admins(id) on delete cascade,
  expires_at  timestamptz not null
);

-- 第一次設定後台用的一次性設定碼（只存雜湊；scripts/admin-setup-code.mjs 產生）
create table admin_setup (
  code_hash   text primary key,
  created_at  timestamptz not null default now()
);

create table cs_sync (
  code        text primary key,              -- 12 碼英數，CubeSprint 的家庭同步碼
  data        jsonb,
  version     int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 從舊網址 zonetai.github.io 搬過來時，用一次性代碼把這台裝置的本機資料帶到新網址
create table handoffs (
  code        text primary key,
  payload     jsonb not null,
  created_at  timestamptz not null default now()
);

-- 簡單的次數限制（網路位址只存雜湊）
create table rate_hits (
  k           text not null,
  at          timestamptz not null default now()
);
create index rate_hits_k_at on rate_hits(k, at);

alter table accounts enable row level security;
alter table sessions enable row level security;
alter table events enable row level security;
alter table admins enable row level security;
alter table admin_sessions enable row level security;
alter table admin_setup enable row level security;
alter table cs_sync enable row level security;
alter table handoffs enable row level security;
alter table rate_hits enable row level security;
