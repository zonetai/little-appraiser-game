"use client";
/* 雲端帳號與跨裝置同步（照舊版 cloud.js）。
   第一次來自動建立訪客帳號；設定暱稱＋密碼後就能在別台裝置登入接著玩。
   進度存在中泰的對外資料庫，前端只透過 /api/rpc/kid_* 存取（實作在 lib/server/kid.mjs）。 */
import { useSyncExternalStore } from "react";
import { KEY, LOGKEY, getState, normalize, readLog, replaceState, setHooks, toast, type LogEvent } from "./store";
import type { GameState } from "@/lib/content";

const API = "/api/rpc/";
const TOKEN_KEY = "kid-appraiser-token";
const LOGOUT_KEY = "kid-appraiser-loggedout";

export type CloudUser = { id: string; nickname: string; guest: boolean };
export type CloudStatus = "off" | "syncing" | "ok" | "err" | "offline";
type Snap = { user: CloudUser | null; status: CloudStatus; msg: string };

let snap: Snap = { user: null, status: "off", msg: "" };
const subs = new Set<() => void>();
function set(p: Partial<Snap>) { snap = { ...snap, ...p }; subs.forEach((f) => f()); }
const SERVER_SNAP: Snap = { user: null, status: "off", msg: "" };
export function useCloud() {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => snap, () => SERVER_SNAP);
}

const ERR_MAP: Record<string, string> = {
  NICK_LEN: "暱稱要 2 到 12 個字", NICK_SPACE: "暱稱不能有空白", PW_LEN: "密碼至少 6 個字",
  NICK_TAKEN: "這個暱稱已經有人用了，換一個或直接登入", NICK_RESERVED: "「訪客-」開頭是保留給系統的，請換一個暱稱",
  BAD_LOGIN: "暱稱或密碼不對，再試一次", BAD_TOKEN: "登入已過期，請重新登入", LOGIN_LOCKED: "錯太多次了，請 10 分鐘後再試",
  TOO_MANY: "太多人同時建立帳號，請稍後再試", TOO_LARGE: "進度資料太大，無法上傳", NO_DB: "雲端暫時關閉中，進度先存在這台裝置",
};
export function friendly(err: unknown) {
  const m = (err as Error)?.message || String(err);
  for (const k in ERR_MAP) if (m.includes(k)) return ERR_MAP[k];
  if (/Failed to fetch|NetworkError|network/i.test(m)) return "連不上雲端，請檢查網路";
  return "發生問題：" + m;
}
export function validNick(nick: string) {
  nick = nick.trim();
  if (nick.length < 2) return "暱稱至少 2 個字";
  if (nick.length > 12) return "暱稱最多 12 個字";
  if (/\s/.test(nick)) return "暱稱不能有空白";
  return "";
}

const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } };
const setToken = (t: string) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch {} };

/* 伺服器說沒有資料庫（NO_DB）之後，這個分頁就不再打雲端 API，進度只存在這台裝置。
   記在 sessionStorage：同一個分頁重新整理也不會再試；關掉分頁重開才會再問一次。 */
const NODB_KEY = "kid-cloud-nodb";
const noDb = () => { try { return sessionStorage.getItem(NODB_KEY) === "1"; } catch { return false; } };

async function rpc<T = Record<string, unknown>>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  if (noDb()) throw new Error("NO_DB");
  const r = await fetch(API + fn, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(args) });
  let j: unknown = null;
  try { j = await r.json(); } catch {}
  const msg = (j as { message?: string })?.message;
  if (msg === "NO_DB") { try { sessionStorage.setItem(NODB_KEY, "1"); } catch {} throw new Error("NO_DB"); }
  if (!r.ok) throw new Error(msg || "HTTP " + r.status);
  return j as T;
}

/* 合併本機與雲端進度：每一項取「比較多」的那一邊（照舊版 mergeProgress） */
type Obj = Record<string, unknown>;
export function mergeProgress(remote: Obj | null | undefined, local: Obj): Obj {
  const out: Obj = { ...local };
  if (!remote || !Object.keys(remote).length) return out;
  const nums = ["xp", "quizBest", "chalBest", "priceStreakBest", "compCorrect", "est3", "estPlayed", "tfBest", "matchDone", "plays", "priceStreak"];
  nums.forEach((k) => { out[k] = Math.max(Number(local[k]) || 0, Number(remote[k]) || 0); });
  out.matchBestMoves = [local.matchBestMoves, remote.matchBestMoves].map(Number).filter((v) => v > 0).sort((a, b) => a - b)[0] || 0;
  (["read", "badges"] as const).forEach((k) => { out[k] = Array.from(new Set([...((local[k] as unknown[]) || []), ...((remote[k] as unknown[]) || [])])); });
  (["city", "missions"] as const).forEach((k) => {
    const o: Obj = { ...((remote[k] as Obj) || {}) };
    Object.entries((local[k] as Obj) || {}).forEach(([key, v]) => { o[key] = Math.max(Number(o[key]) || 0, Number(v) || 0); });
    out[k] = o;
  });
  const lu = (local.unlocked as Obj) || {}, ru = (remote.unlocked as Obj) || {};
  out.unlocked = { mid: !!(lu.mid || ru.mid), adv: !!(lu.adv || ru.adv) };
  const t: Obj = {};
  (["mid", "adv"] as const).forEach((tr) => {
    const L = ((local.t as Obj) || {})[tr] as Obj || {}, R = ((remote.t as Obj) || {})[tr] as Obj || {};
    const o: Obj = {};
    new Set([...Object.keys(L), ...Object.keys(R)]).forEach((k) => { o[k] = Math.max(Number(L[k]) || 0, Number(R[k]) || 0); });
    t[tr] = o;
  });
  out.t = t;
  out.tier = local.tier || remote.tier || "basic";
  out.name = local.name || remote.name || "";
  out.sound = local.sound !== undefined ? local.sound : remote.sound;
  /* 選我的小泰：這台裝置選過就用這台的，沒有就用雲端的（換新裝置登入時還是同一隻） */
  if (local.myOwl === undefined && remote.myOwl !== undefined) out.myOwl = remote.myOwl;
  return out;
}

