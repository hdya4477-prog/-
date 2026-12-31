import { LabelTag, type Diagram2DItem } from './shared';

function Ch5Monohybrid({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <circle cx="110" cy="74" r="28" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" className="bio-pulse" />
      <text x="110" y="79" textAnchor="middle" className="text-[14px] font-bold fill-[#14532D]">TT</text>
      <text x="200" y="79" textAnchor="middle" className="text-[18px] font-bold fill-[#4338CA]">×</text>
      <circle cx="290" cy="74" r="28" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="3" className="bio-pulse" style={{ animationDelay: '0.4s' }} />
      <text x="290" y="79" textAnchor="middle" className="text-[14px] font-bold fill-[#7F1D1D]">tt</text>
      <path d="M126 98 L184 156 M274 98 L216 156" stroke="#4338CA" strokeWidth="3" strokeDasharray="6 6" className="bio-flow" />
      <circle cx="200" cy="182" r="32" fill="#E0E7FF" stroke="#4338CA" strokeWidth="3.5" className="bio-glow" />
      <text x="200" y="187" textAnchor="middle" className="text-[15px] font-bold fill-[#1E1B4B]">Tt</text>
      {show && (
        <>
          <LabelTag tx={110} ty={34} text="طويل نقي (P1)" />
          <LabelTag tx={290} ty={34} text="قصير نقي (P1)" />
          <LabelTag tx={200} ty={238} text="الجيل الأول (F1): 100% طويل هجين" />
        </>
      )}
    </svg>
  );
}

function Ch5Segregation({ show }: { show: boolean }) {
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <rect x="150" y="42" width="100" height="48" rx="16" fill="#E0E7FF" stroke="#4338CA" strokeWidth="3" className="bio-pulse" />
      <text x="200" y="72" textAnchor="middle" className="text-[16px] font-bold fill-[#1E1B4B]">T  t</text>
      <path d="M180 90 L118 164 M220 90 L282 164" stroke="#6366F1" strokeWidth="3.5" strokeDasharray="7 5" className="bio-flow" />
      <circle cx="110" cy="186" r="28" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" className="bio-drift" />
      <text x="110" y="191" textAnchor="middle" className="text-[16px] font-bold fill-[#14532D]">T</text>
      <circle cx="290" cy="186" r="28" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" className="bio-drift" style={{ animationDelay: '0.5s' }} />
      <text x="290" y="191" textAnchor="middle" className="text-[16px] font-bold fill-[#78350F]">t</text>
      {show && (
        <>
          <LabelTag tx={200} ty={26} text="فرد هجين (Tt)" />
          <LabelTag tx={200} ty={238} text="انعزال الأليلين عند تكوين الأمشاج (قانون مندل الأول)" />
        </>
      )}
    </svg>
  );
}

function Ch5Punnett({ show }: { show: boolean }) {
  const cells = [
    { x: 136, y: 84, text: 'TT', bg: '#DCFCE7' },
    { x: 212, y: 84, text: 'Tt', bg: '#E0E7FF' },
    { x: 136, y: 146, text: 'Tt', bg: '#E0E7FF' },
    { x: 212, y: 146, text: 'tt', bg: '#FEE2E2' },
  ];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      <text x="174" y="70" textAnchor="middle" className="text-[14px] font-bold fill-[#15803D]">T</text>
      <text x="250" y="70" textAnchor="middle" className="text-[14px] font-bold fill-[#B91C1C]">t</text>
      <text x="114" y="120" textAnchor="middle" className="text-[14px] font-bold fill-[#15803D]">T</text>
      <text x="114" y="182" textAnchor="middle" className="text-[14px] font-bold fill-[#B91C1C]">t</text>
      {cells.map((c, i) => (
        <g key={i}>
          <rect x={c.x} y={c.y} width="76" height="62" rx="8" fill={c.bg} stroke="#312E81" strokeWidth="2.5" className="bio-glow" style={{ animationDelay: `${i * 0.3}s` }} />
          <text x={c.x + 38} y={c.y + 37} textAnchor="middle" className="text-[15px] font-bold fill-[#1E1B4B]">
            {c.text}
          </text>
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={34} text="مربع بونيت (Tt × Tt)" />
          <LabelTag tx={200} ty={238} text="النسبة المظهرية 3 : 1  |  الطرازية 1 : 2 : 1" />
        </>
      )}
    </svg>
  );
}

