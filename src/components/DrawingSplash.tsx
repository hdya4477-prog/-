import { useEffect, useState } from 'react';

interface DrawingSplashProps {
  onDone: () => void;
}

export function DrawingSplash({ onDone }: DrawingSplashProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onDone();
      return;
    }

    const fadeTimer = window.setTimeout(() => setFading(true), 2300);
    const doneTimer = window.setTimeout(() => onDone(), 2800);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      aria-label="جاري فتح منصة أستاذ علي غالب"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 transition-all duration-500 starry-indigo-bar ${
        fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="flex flex-col items-center gap-6 max-w-sm w-full text-center">
        {/* Bold Animated SVG Drawing Biology Emblem */}
        <svg
          viewBox="0 0 260 260"
          className="w-48 h-48 sm:w-56 sm:h-56 text-[#312E81] dark:text-[#EEF2FF]"
          fill="none"
          aria-hidden="true"
        >
          {/* Expanding pulse energy rings */}
          <circle
            cx="130"
            cy="130"
            r="74"
            stroke="#6366F1"
            strokeOpacity="0.45"
            strokeWidth="2"
            className="splash-pulse-ring dark:stroke-[#A5B4FC]"
          />
          <circle
            cx="130"
            cy="130"
            r="74"
            stroke="#818CF8"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            style={{ animationDelay: '0.7s' }}
            className="splash-pulse-ring dark:stroke-[#E0E7FF]"
          />

          {/* Rotating constellation outer ring */}
          <g className="splash-orbit">
            <circle
              cx="130"
              cy="130"
              r="108"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="6 10"
            />
            <circle cx="130" cy="22" r="4" fill="#4F46E5" className="dark:fill-[#FFFFFF]" />
            <circle cx="238" cy="130" r="3.2" fill="#6366F1" className="dark:fill-[#C7D2FE]" />
            <circle cx="130" cy="238" r="3.5" fill="#4F46E5" className="dark:fill-[#E0E7FF]" />
            <circle cx="22" cy="130" r="3" fill="#818CF8" className="dark:fill-[#FFFFFF]" />
          </g>

          {/* Main cell membrane drawn smoothly */}
          <circle
            cx="130"
            cy="130"
            r="76"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            pathLength={1}
            className="splash-draw splash-delay-1"
          />

          {/* Crisscrossing orbital helices */}
          <ellipse
            cx="130"
            cy="130"
            rx="94"
            ry="34"
            transform="rotate(-32 130 130)"
            stroke="#4F46E5"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            className="splash-draw splash-delay-2 dark:stroke-[#A5B4FC]"
          />
          <ellipse
            cx="130"
            cy="130"
            rx="94"
            ry="34"
            transform="rotate(32 130 130)"
            stroke="#6366F1"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            className="splash-draw splash-delay-3 dark:stroke-[#C7D2FE]"
          />
          <ellipse
            cx="130"
            cy="130"
            rx="94"
            ry="24"
            transform="rotate(90 130 130)"
            stroke="#818CF8"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={1}
            className="splash-draw splash-delay-3 dark:stroke-[#E0E7FF]"
          />

          {/* Inner nucleus membrane */}
          <circle
            cx="130"
            cy="130"
            r="30"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            pathLength={1}
            className="splash-draw splash-delay-4"
          />

          {/* Nucleolus elastic pop */}
          <circle
            cx="130"
            cy="130"
            r="11"
            fill="#4F46E5"
            className="splash-pop dark:fill-[#FFFFFF]"
          />

          {/* Bursting drawn stars */}
          <path
            d="M42 48l4.5 13 13 4.5-13 4.5-4.5 13-4.5-13-13-4.5 13-4.5z"
            fill="#4F46E5"
            style={{ animationDelay: '0.6s' }}
            className="splash-star-pop dark:fill-[#FFFFFF]"
          />
          <path
            d="M214 58l3.5 10 10 3.5-10 3.5-3.5 10-3.5-10-10-3.5 10-3.5z"
            fill="#6366F1"
            style={{ animationDelay: '0.82s' }}
            className="splash-star-pop dark:fill-[#E0E7FF]"
          />
          <path
            d="M206 198l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5z"
            fill="#312E81"
            style={{ animationDelay: '0.96s' }}
            className="splash-star-pop dark:fill-[#C7D2FE]"
          />
          <path
            d="M48 192l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
            fill="#6366F1"
            style={{ animationDelay: '1.08s' }}
            className="splash-star-pop dark:fill-[#FFFFFF]"
          />
        </svg>

        <div className="space-y-2 splash-rise">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1B4B] dark:text-white tracking-tight">
            أستاذ علي غالب
          </h1>
          <p className="text-sm font-medium text-[#312E81]/85 dark:text-[#E0E7FF]/85">
            الأحياء · الصف السادس العلمي
          </p>
        </div>

        {/* Sleek kinetic entrance progress line */}
        <div className="w-44 h-1 rounded-full bg-[#312E81]/15 dark:bg-white/20 overflow-hidden">
          <div className="h-full w-full rounded-full bg-[#4F46E5] dark:bg-white splash-progress-bar" />
        </div>

        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-[#312E81]/25 dark:border-white/25 bg-white/60 dark:bg-white/10 px-4 py-1.5 text-xs font-semibold text-[#1E1B4B] dark:text-white hover:bg-white/85 dark:hover:bg-white/20 transition-colors cursor-pointer"
        >
          تخطي
        </button>
      </div>
    </div>
  );
}
