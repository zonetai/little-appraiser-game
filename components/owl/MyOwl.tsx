"use client";
/* 我選的小泰（原圖或換色版 PNG）：頂部頭像、首頁打招呼、小鎮地圖都用這個。 */
import { useGame, useHydrated } from "@/lib/game/store";
import { DEFAULT_MY_OWL, bgOf, myOwlOf, smallSrcOf, srcOf, type MyOwl } from "@/lib/owl/mine";
import { Pic } from "@/components/Pic";

/* 還沒讀到存檔時先用預設，免得先閃一下別隻 */
export function useMyOwl(): MyOwl {
  const S = useGame();
  const ready = useHydrated();
  return ready ? myOwlOf(S) : DEFAULT_MY_OWL;
}

/* 整隻小泰。w／h 是顯示大小（px），給 srcSet 挑縮圖用。
   full：選了貼圖也照樣顯示完整貼圖（只有「我的」頁用）；其他地方用 smallSrcOf */
export function MyOwlPic({ w, h, sizes, className = "", alt = "", m, full = false }: { w?: number; h?: number; sizes?: string; className?: string; alt?: string; m?: MyOwl; full?: boolean }) {
  const mine = useMyOwl();
  const o = m ?? mine;
  return <Pic src={full ? srcOf(o) : smallSrcOf(o)} w={w} h={h} sizes={sizes} alt={alt} className={className} />;
}

/* 圓形頭像：外框底色可以換（只換外面），裡面是原圖放大一點、對齊上緣，看得到臉 */
export function MyAvatar({ size, className = "", m }: { size: number; className?: string; m?: MyOwl }) {
  const mine = useMyOwl();
  const o = m ?? mine;
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full border-[3px] border-ink ${className}`} style={{ width: size, height: size, background: bgOf(o.bg) }}>
      <Pic src={smallSrcOf(o)} w={Math.round(size * 1.3)} alt="" className="absolute left-1/2 top-[6%] max-w-none -translate-x-1/2" style={{ width: "130%" }} />
    </span>
  );
}
