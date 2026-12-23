"use client";
/* 估價小鎮地圖：每棟建築是一個玩法，還沒解鎖的建築畫成灰色上鎖，讓孩子看得到下一個目標。
   建築位置用百分比，地圖跟著寬度等比縮放（設計稿 358×860）。
   2026-12：加上會動的車、路人、貓、鳥、鴨子（Movers），公園、公車站、捷運站、便利商店、路燈、住家（scenery），
   升級才蓋好的空地、節日裝飾；點小東西會跳出一句小知識（不給 XP）。 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LockSimple } from "@phosphor-icons/react";
import { MyOwlPic } from "@/components/owl/MyOwl";
import { CARDS, MISSIONS, type GameState } from "@/lib/content";
import { levelOf } from "@/lib/game/store";
import { sfx } from "@/lib/game/sfx";
import { activeSeason } from "@/lib/town/season";
import { BLD_W, BUILDINGS } from "./buildings";
import { Movers, ROADS } from "./Movers";
import { BusStop, Home, Lamp, Lot, MrtEntrance, Park, Store, Tree, XmasTree } from "./scenery";

/* 小知識的位置都用地圖裡的 px：cx 東西的中線，top／bottom 東西的上緣、下緣 */
type Fact = { id: string; text: string; cx: number; top: number; bottom: number; l: number; r: number };
type Box = { l: number; t: number; w: number; h: number };
/* 點擊範圍至少 32px 見方（WCAG 2.5.8 要 24px，小朋友手指粗，再大一點） */
const MIN_HIT = 32;
type Spot = { id: string; x: number; y: number; w: number; h: number; label: string; fact: string };
/* 節日裝飾的畫法：id 對應 lib/town/season.ts 的 SEASONS，放在廣場左前方 */
const DECOR: Record<string, React.ReactNode> = {
  xmas: <XmasTree x={32} y={552} />,
};

/* 我的小泰平常站在今日委託前面的人行道上（設計稿座標，腳的位置） */
const OWL_HOME = { x: 90, y: 556 };
/* 大約房子高度的 40%（事務所約 112 高） */
const OWL_H = 46, OWL_W = 50;
const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

type B = { k: keyof typeof BUILDINGS; x: number; y: number; name: string; sub: string; href: string; locked?: string; hot?: boolean };

