import { LabelTag, type Diagram2DItem } from './shared';

function Ch2Phloem({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Sieve tube (أنبوبة منخلية) */}
      <rect x="132" y="34" width="68" height="192" rx="10" fill="#DCFCE7" stroke="#15803D" strokeWidth="3.5" />
      {/* Sieve plates */}
      {[86, 174].map((y) => (
        <g key={y}>
          <line x1="132" y1={y} x2="200" y2={y} stroke="#14532D" strokeWidth="5" strokeDasharray="8 6" />
        </g>
      ))}
      {/* Flowing sap */}
      <path d="M166 44 L166 218" stroke="#16A34A" strokeWidth="4" strokeDasharray="8 10" className="bio-flow" />
      {/* Companion cell (خلية مرافقة) */}
      <rect x="208" y="88" width="54" height="84" rx="12" fill="#BBF7D0" stroke="#15803D" strokeWidth="3" className="bio-pulse" />
      <circle cx="235" cy="130" r="11" fill="#4C1D95" className="bio-glow" />
      {/* Phloem fibers */}
      <rect x="82" y="42" width="40" height="176" rx="18" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
      {show && (
        <>
          <LabelTag x={166} y={86} tx={86} ty={28} text="صفيحة منخلية" />
          <LabelTag x={262} y={128} tx={328} ty={124} text="خلية مرافقة" />
          <LabelTag x={102} y={178} tx={78} ty={244} text="ألياف اللحاء" />
          <LabelTag x={166} y={222} tx={228} ty={244} text="انتقال الغذاء بالأنبوبة" />
        </>
      )}
    </svg>
  );
}

