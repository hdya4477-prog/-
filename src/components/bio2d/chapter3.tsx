import { LabelTag, type Diagram2DItem } from './shared';

function Ch3Spermatogenesis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="200" cy="46" r="18" fill="#E0E7FF" stroke="#312E81" strokeWidth="2.5" className="bio-pulse" />
      <text x="200" y="50" textAnchor="middle" className="text-[9px] font-bold fill-[#1E1B4B]">2س</text>
      <path d="M200 64 L200 84" stroke="#4338CA" strokeWidth="2.5" strokeDasharray="4 3" className="bio-flow" />
      <circle cx="200" cy="102" r="20" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2.5" className="bio-pulse" />
      <path d="M188 120 L146 144 M212 120 L254 144" stroke="#6366F1" strokeWidth="2.5" strokeDasharray="4 3" className="bio-flow" />
      {[140, 260].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="158" r="16" fill="#A5B4FC" stroke="#312E81" strokeWidth="2" />
          <text x={cx} y="162" textAnchor="middle" className="text-[8.5px] font-bold fill-[#1E1B4B]">1س</text>
        </g>
      ))}
      <path d="M132 174 L98 202 M148 174 L168 202 M252 174 L232 202 M268 174 L302 202" stroke="#4338CA" strokeWidth="2" strokeDasharray="3 3" className="bio-flow" />
      {[96, 168, 232, 304].map((cx, i) => (
        <g key={cx}>
          <circle cx={cx} cy="212" r="9" fill="#4338CA" className="bio-glow" style={{ animationDelay: `${i * 0.2}s` }} />
          <path d={`M${cx} 221 Q${cx - 5} 234 ${cx + 4} 246`} fill="none" stroke="#4338CA" strokeWidth="2.2" className="bio-cilium-alt" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={306} ty={50} text="سليفات النطف (2س)" />
          <LabelTag tx={308} ty={106} text="نطفية أولية (2س)" />
          <LabelTag tx={342} ty={162} text="ثانوية (1س)" />
          <LabelTag tx={46} ty={216} text="4 نطف" />
        </>
      )}
    </svg>
  );
}

function Ch3Oogenesis({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="176" cy="48" r="18" fill="#FCE7F3" stroke="#BE185D" strokeWidth="2.5" className="bio-pulse" />
      <text x="176" y="52" textAnchor="middle" className="text-[9px] font-bold fill-[#831843]">2س</text>
      <path d="M176 66 L176 86" stroke="#DB2777" strokeWidth="2.5" strokeDasharray="4 3" className="bio-flow" />
      <circle cx="176" cy="108" r="24" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2.5" className="bio-pulse" />
      <path d="M176 132 L176 174 M196 122 L268 156" stroke="#EC4899" strokeWidth="2.5" strokeDasharray="4 3" className="bio-flow" />
      <circle cx="176" cy="196" r="28" fill="#F472B6" stroke="#831843" strokeWidth="3" className="bio-glow" />
      <text x="176" y="200" textAnchor="middle" className="text-[10px] font-bold fill-white">بيضة 1س</text>
      <circle cx="278" cy="164" r="10" fill="#FCE7F3" stroke="#BE185D" strokeWidth="2" className="bio-drift" />
      <circle cx="278" cy="202" r="8" fill="#FCE7F3" stroke="#BE185D" strokeWidth="1.5" />
      <circle cx="304" cy="202" r="8" fill="#FCE7F3" stroke="#BE185D" strokeWidth="1.5" />
      {show && (
        <>
          <LabelTag tx={90} ty={110} text="بيضة أولية (2س)" />
          <LabelTag tx={316} ty={146} text="أجسام قطبية (3)" />
          <LabelTag tx={176} ty={244} text="بيضة ناضجة واحدة كبيرة (1س)" />
        </>
      )}
    </svg>
  );
}

