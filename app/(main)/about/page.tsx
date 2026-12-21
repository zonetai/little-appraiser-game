/* 關於本站（舊版 #about）：原創聲明、製作方式、吉祥物、資料來源、授權、隱私、版本紀錄。 */
import type { Metadata } from "next";
import { BookOpen, ClockCounterClockwise, Copyright, Feather, Hammer, ShieldCheck, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { A, ArticleHead, Block } from "@/components/Article";
import { GxtGallery } from "@/components/GxtGallery";
import { GXT } from "@/lib/ui/mascot";
import { Pic } from "@/components/Pic";

export const metadata: Metadata = { title: "關於本站", description: "小小估價師大冒險的製作說明、吉祥物估小泰、資料來源與授權。" };

const GH = "https://github.com/zonetai/little-appraiser-game";

const HISTORY: [string, string][] = [
  ["2026-12 v3.0", "全站以 Next.js + React 重新打造：介面重新設計、手機操作更順手，所有圖示換成同一套圓角線條圖示，答對、升級、拿徽章加上星星與彩帶等回饋；網址改為 /learn、/play 等分頁，舊的 # 連結仍然可用。"],
  ["2026-12-21 v2.15", "網站搬到 little-appraiser.zonetai.com，帳號、進度與答題紀錄搬到中泰的對外資料庫；舊網址會自動轉到新網址，並帶走這台裝置上的進度。"],
  ["2026-11-12 v2.14", "幼兒園版語音改為真人錄音；遊戲中左上角改為明顯的「回遊樂園」按鈕、完成畫面三個按鈕加上文字、手機「上一頁」會回到遊樂園；「大人版」改稱「學齡版」並移到首頁最下方。"],
  ["2026-11-11 v2.13", "幼兒園版改用預先錄好的估小泰語音（任何手機、平板都能出聲），畫面改為天空小鎮風格。"],
  ["2026-11-11 v2.12", "新增幼兒園版：不用識字、全程語音引導的 6 個圖像遊戲與 21 張估小泰貼紙簿。"],
  ["2026-11-10 v2.11", "導入吉祥物新版識別「估小泰（Goodtime）」：全站改名、改用品牌藍／白／黃代表色，新增表情圖、角色設定卡與八視圖，等級稱號改為小泰蛋 → 傳奇小泰。"],
  ["2026-11-10 v2.10", "防連點機制：各遊戲加入看題時間、計算題答錯冷卻，並記錄每題作答秒數。"],
  ["2026-11-10 v2.9", "認證與稱號重新命名：11 個等級稱號，三張認證（小小估價師／精打細算師／泰精準大師）顯示於證書；新增管理後台。"],
  ["2026-11-09 v2.8", "知識卡擴充至 122 張，新增「估價計算教室」與「世界的房子」兩個主題。"],
  ["2026-11-09 v2.7", "訪客自動帳號：第一次進站即建立訪客帳號並同步，可隨時升級為正式暱稱與密碼。"],
  ["2026-11-09 v2.6", "新增階層制：初階／中階／進階，含計算與法規進階題、進階是非題、新任務、新城市關卡、估價計算所、三間排序、六選三比較標的、剔除異常案例，以及中階／進階徽章。"],
  ["2026-11-09 v2.5", "新增逐題答題紀錄與「我的紀錄」頁：各遊戲與各主題正確率、錯題清單、時間軸、CSV 匯出。"],
  ["2026-11-05 v2.4", "吉祥物改為正式版貓頭鷹與第一波 22 張情境貼圖；新增升級慶祝動畫、依季節與時段變化的首頁問候。"],
  ["2026-11-05 v2.3", "導入吉祥物與品牌色調。"],
  ["2026-11-05 v2.2", "新增第 7 個主題「真實工作現場」與 3 個新任務（品管審查、公產審查委員、調解人），取材自執業估價師的日常工作流程並匿名化改寫。"],
  ["2026-11-05 v2.1", "新增暱稱＋密碼帳號與跨裝置進度同步。"],
  ["2026-11-05 v2", "擴充為 6 個主題 63 張知識卡、8 個遊戲、XP 等級、徽章與可列印證書。"],
  ["2026-11-05 v1", "單一網頁，4 個主題 35 張知識卡，5 個小遊戲與徽章。"],
];

export default function About() {
  return (
    <div className="space-y-4">
      <ArticleHead face="wink" title="關於本站" lead="製作說明、吉祥物估小泰、資料來源與授權。" />

      <Block title="原創聲明" Icon={Sparkle} hue="sun">
        <p>本站所有知識卡文字、題目、任務劇情、遊戲規則、版面設計與程式碼，均為本站<b>原創製作</b>，未複製任何其他網站、教材、簡報或出版品的內容與程式。遊戲採用的形式（選擇題、翻牌配對、二選一比較、格子地圖）屬於通用的遊戲類型，其題材、文案與計分機制皆為本站自行設計。</p>
      </Block>

      <Block title="製作方式" Icon={Hammer} hue="sky">
        <ul>
          <li><b>規劃與專業把關：</b>由執業不動產估價師規劃，以估價實務為出發點，決定主題架構、名詞解釋與「估小泰小知識」的方向；「真實工作現場」主題與三個審查、調解任務，取材自其日常工作流程（報告品管、擔任審查委員、調解）並匿名化改寫。</li>
          <li><b>撰寫與開發：</b>與 AI 協作（Anthropic Claude），由估價師提出需求與審閱，AI 產出文字與程式碼；全程未參考或改寫任何特定第三方作品。</li>
          <li><b>製作歷程公開：</b>原始碼與每一次修改紀錄都公開在 <A href={GH}>GitHub（zonetai/little-appraiser-game）</A>，可查看從第一版到現在的完整演進。</li>
          <li><b>視覺識別：</b>以吉祥物「估小泰」的品牌藍、白色與黃色為基礎，加上幾個明亮的輔助色，讓孩子容易分辨不同遊戲與主題；估小泰的角色設定、表情圖與情境貼圖由品牌設計團隊製作。</li>
          <li><b>使用的開源元件：</b>網頁使用 Next.js、React、Tailwind CSS 與 Phosphor Icons 圖示（皆為 MIT 授權）；伺服器端使用 node-postgres 與 bcrypt.js（MIT 授權）；字型為 Noto Sans TC、jf open 粉圓與 Fredoka（皆為 SIL Open Font License 1.1）。</li>
        </ul>
      </Block>

      <Block id="mascot" title="吉祥物：估小泰（Goodtime）" Icon={Feather} hue="teal">
        <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
          <div className="text-center">
            <Pic w={160} src="/assets/gxt-normal.png" alt="估小泰" className="mx-auto w-40 object-contain" />
            <p className="mt-1 font-display text-[17px] text-brand">估專業 ・ 泰安心</p>
          </div>
          <div>
            <dl className="grid grid-cols-[4.5rem_1fr] gap-y-1.5 text-[15px]">
              <dt className="text-ink-3">姓名</dt><dd>估小泰</dd>
              <dt className="text-ink-3">英文名</dt><dd>Goodtime</dd>
              <dt className="text-ink-3">物種</dt><dd>貓頭鷹</dd>
              <dt className="text-ink-3">職業</dt><dd>不動產估價師</dd>
              <dt className="text-ink-3">專長</dt><dd>不動產估價、都市更新、危老重建、市場分析</dd>
              <dt className="text-ink-3">個性</dt><dd>聰明、細心、親切、幽默、熱心</dd>
              <dt className="text-ink-3">代表色</dt>
              <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-1"><i className="size-4 rounded-full bg-[#0098bc]" />品牌藍</span>
                <span className="flex items-center gap-1"><i className="size-4 rounded-full border border-line-2 bg-white" />白色</span>
                <span className="flex items-center gap-1"><i className="size-4 rounded-full bg-[#f8c008]" />黃色</span>
              </dd>
            </dl>
            <ul className="plain mt-3 flex flex-wrap gap-1.5">
              {["公正", "客觀", "專業", "謹慎", "合理", "信任"].map((t) => <li key={t} className="rounded-full bg-brand-50 px-3 py-0.5 text-[14px] font-semibold text-brand">{t}</li>)}
            </ul>
          </div>
        </div>
        <ul className="plain grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[["大眼睛", "觀察入微，精準判斷"], ["藍色領結", "專業人士的形象"], ["藍色眉羽", "專業、理性與智慧"], ["白色圓潤體態", "親切可靠，沒有距離感"]].map(([k, v]) => (
            <li key={k} className="rounded-2xl bg-paper p-3 text-[14px] leading-relaxed"><b className="block font-display text-[16px] font-normal">{k}</b>{v}</li>
          ))}
        </ul>
        <h3>估小泰的 {Object.keys(GXT).filter((k) => k !== "ok").length} 種表情</h3>
        <p className="text-[14px] text-ink-3">答題的時候，估小泰也會用這些表情回應你。</p>
        <GxtGallery />
        <h3>八視圖設定稿</h3>
        <img src="/assets/gxt-turnaround.png" alt="估小泰八視圖設定稿" loading="lazy" className="w-full rounded-2xl bg-paper" />
        <h3>LINE 情境貼圖</h3>
        <div className="grid grid-cols-3 gap-2">
          {[["stk-xiankan.png", "現勘中"], ["stk-jingda.png", "精打細算"], ["stk-tai-jingzhun.png", "泰精準"]].map(([f, a]) => (
            <Pic sizes="(min-width: 768px) 220px, 30vw" key={f} src={`/assets/${f}`} alt={a} loading="lazy" className="w-full rounded-2xl bg-paper object-contain p-2" />
          ))}
        </div>
        <p className="text-[14px] text-ink-3">網站中的情境貼圖（加油、早安、晚安、立馬處理、現勘中、掐指一算、精打細算、泰精準、泰崩潰、辛苦了、謝謝你、慶祝一下、鐵口直斷、交給專業的來、真的 duck 不必、Deadline、通宵趕報告、生日快樂與節慶款）取自第一波 LINE 貼圖設計，用在首頁問候、任務開場與升級慶祝。</p>
      </Block>

      <Block title="內容依據與資料來源" Icon={BookOpen} hue="leaf">
        <p>知識卡與題目中的制度說明，依據下列公開法規與政府資料，並改寫為小學生能理解的語言；遊戲中的價格、折舊率、調整幅度、收益率等數字皆為教學用簡化範例。</p>
        <ul>
          <li>《不動產估價技術規則》、《不動產估價師法》：三大估價方法、比較標的數量、勘估標的、估價師資格與職業倫理。</li>
          <li>《平均地權條例》實價登錄制度（2012 年實施）、內政部不動產交易實價查詢服務網。</li>
          <li>《土地徵收條例》：市價補償與協議價購；《都市更新條例》：權利變換；《都市危險及老舊建築物加速重建條例》。</li>
          <li>《都市計畫法》及各地土地使用分區管制：建蔽率、容積率、公共設施保留地。</li>
          <li>財政部固定資產耐用年數表：各類結構之耐用年數。</li>
          <li>內政部不動產資訊平台：房價所得比等統計；經濟部地質調查及礦業管理中心活動斷層與土壤液化潛勢圖；經濟部水利署淹水潛勢圖。</li>
        </ul>
      </Block>

      <Block title="授權方式" Icon={Copyright} hue="grape">
        <ul>
          <li><b>文字與教材內容：</b>採 <A href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hant">創用 CC 姓名標示－非商業性－相同方式分享 4.0（CC BY-NC-SA 4.0）</A>。學校與非營利教學可自由使用、改作，請標示「小小估價師大冒險」與本站網址。</li>
          <li><b>程式碼：</b>採 <A href={`${GH}/blob/main/LICENSE`}>MIT 授權</A>。</li>
          <li><b>吉祥物圖像：</b>估小泰及其貼圖為專有設計素材，<b>保留所有權利</b>，不在上述 CC 授權範圍內；未經同意請勿擷取、改作或另作使用。</li>
          <li>商業使用或其他合作，請透過 GitHub 聯繫。</li>
        </ul>
      </Block>

      <Block id="privacy" title="隱私" Icon={ShieldCheck} hue="sky">
        <p>不登入也能完整遊玩，進度存在你的裝置。帳號（含自動建立的訪客帳號）僅儲存暱稱、密碼雜湊值、遊戲進度與逐題答題紀錄（題目、作答、對錯、時間），不收集 email、真實姓名或任何個人資料；資料存放於中泰不動產估價師聯合事務所管理的雲端資料庫（日本東京機房）。</p>
      </Block>

      <Block title="版本紀錄" Icon={ClockCounterClockwise} hue="coral">
        <ol className="space-y-2.5">
          {HISTORY.map(([v, t]) => (
            <li key={v} className="grid gap-x-3 sm:grid-cols-[9.5rem_1fr]">
              <span className="num text-[14px] font-semibold text-ink">{v}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="text-[14px] text-ink-3">發現錯誤或有建議，歡迎到 <A href={`${GH}/issues`}>GitHub Issues</A> 回報。</p>
      </Block>
    </div>
  );
}
