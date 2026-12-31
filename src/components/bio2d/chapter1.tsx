import { LabelTag, type Diagram2DItem } from './shared';

function Ch1Prokaryote({ show }: { show: boolean }) {
  const topX = [126, 146, 166, 186, 206, 226, 246, 266];
  const botX = [132, 154, 176, 198, 220, 242, 264];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-swim">
        <path
          d="M292 130 C314 112, 326 150, 348 128 C366 110, 376 144, 392 124"
          fill="none"
          stroke="#4338CA"
          strokeWidth="4.5"
          strokeLinecap="round"
          className="bio-flagellum-left dark:stroke-[#A5B4FC]"
        />
        <path
          d="M292 142 C310 158, 324 128, 344 148 C358 162, 372 136, 386 150"
          fill="none"
          stroke="#6366F1"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeOpacity="0.7"
          className="bio-flagellum-left dark:stroke-[#818CF8]"
          style={{ animationDelay: '0.28s' }}
        />
        {topX.map((x, i) => (
          <path
            key={`t-${x}`}
            d={`M${x} 90 C${x - 3} 79, ${x + 3} 69, ${x} 60`}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="bio-cilium dark:stroke-[#C7D2FE]"
            style={{ animationDelay: `${(i * 0.11).toFixed(2)}s` }}
          />
        ))}
        {botX.map((x, i) => (
          <path
            key={`b-${x}`}
            d={`M${x} 174 C${x + 3} 186, ${x - 3} 195, ${x} 204`}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="bio-cilium-alt dark:stroke-[#C7D2FE]"
            style={{ animationDelay: `${(i * 0.13).toFixed(2)}s` }}
          />
        ))}
        <path d="M104 114 C94 109, 86 105, 78 100" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" className="bio-flagellum dark:stroke-[#C7D2FE]" />
        <path d="M99 132 C88 130, 80 134, 70 132" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" className="bio-flagellum dark:stroke-[#C7D2FE]" style={{ animationDelay: '0.4s' }} />
        <path d="M104 150 C93 156, 86 159, 77 166" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" className="bio-flagellum dark:stroke-[#C7D2FE]" style={{ animationDelay: '0.6s' }} />
        <rect x="96" y="88" width="202" height="88" rx="44" fill="#A5B4FC" fillOpacity="0.35" stroke="#6366F1" strokeWidth="2" strokeDasharray="6 3" />
        <rect x="104" y="96" width="186" height="72" rx="36" fill="#4338CA" />
        <rect x="111" y="103" width="172" height="58" rx="29" fill="#F59E0B" />
        <rect x="115" y="107" width="164" height="50" rx="25" fill="#E0E7FF" />
        <path d="M148 131 C156 116, 174 146, 184 128 C194 114, 210 148, 222 130 C230 118, 240 138, 248 131" fill="none" stroke="#BE123C" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="10 4" className="bio-flow" />
        {[[136, 122], [160, 146], [198, 118], [238, 146], [258, 122], [176, 122], [216, 146]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="2.7" fill="#0F766E" className="bio-drift" style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </g>
      {show && (
        <>
          <LabelTag x={166} y={60} tx={116} ty={18} text="الأهداب (الشعيرات)" />
          <LabelTag x={256} y={88} tx={278} ty={18} text="المحفظة وجدار الخلية" />
          <LabelTag x={356} y={124} tx={360} ty={54} text="السوط" />
          <LabelTag x={196} y={140} tx={196} ty={246} text="المنطقة النووية (DNA)" />
          <LabelTag x={258} y={126} tx={328} ty={246} text="رايبوسومات" />
          <LabelTag x={120} y={156} tx={64} ty={246} text="غشاء بلازمي" />
        </>
      )}
    </svg>
  );
}

function Ch1PlantCell({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="70" y="48" width="260" height="170" rx="26" fill="#DCFCE7" stroke="#15803D" strokeWidth="6" />
      <rect x="80" y="58" width="240" height="150" rx="20" fill="#F0FDF4" stroke="#22C55E" strokeWidth="2" />
      <rect x="116" y="84" width="138" height="96" rx="30" fill="#BAE6FD" fillOpacity="0.85" stroke="#0284C7" strokeWidth="2" className="bio-pulse" />
      <circle cx="278" cy="128" r="24" fill="#A78BFA" stroke="#4C1D95" strokeWidth="2.5" />
      <circle cx="276" cy="126" r="9" fill="#4C1D95" className="bio-pulse" />
      <g className="bio-cyclosis">
        <ellipse cx="106" cy="96" rx="14" ry="8" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
        <ellipse cx="294" cy="176" rx="14" ry="8" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
        <ellipse cx="196" cy="70" rx="14" ry="7.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
      </g>
      <ellipse cx="132" cy="192" rx="16" ry="8.5" fill="#15803D" className="bio-drift" />
      <ellipse cx="236" cy="192" rx="15" ry="8" fill="#15803D" className="bio-drift" style={{ animationDelay: '0.7s' }} />
      <ellipse cx="282" cy="84" rx="13" ry="6.5" fill="#F97316" className="bio-pulse" />
      {show && (
        <>
          <LabelTag x={120} y={48} tx={108} ty={20} text="جدار الخلية" />
          <LabelTag x={278} y={104} tx={296} ty={20} text="النواة" />
          <LabelTag x={186} y={180} tx={168} ty={248} text="الفجوة المركزية" />
          <LabelTag x={250} y={192} tx={312} ty={248} text="بلاستيدات خضر" />
          <LabelTag x={295} y={84} tx={376} ty={84} text="مايتوكوندريا" />
        </>
      )}
    </svg>
  );
}

function Ch1AnimalCell({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <ellipse cx="200" cy="132" rx="126" ry="84" fill="#F3E8FF" stroke="#6D28D9" strokeWidth="3.5" />
      <circle cx="188" cy="126" r="34" fill="#A78BFA" stroke="#4C1D95" strokeWidth="2.8" />
      <circle cx="184" cy="122" r="13" fill="#4C1D95" className="bio-pulse" />
      <path d="M150 112 Q132 126 150 144 Q138 158 156 164" fill="none" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" className="bio-drift" />
      <g className="bio-drift" style={{ animationDelay: '0.6s' }}>
        <path d="M236 144 Q260 150 282 142" fill="none" stroke="#DB2777" strokeWidth="4" strokeLinecap="round" />
        <path d="M240 154 Q262 160 280 152" fill="none" stroke="#EC4899" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M244 164 Q262 169 276 162" fill="none" stroke="#F472B6" strokeWidth="3" strokeLinecap="round" />
      </g>
      <ellipse cx="258" cy="102" rx="20" ry="10" transform="rotate(-20 258 102)" fill="#F97316" className="bio-pulse" />
      <ellipse cx="126" cy="158" rx="18" ry="9" transform="rotate(28 126 158)" fill="#F97316" className="bio-pulse" style={{ animationDelay: '0.8s' }} />
      <g className="bio-drift">
        <rect x="228" y="88" width="14" height="5" rx="2" fill="#0F766E" />
        <rect x="234" y="82" width="5" height="14" rx="2" fill="#0D9488" />
      </g>
      {[[124, 98], [292, 134], [214, 182]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="5" fill="#06B6D4" className="bio-glow" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      {show && (
        <>
          <LabelTag x={184} y={92} tx={116} ty={18} text="النواة والنوية" />
          <LabelTag x={236} y={84} tx={246} ty={18} text="جسيمان مركزيان" />
          <LabelTag x={274} y={98} tx={360} ty={56} text="مايتوكوندريا" />
          <LabelTag x={268} y={164} tx={320} ty={246} text="جهاز كولجي" />
          <LabelTag x={126} y={168} tx={80} ty={246} text="غشاء بلازمي" />
        </>
      )}
    </svg>
  );
}

function Ch1PlasmaMembrane({ show }: { show: boolean }) {
  const cols = Array.from({ length: 14 }, (_, i) => 46 + i * 23);
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Phospholipid bilayer */}
      {cols.map((x, i) => {
        if (i === 5 || i === 6 || i === 10) return null;
        return (
          <g key={x} className="bio-drift" style={{ animationDelay: `${(i * 0.14).toFixed(2)}s` }}>
            <circle cx={x} cy={98} r="7.5" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.2" />
            <line x1={x - 2.5} y1={105} x2={x - 4} y2={128} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1={x + 2.5} y1={105} x2={x + 4} y2={128} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />

            <circle cx={x} cy={166} r="7.5" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.2" />
            <line x1={x - 2.5} y1={159} x2={x - 4} y2={136} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1={x + 2.5} y1={159} x2={x + 4} y2={136} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      })}
      {/* Transport channel protein */}
      <rect x="150" y="84" width="46" height="96" rx="14" fill="#8B5CF6" fillOpacity="0.9" stroke="#4C1D95" strokeWidth="2" />
      <rect x="167" y="84" width="12" height="96" rx="4" fill="#EDE9FE" />
      <path d="M173 66 L173 196" stroke="#10B981" strokeWidth="3.5" strokeDasharray="6 8" className="bio-flow" />
      {/* Integral protein */}
      <ellipse cx="276" cy="132" rx="15" ry="44" fill="#EC4899" stroke="#831843" strokeWidth="2" className="bio-pulse" />
      {/* Waving glycoprotein chains */}
      <path d="M276 88 C272 72, 282 64, 276 50" fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" className="bio-cilium" />
      {show && (
        <>
          <LabelTag x={115} y={92} tx={72} ty={22} text="دهون مفسفرة (طبقتان)" />
          <LabelTag x={173} y={84} tx={206} ty={22} text="بروتين ناقل" />
          <LabelTag x={276} y={50} tx={328} ty={22} text="سلسلة كربوهيدرات" />
          <LabelTag x={90} y={132} tx={92} ty={234} text="طرف نافر للماء" />
          <LabelTag x={230} y={172} tx={264} ty={234} text="طرف أليف للماء" />
        </>
      )}
    </svg>
  );
}

function Ch1Mitochondria({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-pulse">
        <rect x="56" y="74" width="288" height="112" rx="56" fill="#FB923C" stroke="#9A3412" strokeWidth="3.5" />
        <rect x="68" y="86" width="264" height="88" rx="44" fill="#FFEDD5" />
        <path
          d="M84 130 C84 102, 108 102, 108 134 C108 156, 126 156, 126 122 C126 98, 148 98, 148 138 C148 160, 168 160, 168 118 C168 96, 192 96, 192 140 C192 162, 212 162, 212 118 C212 96, 236 96, 236 140 C236 162, 258 162, 258 120 C258 98, 282 98, 282 136 C282 156, 304 156, 304 128"
          fill="none"
          stroke="#C2410C"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M84 130 C84 102, 108 102, 108 134 C108 156, 126 156, 126 122 C126 98, 148 98, 148 138 C148 160, 168 160, 168 118 C168 96, 192 96, 192 140 C192 162, 212 162, 212 118 C212 96, 236 96, 236 140 C236 162, 258 162, 258 120 C258 98, 282 98, 282 136 C282 156, 304 156, 304 128"
          fill="none"
          stroke="#FDE047"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="6 14"
          className="bio-flow"
        />
        {[[116, 118], [160, 144], [202, 118], [246, 146], [292, 122]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="5.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.2" className="bio-glow" style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
      </g>
      {show && (
        <>
          <LabelTag x={138} y={74} tx={122} ty={26} text="الغشاء الخارجي" />
          <LabelTag x={258} y={100} tx={278} ty={26} text="الأعراف (الغشاء الداخلي)" />
          <LabelTag x={202} y={146} tx={202} ty={238} text="القالب وجزيئات ATP" />
        </>
      )}
    </svg>
  );
}

function Ch1Chloroplast({ show }: { show: boolean }) {
  const stacks = [126, 200, 274];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <ellipse cx="200" cy="130" rx="134" ry="76" fill="#BBF7D0" stroke="#15803D" strokeWidth="5" className="bio-pulse" />
      <ellipse cx="200" cy="130" rx="122" ry="64" fill="#DCFCE7" stroke="#22C55E" strokeWidth="2.5" />
      {/* Lamellae connecting grana */}
      <line x1="126" y1="124" x2="274" y2="124" stroke="#16A34A" strokeWidth="3.5" strokeDasharray="8 4" className="bio-flow" />
      <line x1="126" y1="142" x2="274" y2="142" stroke="#16A34A" strokeWidth="3" strokeDasharray="6 6" className="bio-flow" />
      {/* Grana stacks */}
      {stacks.map((cx, sIdx) => (
        <g key={cx} className="bio-drift" style={{ animationDelay: `${sIdx * 0.45}s` }}>
          {[0, 1, 2, 3, 4].map((j) => (
            <rect key={j} x={cx - 22} y={102 + j * 11} width="44" height="8" rx="4" fill="#15803D" stroke="#052E16" strokeWidth="0.8" />
          ))}
        </g>
      ))}
      {[[158, 92], [238, 166], [96, 130], [306, 126]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4" fill="#FDE047" className="bio-glow" style={{ animationDelay: `${i * 0.4}s` }} />
      ))}
      {show && (
        <>
          <LabelTag x={126} y={102} tx={116} ty={28} text="الكرانا (أقراص الثايلاكويد)" />
          <LabelTag x={260} y={62} tx={286} ty={28} text="غشاء خارجي وداخلي" />
          <LabelTag x={200} y={160} tx={200} ty={238} text="السدى (الستروما)" />
        </>
      )}
    </svg>
  );
}

function Ch1Chromosome({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-pulse">
        {/* Left chromatid */}
        <path d="M168 48 C158 88, 182 114, 198 128 C182 144, 156 176, 164 212" fill="none" stroke="#4338CA" strokeWidth="26" strokeLinecap="round" />
        {/* Right chromatid */}
        <path d="M232 48 C242 88, 218 114, 202 128 C218 144, 244 176, 236 212" fill="none" stroke="#6366F1" strokeWidth="26" strokeLinecap="round" />
        {/* Centromere glowing */}
        <circle cx="200" cy="128" r="14" fill="#F59E0B" stroke="#92400E" strokeWidth="2.5" className="bio-glow" />
        {/* DNA banding lines */}
        <line x1="158" y1="78" x2="180" y2="76" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
        <line x1="220" y1="76" x2="242" y2="78" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
        <line x1="156" y1="184" x2="178" y2="186" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
        <line x1="222" y1="186" x2="244" y2="184" stroke="#C7D2FE" strokeWidth="4" strokeLinecap="round" />
      </g>
      {show && (
        <>
          <LabelTag x={166} y={64} tx={64} ty={56} text="كروماتيد شقيق" />
          <LabelTag x={236} y={76} tx={334} ty={56} text="ذراع الكروموسوم" />
          <LabelTag x={214} y={128} tx={342} ty={132} text="الجزء المركزي" />
          <LabelTag x={168} y={208} tx={80} ty={236} text="شريط DNA ملتف" />
        </>
      )}
    </svg>
  );
}

function Ch1Diffusion({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="66" width="312" height="128" rx="18" fill="#EEF2FF" stroke="#4338CA" strokeWidth="3" />
      <line x1="200" y1="66" x2="200" y2="194" stroke="#6366F1" strokeWidth="2.5" strokeDasharray="6 6" />
      {/* High concentration side (left) */}
      {[[72, 92], [96, 108], [76, 128], [116, 134], [92, 160], [134, 102], [138, 152], [156, 124]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill="#4F46E5" className="bio-drift" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {/* Moving arrows crossing */}
      <path d="M168 106 L252 106" stroke="#059669" strokeWidth="3.5" strokeDasharray="7 5" className="bio-flow" />
      <path d="M168 148 L252 148" stroke="#059669" strokeWidth="3.5" strokeDasharray="7 5" className="bio-flow" style={{ animationDelay: '0.4s' }} />
      {/* Low concentration side (right) */}
      {[[282, 104], [322, 132], [292, 164]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill="#10B981" className="bio-drift" style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={116} ty={46} text="تركيز عالٍ" />
          <LabelTag tx={290} ty={46} text="تركيز واطئ" />
          <LabelTag tx={200} ty={226} text="انتقال الجزيئات نحو التوازن" />
        </>
      )}
    </svg>
  );
}

function Ch1Osmosis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Beaker */}
      <path d="M84 54 L84 192 Q84 206 98 206 L302 206 Q316 206 316 192 L316 54" fill="#E0F2FE" stroke="#0369A1" strokeWidth="4" />
      {/* Semipermeable membrane */}
      <line x1="200" y1="68" x2="200" y2="204" stroke="#4338CA" strokeWidth="4" strokeDasharray="8 5" />
      {/* Rising water level right */}
      <rect x="86" y="114" width="112" height="90" fill="#7DD3FC" fillOpacity="0.6" className="bio-pulse" />
      <rect x="202" y="84" width="112" height="120" fill="#38BDF8" fillOpacity="0.6" className="bio-pulse" />
      {/* Water particles crossing left -> right */}
      <path d="M138 142 L248 142" stroke="#0284C7" strokeWidth="3.5" strokeDasharray="6 6" className="bio-flow" />
      {/* Large solute molecules on right */}
      {[[242, 114], [278, 128], [234, 166], [284, 174]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="9" fill="#F97316" className="bio-drift" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={116} ty={36} text="ماء (تركيز عالٍ للماء)" />
          <LabelTag tx={288} ty={36} text="محلول مركز (يرتفع)" />
          <LabelTag x={200} y={204} tx={200} ty={238} text="غشاء اختياري النفاذية" />
        </>
      )}
    </svg>
  );
}

function Ch1OsmosisCells({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Hypertonic (shrunk) */}
      <g className="bio-pulse">
        <path d="M56 128 Q68 100 84 114 Q102 100 112 128 Q102 156 84 144 Q68 158 56 128 Z" fill="#FCA5A5" stroke="#B91C1C" strokeWidth="3" />
      </g>
      {/* Isotonic (normal) */}
      <circle cx="200" cy="128" r="34" fill="#A5B4FC" stroke="#312E81" strokeWidth="3" className="bio-pulse" style={{ animationDelay: '0.5s' }} />
      {/* Hypotonic (swollen / turgid) */}
      <circle cx="316" cy="128" r="44" fill="#86EFAC" stroke="#15803D" strokeWidth="3.5" className="bio-vacuole" />
      {show && (
        <>
          <LabelTag tx={68} ty={204} text="عالي التركيز (انكماش)" />
          <LabelTag tx={200} ty={226} text="متعادل التركيز" />
          <LabelTag tx={332} ty={204} text="واطئ التركيز (انتفاخ)" />
          <LabelTag tx={200} ty={40} text="تأثير المحاليل بالتناضح" />
        </>
      )}
    </svg>
  );
}

function Ch1ActiveTransport({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="106" width="312" height="44" rx="10" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2.5" />
      {/* Carrier pump */}
      <rect x="164" y="84" width="72" height="88" rx="18" fill="#4338CA" stroke="#1E1B4B" strokeWidth="3" className="bio-pulse" />
      {/* Upward ion flow against gradient */}
      <path d="M200 206 L200 54" stroke="#FACC15" strokeWidth="4" strokeDasharray="8 6" className="bio-flow" />
      {/* ATP burst */}
      <circle cx="268" cy="164" r="16" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" className="bio-glow" />
      <text x="268" y="168" textAnchor="middle" className="text-[9px] font-bold fill-[#854D0E]">ATP</text>
      {[[188, 66], [214, 58], [160, 56], [240, 72]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6" fill="#10B981" className="bio-drift" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={30} text="تركيز عالٍ داخل الخلية" />
          <LabelTag x={200} y={172} tx={116} ty={214} text="ضخ ضد التدرج (يحتاج طاقة)" />
          <LabelTag x={268} y={180} tx={306} ty={214} text="تحلل ATP" />
        </>
      )}
    </svg>
  );
}

function Ch1Phagocytosis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Left: Phagocytosis (eating) */}
      <path d="M40 120 Q72 86 106 104 Q118 118 110 132 Q126 150 100 166 Q66 178 40 144" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="3.5" className="bio-pulse" />
      <circle cx="118" cy="130" r="12" fill="#F97316" className="bio-drift" />
      {/* Right: Pinocytosis (drinking) */}
      <path d="M236 112 Q272 88 308 110 Q320 128 310 144 Q326 164 294 176 Q256 184 236 150" fill="#E0F2FE" stroke="#0284C7" strokeWidth="3.5" className="bio-pulse" style={{ animationDelay: '0.6s' }} />
      {[[318, 122], [326, 134], [312, 138]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.5" fill="#06B6D4" className="bio-glow" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={94} ty={42} text="(أ) الأكل الخلوي (البلعمة)" />
          <LabelTag tx={290} ty={42} text="(ب) الشرب الخلوي" />
          <LabelTag tx={200} ty={228} text="انبعاج الغشاء البلازمي لتكوين فجوة" />
        </>
      )}
    </svg>
  );
}