function Ch3Bacteriophage({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Bacterium host surface */}
      <rect x="76" y="182" width="248" height="46" rx="22" fill="#E0E7FF" stroke="#4338CA" strokeWidth="3.5" />
      {/* Tail fibers */}
      {[[178, 152, 134, 182], [184, 154, 158, 182], [216, 154, 242, 182], [222, 152, 266, 182]].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F766E" strokeWidth="3.5" strokeLinecap="round" className="bio-pulse" />
      ))}
      {/* Tail sheath */}
      <rect x="188" y="96" width="24" height="58" rx="4" fill="#14B8A6" stroke="#0F766E" strokeWidth="2.5" />
      {/* DNA injecting into host */}
      <path d="M200 76 L200 206" stroke="#E11D48" strokeWidth="4" strokeDasharray="6 6" className="bio-flow" />
      {/* Icosahedral head */}
      <polygon points="200,32 232,52 232,82 200,98 168,82 168,52" fill="#CCFBF1" stroke="#0F766E" strokeWidth="3" className="bio-pulse" />
      {show && (
        <>
          <LabelTag x={232} y={56} tx={324} ty={48} text="الرأس (DNA وبروتين)" />
          <LabelTag x={212} y={124} tx={324} ty={124} text="الذيل والألياف" />
          <LabelTag tx={200} ty={248} text="حقن DNA الفايروس داخل البكتيريا" />
        </>
      )}
    </svg>
  );
}

function Ch3BinaryFissionBacteria({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Step 1 */}
      <rect x="34" y="96" width="76" height="44" rx="22" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2.5" className="bio-pulse" />
      <path d="M52 118 Q72 106 92 118" fill="none" stroke="#BE123C" strokeWidth="2.5" />
      <path d="M116 118 L138 118" stroke="#4338CA" strokeWidth="3" strokeDasharray="4 3" className="bio-flow" />
      {/* Step 2 elongating */}
      <rect x="142" y="96" width="106" height="44" rx="22" fill="#A5B4FC" stroke="#4338CA" strokeWidth="2.5" className="bio-pulse" />
      <line x1="195" y1="96" x2="195" y2="140" stroke="#312E81" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M254 118 L272 118" stroke="#4338CA" strokeWidth="3" strokeDasharray="4 3" className="bio-flow" />
      {/* Step 3 two cells */}
      <rect x="278" y="68" width="84" height="40" rx="20" fill="#818CF8" stroke="#312E81" strokeWidth="2.5" className="bio-drift" />
      <rect x="278" y="128" width="84" height="40" rx="20" fill="#818CF8" stroke="#312E81" strokeWidth="2.5" className="bio-drift" style={{ animationDelay: '0.5s' }} />
      {show && (
        <>
          <LabelTag tx={72} ty={176} text="استطالة الخلية" />
          <LabelTag tx={195} ty={176} text="تخصر وتضاعف DNA" />
          <LabelTag tx={320} ty={194} text="خليتان متماثلتان" />
        </>
      )}
    </svg>
  );
}

function Ch3BacterialConjugation({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Donor cell (F+) */}
      <rect x="34" y="88" width="124" height="72" rx="36" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="3" className="bio-pulse" />
      <circle cx="116" cy="124" r="14" fill="none" stroke="#E11D48" strokeWidth="3" />
      {/* Conjugation bridge (جسر الاقتران) */}
      <rect x="152" y="114" width="96" height="20" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
      <path d="M132 124 L276 124" stroke="#E11D48" strokeWidth="3.5" strokeDasharray="6 6" className="bio-flow" />
      {/* Recipient cell (F-) */}
      <rect x="242" y="88" width="124" height="72" rx="36" fill="#BAE6FD" stroke="#0369A1" strokeWidth="3" className="bio-pulse" style={{ animationDelay: '0.5s' }} />
      {show && (
        <>
          <LabelTag tx={96} ty={68} text="خلية معطية (+F)" />
          <LabelTag tx={200} ty={98} text="جسر الاقتران" />
          <LabelTag tx={304} ty={68} text="خلية مستلمة (-F)" />
          <LabelTag tx={200} ty={208} text="انتقال جزء من البلازميد/الكروموسوم" />
        </>
      )}
    </svg>
  );
}

