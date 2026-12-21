"use client";
/* 舊版是單頁、用 #quiz 這種網址切頁；打開舊連結時轉到新版對應的頁面 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LEGACY_HASH } from "@/lib/game/util";

export function LegacyHash() {
  const router = useRouter();
  useEffect(() => {
    const k = location.hash.replace(/^#\/?/, "").split(/[?&/]/)[0];
    const to = LEGACY_HASH[k];
    if (to && to !== "/") router.replace(to);
    else if (k && to === "/") history.replaceState(null, "", location.pathname + location.search);
  }, [router]);
  return null;
}