function Ch1Exocytosis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Membrane opening */}
      <path d="M40 116 L160 116 Q178 116 178 140 Q178 156 200 156 Q222 156 222 140 Q222 116 240 116 L360 116" fill="none" stroke="#4338CA" strokeWidth="5" strokeLinecap="round" />
      {/* Vesicle rising */}
      <circle cx="200" cy="186" r="22" fill="#E0E7FF" stroke="#4F46E5" strokeWidth="2.5" className="bio-drift" />
      <path d="M200 164 L200 58" stroke="#10B981" strokeWidth="3.5" strokeDasharray="6 6" className="bio-flow" />
      {[[188, 86], [208, 72], [200, 102], [192, 186], [208, 188]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5.5" fill="#EC4899" className="bio-glow" style={{ animationDelay: `${i * 0.28}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={32} text="طرح المواد خارج الخلية" />
          <LabelTag x={222} y={186} tx={296} ty={196} text="حويصلة إفرازية" />
          <LabelTag x={90} y={116} tx={86} ty={82} text="غشاء بلازمي" />
        </>
      )}
    </svg>
  );
}

function Ch1Respiration({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {[
        { x: 26, text: 'كلكوز (6C)', bg: '#DBEAFE', stroke: '#2563EB' },
        { x: 146, text: 'تحلل سكري', bg: '#E0E7FF', stroke: '#4338CA' },
        { x: 266, text: 'دورة كريبس', bg: '#FFEDD5', stroke: '#EA580C' },
      ].map((b, i) => (
        <g key={b.x}>
          <rect x={b.x} y="92" width="104" height="58" rx="14" fill={b.bg} stroke={b.stroke} strokeWidth="2.5" className="bio-glow" style={{ animationDelay: `${i * 0.45}s` }} />
          <text x={b.x + 52} y="125" textAnchor="middle" className="text-[11px] font-bold fill-[#1E1B4B]">
            {b.text}
          </text>
        </g>
      ))}
      <path d="M130 121 L146 121" stroke="#4338CA" strokeWidth="3.5" strokeDasharray="4 4" className="bio-flow" />
      <path d="M250 121 L266 121" stroke="#EA580C" strokeWidth="3.5" strokeDasharray="4 4" className="bio-flow" />
      <circle cx="198" cy="192" r="22" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" className="bio-glow" />
      <text x="198" y="196" textAnchor="middle" className="text-[10px] font-bold fill-[#854D0E]">38 ATP</text>
      <path d="M318 150 Q290 192 220 192" fill="none" stroke="#CA8A04" strokeWidth="3" strokeDasharray="6 6" className="bio-flow" />
      {show && (
        <>
          <LabelTag tx={200} ty={52} text="مراحل التنفس الخلوي الهوائي" />
          <LabelTag tx={198} ty={238} text="حصيلة الطاقة الكلية" />
        </>
      )}
    </svg>
  );
}