export function TownMap({ s, ready }: { s: GameState; ready: boolean }) {
  const router = useRouter();
  const [owlAt, setOwlAt] = useState(OWL_HOME);
  const [moving, setMoving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [fact, setFact] = useState<Fact | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  /* 量每個可點小東西實際畫出來的範圍（px，相對地圖），當點擊框；
     順便把超出地圖邊的建築名牌往內推。地圖縮放時重量一次。 */
  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const measure = () => {
      const m = map.getBoundingClientRect();
      const out: Record<string, Box> = {};
      map.querySelectorAll<SVGGraphicsElement>("[data-spot]").forEach((g) => {
        const r = g.getBoundingClientRect();
        if (!r.width) return;
        const w = Math.max(r.width, MIN_HIT), h = Math.max(r.height, MIN_HIT);
        out[g.dataset.spot!] = { l: r.left - m.left - (w - r.width) / 2, t: r.top - m.top - (h - r.height) / 2, w, h };
      });
      setBoxes(out);
      map.querySelectorAll<HTMLElement>(".town-plate").forEach((p) => {
        p.style.translate = "";
        const r = p.getBoundingClientRect(), pad = 4;
        const dx = r.left < m.left + pad ? m.left + pad - r.left : r.right > m.right - pad ? m.right - pad - r.right : 0;
        if (dx) p.style.translate = `${dx}px 0`;
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(map);
    return () => ro.disconnect();
  }, [ready, s.xp]);
  const factTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /* 減少動態：車、鳥不出現，路人和動物停在原地 */
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(m.matches);
    on(); m.addEventListener("change", on);
    return () => { m.removeEventListener("change", on); clearTimeout(timer.current); clearTimeout(factTimer.current); };
  }, []);
  /* 點房子：小泰先平移到那棟房子門口，再換頁（減少動態時直接換頁） */
  const go = (e: React.MouseEvent, b: B) => {
    e.preventDefault();
    if (b.locked || moving) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || reducedMotion()) { if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(b.href); else router.push(b.href); return; }
    setOwlAt({ x: b.x + (BLD_W[b.k] + 28) / 2 - 6, y: b.y + BLD_W[b.k] * 0.86 });
    setMoving(true);
    timer.current = setTimeout(() => router.push(b.href), 680);
  };
  const lv = ready ? levelOf(s.xp).idx + 1 : 1;
  const doneMissions = ready ? MISSIONS.filter((m) => !m.tier && s.missions?.[m.id] != null).length : 0;
  const basicMissions = MISSIONS.filter((m) => !m.tier).length;
  const list: B[] = [
    { k: "bank", x: 8, y: 24, name: "出任務", sub: `故事任務 ${doneMissions}/${basicMissions}`, href: "/play/mission" },
    { k: "court", x: 210, y: 40, name: "法院", sub: lv >= 6 ? "進階任務" : "Lv.6 開放", href: "/play/mission", locked: lv >= 6 ? undefined : "Lv.6 開放" },
    { k: "library", x: 14, y: 268, name: "圖書館", sub: `收集卡 ${ready ? s.read.length : 0}/${CARDS.length}`, href: "/learn" },
    { k: "shop", x: 222, y: 268, name: "估價工作室", sub: "一步一步學估價", href: "/play/studio" },
    { k: "office", x: 104, y: 400, name: "今日委託", sub: "估小泰事務所", href: "/play/survey", hot: true },
    { k: "arena", x: 14, y: 640, name: "練功房", sub: "快問快答・真假・連連看", href: "/play/gym" },
    { k: "site", x: 226, y: 620, name: "城市規劃", sub: "蓋一座城市", href: "/play/city" },
  ];
  const ROAD = ROADS;
  const TUFTS = [[40, 150], [140, 120], [320, 300], [30, 420], [250, 470], [130, 520], [320, 640], [40, 700], [220, 800], [130, 840]];
  const FLOWERS: [number, number, string][] = [[60, 205, "#ff7a59"], [300, 215, "#ffc531"], [150, 660, "#fff"], [250, 360, "#ff7a59"]];
  const TREES = [[26, 186, 15], [336, 180, 13], [140, 822, 12], [118, 380, 10]];
  /* 空地：升到那一級就蓋好一棟房子 */
  const LOTS = [
    { x: 8, y: 474, w: 56, lv: 2, wall: "#fff1c2", roof: "#1689c7", roofS: "#0f6fa3" },
    { x: 188, y: 744, w: 42, lv: 3, wall: "#ffe6dd", roof: "#5bb549", roofS: "#3f9433" },
    { x: 72, y: 852, w: 56, lv: 4, wall: "#ffffff", roof: "#7556c8", roofS: "#53389c" },
  ];
  const LAMPS = [[12, 304], [208, 344], [152, 652], [342, 646]];
  const season = ready ? activeSeason() : null;
  /* 點小東西跳出來的小知識（不給 XP） */
  const SPOTS: Spot[] = [
    { id: "mrt", x: 194, y: 186, w: 72, h: 62, label: "捷運站", fact: "離捷運近，房子通常比較貴。" },
    { id: "park", x: 262, y: 404, w: 92, h: 112, label: "公園", fact: "走路就到公園，住起來舒服，附近的房子通常會貴一點。" },
    { id: "cat", x: 306, y: 508, w: 28, h: 22, label: "貓咪", fact: "喵～貓咪很可愛，但估價師只看跟房子有關的事喔。" },
    { id: "bus", x: 292, y: 530, w: 66, h: 40, label: "公車站", fact: "家門口就有公車站，出門很方便，這也是加分的條件。" },
    { id: "store", x: 192, y: 772, w: 72, h: 66, label: "便利商店", fact: "家附近有便利商店、市場，買東西很方便，這叫「生活機能好」。" },
    { id: "pond", x: 262, y: 782, w: 92, h: 62, label: "池塘", fact: "看得到水的房子很受歡迎，但估價師也會查一下：下大雨會不會淹水？" },
    { id: "home", x: 112, y: 150, w: 42, h: 48, label: "住家", fact: "這是透天厝：從一樓到頂樓都是同一家人的。" },
    { id: "home2", x: 6, y: 806, w: 52, h: 46, label: "住家", fact: "房子蓋好到現在過了幾年，叫做「屋齡」。這間是新蓋的喔！" },
    ...LAMPS.map(([x, y], i) => ({ id: `lamp${i}`, x: x - 6, y: y - 36, w: 22, h: 38, label: "路燈", fact: "晚上路燈亮亮的，走路回家比較安心，大家也比較想住。" })),
    ...LOTS.map((l, i) => lv >= l.lv
      ? { id: `lot${i}`, x: l.x - 4, y: l.y - 50, w: l.w + 8, h: 52, label: "新房子", fact: `你升到 Lv.${l.lv}，小鎮蓋好一棟新房子了！小鎮變熱鬧，房子也會更搶手。` }
      : { id: `lot${i}`, x: l.x - 4, y: l.y - 42, w: l.w + 8, h: 44, label: `空地（Lv.${l.lv} 解鎖）`, fact: `升到 Lv.${l.lv}，這塊空地就會蓋新房子！蓋之前要先查清楚這塊地可以蓋什麼。` }),
    ...(season ? [{ id: "season", x: 6, y: 484, w: 50, h: 70, label: season.name, fact: season.fact }] : []),
  ];
  const tap = (sp: Spot) => {
    sfx.click();
    clearTimeout(factTimer.current);
    const b = boxes[sp.id], W = mapRef.current?.clientWidth ?? 358, H = mapRef.current?.clientHeight ?? 860;
    setFact(b ? { id: sp.id, text: sp.fact, cx: b.l + b.w / 2, top: b.t, bottom: b.t + b.h, l: b.l, r: b.l + b.w }
      : { id: sp.id, text: sp.fact, cx: ((sp.x + sp.w / 2) / 358) * W, top: (sp.y / 860) * H, bottom: ((sp.y + sp.h) / 860) * H, l: (sp.x / 358) * W, r: ((sp.x + sp.w) / 358) * W });
    /* 字越多留越久：基本 3 秒，每個字再多 0.12 秒 */
    factTimer.current = setTimeout(() => setFact(null), 3000 + sp.fact.length * 120);
  };
  return (
    <div ref={mapRef} className="relative mx-auto aspect-[358/860] w-full max-w-[440px] overflow-clip lg:max-w-[500px] rounded-[26px] bg-[#a6dc86] shadow-card">
      <svg viewBox="0 0 358 860" className="absolute inset-0 h-full w-full" aria-hidden>
        <g filter="url(#sk-lg)" strokeLinejoin="round" strokeLinecap="round">
          {/* 草地的深淺色塊與小草 */}
          <g fill="#95d175"><ellipse cx="70" cy="160" rx="80" ry="40" /><ellipse cx="300" cy="420" rx="70" ry="45" /><ellipse cx="90" cy="760" rx="90" ry="40" /><ellipse cx="290" cy="740" rx="60" ry="30" /></g>
          <g stroke="#4e9d3c" strokeWidth="2" fill="none">{TUFTS.map(([x, y], i) => <path key={i} d={`M${x} ${y}l2-6 2 6 2-8 2 8`} />)}</g>
          {/* 事務所前的廣場人行道（小泰站的地方），先畫，讓路蓋在它下緣 */}
          <path d="M-4 536h268q14 0 14 12v20H-4z" fill="#efe3c2" stroke="#1b1b1b" strokeWidth="2.4" />
          <path d="M30 538v20M70 538v20M110 538v22M150 538v22M190 538v24M230 538v26" stroke="#d6c69b" strokeWidth="2" />
          {/* 路：粗墨線當外框，再蓋米色路面，中間一條淡淡的虛線 */}
          {ROAD.map((d, i) => <path key={`o${i}`} d={d} fill="none" stroke="#1b1b1b" strokeWidth={i === 2 ? 33 : 39} />)}
          {ROAD.map((d, i) => <path key={`f${i}`} d={d} fill="none" stroke="#f6e7bd" strokeWidth={i === 2 ? 28 : 34} />)}
          {ROAD.slice(0, 2).map((d, i) => <path key={`d${i}`} d={d} fill="none" stroke="#d6bd7f" strokeWidth="2.5" strokeDasharray="10 12" />)}
          {/* 池塘 */}
          <path data-spot="pond" d="M262 812 q44-36 92 -2 q-40 34 -92 2z" fill="#8fd0f0" stroke="#1b1b1b" strokeWidth="2.6" />
          <path d="M286 808q14-8 28 0M300 820q10-5 20 0" stroke="#fff" strokeWidth="2" fill="none" />
          {/* 小花 */}
          {FLOWERS.map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y})`} stroke="#1b1b1b" strokeWidth="1.4" fill={c}>
              <circle cx="-3" cy="0" r="2.6" /><circle cx="3" cy="0" r="2.6" /><circle cx="0" cy="-3" r="2.6" /><circle cx="0" cy="3" r="2.6" /><circle r="1.6" fill="#ffc531" />
            </g>
          ))}
        </g>
        <g fill="rgba(27,27,27,.14)"><ellipse cx="78" cy="118" rx="50" ry="7" /><ellipse cx="280" cy="134" rx="48" ry="7" /><ellipse cx="78" cy="358" rx="42" ry="7" /><ellipse cx="290" cy="354" rx="42" ry="7" /><ellipse cx="180" cy="514" rx="62" ry="8" /><ellipse cx="86" cy="732" rx="50" ry="7" /><ellipse cx="292" cy="706" rx="42" ry="7" /></g>
        <g filter="url(#sk)" stroke="#1b1b1b" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
          {TREES.map(([x, y, r], i) => <Tree key={i} x={x} y={y} r={r} />)}
          {/* data-spot：可以點的小東西。點擊框直接量這些圖形實際畫出來的範圍，框跟圖一定對齊 */}
          <g data-spot="park"><Park /></g>
          <g data-spot="bus"><BusStop /></g>
          <g data-spot="mrt"><MrtEntrance /></g>
          <g data-spot="store"><Store /></g>
          <g data-spot="home"><Home x={114} y={196} w={34} wall="#d9f0fb" roof="#ff7a59" /></g>
          <g data-spot="home2"><Home x={10} y={850} w={44} roof="#ffc531" roofS="#eba613" /></g>
          {LOTS.map((l, i) => <g key={i} data-spot={`lot${i}`}>{lv >= l.lv ? <Home x={l.x + (l.w - Math.min(l.w, 48)) / 2} y={l.y} w={Math.min(l.w, 48)} wall={l.wall} roof={l.roof} roofS={l.roofS} /> : <Lot x={l.x} y={l.y} w={l.w} lv={l.lv} />}</g>)}
          {LAMPS.map(([x, y], i) => <g key={i} data-spot={`lamp${i}`}><Lamp x={x} y={y} /></g>)}
          {season && <g data-spot="season">{DECOR[season.id]}</g>}
        </g>
      </svg>
      <Movers still={still} />
      {list.map((b) => (
        <Link key={b.k} href={b.locked ? "#" : b.href} aria-disabled={!!b.locked} onClick={(e) => go(e, b)}
          aria-label={b.locked ? `${b.name}（${b.locked}）` : `${b.name}：${b.sub}`}
          className="town-bld absolute z-[6] flex flex-col items-center" style={{ left: `${(b.x / 358) * 100}%`, top: `${(b.y / 860) * 100}%`, width: `${((BLD_W[b.k] + 28) / 358) * 100}%` }}>
          <span className={`block ${b.locked ? "opacity-70 grayscale" : ""}`} style={{ width: `${(BLD_W[b.k] / (BLD_W[b.k] + 28)) * 100}%` }}>{BUILDINGS[b.k]}</span>
          {b.locked && <span className="absolute right-[6%] top-0 grid size-8 place-items-center rounded-full border-[3px] border-ink bg-gold"><LockSimple size={15} weight="bold" /></span>}
          <span className={`town-plate -mt-0.5 whitespace-nowrap rounded-xl border-[2.5px] border-ink px-2.5 pb-1 pt-0.5 text-center leading-tight shadow-[0_3px_0_#1b1b1b] ${b.hot ? "bg-gold" : "bg-white"}`}>
            <span className="block font-display text-[15px]">{b.name}</span>
            <span className="block text-[12px] text-ink-2">{b.sub}</span>
          </span>
        </Link>
      ))}
      {SPOTS.map((sp) => {
        const b = boxes[sp.id];
        return (
          <button key={sp.id} type="button" data-spot-btn={sp.id} onClick={() => tap(sp)} aria-label={`${sp.label}：點一下看小知識`}
            className={`town-spot absolute z-[5] rounded-xl ${fact?.id === sp.id ? "on" : ""}`}
            style={b ? { left: b.l, top: b.t, width: b.w, height: b.h } : { left: `${(sp.x / 358) * 100}%`, top: `${(sp.y / 860) * 100}%`, width: `${(sp.w / 358) * 100}%`, height: `${(sp.h / 860) * 100}%` }} />
        );
      })}
      <div className={`owl-walker ${moving ? "moving" : ""}`} aria-hidden
        style={{ left: `${((owlAt.x - OWL_W / 2) / 358) * 100}%`, top: `${((owlAt.y - OWL_H) / 860) * 100}%`, width: `${(OWL_W / 358) * 100}%`, height: `${(OWL_H / 860) * 100}%` }}>
        <span className="owl-shadow" />
        <div className="owl-body h-full"><MyOwlPic sizes="(min-width: 1024px) 70px, 14vw" className="block h-full w-full object-contain object-bottom" /></div>
      </div>
      <p aria-live="polite" className="sr-only">{fact?.text ?? ""}</p>
      {fact && <FactBubble key={fact.id + fact.text} f={fact} onClose={() => setFact(null)} />}
    </div>
  );
}