function Ch5Mutations({ show }: { show: boolean }) {
  const normal = ['A', 'U', 'G', 'C', 'G', 'A', 'U', 'U'];
  const mutated = ['A', 'U', 'G', 'A', 'G', 'A', 'U', 'U'];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {normal.map((b, i) => (
        <g key={`n-${i}`}>
          <rect x={54 + i * 37} y="76" width="31" height="32" rx="6" fill="#E0E7FF" stroke="#4338CA" strokeWidth="2" />
          <text x={69 + i * 37} y="97" textAnchor="middle" className="text-[12px] font-bold fill-[#1E1B4B]">{b}</text>
        </g>
      ))}
      <path d="M180 112 L180 144" stroke="#DC2626" strokeWidth="3.5" strokeDasharray="4 4" className="bio-flow" />
      {mutated.map((b, i) => (
        <g key={`m-${i}`} className={i === 3 ? 'bio-glow' : ''}>
          <rect x={54 + i * 37} y="148" width="31" height="32" rx="6" fill={i === 3 ? '#FEE2E2' : '#F1F5F9'} stroke={i === 3 ? '#DC2626' : '#64748B'} strokeWidth="2" />
          <text x={69 + i * 37} y="169" textAnchor="middle" className={`text-[12px] font-bold ${i === 3 ? 'fill-[#991B1B]' : 'fill-[#1E293B]'}`}>{b}</text>
        </g>
      ))}
      {show && (
        <>
          <LabelTag tx={200} ty={56} text="التسلسل الطبيعي قبل الطفرة" />
          <LabelTag tx={180} ty={214} text="طفرة استبدال / إزاحة في القاعدة" />
        </>
      )}
    </svg>
  );
}

function Ch5ChromTypes({ show }: { show: boolean }) {
  const types = [
    { x: 76, cy: 124, label: 'وسيط' },
    { x: 158, cy: 102, label: 'شبه وسيط' },
    { x: 242, cy: 84, label: 'طرفي' },
    { x: 324, cy: 66, label: 'نهائي' },
  ];
  return (
    <svg viewBox="-26 -14 452 288" className="w-full h-full">
      {types.map((t, i) => (
        <g key={t.label}>
          <g className="bio-drift" style={{ animationDelay: `${i * 0.25}s` }}>
            <rect x={t.x - 10} y="62" width="20" height="124" rx="10" fill="#6366F1" stroke="#312E81" strokeWidth="2" />
            <circle cx={t.x} cy={t.cy} r="9" fill="#F59E0B" stroke="#92400E" strokeWidth="2" className="bio-glow" />
          </g>
          {show && <LabelTag tx={t.x} ty={218} text={t.label} />}
        </g>
      ))}
      {show && <LabelTag tx={200} ty={34} text="أنواع الكروموسومات حسب موقع الجزء المركزي" />}
    </svg>
  );
}

export const CHAPTER5_2D: Diagram2DItem[] = [
  { id: 'ch5_monohybrid_cross', figureLabel: 'شكل (5-6)', title: 'التهجين الأحادي وطرق استخدام الرموز الوراثية', chapterNumber: 5, chapterTitle: 'الوراثة', pageNumber: 174, motionNote: 'اتحاد الأمشاج وظهور الجيل الأول', render: (s) => <Ch5Monohybrid show={s} /> },
  { id: 'ch5_segregation', figureLabel: 'شكل (5-7)', title: 'انعزال الجين تبعاً لقانون مندل الأول', chapterNumber: 5, chapterTitle: 'الوراثة', pageNumber: 177, motionNote: 'انعزال الأليلين نحو الأمشاج', render: (s) => <Ch5Segregation show={s} /> },
  { id: 'ch5_punnett_square', figureLabel: 'شكل (5-8)', title: 'استخدام مربع بونيت في التهجين الأحادي', chapterNumber: 5, chapterTitle: 'الوراثة', pageNumber: 179, motionNote: 'توزيع الاحتمالات الوراثية', render: (s) => <Ch5Punnett show={s} /> },
  { id: 'ch5_gene_mutations', figureLabel: 'شكل (5-30)', title: 'الطفرات الجينية (طفرة الإزاحة والاستبدال)', chapterNumber: 5, chapterTitle: 'الوراثة', pageNumber: 202, motionNote: 'إضاءة موقع الطفرة الجينية', render: (s) => <Ch5Mutations show={s} /> },
  { id: 'ch5_chromosome_types', figureLabel: 'شكل (5-33)', title: 'أنواع الكروموسومات حسب موقع السنترومير', chapterNumber: 5, chapterTitle: 'الوراثة', pageNumber: 208, motionNote: 'نبض موقع الجزء المركزي', render: (s) => <Ch5ChromTypes show={s} /> },
];