function Ch1Mitosis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {[
        { cx: 64, label: 'تمهيدي' },
        { cx: 154, label: 'استوائي' },
        { cx: 244, label: 'انفصالي' },
        { cx: 334, label: 'نهائي' },
      ].map((p, idx) => (
        <g key={p.label}>
          <circle cx={p.cx} cy={128} r="36" fill="#EEF2FF" stroke="#4338CA" strokeWidth="2.5" className="bio-pulse" style={{ animationDelay: `${idx * 0.35}s` }} />
          {idx === 0 && <path d={`M${p.cx - 12} 118 Q${p.cx} 134 ${p.cx + 12} 118`} fill="none" stroke="#BE123C" strokeWidth="3" className="bio-drift" />}
          {idx === 1 && (
            <>
              <line x1={p.cx - 26} y1={128} x2={p.cx + 26} y2={128} stroke="#818CF8" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1={p.cx} y1={104} x2={p.cx} y2={152} stroke="#BE123C" strokeWidth="4" strokeLinecap="round" className="bio-drift" />
            </>
          )}
          {idx === 2 && (
            <>
              <path d={`M${p.cx - 18} 114 L${p.cx - 10} 142`} stroke="#BE123C" strokeWidth="3.5" className="bio-drift" />
              <path d={`M${p.cx + 18} 114 L${p.cx + 10} 142`} stroke="#4F46E5" strokeWidth="3.5" className="bio-drift" style={{ animationDelay: '0.5s' }} />
            </>
          )}
          {idx === 3 && (
            <>
              <circle cx={p.cx - 14} cy={128} r="13" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" className="bio-pulse" />
              <circle cx={p.cx + 14} cy={128} r="13" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" className="bio-pulse" style={{ animationDelay: '0.4s' }} />
            </>
          )}
          {show && <LabelTag tx={p.cx} ty={194} text={p.label} />}
        </g>
      ))}
      <path d="M102 128 L116 128 M192 128 L206 128 M282 128 L296 128" stroke="#6366F1" strokeWidth="2.5" strokeDasharray="4 4" className="bio-flow" />
      {show && <LabelTag tx={200} ty={44} text="الانقسام الخيطي ينتج خليتين متماثلتين (2س)" />}
    </svg>
  );
}