function Ch3ParameciumFission({ show }: { show: boolean }) {
  const ciliaX = [92, 114, 136, 158, 180, 202, 224, 246, 268, 290, 310];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-swim">
        {ciliaX.map((x, i) => (
          <g key={x}>
            <line x1={x} y1="84" x2={x} y2="66" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" className="bio-cilium" style={{ animationDelay: `${i * 0.09}s` }} />
            <line x1={x} y1="168" x2={x} y2="186" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" className="bio-cilium-alt" style={{ animationDelay: `${i * 0.09}s` }} />
          </g>
        ))}
        {/* Pinching dividing paramecium */}
        <path d="M72 126 C72 86, 146 80, 186 108 Q200 116 214 108 C254 80, 328 86, 328 126 C328 166, 254 172, 214 144 Q200 136 186 144 C146 172, 72 166, 72 126 Z" fill="#BAE6FD" stroke="#0369A1" strokeWidth="3" />
        <ellipse cx="134" cy="126" rx="18" ry="12" fill="#4338CA" className="bio-pulse" />
        <ellipse cx="266" cy="126" rx="18" ry="12" fill="#4338CA" className="bio-pulse" style={{ animationDelay: '0.4s' }} />
        <line x1="200" y1="88" x2="200" y2="164" stroke="#E11D48" strokeWidth="2.5" strokeDasharray="5 5" className="bio-flow" />
      </g>
      {show && (
        <>
          <LabelTag tx={200} ty={34} text="الانشطار الثنائي المستعرض مع حركة الأهداب" />
          <LabelTag tx={200} ty={226} text="تخصر مستعرض يكوّن فردين جديدين" />
        </>
      )}
    </svg>
  );
}

function Ch3ParameciumConjugation({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Two paired paramecia */}
      {[140, 260].map((cx, i) => (
        <g key={cx}>
          <ellipse cx={cx} cy={128} rx="42" ry="74" fill="#BAE6FD" stroke="#0369A1" strokeWidth="3" className="bio-pulse" style={{ animationDelay: `${i * 0.4}s` }} />
          {[-56, -34, -12, 12, 34, 56].map((dy, j) => (
            <line key={dy} x1={i === 0 ? cx - 42 : cx + 42} y1={128 + dy} x2={i === 0 ? cx - 58 : cx + 58} y2={128 + dy} stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" className={i === 0 ? 'bio-flagellum' : 'bio-flagellum-left'} style={{ animationDelay: `${j * 0.1}s` }} />
          ))}
          <circle cx={cx} cy={104} r="14" fill="#4338CA" />
          <circle cx={cx} cy={146} r="7" fill="#E11D48" className="bio-glow" />
        </g>
      ))}
      {/* Protoplasmic bridge */}
      <rect x="178" y="114" width="44" height="28" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
      <path d="M150 128 L250 128" stroke="#E11D48" strokeWidth="3.5" strokeDasharray="5 5" className="bio-flow" />
      {show && (
        <>
          <LabelTag tx={200} ty={34} text="الاقتران في البراميسيوم" />
          <LabelTag tx={200} ty={232} text="تبادل النوى الأولية عبر جسر البروتوبلازم" />
        </>
      )}
    </svg>
  );
}

function Ch3EuglenaFission({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-swim">
        {/* Two whipping flagella splitting longitudinally */}
        <path d="M174 88 C156 62, 184 48, 166 26" fill="none" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" className="bio-flagellum" />
        <path d="M226 88 C244 62, 216 48, 234 26" fill="none" stroke="#15803D" strokeWidth="3.5" strokeLinecap="round" className="bio-flagellum" style={{ animationDelay: '0.35s' }} />
        <path d="M144 128 C144 92, 168 80, 198 106 C230 80, 256 92, 256 128 C256 184, 224 214, 200 214 C176 214, 144 184, 144 128 Z" fill="#86EFAC" stroke="#15803D" strokeWidth="3" />
        <line x1="200" y1="106" x2="200" y2="210" stroke="#BE123C" strokeWidth="2.5" strokeDasharray="5 5" className="bio-flow" />
        <circle cx="176" cy="144" r="11" fill="#4338CA" className="bio-pulse" />
        <circle cx="224" cy="144" r="11" fill="#4338CA" className="bio-pulse" style={{ animationDelay: '0.3s' }} />
      </g>
      {show && (
        <>
          <LabelTag tx={92} ty={46} text="الأسواط المتحركة" />
          <LabelTag tx={200} ty={244} text="الانشطار الطولي في اليوغلينا" />
        </>
      )}
    </svg>
  );
}

