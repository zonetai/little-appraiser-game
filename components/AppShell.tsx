"use client";
/* 外框：上方列（估小泰、等級、音效）＋手機底部分頁列。遊戲進行中（/play/*）收起底部列，留出答題空間。 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Books, GameController, House, Medal, SpeakerHigh, SpeakerSlash, UserCircle } from "@phosphor-icons/react";
import { useEffect } from "react";
import { levelOf, levelProgress, toggleSound, toggleZhuyin, useGame, useHydrated } from "@/lib/game/store";
import { startCloud } from "@/lib/game/cloud";
import { SketchDefs } from "@/components/art/SketchDefs";
import { iconFor } from "@/lib/ui/icons";
import { MyAvatar } from "@/components/owl/MyOwl";

const NAV = [
  { href: "/", label: "首頁", Icon: House },
  { href: "/learn", label: "知識庫", Icon: Books },
  { href: "/play", label: "遊樂場", Icon: GameController },
  { href: "/badges", label: "貼紙簿", Icon: Medal },
  { href: "/me", label: "我的", Icon: UserCircle },
];
const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  /* 遊戲進行中才收起底部分頁列；工作室、練功房是選單，照一般頁面 */
  const inGame = path.startsWith("/play/") && !["/play/studio", "/play/gym"].includes(path);
  const S = useGame();
  useEffect(() => { startCloud(); }, []);
  useEffect(() => { document.documentElement.dataset.zhuyin = S.zhuyin === false ? "off" : "on"; }, [S.zhuyin]);
  return (
    <div className="min-h-dvh">
      <SketchDefs />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">跳到主要內容</a>
      <header className="sticky top-0 z-30 border-b-[3px] border-ink bg-white print:hidden">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-3 sm:px-4">
          {inGame ? (
            <button onClick={() => (history.length > 1 ? router.back() : router.push("/play"))} className="pillow grid size-11 place-items-center rounded-2xl text-ink-2" aria-label="回上一頁">
              <ArrowLeft size={22} weight="bold" />
            </button>
          ) : null}
          <Link href="/" className="flex items-center gap-2 rounded-xl pr-1" aria-label="小小估價師大冒險首頁">
            <MyAvatar size={40} />
            <span className={`whitespace-nowrap font-display text-[19px] max-[429px]:hidden md:hidden lg:inline ${inGame ? "hidden sm:inline" : ""}`}>小小估價師</span>
          </Link>
          {/* 遊戲中多了「回上一頁」，主選單到 lg 才出現，不然 768px 左右（加上捲軸）會擠出畫面 */}
          <nav className={`ml-2 hidden items-center gap-1 lg:ml-4 ${inGame ? "lg:flex" : "md:flex"}`} aria-label="主選單">
            {NAV.map(({ href, label, Icon }) => {
              const on = isActive(path, href);
              return (
                <Link key={href} href={href} aria-current={on ? "page" : undefined}
                  className={`tap flex items-center gap-1 whitespace-nowrap rounded-2xl px-2 py-2 text-[16px] lg:gap-1.5 lg:px-3.5 ${on ? "bg-brand font-display text-white shadow-[0_0_0_3px_#1b1b1b,0_4px_0_3px_#1b1b1b]" : "text-ink-2 hover:bg-gold-50 hover:text-ink"}`}>
                  <Icon size={18} weight={on ? "fill" : "regular"} />{label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LevelChip />
            <ZhuyinButton />
            <SoundButton />
          </div>
        </div>
      </header>

      <main id="main" className={`mx-auto max-w-5xl overflow-x-clip px-4 sm:px-5 ${inGame ? "pt-7 pb-10 sm:pt-9" : "pt-3 pb-32 md:pb-14"}`}>{children}</main>

      {!inGame && (
        <nav className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 rounded-[22px] bg-white shadow-card print:hidden md:hidden" aria-label="主選單">
          <ul className="mx-auto grid max-w-md grid-cols-5">
            {NAV.map(({ href, label, Icon }) => {
              const on = isActive(path, href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={on ? "page" : undefined}
                    className={`tap flex h-[68px] flex-col items-center justify-center gap-0.5 font-display text-[13px] ${on ? "text-brand-700" : "text-ink-2"}`}>
                    <span className={`grid h-9 w-14 place-items-center rounded-full transition-all duration-300 ${on ? "border-[2.5px] border-ink bg-brand text-white shadow-[0_3px_0_#1b1b1b]" : ""}`}>
                      <Icon size={24} weight={on ? "fill" : "duotone"} />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

function LevelChip() {
  const S = useGame();
  const ready = useHydrated();
  if (!ready) return <div className="h-11 w-32 animate-pulse rounded-2xl bg-white/70" aria-hidden />;
  const L = levelOf(S.xp);
  const I = iconFor(L.lv.ico);
  const pct = Math.round(levelProgress(S.xp) * 100);
  return (
    <Link href="/me" className="pillow flex items-center gap-2 rounded-2xl py-1 pl-1 pr-3" aria-label={`${L.lv.name}，${S.xp} XP`}>
      <span className="grid size-9 place-items-center rounded-xl border-2 border-ink bg-gold text-ink"><I size={22} weight="fill" /></span>
      <span className="leading-tight">
        <span className="block whitespace-nowrap font-display text-[13px] min-[400px]:text-[14px]">{L.lv.name}</span>
        <span className="mt-1 block h-2.5 w-[52px] overflow-hidden rounded-full border-2 border-ink bg-white min-[400px]:w-[68px] md:w-[56px] lg:w-[68px]" aria-hidden>
          <span className="block h-full bg-brand transition-[width] duration-700" style={{ width: `${Math.max(6, pct)}%` }} />
        </span>
      </span>
    </Link>
  );
}

/* 注音開關：放在上方列，隨時可以切換；開著時按鈕是黃底 */
function ZhuyinButton() {
  const S = useGame();
  const ready = useHydrated();
  const on = !ready || S.zhuyin !== false;
  return (
    <button onClick={toggleZhuyin} aria-pressed={on} aria-label={on ? "關閉注音" : "打開注音"} title={on ? "關閉注音" : "打開注音"}
      className={`pillow grid size-11 place-items-center rounded-2xl font-display text-[18px] leading-none ${on ? "!bg-gold text-ink" : "text-ink-2"}`}>
      <span aria-hidden className="relative">ㄅ{!on && <span className="absolute left-1/2 top-1/2 h-[3px] w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-ink" />}</span>
    </button>
  );
}

function SoundButton() {
  const S = useGame();
  const ready = useHydrated();
  const on = !ready || S.sound;
  return (
    <button onClick={toggleSound} className="pillow grid size-11 place-items-center rounded-2xl text-ink-2" aria-label={on ? "關閉音效" : "開啟音效"} aria-pressed={on}>
      {on ? <SpeakerHigh size={22} weight="duotone" /> : <SpeakerSlash size={22} weight="duotone" />}
    </button>
  );
}