const pending = () => readLog().filter((e) => e.p);
const wire = (e: LogEvent) => ({ t: e.t, game: e.game, world: e.world || null, question: e.question || null, chosen: e.chosen || null, correct: e.correct || null, ok: typeof e.ok === "boolean" ? e.ok : null, extra: e.extra || {} });
/* 上傳成功的紀錄從本機刪掉（只留還沒上傳的），跟舊版一樣 */
function dropUploaded(sent: LogEvent[]) {
  const key = (e: LogEvent) => `${e.t}|${e.game}|${e.question ?? ""}`;
  const done = new Set(sent.map(key));
  const left = readLog().filter((e) => !(e.p && done.has(key(e))));
  try { localStorage.setItem(LOGKEY, JSON.stringify(left)); } catch {}
}

/* ---------- 下載、上傳 ---------- */
export async function cloudPull() {
  if (!snap.user) return;
  set({ status: "syncing", msg: "正在下載雲端進度…" });
  let res: { id: string; nickname: string; guest: boolean; data: Obj };
  try { res = await rpc("kid_load", { p_token: getToken() }); }
  catch (err) {
    if (String((err as Error).message).includes("BAD_TOKEN")) { setToken(""); set({ user: null, status: "off", msg: "" }); toast("登入已過期，請重新登入", "info"); return; }
    set({ status: "err", msg: friendly(err) }); return;
  }
  const local = getState() as unknown as Obj;
  const merged = mergeProgress(res.data, local);
  if (!merged.name && !res.guest && !/^訪客-/.test(res.nickname)) merged.name = res.nickname;
  const changed = JSON.stringify(merged) !== JSON.stringify(local);
  replaceState(merged);
  await pushNow();
  void flushLog();
  if (changed) toast("已合併雲端進度", "info");
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;
function cloudPush() {
  if (!snap.user) return;
  if (pushTimer) clearTimeout(pushTimer);
  set({ status: "syncing", msg: "等待上傳…" });
  pushTimer = setTimeout(pushNow, 1500);
}
async function pushNow() {
  if (!snap.user) return;
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null; }
  try { await rpc("kid_save", { p_token: getToken(), p_data: getState() }); set({ status: "ok", msg: "進度已同步到雲端 " + new Date().toLocaleTimeString() }); }
  catch (err) { set({ status: "err", msg: friendly(err) }); console.warn(err); }
}

let flushTimer: ReturnType<typeof setTimeout> | null = null, flushing = false;
function queueFlush() { if (!snap.user) return; if (flushTimer) clearTimeout(flushTimer); flushTimer = setTimeout(flushLog, 2500); }
async function flushLog(): Promise<void> {
  if (!snap.user || flushing) return;
  const pend = pending();
  if (!pend.length) return;
  flushing = true;
  if (flushTimer) clearTimeout(flushTimer);
  try {
    const batch = pend.slice(0, 200);
    await rpc("kid_log", { p_token: getToken(), p_events: batch.map(wire) });
    dropUploaded(batch);
    if (pend.length > batch.length) setTimeout(flushLog, 300);
  } catch (err) { console.warn("log flush failed", err); }
  finally { flushing = false; }
}

export type CloudEvent = { ts: string; game: string; world: string | null; question: string | null; chosen: string | null; correct: string | null; ok: boolean | null; extra: Obj };
export async function cloudEvents(limit = 2000): Promise<CloudEvent[] | null> {
  if (!snap.user) return null;
  try { return await rpc<CloudEvent[]>("kid_events_list", { p_token: getToken(), p_limit: limit }); }
  catch (e) { console.warn(e); return null; }
}
export const pendingCount = () => pending().length;