function Ch3Alternation({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="200" cy="130" r="76" fill="none" stroke="#16A34A" strokeWidth="4" strokeDasharray="10 8" className="bio-flow" />
      <rect x="130" y="34" width="140" height="40" rx="14" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" className="bio-pulse" />
      <text x="200" y="59" textAnchor="middle" className="text-[11px] font-bold fill-[#14532D]">الطور البوغي (2س)</text>
      <rect x="130" y="186" width="140" height="40" rx="14" fill="#E0E7FF" stroke="#4338CA" strokeWidth="2.5" className="bio-pulse" style={{ animationDelay: '0.6s' }} />
      <text x="200" y="211" textAnchor="middle" className="text-[11px] font-bold fill-[#1E1B4B]">الطور المشيجي (1س)</text>
      {show && (
        <>
          <LabelTag tx={330} ty={130} text="انقسام اختزالي" />
          <LabelTag tx={70} ty={130} text="إخصاب" />
        </>
      )}
    </svg>
  );
}

function Ch3Flower({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Stem & sepals */}
      <rect x="194" y="176" width="12" height="58" fill="#15803D" />
      {/* Petals gently breathing */}
      <g className="bio-pulse">
        <ellipse cx="148" cy="116" rx="46" ry="22" transform="rotate(-28 148 116)" fill="#F9A8D4" stroke="#BE185D" strokeWidth="2" />
        <ellipse cx="252" cy="116" rx="46" ry="22" transform="rotate(28 252 116)" fill="#F9A8D4" stroke="#BE185D" strokeWidth="2" />
      </g>
      {/* Pistil / Carpel (المدقة) */}
      <path d="M186 168 Q174 136 194 114 L194 74 Q200 60 206 74 L206 114 Q226 136 214 168 Z" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
      {/* Pollen tube glowing down */}
      <path d="M200 74 L200 152" stroke="#F59E0B" strokeWidth="3" strokeDasharray="4 4" className="bio-flow" />
      {/* Stamens (الأسدية) */}
      {[164, 236].map((x) => (
        <g key={x} className="bio-drift">
          <line x1={x} y1="158" x2={x} y2="86" stroke="#16A34A" strokeWidth="3" />
          <ellipse cx={x} cy="84" rx="9" ry="5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={200} y={64} tx={200} ty={24} text="الميسم والمدقة (أنبوب اللقاح)" />
          <LabelTag x={164} y={84} tx={92} ty={56} text="المتك (حبوب اللقاح)" />
          <LabelTag x={274} y={118} tx={342} ty={114} text="بتلات" />
          <LabelTag x={200} y={156} tx={298} ty={212} text="المبيض" />
        </>
      )}
    </svg>
  );
}

function Ch3DicotEmbryo({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="80" cy="126" r="24" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" className="bio-pulse" />
      <circle cx="192" cy="126" r="30" fill="#BBF7D0" stroke="#15803D" strokeWidth="2.5" className="bio-pulse" style={{ animationDelay: '0.35s' }} />
      {/* Heart-shaped stage */}
      <path d="M312 162 C276 138, 276 92, 302 92 Q312 92 312 108 Q312 92 322 92 C348 92, 348 138, 312 162 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="3" className="bio-glow" />
      <path d="M106 126 L160 126 M224 126 L274 126" stroke="#15803D" strokeWidth="3" strokeDasharray="5 5" className="bio-flow" />
      {show && (
        <>
          <LabelTag tx={80} ty={184} text="البيضة المخصبة" />
          <LabelTag tx={192} ty={184} text="طور الكرة" />
          <LabelTag tx={312} ty={194} text="طور القلب (الفلقتين)" />
        </>
      )}
    </svg>
  );
}

