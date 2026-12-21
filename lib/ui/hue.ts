/* 代表色：每個遊戲、每個知識主題一個顏色，讓孩子用顏色認得它。
   Tailwind 要看到完整的 class 名稱才會產生，所以這裡把每個顏色會用到的 class 都寫出來。 */
export type Hue = "teal" | "sun" | "coral" | "sky" | "leaf" | "grape";

export const HUE: Record<Hue, { soft: string; ink: string; solid: string; edge: string; ring: string }> = {
  teal: { soft: "bg-teal-50", ink: "text-teal-700", solid: "bg-teal text-white", edge: "var(--color-teal-700)", ring: "border-teal" },
  sun: { soft: "bg-sun-50", ink: "text-sun-700", solid: "bg-sun text-white", edge: "var(--color-sun-700)", ring: "border-sun" },
  coral: { soft: "bg-coral-50", ink: "text-coral-700", solid: "bg-coral text-white", edge: "var(--color-coral-700)", ring: "border-coral" },
  sky: { soft: "bg-sky-50", ink: "text-sky-700", solid: "bg-sky text-white", edge: "var(--color-sky-700)", ring: "border-sky" },
  leaf: { soft: "bg-leaf-50", ink: "text-leaf-700", solid: "bg-leaf text-white", edge: "var(--color-leaf-700)", ring: "border-leaf" },
  grape: { soft: "bg-grape-50", ink: "text-grape-700", solid: "bg-grape text-white", edge: "var(--color-grape-700)", ring: "border-grape" },
};

const ORDER: Hue[] = ["sun", "teal", "sky", "grape", "coral", "leaf"];
/* 知識主題 w1、w2… 依序輪流配色 */
export function worldHue(id: string): Hue {
  const n = parseInt(id.replace(/\D/g, ""), 10) || 1;
  return ORDER[(n - 1) % ORDER.length];
}