function Ch2SimpleSquamous({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="154" width="312" height="16" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {[48, 126, 204, 282].map((x, i) => (
        <g key={x} className="bio-pulse" style={{ animationDelay: `${i * 0.3}s` }}>
          <path d={`M${x} 152 Q${x + 38} 112 ${x + 74} 152 Z`} fill="#E0E7FF" stroke="#4338CA" strokeWidth="2.5" />
          <ellipse cx={x + 37} cy="140" rx="13" ry="5" fill="#312E81" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={163} y={136} tx={160} ty={70} text="خلايا حرشفية مسطحة ونواة مسطحة" />
          <LabelTag x={260} y={170} tx={260} ty={214} text="غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2SimpleCuboidal({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="162" width="312" height="16" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {[50, 126, 202, 278].map((x, i) => (
        <g key={x} className="bio-pulse" style={{ animationDelay: `${i * 0.3}s` }}>
          <rect x={x} y="92" width="70" height="68" rx="6" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="2.5" />
          <circle cx={x + 35} cy="126" r="13" fill="#4C1D95" className="bio-glow" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={160} y={92} tx={160} ty={48} text="خلايا مكعبية الشكل (نواة كروية مركزية)" />
          <LabelTag x={200} y={178} tx={200} ty={220} text="غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2SimpleColumnar({ show }: { show: boolean }) {
  const cols = [58, 128, 198, 268];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="182" width="312" height="16" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {cols.map((x, i) => (
        <g key={x}>
          {/* Waving cilia on top (أهداب متحركة) */}
          {[12, 26, 40, 54].map((dx, j) => (
            <path
              key={dx}
              d={`M${x + dx} 74 C${x + dx - 3} 62, ${x + dx + 3} 52, ${x + dx} 42`}
              fill="none"
              stroke="#4338CA"
              strokeWidth="2.3"
              strokeLinecap="round"
              className="bio-cilium dark:stroke-[#A5B4FC]"
              style={{ animationDelay: `${((i * 4 + j) * 0.08).toFixed(2)}s` }}
            />
          ))}
          <rect x={x} y="74" width="66" height="106" rx="6" fill="#BAE6FD" stroke="#0369A1" strokeWidth="2.5" />
          <ellipse cx={x + 33} cy="144" rx="11" ry="18" fill="#1E3A8A" className="bio-pulse" style={{ animationDelay: `${i * 0.25}s` }} />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={180} y={42} tx={180} ty={20} text="أهداب متحركة" />
          <LabelTag x={160} y={144} tx={116} ty={230} text="نواة بيضوية قرب القاعدة" />
          <LabelTag x={280} y={198} tx={286} ty={230} text="غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2Pseudostratified({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="182" width="312" height="16" rx="6" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {/* Tall ciliated cells at varying heights */}
      {[54, 114, 174, 234, 294].map((x, i) => (
        <g key={x}>
          {[10, 24, 38].map((dx, j) => (
            <path
              key={dx}
              d={`M${x + dx} 72 C${x + dx - 3} 60, ${x + dx + 3} 50, ${x + dx} 40`}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="bio-cilium dark:stroke-[#7DD3FC]"
              style={{ animationDelay: `${((i * 3 + j) * 0.09).toFixed(2)}s` }}
            />
          ))}
          <rect x={x} y="72" width="52" height="108" rx="7" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2.5" />
          <ellipse cx={x + 26} cy={i % 2 === 0 ? 116 : 148} rx="9" ry="13" fill="#312E81" className="bio-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={200} y={40} tx={200} ty={20} text="أهداب + أنوية بمستويات مختلفة" />
          <LabelTag x={200} y={198} tx={200} ty={232} text="غشاء قاعدي واحد (جميع الخلايا تستند إليه)" />
        </>
      )}
    </svg>
  );
}

function Ch2StratifiedSquamous({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="186" width="312" height="14" rx="5" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {/* Bottom cuboidal layer */}
      {[50, 110, 170, 230, 290].map((x, i) => (
        <rect key={`b-${x}`} x={x} y="146" width="56" height="38" rx="4" fill="#A5B4FC" stroke="#312E81" strokeWidth="2" className="bio-pulse" style={{ animationDelay: `${i * 0.18}s` }} />
      ))}
      {/* Middle polygonal layer */}
      {[60, 128, 196, 264].map((x) => (
        <rect key={`m-${x}`} x={x} y="112" width="62" height="32" rx="6" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      ))}
      {/* Top flattened squamous layer */}
      {[52, 130, 208, 286].map((x, i) => (
        <path key={`t-${x}`} d={`M${x} 110 Q${x + 34} 84 ${x + 68} 110 Z`} fill="#EEF2FF" stroke="#4F46E5" strokeWidth="2" className="bio-drift" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={44} text="طبقة سطحية حرشفية متقرنة/غير متقرنة" />
          <LabelTag tx={200} ty={230} text="طبقة قاعدية مكعبة/عمودية على غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2StratifiedCuboidal({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="182" width="312" height="14" rx="5" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {[0, 1].map((row) =>
        [68, 136, 204, 272].map((x, i) => (
          <g key={`${row}-${x}`} className="bio-pulse" style={{ animationDelay: `${(row * 4 + i) * 0.15}s` }}>
            <rect x={x} y={row === 0 ? 74 : 130} width="60" height="50" rx="6" fill={row === 0 ? '#FDE68A' : '#FCD34D'} stroke="#B45309" strokeWidth="2.5" />
            <circle cx={x + 30} cy={row === 0 ? 99 : 155} r="9" fill="#78350F" />
          </g>
        )),
      )}
      {show && (
        <>
          <LabelTag tx={200} ty={44} text="طبقتان من خلايا مكعبية (الغدد العرقية)" />
          <LabelTag tx={200} ty={226} text="غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2StratifiedColumnar({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="184" width="312" height="14" rx="5" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
      {[64, 130, 196, 262].map((x) => (
        <rect key={`b-${x}`} x={x} y="142" width="60" height="40" rx="6" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2" />
      ))}
      {[64, 130, 196, 262].map((x, i) => (
        <g key={`t-${x}`} className="bio-pulse" style={{ animationDelay: `${i * 0.25}s` }}>
          <rect x={x} y="68" width="60" height="72" rx="6" fill="#F9A8D4" stroke="#9D174D" strokeWidth="2.5" />
          <ellipse cx={x + 30} cy="108" rx="8" ry="13" fill="#500724" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={38} text="خلايا سطحية عمودية وقاعدية مكعبة" />
          <LabelTag tx={200} ty={226} text="غشاء قاعدي" />
        </>
      )}
    </svg>
  );
}

function Ch2Adipose({ show }: { show: boolean }) {
  const cells = [
    [118, 96, 36],
    [194, 86, 38],
    [274, 102, 34],
    [144, 162, 38],
    [228, 162, 40],
  ];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {cells.map(([cx, cy, r], i) => (
        <g key={i} className="bio-pulse" style={{ animationDelay: `${i * 0.35}s` }}>
          <circle cx={cx} cy={cy} r={r} fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
          <circle cx={cx} cy={cy} r={r - 7} fill="#FEF9C3" />
          {/* Flattened peripheral nucleus */}
          <ellipse cx={cx + r - 6} cy={cy} rx="3.5" ry="9" fill="#78350F" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag x={194} y={86} tx={194} ty={26} text="قطيرة دهنية كبيرة" />
          <LabelTag x={264} y={162} tx={328} ty={164} text="نواة محيطية مسطحة" />
        </>
      )}
    </svg>
  );
}

function Ch2Reticular({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <path d="M56 72 L166 132 L344 76 M78 196 L186 124 L322 192 M116 48 L224 214 M284 48 L174 212" fill="none" stroke="#6366F1" strokeWidth="3" strokeDasharray="8 4" className="bio-flow" />
      {[[166, 132], [238, 108], [134, 158], [268, 166], [198, 72]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="10" fill="#A5B4FC" stroke="#312E81" strokeWidth="2" className="bio-glow" style={{ animationDelay: `${i * 0.3}s` }} />
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={30} text="ألياف شبكية متشابكة" />
          <LabelTag tx={200} ty={238} text="خلايا شبكية (الكبد ونقي العظم)" />
        </>
      )}
    </svg>
  );
}

function Ch2Mucous({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="44" y="48" width="312" height="164" rx="28" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
      {[[120, 106], [204, 126], [282, 96], [156, 174], [256, 170]].map(([cx, cy], i) => (
        <g key={i} className="bio-drift" style={{ animationDelay: `${i * 0.4}s` }}>
          <path d={`M${cx - 26} ${cy} Q${cx} ${cy - 10} ${cx + 26} ${cy} M${cx} ${cy - 22} Q${cx + 8} ${cy} ${cx} ${cy + 22}`} stroke="#4338CA" strokeWidth="2.2" fill="none" />
          <circle cx={cx} cy={cy} r="7" fill="#4338CA" />
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={28} text="مادة بينية جيلاتينية (هلام وارتون)" />
          <LabelTag tx={200} ty={238} text="أرومات ليفية نجمية (الحبل السري)" />
        </>
      )}
    </svg>
  );
}

function Ch2DenseRegular({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {[74, 108, 142, 176].map((y, i) => (
        <path
          key={y}
          d={`M40 ${y} Q120 ${y - 14} 200 ${y} T360 ${y}`}
          fill="none"
          stroke="#EC4899"
          strokeWidth="12"
          strokeLinecap="round"
          className="bio-drift"
          style={{ animationDelay: `${i * 0.28}s` }}
        />
      ))}
      {[[104, 92], [244, 124], [154, 158], [296, 160]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="14" ry="4" fill="#312E81" className="bio-pulse" />
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={36} text="حزم ألياف بيض (مغراوية) منتظمة" />
          <LabelTag tx={200} ty={226} text="نوى الأرومات الليفية بين الحزم (الأوتار)" />
        </>
      )}
    </svg>
  );
}

function Ch2CompactBone({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {[96, 76, 56, 36].map((r, i) => (
        <circle
          key={r}
          cx="200"
          cy="130"
          r={r}
          fill={i === 3 ? '#FDE68A' : 'none'}
          stroke="#92400E"
          strokeWidth={i === 0 ? 4 : 2.5}
          className="bio-pulse"
          style={{ animationDelay: `${i * 0.25}s` }}
        />
      ))}
      {/* Haversian canal */}
      <circle cx="200" cy="130" r="16" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2.5" className="bio-glow" />
      {/* Osteocytes in lacunae */}
      {Array.from({ length: 12 }, (_, i) => {
        const rad = (i * Math.PI * 2) / 12;
        const r = i % 2 === 0 ? 56 : 76;
        return (
          <ellipse
            key={i}
            cx={200 + Math.cos(rad) * r}
            cy={130 + Math.sin(rad) * r}
            rx="6"
            ry="3"
            transform={`rotate(${(i * 30) + 90} ${200 + Math.cos(rad) * r} ${130 + Math.sin(rad) * r})`}
            fill="#451A03"
          />
        );
      })}
      {show && (
        <>
          <LabelTag x={200} y={114} tx={72} ty={24} text="قناة هافرس" />
          <LabelTag x={256} y={96} tx={320} ty={24} text="صفائح عظمية" />
          <LabelTag x={276} y={130} tx={320} ty={242} text="خلايا عظمية ضمن محافظ" />
        </>
      )}
    </svg>
  );
}

function Ch2BloodCells({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Red blood cells drifting */}
      {[[92, 92], [136, 152], [294, 158]].map(([cx, cy], i) => (
        <g key={i} className="bio-drift" style={{ animationDelay: `${i * 0.45}s` }}>
          <circle cx={cx} cy={cy} r="24" fill="#DC2626" stroke="#991B1B" strokeWidth="2.5" />
          <circle cx={cx} cy={cy} r="10" fill="#FCA5A5" fillOpacity="0.65" />
        </g>
      ))}
      {/* White blood cell (lobed nucleus) */}
      <g className="bio-pulse">
        <circle cx="212" cy="108" r="30" fill="#EEF2FF" stroke="#4338CA" strokeWidth="3" />
        <circle cx="202" cy="102" r="9" fill="#4338CA" />
        <circle cx="222" cy="102" r="8" fill="#4338CA" />
        <circle cx="212" cy="120" r="8" fill="#4338CA" />
      </g>
      {/* Platelets */}
      {[[292, 82], [312, 96], [284, 98]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="7" ry="4" fill="#7C3AED" className="bio-glow" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {show && (
        <>
          <LabelTag x={92} y={116} tx={92} ty={220} text="كريات دم حمر" />
          <LabelTag x={212} y={78} tx={212} ty={28} text="كرية دم بيض" />
          <LabelTag x={302} y={82} tx={324} ty={40} text="صفيحات دموية" />
        </>
      )}
    </svg>
  );
}

function Ch2Muscles({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {/* Skeletal (striated, multinucleated) */}
      <g className="bio-pulse">
        <rect x="44" y="42" width="312" height="44" rx="14" fill="#FCA5A5" stroke="#991B1B" strokeWidth="2.5" />
        {[80, 120, 160, 200, 240, 280, 320].map((x) => (
          <line key={x} x1={x} y1="44" x2={x} y2="84" stroke="#7F1D1D" strokeWidth="3" />
        ))}
        <ellipse cx="96" cy="52" rx="10" ry="3.5" fill="#1E1B4B" />
        <ellipse cx="268" cy="76" rx="10" ry="3.5" fill="#1E1B4B" />
      </g>
      {/* Cardiac (branched + intercalated discs) */}
      <g className="bio-pulse" style={{ animationDelay: '0.45s' }}>
        <path d="M44 128 L160 128 L200 108 L356 108 M160 128 L200 148 L356 148" fill="none" stroke="#F87171" strokeWidth="20" strokeLinecap="round" />
        <line x1="128" y1="118" x2="128" y2="138" stroke="#1E1B4B" strokeWidth="4" />
        <line x1="256" y1="98" x2="256" y2="118" stroke="#1E1B4B" strokeWidth="4" />
        <circle cx="294" cy="148" r="6" fill="#1E1B4B" />
      </g>
      {/* Smooth (spindle shaped) */}
      <g className="bio-pulse" style={{ animationDelay: '0.9s' }}>
        <path d="M64 210 Q200 186 336 210 Q200 234 64 210 Z" fill="#FDBA74" stroke="#C2410C" strokeWidth="2.5" />
        <ellipse cx="200" cy="210" rx="14" ry="5" fill="#1E1B4B" />
      </g>
      {show && (
        <>
          <LabelTag tx={200} ty={24} text="العضلة الهيكلية (مخططة متعددة الأنوية)" />
          <LabelTag tx={200} ty={172} text="العضلة القلبية (متفرعة + أقراص بينية)" />
          <LabelTag tx={200} ty={254} text="العضلة الملساء (مغزلية وحيدة النواة)" />
        </>
      )}
    </svg>
  );
}

export const CHAPTER2_2D: Diagram2DItem[] = [
  { id: 'ch2_phloem', figureLabel: 'شكل (2-6)', title: 'نسيج اللحاء', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 57, motionNote: 'جريان العصارة داخل الأنبوبة المنخلية', render: (s) => <Ch2Phloem show={s} /> },
  { id: 'ch2_simple_squamous', figureLabel: 'شكل (2-7 ب)', title: 'النسيج الظهاري الحرشفي البسيط (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 60, motionNote: 'نبض الخلايا المسطحة على الغشاء القاعدي', render: (s) => <Ch2SimpleSquamous show={s} /> },
  { id: 'ch2_simple_cuboidal', figureLabel: 'شكل (2-8 ب)', title: 'النسيج الظهاري المكعبي البسيط (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 60, motionNote: 'نبض الأنوية الكروية المركزية', render: (s) => <Ch2SimpleCuboidal show={s} /> },
  { id: 'ch2_simple_columnar', figureLabel: 'شكل (2-9 ب)', title: 'النسيج الظهاري العمودي المهدب البسيط (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 61, motionNote: 'تموّج الأهداب العلوية المتناسق', render: (s) => <Ch2SimpleColumnar show={s} /> },
  { id: 'ch2_pseudostratified', figureLabel: 'شكل (2-10 ب)', title: 'النسيج الظهاري العمودي المطبق الكاذب المهدب (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 61, motionNote: 'موجة أهداب القصبة الهوائية', render: (s) => <Ch2Pseudostratified show={s} /> },
  { id: 'ch2_stratified_squamous', figureLabel: 'شكل (2-11 ب)', title: 'النسيج الظهاري المطبق الحرشفي (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 63, motionNote: 'تجدد الطبقات الحرشفية السطحية', render: (s) => <Ch2StratifiedSquamous show={s} /> },
  { id: 'ch2_stratified_cuboidal', figureLabel: 'شكل (2-12)', title: 'النسيج الظهاري المطبق المكعبي', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 63, motionNote: 'نبض طبقتي الخلايا المكعبية', render: (s) => <Ch2StratifiedCuboidal show={s} /> },
  { id: 'ch2_stratified_columnar', figureLabel: 'شكل (2-13 ب)', title: 'النسيج الظهاري المطبق العمودي (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 64, motionNote: 'نبض الخلايا السطحية العمودية', render: (s) => <Ch2StratifiedColumnar show={s} /> },
  { id: 'ch2_adipose', figureLabel: 'شكل (2-16 ب)', title: 'النسيج الضام الشحمي (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 70, motionNote: 'نبض القطيرات الدهنية', render: (s) => <Ch2Adipose show={s} /> },
  { id: 'ch2_reticular', figureLabel: 'شكل (2-17 ب)', title: 'النسيج الضام الشبكي (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 70, motionNote: 'تدفق وإضاءة الشبكة الليفية', render: (s) => <Ch2Reticular show={s} /> },
  { id: 'ch2_mucous', figureLabel: 'شكل (2-18 ب)', title: 'النسيج الضام المخاطاني (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 70, motionNote: 'طفو الأرومات الليفية النجمية', render: (s) => <Ch2Mucous show={s} /> },
  { id: 'ch2_dense_regular', figureLabel: 'شكل (2-19)', title: 'النسيج الضام المغراوي الكثيف المنتظم', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 71, motionNote: 'انسياب حزم الألياف المغراوية', render: (s) => <Ch2DenseRegular show={s} /> },
  { id: 'ch2_compact_bone', figureLabel: 'شكل (2-23 أ)', title: 'العظم المصمت (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 73, motionNote: 'نبض قناة هافرس والصفائح العظمية', render: (s) => <Ch2CompactBone show={s} /> },
  { id: 'ch2_blood_cells', figureLabel: 'شكل (2-25)', title: 'خلايا الدم في الإنسان', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 75, motionNote: 'حركة الكريات الحمر والبيض والصفيحات', render: (s) => <Ch2BloodCells show={s} /> },
  { id: 'ch2_muscles', figureLabel: 'شكل (2-26 ب)', title: 'أنواع العضلات: الهيكلية، القلبية، الملساء (رسم تخطيطي)', chapterNumber: 2, chapterTitle: 'الأنسجة', pageNumber: 79, motionNote: 'انقباض متناوب للعضلات الثلاث', render: (s) => <Ch2Muscles show={s} /> },
];