function Ch3SeedStructure({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Monocot */}
      <rect x="64" y="64" width="106" height="132" rx="44" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" className="bio-pulse" />
      <rect x="82" y="130" width="70" height="44" rx="16" fill="#BBF7D0" stroke="#15803D" strokeWidth="2" />
      {/* Dicot */}
      <ellipse cx="290" cy="130" rx="64" ry="52" fill="#FDE68A" stroke="#92400E" strokeWidth="3" className="bio-pulse" style={{ animationDelay: '0.4s' }} />
      <path d="M290 80 Q278 130 290 180" fill="none" stroke="#92400E" strokeWidth="2.5" />
      <circle cx="290" cy="128" r="12" fill="#22C55E" className="bio-glow" />
      {show && (
        <>
          <LabelTag tx={116} ty={42} text="(أ) ذوات الفلقة الواحدة" />
          <LabelTag tx={290} ty={42} text="(ب) ذوات الفلقتين" />
          <LabelTag tx={200} ty={232} text="السويداء والفلقتان والجنين" />
        </>
      )}
    </svg>
  );
}

function Ch3FruitStructure({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="200" cy="132" r="82" fill="#DC2626" stroke="#7F1D1D" strokeWidth="4" className="bio-pulse" />
      <circle cx="200" cy="132" r="66" fill="#FCA5A5" />
      <circle cx="200" cy="132" r="32" fill="#FEF08A" stroke="#CA8A04" strokeWidth="3" />
      <ellipse cx="200" cy="132" rx="14" ry="18" fill="#78350F" className="bio-glow" />
      {show && (
        <>
          <LabelTag x={282} y={122} tx={356} ty={68} text="الطبقة الخارجية" />
          <LabelTag x={252} y={132} tx={356} ty={132} text="الطبقة الوسطى" />
          <LabelTag x={224} y={154} tx={356} ty={196} text="الداخلية والبذرة" />
        </>
      )}
    </svg>
  );
}

function Ch3InsectRepro({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {[116, 284].map((cx, i) => (
        <g key={cx} className="bio-pulse" style={{ animationDelay: `${i * 0.45}s` }}>
          <ellipse cx={cx} cy="92" rx="28" ry="38" fill={i === 0 ? '#BAE6FD' : '#FBCFE8'} stroke={i === 0 ? '#0369A1' : '#BE185D'} strokeWidth="2.5" />
          <path d={`M${cx} 130 Q${cx} 166 200 182`} fill="none" stroke={i === 0 ? '#0369A1' : '#BE185D'} strokeWidth="4" strokeDasharray="6 4" className="bio-flow" />
        </g>
      ))}
      <circle cx="200" cy="190" r="18" fill="#E0E7FF" stroke="#4338CA" strokeWidth="3" className="bio-glow" />
      {show && (
        <>
          <LabelTag tx={116} ty={38} text="الخصية (ذكري)" />
          <LabelTag tx={284} ty={38} text="المبيض (أنثوي)" />
          <LabelTag tx={200} ty={238} text="قنوات ناقلة وتجمع مشترك" />
        </>
      )}
    </svg>
  );
}

function Ch3HumanMaleRepro({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="152" cy="158" r="24" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="3" className="bio-pulse" />
      <path d="M152 134 C152 72, 248 72, 248 134" fill="none" stroke="#2563EB" strokeWidth="5" strokeDasharray="8 6" className="bio-flow" />
      <ellipse cx="200" cy="128" rx="30" ry="20" fill="#E0E7FF" stroke="#4338CA" strokeWidth="2.5" />
      <circle cx="248" cy="158" r="24" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="3" className="bio-pulse" style={{ animationDelay: '0.4s' }} />
      {show && (
        <>
          <LabelTag tx={200} ty={48} text="الوعاء الناقل والحويصلة المنوية" />
          <LabelTag x={200} y={148} tx={200} ty={242} text="غدة البروستات" />
          <LabelTag x={152} y={182} tx={86} ty={214} text="الخصية والبربخ" />
        </>
      )}
    </svg>
  );
}

