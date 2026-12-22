import type { Metadata } from "next";

export const metadata: Metadata = { title: "管理後台", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  /* 後台用報表字體（不用遊戲的圓體字）：Noto Sans TC → 系統字 */
  return <div className="admin min-h-dvh bg-[#f6f7f9] text-[#1f2328]">{children}</div>;
}
