"use client";
/* 內容裡的 emoji（知識卡、徽章、任務、等級…的 ico 欄位）換成同一套圓角線條圖示（Phosphor）。
   內容檔不用改：顯示時用 emoji 查這張表；查不到就用通用圖示，國旗改成國家代碼小標籤。 */
import type { Icon as PhIcon, IconWeight } from "@phosphor-icons/react";
import { HUE, type Hue } from "./hue";
import {
  Archive, ArrowsClockwise, Baby, Backpack, Bank, Barricade, BatteryCharging, Biohazard, Bird, BookOpen, Books, Brain,
  Buildings, Calculator, CalendarBlank, Camera, Car, ChalkboardTeacher, ChartBar, ChatCircle, ChatsCircle, City,
  ClipboardText, CloudRain, Coins, Columns, Compass, Couch, Crane, Crown, Cube, Detective, Divide, Door, Egg, EggCrack,
  Elevator, Eye, Factory, Feather, Files, FireExtinguisher, Fire, FolderOpen, Folders, Gavel, Globe,
  GlobeHemisphereEast, GlobeHemisphereWest, GraduationCap, Grains, Handshake, Hospital, House, HouseLine, HouseSimple,
  Hourglass, Island, Key, Ladder, Lightning, LockKey, LockOpen, MagnifyingGlass, MapPin, MapTrifold, Medal,
  MedalMilitary, Megaphone, Microphone, Microscope, Money, Moon, Mountains, Newspaper, NotePencil, Package, Path,
  PenNib, PencilRuler, Phone, Planet, Plant, PlusCircle, PuzzlePiece, Pulse, Receipt, RoadHorizon, Ruler, Scales,
  Scroll, Shield, ShoppingBagOpen, Snowflake, Sneaker, SpeakerHigh, Sparkle, Star, Storefront, SunHorizon, Subway,
  Tag, Target, Timer, Trash, Tree, TrendDown, TrendUp, Trophy, Wall, Warning, Waves, Wind, X,
} from "@phosphor-icons/react";

const MAP: Record<string, PhIcon> = {
  "🏠": House, "🧱": Wall, "📜": Scroll, "🏢": Buildings, "📏": Ruler, "🛗": Elevator, "🚪": Door, "🗺️": MapTrifold,
  "🪨": Cube, "🏷️": Tag, "📍": MapPin, "⚖️": Scales, "👟": Sneaker, "🌇": SunHorizon, "🚇": Subway, "🏭": Factory,
  "🧭": Compass, "🏫": ChalkboardTeacher, "📅": CalendarBlank, "🛣️": RoadHorizon, "🕵️": Detective, "🏦": Bank,
  "🎯": Target, "🔁": ArrowsClockwise, "➕": PlusCircle, "🧮": Calculator, "🐔": Egg, "📊": ChartBar, "📸": Camera,
  "🧰": Package, "🌐": Globe, "📖": BookOpen, "🤝": Handshake, "🗂️": Folders, "🧊": Snowflake, "🚧": Barricade,
  "🏗️": Crane, "⚠️": Warning, "🏚️": HouseLine, "🏘️": HouseSimple, "🔑": Key, "🧾": Receipt, "🌱": Plant,
  "🏡": HouseSimple, "💵": Money, "💬": ChatCircle, "📝": NotePencil, "📈": TrendUp, "🔐": LockKey, "⏳": Hourglass,
  "🌾": Grains, "⛰️": Mountains, "🌊": Waves, "🫨": Pulse, "🏖️": Island, "🌳": Tree, "🔋": BatteryCharging,
  "👶": Baby, "🏪": Storefront, "🏬": ShoppingBagOpen, "🗑️": Trash, "🐣": EggCrack, "🔍": MagnifyingGlass,
  "📐": PencilRuler, "🎓": GraduationCap, "🏆": Trophy, "👑": Crown, "📚": Books, "🎒": Backpack, "🧠": Brain,
  "⚡": Lightning, "💰": Coins, "🦅": Eye, "⏱️": Timer, "🧩": PuzzlePiece, "🏙️": City, "📋": ClipboardText,
  "🏛️": Columns, "📰": Newspaper, "📂": FolderOpen, "📑": Files, "🎤": Microphone, "🗣️": Megaphone,
  "🔬": Microscope, "🐉": Fire, "🥇": Medal, "🌟": Star, "✍️": PenNib, "🏥": Hospital, "🔓": LockOpen,
  "🏅": MedalMilitary, "🌆": Moon, "🚗": Car, "🪜": Ladder, "🛋️": Couch, "🌬️": Wind, "🔊": SpeakerHigh,
  "📉": TrendDown, "📦": Package, "🧯": FireExtinguisher, "🛤️": Path, "🛡️": Shield, "🌧️": CloudRain,
  "☣️": Biohazard, "🛰️": Planet, "📞": Phone, "🗃️": Archive, "➗": Divide, "✖️": X, "🌏": GlobeHemisphereEast,
  "🌍": GlobeHemisphereWest, "🥚": Egg, "🐥": Bird, "🦉": Feather, "💡": Sparkle, "🔒": LockKey, "⚔️": Gavel,
};

/* 國旗 emoji → 國家代碼（🇹🇼 → TW） */
function flagCode(e: string) {
  const cps = [...e].map((c) => c.codePointAt(0) ?? 0).filter((c) => c >= 0x1f1e6 && c <= 0x1f1ff);
  return cps.length === 2 ? String.fromCharCode(...cps.map((c) => c - 0x1f1e6 + 65)) : null;
}
const norm = (e: string) => e.replace(/\uFE0F/g, "");
const NORM_MAP = new Map(Object.entries(MAP).map(([k, v]) => [norm(k), v]));

export function iconFor(emoji: string | undefined): PhIcon {
  if (!emoji) return Sparkle;
  return NORM_MAP.get(norm(emoji)) ?? Sparkle;
}

/* 內容圖示：圓角方塊底色＋線條圖示。size 是方塊邊長（px），hue 是代表色（預設主色） */
export function ContentIcon({ emoji, size = 44, hue = "teal", weight = "duotone", className = "" }:
  { emoji?: string; size?: number; hue?: Hue; weight?: IconWeight; className?: string }) {
  const code = emoji ? flagCode(emoji) : null;
  const h = HUE[hue];
  const style = { width: size, height: size };
  if (code) {
    return (
      <span className={`inline-grid shrink-0 place-items-center rounded-[32%] ${h.soft} ${h.ink} num text-[0.8em] font-semibold tracking-wide ${className}`} style={style} aria-hidden>
        {code}
      </span>
    );
  }
  const I = iconFor(emoji);
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-[32%] ${h.soft} ${h.ink} ${className}`} style={style} aria-hidden>
      <I size={Math.round(size * 0.58)} weight={weight} />
    </span>
  );
}