function Ch3HumanSperm({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <g className="bio-swim">
        <path
          d="M174 130 C210 102, 232 158, 268 128 C302 98, 326 158, 358 128 C374 114, 384 134, 392 128"
          fill="none"
          stroke="#4338CA"
          strokeWidth="6"
          strokeLinecap="round"
          className="bio-flagellum-left dark:stroke-[#A5B4FC]"
        />
        <rect x="122" y="117" width="54" height="26" rx="12" fill="#E0E7FF" stroke="#312E81" strokeWidth="2.5" />
        {[132, 144, 156, 168].map((x, idx) => (
          <ellipse key={x} cx={x} cy="130" rx="4.2" ry="9.5" fill="#F59E0B" className="bio-glow" style={{ animationDelay: `${idx * 0.22}s` }} />
        ))}
        <ellipse cx="82" cy="130" rx="36" ry="24" fill="#EEF2FF" stroke="#312E81" strokeWidth="3" />
        <path d="M46 130 C46 112, 62 106, 78 106 C70 116, 68 144, 78 154 C62 154, 46 148, 46 130 Z" fill="#6366F1" />
        <ellipse cx="90" cy="130" rx="19" ry="14" fill="#312E81" className="bio-pulse" />
      </g>
      {show && (
        <>
          <LabelTag x={60} y={108} tx={68} ty={44} text="الجسم الطرفي" />
          <LabelTag x={92} y={150} tx={88} ty={230} text="الرأس والنواة" />
          <LabelTag x={150} y={117} tx={184} ty={44} text="القطعة الوسطية" />
          <LabelTag x={300} y={142} tx={312} ty={230} text="الذيل / السوط المتحرك" />
        </>
      )}
    </svg>
  );
}

function Ch3OvarianCycle({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="200" cy="132" r="76" fill="none" stroke="#EC4899" strokeWidth="4" strokeDasharray="10 8" className="bio-flow" />
      <circle cx="200" cy="56" r="16" fill="#FCE7F3" stroke="#BE185D" strokeWidth="2.5" className="bio-pulse" />
      <circle cx="276" cy="132" r="20" fill="#F472B6" stroke="#831843" strokeWidth="2.5" className="bio-glow" />
      <circle cx="200" cy="208" r="22" fill="#FDE047" stroke="#CA8A04" strokeWidth="2.5" className="bio-pulse" style={{ animationDelay: '0.6s' }} />
      <circle cx="124" cy="132" r="14" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
      {show && (
        <>
          <LabelTag tx={200} ty={22} text="حويصلة المبيض النامية" />
          <LabelTag x={296} y={132} tx={356} ty={132} text="الإباضة (اليوم 14)" />
          <LabelTag tx={200} ty={250} text="الجسم الأصفر" />
          <LabelTag x={110} y={132} tx={44} ty={132} text="الجسم الأبيض" />
        </>
      )}
    </svg>
  );
}

