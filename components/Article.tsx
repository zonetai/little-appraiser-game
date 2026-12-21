/* 說明文章用的版面（給老師與家長、關於本站）：白色圓角區塊＋清楚的標題，長文好讀。 */
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { HUE, type Hue } from "@/lib/ui/hue";
import { Pic } from "@/components/Pic";

export function ArticleHead({ title, lead, face }: { title: string; lead: React.ReactNode; face: string }) {
  return (
    <header className="rise flex items-end gap-3 px-1">
      <Pic w={80} src={`/assets/gxt-${face}.png`} alt="" className="bob size-20 shrink-0 object-contain" />
      <div className="pb-1">
        <h1 className="font-display text-[28px] leading-tight sm:text-[32px]">{title}</h1>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{lead}</p>
      </div>
    </header>
  );
}

export function Block({ id, title, Icon: I, hue = "teal", children }: { id?: string; title: string; Icon: Icon; hue?: Hue; children: React.ReactNode }) {
  const h = HUE[hue];
  return (
    <section id={id} className="scroll-mt-20 rounded-[26px] bg-white p-5 shadow-card sm:p-6" aria-labelledby={id ? `${id}-h` : undefined}>
      <h2 id={id ? `${id}-h` : undefined} className="flex items-center gap-2.5 font-display text-[21px]">
        <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${h.soft} ${h.ink}`}><I size={22} weight="fill" /></span>
        {title}
      </h2>
      <div className="prose-kid mt-3">{children}</div>
    </section>
  );
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  if (href.startsWith("http")) return <a href={href} target="_blank" rel="noopener noreferrer" className="relative after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] font-semibold text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand">{children}</a>;
  return <Link href={href} className="relative after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] font-semibold text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand">{children}</Link>;
}
