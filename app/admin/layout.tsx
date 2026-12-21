import type { Metadata } from "next";

export const metadata: Metadata = { title: "管理後台", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-[#f7f3ea]">{children}</div>;
}
