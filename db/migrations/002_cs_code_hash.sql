-- CubeSprint 同步碼改成只存雜湊，和舊 Supabase 的做法一樣：
-- 舊庫只有 sha256(同步碼)，原本的碼查不回來；要把舊的同步資料搬過來，新庫也得用同樣的雜湊當鍵。
-- code_hash = sha256(大寫、去掉英數以外的字元後的同步碼) 的十六進位。
alter table cs_sync rename column code to code_hash;
update cs_sync set data = '{}' where data is null;
alter table cs_sync alter column data set default '{}', alter column data set not null;
