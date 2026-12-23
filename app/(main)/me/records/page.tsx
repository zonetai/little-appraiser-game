"use client";
/* 我的答題紀錄（照舊版 renderRecords）：各遊戲、各主題正確率、錯題、最近紀錄、匯出 CSV。
   登入時讀雲端紀錄＋這台還沒上傳的；沒登入只看這台裝置。 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowClockwise, ArrowLeft, CheckCircle, Cloud, DeviceMobile, DownloadSimple, Star, XCircle } from "@phosphor-icons/react";
import { WORLDS, plain } from "@/lib/content";
import { SCORED, getState, readLog, useHydrated } from "@/lib/game/store";
import { cloudEvents, useCloud } from "@/lib/game/cloud";
import { gameName } from "@/lib/game/names";
import { HUE, worldHue } from "@/lib/ui/hue";
import { stkSrc } from "@/lib/ui/mascot";
import { Pic } from "@/components/Pic";

type Ev = { time: number; game: string; world?: string | null; question?: string | null; chosen?: string | null; correct?: string | null; ok?: boolean | null; extra?: Record<string, unknown> };
const WRONG_GAMES = ["quiz", "tf", "mission", "comp", "price"];
const p2 = (n: number) => String(n).padStart(2, "0");
const fmt = (t: number) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const worldName = (id?: string | null) => (id ? plain(WORLDS.find((w) => w.id === id)?.name ?? id) : "");

export default function Records() {
  const { user, status } = useCloud();
  const [data, setData] = useState<{ all: Ev[]; cloud: boolean; pending: number } | null>(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setData(null);
    const local = readLog().filter((e) => e.p);
    const cloud = user ? (await cloudEvents(2000)) ?? [] : [];
    const all: Ev[] = [
      ...cloud.map((e) => ({ ...e, time: Date.parse(e.ts) || 0 })),
      ...local.map((e) => ({ ...e, time: e.t || 0 })),
    ].sort((a, b) => b.time - a.time);
    setData({ all, cloud: cloud.length > 0, pending: local.length });
  }, [user]);
  /* 恢復登入（同步中）時先等一下，避免先顯示「只在這台裝置」；換帳號時重新讀 */
  const settled = status !== "syncing";
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    const who = user?.id ?? "local";
    if (settled && loadedFor.current !== who) { loadedFor.current = who; void load(); }
  }, [settled, user?.id, load]);

  const v = useMemo(() => {
    if (!data) return null;
    const { all } = data;
    const scored = all.filter((e) => SCORED.includes(e.game));
    const rate = (l: Ev[]) => { const c = l.filter((e) => e.ok === true).length; return { n: l.length, c, pct: l.length ? Math.round((c / l.length) * 100) : 0 }; };
    return {
      games: [...new Set(all.map((e) => e.game))],
      byGame: SCORED.map((g) => ({ g, ...rate(scored.filter((e) => e.game === g)) })).filter((x) => x.n),
      byWorld: WORLDS.map((w) => ({ w, ...rate(scored.filter((e) => e.world === w.id)) })).filter((x) => x.n),
      wrongs: all.filter((e) => e.ok === false && WRONG_GAMES.includes(e.game) && (filter === "all" || e.game === filter)),
      timeline: all.filter((e) => filter === "all" || e.game === filter).slice(0, 80),
      days: new Set(all.map((e) => new Date(e.time).toDateString())).size,
    };
  }, [data, filter]);

  const hydrated = useHydrated(); // 伺服器端沒有存檔，第一次畫面先用「這台裝置」，跟伺服器一致
  const nick = user && !user.guest ? user.nickname : (hydrated && getState().name) || "這台裝置";

  const exportCSV = () => {
    if (!data) return;
    const rows = [["時間", "遊戲", "主題", "題目", "作答", "正解", "結果", "其他"]];
    data.all.forEach((e) => rows.push([new Date(e.time).toLocaleString("zh-TW"), gameName(e.game), worldName(e.world), e.question || "", e.chosen || "", e.correct || "", e.ok === true ? "對" : e.ok === false ? "錯" : "", e.extra ? JSON.stringify(e.extra) : ""]));
    const csv = "\uFEFF" + rows.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `答題紀錄_${user && !user.guest ? user.nickname : "本機"}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  return (
    <div>
      <Link href="/me" className="inline-flex items-center gap-1 rounded-xl px-1 py-1 text-[15px] font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={16} weight="bold" />我的</Link>
      <header className="rise mt-1 flex flex-wrap items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-tight">{nick} 的答題紀錄</h1>
          {data && v && data.all.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[14px] text-ink-2">
              <span className="num">共 {data.all.length} 筆 · {v.days} 天</span>
              <span className="flex items-center gap-1">{user ? <><Cloud size={15} weight="fill" className="text-sky" />雲端同步</> : <><DeviceMobile size={15} weight="fill" />只在這台裝置</>}</span>
              {user && data.pending > 0 && <span className="num">· {data.pending} 筆待上傳</span>}
            </p>
          )}
        </div>
        {data && data.all.length > 0 && (
          <div className="flex gap-2">
            <button onClick={() => void load()} className="pillow flex h-11 items-center gap-1 rounded-2xl px-3.5 text-[15px] font-semibold text-ink-2"><ArrowClockwise size={17} weight="bold" />重新整理</button>
            <button onClick={exportCSV} className="btn-3d flex h-11 items-center gap-1 rounded-2xl bg-sky px-3.5 text-[15px] font-semibold text-white" style={{ "--edge": HUE.sky.edge } as React.CSSProperties}><DownloadSimple size={17} weight="bold" />匯出 CSV</button>
          </div>
        )}
      </header>

      {!data || !v ? (
        <div className="mt-6 space-y-3" aria-label="正在整理紀錄">
          {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-[24px] bg-white/70" />)}
        </div>
      ) : !data.all.length ? (
        <div className="rise mx-auto mt-8 max-w-sm text-center">
          <Pic h={144} src={stkSrc("xiankan")} alt="估小泰：現勘中" className="bob mx-auto h-36 w-auto" />
          <p className="mt-3 font-display text-[21px]">還沒有答題紀錄</p>
          <p className="mt-1 leading-relaxed text-ink-2">{user ? "從現在開始，每答一題都會記錄下來。" : "沒登入時紀錄只存在這台裝置；登入後會同步到雲端。"}</p>
          <Link href="/play" className="btn-3d mt-5 inline-flex h-13 items-center rounded-2xl bg-brand px-7 font-display text-[18px] text-white">去遊樂場</Link>
        </div>
      ) : (
        <>
          {v.byGame.length > 0 && <section className="mt-5" aria-labelledby="r-game">
            <h2 id="r-game" className="px-1 font-display text-[20px]">各遊戲正確率</h2>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {v.byGame.map((x) => {
                const tone = x.pct >= 80 ? "text-ok" : x.pct >= 60 ? "text-sun-700" : "text-ng";
                return (
                  <li key={x.g} className="rounded-[22px] bg-white p-3.5 shadow-card">
                    <p className="text-[14px] font-semibold text-ink-2">{gameName(x.g)}</p>
                    <p className={`num mt-1 text-[30px] font-semibold leading-none ${tone}`}>{x.pct}<small className="text-[16px]">%</small></p>
                    <p className="num mt-1 text-[13px] text-ink-3">{x.c} / {x.n} 題</p>
                  </li>
                );
              })}
            </ul>
          </section>}

          {v.byWorld.length > 0 && (
            <section className="mt-6" aria-labelledby="r-world">
              <h2 id="r-world" className="px-1 font-display text-[20px]">各主題正確率</h2>
              <ul className="mt-3 space-y-2.5 rounded-[24px] bg-white p-4 shadow-card">
                {v.byWorld.map((x) => (
                  <li key={x.w.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-[14px]">
                    <span className="truncate font-semibold">{plain(x.w.name)}</span>
                    <span className="h-3 overflow-hidden rounded-full bg-paper"><span className={`block h-full rounded-full ${HUE[worldHue(x.w.id)].solid}`} style={{ width: `${Math.max(3, x.pct)}%` }} /></span>
                    <span className="num w-[5.5rem] text-right text-ink-2">{x.pct}%（{x.c}/{x.n}）</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label="篩選遊戲" className="mt-6">
            <p className="mb-2 px-1 text-[14px] font-semibold text-ink-2">只看：</p>
            <ul className="flex flex-wrap gap-2">
              {["all", ...v.games].map((g) => (
                <li key={g}>
                  <button onClick={() => setFilter(g)} aria-pressed={filter === g}
                    className={`h-10 rounded-full px-3.5 text-[14px] font-semibold ${filter === g ? "bg-ink text-white" : "pillow text-ink-2"}`}>{g === "all" ? "全部" : gameName(g)}</button>
                </li>
              ))}
            </ul>
          </nav>

          <section className="mt-5" aria-labelledby="r-wrong">
            <h2 id="r-wrong" className="flex items-center gap-2 px-1 font-display text-[20px]"><XCircle size={22} weight="fill" className="text-ng" />答錯的題目 <span className="num text-[16px] text-ink-3">{v.wrongs.length}</span></h2>
            {v.wrongs.length ? (
              <ul className="mt-3 space-y-2.5">
                {v.wrongs.slice(0, 120).map((e, i) => (
                  <li key={i} className="rounded-[22px] bg-white p-3.5 shadow-card">
                    <p className="num text-[13px] text-ink-3">{fmt(e.time)} · {gameName(e.game)}{e.world ? " · " + worldName(e.world) : ""}</p>
                    <p className="mt-1 text-[15px] leading-relaxed">{e.question}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[14px]">
                      <span className="rounded-xl bg-ng/10 px-2.5 py-1 text-ng">選了：{e.chosen || "—"}</span>
                      <span className="rounded-xl bg-ok/10 px-2.5 py-1 text-ok">正解：{e.correct || "—"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 rounded-[22px] bg-white px-4 py-3 text-ink-2 shadow-card">這個範圍內沒有答錯的題目。</p>}
          </section>

          <section className="mt-6" aria-labelledby="r-tl">
            <h2 id="r-tl" className="px-1 font-display text-[20px]">最近紀錄</h2>
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[22px] bg-white shadow-card">
              {v.timeline.map((e, i) => {
                const stars = typeof e.extra?.stars === "number" ? (e.extra.stars as number) : null;
                const score = e.extra?.score != null ? `${e.extra.score}/${e.extra.n}` : null;
                return (
                  <li key={i} className="flex items-start gap-2.5 px-3.5 py-2.5 text-[14px]">
                    <span className="mt-0.5 shrink-0">
                      {e.ok === true ? <CheckCircle size={18} weight="fill" className="text-ok" /> : e.ok === false ? <XCircle size={18} weight="fill" className="text-ng" /> : <span className="block size-[18px] rounded-full border-2 border-line-2" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="num mr-2 text-ink-3">{fmt(e.time)}</span>
                      <span className="mr-2 font-semibold">{gameName(e.game)}</span>
                      <span className="text-ink-2">{(e.question || "").slice(0, 60)}{e.chosen ? ` → ${e.chosen}` : ""}</span>
                      {stars != null && <span className="ml-1 inline-flex translate-y-0.5 gap-px" aria-label={`${stars} 顆星`}>{[0, 1, 2].map((k) => <Star key={k} size={13} weight="fill" className={k < stars ? "text-gold" : "text-dim"} />)}</span>}
                      {score && <span className="num ml-1.5 text-ink-2">{score}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          <p className="mt-5 px-1 text-[13px] leading-relaxed text-ink-3">家長或老師：用孩子的暱稱與密碼登入，就能在任何裝置看到這一頁。紀錄從開通這個功能之後開始累積，之前玩過的內容不會回溯。</p>
        </>
      )}
    </div>
  );
}
