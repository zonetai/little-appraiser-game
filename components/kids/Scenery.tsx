/* 幼兒園版的背景：藍天、會笑的太陽（光芒慢慢轉）、飄過去的雲、兩層草坡與遠方的小房子。純裝飾，固定在最底層。 */
export function Scenery() {
  return (
    <div className="kd-sky" aria-hidden="true">
      <svg className="kd-sun" viewBox="0 0 200 200">
        <g className="kd-sunrays" fill="#ffd45a">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M100 6 C106 22 106 30 100 40 C94 30 94 22 100 6Z" transform={`rotate(${i * 30} 100 100)`} />
          ))}
        </g>
        <circle cx="100" cy="100" r="54" fill="#ffc93c" stroke="#f5a524" strokeWidth="5" />
        <circle cx="86" cy="84" r="14" fill="#fff" opacity=".35" />
        <path d="M78 96 q7 -9 14 0 M108 96 q7 -9 14 0" fill="none" stroke="#7a4b1f" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="72" cy="113" rx="10" ry="6" fill="#f2735a" opacity=".45" />
        <ellipse cx="128" cy="113" rx="10" ry="6" fill="#f2735a" opacity=".45" />
        <path d="M86 116 q14 15 28 0" fill="none" stroke="#7a4b1f" strokeWidth="5" strokeLinecap="round" />
      </svg>
      {[1, 2, 3].map((i) => (
        <svg key={i} className={`kd-cloud c${i}`} viewBox="0 0 160 70">
          <path d="M24 62 C6 62 4 38 22 36 C20 16 46 8 58 22 C64 4 98 2 104 24 C120 14 142 24 136 42 C152 44 152 62 136 62 Z" fill="#fff" />
          <path d="M28 56 H132" stroke="#e2f1fc" strokeWidth="6" strokeLinecap="round" />
        </svg>
      ))}
      <svg className="kd-hills" viewBox="0 0 1200 240" preserveAspectRatio="none">
        <path d="M0 118 Q200 40 420 108 T820 88 T1200 98 V240 H0Z" fill="#bfe8c4" />
        <g fill="#fff" opacity=".9">
          <rect x="262" y="78" width="22" height="20" rx="2" /><path d="M258 80 L273 66 L288 80Z" fill="#f2735a" />
          <rect x="300" y="70" width="16" height="28" rx="2" fill="#e2f1fc" />
          <rect x="880" y="64" width="20" height="26" rx="2" fill="#fff2d4" /><path d="M876 66 L890 52 L904 66Z" fill="#8f6fd8" />
          <rect x="910" y="72" width="24" height="18" rx="2" /><path d="M906 74 L922 60 L938 74Z" fill="#3f9ee0" />
        </g>
        <path d="M0 168 Q260 98 520 158 T1000 148 T1200 138 V240 H0Z" fill="#8fd49b" />
        <g fill="#5fb874"><circle cx="150" cy="126" r="16" /><circle cx="175" cy="133" r="12" /><circle cx="990" cy="118" r="18" /><circle cx="1020" cy="126" r="12" /></g>
        <g fill="#a0723f"><rect x="146" y="138" width="6" height="14" /><rect x="986" y="132" width="7" height="16" /></g>
        <path d="M0 210 Q300 176 640 206 T1200 196 V240 H0Z" fill="#6cc47f" />
      </svg>
    </div>
  );
}