/* ---------- 註冊、登入、登出 ---------- */
async function afterAuth(res: CloudUser & { token: string }) {
  try { localStorage.removeItem(LOGOUT_KEY); } catch {}
  setToken(res.token);
  set({ user: { id: res.id, nickname: res.nickname, guest: !!res.guest } });
  if (!getState().name) replaceState({ ...getState(), name: res.nickname });
  await cloudPull();
  toast(`嗨，${res.nickname}，進度已連上雲端`, "info");
}
async function cloudGuest() {
  if (snap.user) return;
  try {
    const res = await rpc<CloudUser & { token: string }>("kid_guest", {});
    setToken(res.token);
    set({ user: { id: res.id, nickname: res.nickname, guest: true } });
    try { localStorage.removeItem(LOGOUT_KEY); } catch {}
    await cloudPull();
  } catch (err) { if ((err as Error).message !== "NO_DB") console.warn("guest create failed", err); set({ status: "off" }); }
}
export async function cloudClaim(nick: string, pw: string) {
  const e = validNick(nick); if (e) throw new Error(e);
  if (pw.length < 6) throw new Error("密碼至少 6 個字");
  let res: CloudUser;
  try { res = await rpc<CloudUser>("kid_claim", { p_token: getToken(), p_nick: nick.trim(), p_pw: pw }); } catch (err) { throw new Error(friendly(err)); }
  set({ user: { id: res.id, nickname: res.nickname, guest: false } });
  const S = getState();
  if (!S.name || /^訪客-/.test(S.name)) replaceState({ ...S, name: res.nickname });
  await pushNow();
  set({ status: "ok", msg: "帳號已建立" });
}
export async function cloudSignUp(nick: string, pw: string) {
  const e = validNick(nick); if (e) throw new Error(e);
  if (pw.length < 6) throw new Error("密碼至少 6 個字");
  let res: CloudUser & { token: string };
  try { res = await rpc("kid_signup", { p_nick: nick.trim(), p_pw: pw }); } catch (err) { throw new Error(friendly(err)); }
  await afterAuth(res);
}
export async function cloudSignIn(nick: string, pw: string) {
  const e = validNick(nick); if (e) throw new Error(e);
  let res: CloudUser & { token: string };
  try { res = await rpc("kid_login", { p_nick: nick.trim(), p_pw: pw }); } catch (err) { throw new Error(friendly(err)); }
  await afterAuth(res);
}
export async function cloudSignOut(clearLocal: boolean) {
  if (snap.user) {
    if (pushTimer) clearTimeout(pushTimer);
    await pushNow(); await flushLog();
    try { await rpc("kid_logout", { p_token: getToken() }); } catch {}
  }
  setToken("");
  try { localStorage.setItem(LOGOUT_KEY, "1"); } catch {}
  set({ user: null, status: "off", msg: "" });
  if (clearLocal) {
    try { localStorage.removeItem(KEY); localStorage.removeItem(LOGKEY); } catch {}
    replaceState(normalize({}));
  }
  toast("已登出", "info");
}
/* 重新開始：清掉本機進度；登入中的話雲端也一起覆蓋成空白（舊版行為） */
export async function resetProgress() {
  try { localStorage.removeItem(KEY); } catch {}
  replaceState(normalize({}));
  if (snap.user) await pushNow();
}

/* ---------- 啟動：只跑一次（在主畫面外框掛上） ---------- */
let started = false;
export function startCloud() {
  if (started || typeof window === "undefined") return;
  started = true;
  setHooks({ onSave: cloudPush, onLog: queueFlush });
  const tok = getToken();
  if (tok) {
    set({ status: "syncing", msg: "正在恢復登入…" });
    rpc<CloudUser>("kid_load", { p_token: tok })
      .then((res) => { set({ user: { id: res.id, nickname: res.nickname, guest: !!res.guest } }); return cloudPull(); })
      .catch((err) => {
        if (String(err.message).includes("BAD_TOKEN")) { setToken(""); set({ user: null, status: "off" }); void cloudGuest(); }
        else set({ user: null, status: "off" });
      });
  } else {
    let lo = false;
    try { lo = !!localStorage.getItem(LOGOUT_KEY); } catch {}
    if (!lo) void cloudGuest();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && snap.user && snap.status !== "syncing") void cloudPull();
  });
  /* 關掉分頁時：還沒上傳的進度與紀錄用 sendBeacon 送出 */
  window.addEventListener("pagehide", () => {
    if (!snap.user || !navigator.sendBeacon) return;
    if (pushTimer) {
      clearTimeout(pushTimer);
      navigator.sendBeacon(API + "kid_save", new Blob([JSON.stringify({ p_token: getToken(), p_data: getState() })], { type: "application/json" }));
    }
    const pend = pending().slice(0, 200);
    if (pend.length) {
      const ok = navigator.sendBeacon(API + "kid_log", new Blob([JSON.stringify({ p_token: getToken(), p_events: pend.map(wire) })], { type: "application/json" }));
      if (ok) dropUploaded(pend);
    }
  });
}

export type { GameState };
