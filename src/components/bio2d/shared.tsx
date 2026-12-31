import type { ReactNode } from 'react';

export interface Diagram2DItem {
  id: string;
  figureLabel: string;
  title: string;
  chapterNumber: 1 | 2 | 3 | 5;
  chapterTitle: string;
  pageNumber: number;
  motionNote: string;
  render: (showLabels: boolean) => ReactNode;
}

export const labelClass =
  'text-[10px] font-bold fill-[#1E1B4B] dark:fill-[#EEF2FF] select-none';

export const subLabelClass =
  'text-[9px] font-semibold fill-[#4338CA] dark:fill-[#C7D2FE] select-none';

export const ptrProps = {
  stroke: '#475569',
  strokeWidth: 1.25,
  strokeDasharray: '3 2.5',
  strokeLinecap: 'round' as const,
  className: 'dark:stroke-[#94A3B8]',
};

function estimateLabelWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    if (ch === ' ') width += 3.2;
    else if (/[a-zA-Z0-9()+\-/:]/.test(ch)) width += 5.4;
    else width += 5.8;
  }
  return Math.max(30, Math.round(width + 10));
}

export function LabelTag({
  x,
  y,
  tx,
  ty,
  text,
  anchor = 'middle',
}: {
  x?: number;
  y?: number;
  tx: number;
  ty: number;
  text: string;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const width = estimateLabelWidth(text);
  const height = 16;

  // Keep the entire label pill comfortably inside the expanded viewBox (-26..426, -14..274)
  const minCenter = -18 + width / 2;
  const maxCenter = 418 - width / 2;

  let centerX = tx;
  if (anchor === 'start') centerX = tx + width / 2;
  else if (anchor === 'end') centerX = tx - width / 2;

  const clampedCenterX =
    width >= 420 ? 200 : Math.max(minCenter, Math.min(maxCenter, centerX));
  const rectX = clampedCenterX - width / 2;
  const safeTy = Math.max(4, Math.min(264, ty));
  const rectY = safeTy - 12;

  // Leader line attaches cleanly to the edge of the pill facing the target point
  const lineEndY =
    y !== undefined
      ? y > safeTy
        ? rectY + height
        : y < rectY
          ? rectY
          : rectY + height / 2
      : safeTy;

  return (
    <g>
      {x !== undefined && y !== undefined && (
        <>
          <line x1={x} y1={y} x2={clampedCenterX} y2={lineEndY} {...ptrProps} />
          <circle
            cx={x}
            cy={y}
            r="2.4"
            className="fill-[#4338CA] dark:fill-[#A5B4FC]"
          />
        </>
      )}
      <rect
        x={rectX}
        y={rectY}
        width={width}
        height={height}
        rx="4"
        className="fill-white/95 dark:fill-[#0F132E]/95 stroke-[#C7D2FE] dark:stroke-[#312E81]"
        strokeWidth="0.8"
      />
      <text
        x={clampedCenterX}
        y={safeTy - 0.5}
        textAnchor="middle"
        direction="rtl"
        className={labelClass}
      >
        {text}
      </text>
    </g>
  );
}
