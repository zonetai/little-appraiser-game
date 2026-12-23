/* 估小泰的 PNG（表情、貼圖）：配 public/assets/sized/ 的預先縮圖（scripts/size-assets.mjs，用 Lanczos 縮），
   瀏覽器依「顯示大小 × 螢幕倍率」挑最接近的一張，不用把大圖硬縮小（線稿在 Windows 125%／150% 縮放下才不會糊）。
   w：顯示寬度（px）；h：顯示高度（px，寬度跟著比例）；sizes：寬度會變的時候直接給 CSS 長度，例如 "clamp(100px,32vw,150px)"。 */
import SIZED from "@/lib/ui/sized.json";

const TABLE = SIZED as unknown as Record<string, [number, number, number[]]>;

export function picProps(src: string, o: { w?: number; h?: number; sizes?: string }) {
  const name = src.replace(/^\/assets\//, "").replace(/\.png$/, "");
  const row = TABLE[name];
  if (!row) return { src };
  const [W, H, ws] = row;
  const srcSet = [...ws.map((w) => `/assets/sized/${name}-${w}.png ${w}w`), `${src} ${W}w`].join(", ");
  const cssW = o.w ?? (o.h ? Math.round((o.h * W) / H) : undefined);
  return { src, srcSet, sizes: o.sizes ?? (cssW ? `${cssW}px` : undefined) };
}

type ImgProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes"> & { src: string; w?: number; h?: number; sizes?: string; ref?: React.Ref<HTMLImageElement> };

export function Pic({ src, w, h, sizes, alt = "", ...rest }: ImgProps) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...picProps(src, { w, h, sizes })} alt={alt} decoding="async" {...rest} />;
}