function Ch1Meiosis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="80" cy="128" r="34" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="3" className="bio-pulse" />
      <text x="80" y="132" textAnchor="middle" className="text-[11px] font-bold fill-[#4C1D95]">2س</text>
      <path d="M116 120 L166 86 M116 136 L166 170" stroke="#7C3AED" strokeWidth="2.5" strokeDasharray="5 5" className="bio-flow" />
      {[86, 170].map((cy, i) => (
        <g key={cy}>
          <circle cx="198" cy={cy} r="24" fill="#C4B5FD" stroke="#5B21B6" strokeWidth="2.5" className="bio-pulse" style={{ animationDelay: `${i * 0.4}s` }} />
          <text x="198" y={cy + 4} textAnchor="middle" className="text-[10px] font-bold fill-[#2E1065]">1س</text>
        </g>
      ))}
      <path d="M224 80 L282 58 M224 92 L282 106 M224 164 L282 150 M224 176 L282 198" stroke="#EC4899" strokeWidth="2" strokeDasharray="4 4" className="bio-flow" />
      {[58, 106, 150, 198].map((cy, i) => (
        <g key={cy}>
          <circle cx="312" cy={cy} r="18" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2" className="bio-glow" style={{ animationDelay: `${i * 0.25}s` }} />
          <text x="312" y={cy + 4} textAnchor="middle" className="text-[9px] font-bold fill-[#831843]">1س</text>
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={80} ty={200} text="خلية أصلية" />
          <LabelTag tx={194} ty={214} text="الانقسام الأول" />
          <LabelTag tx={318} ty={244} text="4 خلايا أحادية المجموعة" />
        </>
      )}
    </svg>
  );
}