export const CHAPTER3_2D: Diagram2DItem[] = [
  { id: 'ch3_spermatogenesis', figureLabel: 'شكل (3-1)', title: 'تكوين النطف في الثدييات', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 91, motionNote: 'مسار الانقسام وتحوّل النطف', render: (s) => <Ch3Spermatogenesis show={s} /> },
  { id: 'ch3_oogenesis', figureLabel: 'شكل (3-2)', title: 'تكوين البيوض في الثدييات', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 92, motionNote: 'تكون البيضة الناضجة والأجسام القطبية', render: (s) => <Ch3Oogenesis show={s} /> },
  { id: 'ch3_bacteriophage', figureLabel: 'شكل (3-3)', title: 'التكاثر في الفيروسات (البلعم البكتيري)', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 93, motionNote: 'حقن DNA الفايروس في البكتيريا', render: (s) => <Ch3Bacteriophage show={s} /> },
  { id: 'ch3_binary_fission_bacteria', figureLabel: 'شكل (3-4)', title: 'التكاثر اللاجنسي في البكتيريا (الانشطار الثنائي)', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 95, motionNote: 'استطالة وتخصر البكتيريا إلى خليتين', render: (s) => <Ch3BinaryFissionBacteria show={s} /> },
  { id: 'ch3_bacterial_conjugation', figureLabel: 'شكل (3-5)', title: 'الاقتران البكتيري في بكتيريا القولون', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 96, motionNote: 'انتقال البلازميد عبر جسر الاقتران', render: (s) => <Ch3BacterialConjugation show={s} /> },
  { id: 'ch3_paramecium_fission', figureLabel: 'شكل (3-7)', title: 'الانقسام أو الانشطار الثنائي في البراميسيوم', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 99, motionNote: 'تموّج الأهداب والتخصر المستعرض', render: (s) => <Ch3ParameciumFission show={s} /> },
  { id: 'ch3_paramecium_conjugation', figureLabel: 'شكل (3-8)', title: 'الاقتران في البراميسيوم', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 99, motionNote: 'حركة الأهداب وتبادل النوى الأولية', render: (s) => <Ch3ParameciumConjugation show={s} /> },
  { id: 'ch3_euglena_fission', figureLabel: 'شكل (3-9)', title: 'الانقسام أو الانشطار الطولي في اليوغلينا', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 100, motionNote: 'تموّج الأسواط والانقسام الطولي', render: (s) => <Ch3EuglenaFission show={s} /> },
  { id: 'ch3_alternation_of_generations', figureLabel: 'شكل (3-11)', title: 'تعاقب الأجيال في تكاثر النباتات', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 103, motionNote: 'دوران الطور البوغي والمشيجي', render: (s) => <Ch3Alternation show={s} /> },
  { id: 'ch3_flower_structure', figureLabel: 'شكل (3-15)', title: 'تركيب الزهرة', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 107, motionNote: 'نزول أنبوب اللقاح داخل المدقة', render: (s) => <Ch3Flower show={s} /> },
  { id: 'ch3_dicot_embryo', figureLabel: 'شكل (3-18)', title: 'التكوين الجيني لنبات من ذوات الفلقتين', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 114, motionNote: 'تطور الجنين حتى طور القلب', render: (s) => <Ch3DicotEmbryo show={s} /> },
  { id: 'ch3_seed_structure', figureLabel: 'شكل (3-19)', title: 'تركيب البذور: (أ) ذوات الفلقة الواحدة (ب) ذوات الفلقتين', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 115, motionNote: 'نبض الجنين والسويداء', render: (s) => <Ch3SeedStructure show={s} /> },
  { id: 'ch3_fruit_structure', figureLabel: 'شكل (3-21)', title: 'تركيب الثمرة', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 117, motionNote: 'تمييز طبقات الثمرة الثلاث', render: (s) => <Ch3FruitStructure show={s} /> },
  { id: 'ch3_insect_reproduction', figureLabel: 'شكل (3-33)', title: 'جهاز التكاثر الذكري والأنثوي في الحشرات', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 120, motionNote: 'مسار الأمشاج داخل القنوات', render: (s) => <Ch3InsectRepro show={s} /> },
  { id: 'ch3_human_male_repro', figureLabel: 'شكل (3-37)', title: 'الجهاز التناسلي الذكري في الإنسان', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 124, motionNote: 'حركة النطف عبر الوعاء الناقل', render: (s) => <Ch3HumanMaleRepro show={s} /> },
  { id: 'ch3_human_sperm', figureLabel: 'شكل (3-39)', title: 'نطفة الإنسان الناضجة', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 127, motionNote: 'سباحة وتموّج السوط ونبض المايتوكوندريا', render: (s) => <Ch3HumanSperm show={s} /> },
  { id: 'ch3_ovarian_cycle', figureLabel: 'شكل (3-41)', title: 'أحداث الدورة المبيضية في أنثى الإنسان الناضجة جنسياً', chapterNumber: 3, chapterTitle: 'التكاثر', pageNumber: 131, motionNote: 'تتابع الحويصلة والإباضة والجسم الأصفر', render: (s) => <Ch3OvarianCycle show={s} /> },
];