/* 小知識的對話框：先放在被點的東西正上方，量好實際大小後再推回地圖裡面，
   左右不超出地圖邊；上面放不下就改放到那個東西下面，所以不會被地圖邊緣切掉。
   點對話框可以提早關掉。 */
function FactBubble({ f, onClose }: { f: Fact; onClose: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current, box = el?.parentElement;
      if (!el || !box) return;
      const W = box.clientWidth, H = box.clientHeight, w = el.offsetWidth, h = el.offsetHeight, pad = 8, gap = 6;
      const clampX = (x: number) => Math.min(Math.max(x, pad), W - w - pad);
      const clampY = (y: number) => Math.min(Math.max(y, pad), H - h - pad);
      const m = box.getBoundingClientRect();
      const plates = [...box.querySelectorAll(".town-plate")].map((p) => {
        const r = p.getBoundingClientRect();
        return { l: r.left - m.left, t: r.top - m.top, r: r.right - m.left, b: r.bottom - m.top };
      });
      const overlap = (x: number, y: number, q: { l: number; t: number; r: number; b: number }) =>
        Math.max(0, Math.min(x + w, q.r) - Math.max(x, q.l)) * Math.max(0, Math.min(y + h, q.b) - Math.max(y, q.t));
      /* 候選位置：東西正上方／正下方，或剛好躲開某個名牌的上下；左右也試靠左、靠右。
         蓋到建築名牌扣最多分，蓋到被點的東西扣一點，離東西越遠扣一點，挑分數最好的 */
      const item = { l: f.l, t: f.top, r: f.r, b: f.bottom };
      const x0 = clampX(f.cx - w / 2), y0 = clampY(f.top - gap - h);
      const ys = [f.top - gap - h, f.bottom + gap, (f.top + f.bottom - h) / 2, ...plates.flatMap((p) => [p.t - gap - h, p.b + gap])].map(clampY);
      const xs = [x0, clampX(f.cx - w + 24), clampX(f.cx - 24), clampX(f.l - gap - w), clampX(f.r + gap)];
      let best = { x: x0, y: y0, c: Infinity };
      for (const y of ys) for (const x of xs) {
        /* 離東西多遠：泡泡邊緣到東西的距離（碰到或蓋在上面就是 0） */
        const dist = Math.max(0, y - f.bottom, f.top - (y + h)) + Math.max(0, x - f.r, f.l - (x + w));
        const c = plates.reduce((t, p) => t + overlap(x, y, p), 0) * 50 + overlap(x, y, item) * 50 + dist * 8 + Math.abs(y - y0) * 0.2;
        if (c < best.c) best = { x, y, c };
      }
      setPos({ left: best.x, top: best.y });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [f]);
  return (
    <button ref={ref} type="button" onClick={onClose} aria-hidden tabIndex={-1}
      className="town-fact absolute z-20 w-max max-w-[min(78%,300px)] rounded-2xl [text-wrap:pretty] border-[3px] border-ink bg-white px-3 py-2 text-left text-[14px] leading-snug shadow-[3px_4px_0_#1b1b1b]"
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}>
      {f.text}
    </button>
  );
}