export const CHAPTER1_2D: Diagram2DItem[] = [
  { id: 'ch1_prokaryote', figureLabel: 'شكل (1-4)', title: 'خلية بدائية النواة (البكتيريا)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 11, motionNote: 'تموّج الأهداب والسوط وحركة DNA', render: (s) => <Ch1Prokaryote show={s} /> },
  { id: 'ch1_plant_cell', figureLabel: 'شكل (1-5 أ)', title: 'الخلية النباتية (رسم تخطيطي للحفظ)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 13, motionNote: 'الدوران السايتوبلازمي وتنفس الفجوة', render: (s) => <Ch1PlantCell show={s} /> },
  { id: 'ch1_animal_cell', figureLabel: 'شكل (1-6 أ)', title: 'الخلية الحيوانية (رسم تخطيطي للحفظ)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 14, motionNote: 'نبض النواة وحركة العضيات والحويصلات', render: (s) => <Ch1AnimalCell show={s} /> },
  { id: 'ch1_plasma_membrane', figureLabel: 'شكل (1-7)', title: 'تركيب الغشاء البلازمي في الخلية حقيقية النواة', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 14, motionNote: 'مرور الجزيئات وتموّج سلاسل الكربوهيدرات', render: (s) => <Ch1PlasmaMembrane show={s} /> },
  { id: 'ch1_mitochondria', figureLabel: 'شكل (1-10 أ)', title: 'تركيب المايتوكوندريا (رسم تخطيطي)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 17, motionNote: 'تدفق ATP عبر الأعراف', render: (s) => <Ch1Mitochondria show={s} /> },
  { id: 'ch1_chloroplast', figureLabel: 'شكل (1-11 أ)', title: 'تركيب البلاستيدة الخضراء (رسم تخطيطي للحفظ)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 18, motionNote: 'حركة الكرانا ونبض الطاقة الضوئية', render: (s) => <Ch1Chloroplast show={s} /> },
  { id: 'ch1_chromosome', figureLabel: 'شكل (1-16)', title: 'الكروموسوم', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 24, motionNote: 'نبض السنترومير والكروماتيدين', render: (s) => <Ch1Chromosome show={s} /> },
  { id: 'ch1_diffusion', figureLabel: 'شكل (1-17)', title: 'عملية الانتشار', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 26, motionNote: 'انتقال الجزيئات نحو التوازن', render: (s) => <Ch1Diffusion show={s} /> },
  { id: 'ch1_osmosis', figureLabel: 'شكل (1-18)', title: 'عملية التناضح', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 28, motionNote: 'عبور الماء عبر الغشاء الاختياري', render: (s) => <Ch1Osmosis show={s} /> },
  { id: 'ch1_osmosis_cells', figureLabel: 'شكل (1-19)', title: 'التناضح في الخلايا الحيوانية والنباتية', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 28, motionNote: 'الانكماش والتعادل والانتفاخ الخلوي', render: (s) => <Ch1OsmosisCells show={s} /> },
  { id: 'ch1_active_transport', figureLabel: 'شكل (1-20)', title: 'خطوات عملية النقل الفعال', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 29, motionNote: 'ضخ الأيونات باستهلاك ATP', render: (s) => <Ch1ActiveTransport show={s} /> },
  { id: 'ch1_phagocytosis', figureLabel: 'شكل (1-21)', title: 'عملية البلعمة: (أ) الأكل الخلوي (ب) الشرب الخلوي', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 29, motionNote: 'انبعاج الغشاء لالتقاط الجزيئات', render: (s) => <Ch1Phagocytosis show={s} /> },
  { id: 'ch1_exocytosis', figureLabel: 'شكل (1-22)', title: 'الإخراج الخلوي', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 30, motionNote: 'اندماج الحويصلة وطرح المواد', render: (s) => <Ch1Exocytosis show={s} /> },
  { id: 'ch1_cellular_respiration', figureLabel: 'مخطط (1-1)', title: 'مراحل عملية التنفس الخلوي (التحلل السكري ودورة كريبس)', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 33, motionNote: 'مسار إنتاج 38 جزيئة ATP', render: (s) => <Ch1Respiration show={s} /> },
  { id: 'ch1_mitosis', figureLabel: 'شكل (1-23)', title: 'أطوار الانقسام الخيطي في الخلية', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 37, motionNote: 'تعاقب الأطوار الأربعة للانقسام', render: (s) => <Ch1Mitosis show={s} /> },
  { id: 'ch1_meiosis', figureLabel: 'شكل (1-24)', title: 'أطوار الانقسام الاختزالي', chapterNumber: 1, chapterTitle: 'الخلية', pageNumber: 39, motionNote: 'اختزال العدد الكروموسومي إلى 1س', render: (s) => <Ch1Meiosis show={s} /> },
];
