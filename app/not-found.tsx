import Link from "next/link";
import { Pic } from "@/components/Pic";

/* 找不到頁面：估小泰迷路了，給兩條回去的路 */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 py-16 text-center">
      <div className="rise max-w-sm">
        <Pic w={144} src="/assets/gxt-surprised.png" alt="估小泰：驚訝" className="bob mx-auto size-36 object-contain" />
        <p className="num mt-2 text-[15px] font-semibold text-ink-3">404</p>
        <h1 className="mt-1 font-display text-[26px]">咦？這一頁不在地圖上</h1>
        <p className="mt-2 leading-relaxed text-ink-2">網址可能打錯了，或是這一頁已經搬家。估小泰帶你回去。</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/" className="btn-3d inline-flex h-13 items-center justify-center rounded-2xl bg-brand px-7 font-display text-[18px] text-white">回首頁</Link>
          <Link href="/play" className="pillow inline-flex h-13 items-center justify-center rounded-2xl px-7 font-display text-[18px] text-ink-2">去遊樂場</Link>
        </div>
      </div>
    </main>
  );
}
