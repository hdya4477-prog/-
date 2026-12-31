import { useEffect, useState } from 'react';

interface WelcomeOverlayProps {
  name: string;
  onDone: () => void;
}

const GREETING_TEXT = 'أهلاً بك';

export function WelcomeOverlay({ name, onDone }: WelcomeOverlayProps) {
  const cleanName = name.trim() || 'بطل الأحياء';
  const [typedGreeting, setTypedGreeting] = useState('');
  const [typedName, setTypedName] = useState('');
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTypedGreeting(GREETING_TEXT);
      setTypedName(cleanName);
      const t = window.setTimeout(onDone, 900);
      return () => window.clearTimeout(t);
    }

    let gIdx = 0;
    let nIdx = 0;
    let intervalId: number | null = null;
    let phaseTimer: number | null = null;
    let fadeTimer: number | null = null;
    let doneTimer: number | null = null;

    // Step 1: Type "أهلاً بك"
    intervalId = window.setInterval(() => {
      gIdx += 1;
      setTypedGreeting(GREETING_TEXT.slice(0, gIdx));
      if (gIdx >= GREETING_TEXT.length) {
        if (intervalId !== null) window.clearInterval(intervalId);
        // Step 2: Short beat, then type student name
        phaseTimer = window.setTimeout(() => {
          const stepMs = Math.max(45, Math.min(95, Math.round(950 / Math.max(cleanName.length, 4))));
          intervalId = window.setInterval(() => {
            nIdx += 1;
            setTypedName(cleanName.slice(0, nIdx));
            if (nIdx >= cleanName.length) {
              if (intervalId !== null) window.clearInterval(intervalId);
              fadeTimer = window.setTimeout(() => setFading(true), 1150);
              doneTimer = window.setTimeout(onDone, 1650);
            }
          }, stepMs);
        }, 260);
      }
    }, 85);

    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      if (phaseTimer !== null) window.clearTimeout(phaseTimer);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
    };
  }, [cleanName, onDone]);

  const typingGreeting = typedGreeting.length < GREETING_TEXT.length;
  const typingName = !typingGreeting && typedName.length < cleanName.length;

  // Build 18 softly waving cilia around the welcome cell emblem
  const ciliaAngles = Array.from({ length: 18 }, (_, i) => i * 20);

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onDone}
      className={`fixed inset-0 z-[110] flex flex-col items-center justify-center p-6 starry-indigo-bar transition-all duration-500 cursor-pointer ${
        fading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Ambient floating cellular dots */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="bio-float absolute top-[18%] right-[16%] h-3 w-3 rounded-full bg-[#6366F1]/40 dark:bg-[#A5B4FC]/45" />
        <span
          className="bio-float absolute top-[28%] left-[18%] h-4 w-4 rounded-full bg-[#818CF8]/35 dark:bg-white/30"
          style={{ animationDelay: '0.6s' }}
        />
        <span
          className="bio-float absolute bottom-[24%] right-[22%] h-2.5 w-2.5 rounded-full bg-[#4F46E5]/40 dark:bg-[#C7D2FE]/45"
          style={{ animationDelay: '1.1s' }}
        />
        <span
          className="bio-float absolute bottom-[20%] left-[20%] h-3.5 w-3.5 rounded-full bg-[#6366F1]/35 dark:bg-[#E0E7FF]/40"
          style={{ animationDelay: '1.7s' }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 max-w-md w-full text-center">
        {/* Ciliated microscopic cell emblem */}
        <svg
          viewBox="0 0 180 180"
          className="w-36 h-36 sm:w-40 sm:h-40 text-[#312E81] dark:text-[#EEF2FF]"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r="52"
            stroke="#6366F1"
            strokeOpacity="0.35"
            strokeWidth="2"
            className="splash-pulse-ring dark:stroke-[#A5B4FC]"
          />

          {/* Waving cilia around perimeter */}
          {ciliaAngles.map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg} 90 90)`}>
              <path
                d="M90 40 C88 33, 93 26, 90 20"
                stroke="#4F46E5"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="bio-cilium dark:stroke-[#C7D2FE]"
                style={{ animationDelay: `${(idx * 0.08).toFixed(2)}s` }}
              />
            </g>
          ))}

          {/* Cell membrane */}
          <circle
            cx="90"
            cy="90"
            r="49"
            fill="rgba(255,255,255,0.62)"
            stroke="currentColor"
            strokeWidth="3.5"
            className="dark:fill-[#131736]/80"
          />

          {/* Pulsing nucleus */}
          <circle
            cx="90"
            cy="90"
            r="20"
            fill="#EEF2FF"
            stroke="#4F46E5"
            strokeWidth="2.5"
            className="bio-pulse dark:fill-[#1E1B4B] dark:stroke-[#A5B4FC]"
          />
          <circle
            cx="90"
            cy="90"
            r="8"
            fill="#4338CA"
            className="bio-pulse dark:fill-white"
            style={{ animationDelay: '0.35s' }}
          />
        </svg>

        {/* Typewriter greeting + actual name */}
        <div className="space-y-3 min-h-[112px] flex flex-col items-center justify-center">
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#312E81] dark:text-[#E0E7FF]">
            {typedGreeting}
            {typingGreeting && <span className="welcome-caret" />}
          </p>

          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1B4B] dark:text-white leading-snug">
            {typedName}
            {(typingName || (!typingGreeting && !typingName)) && (
              <span className="welcome-caret" />
            )}
          </h2>

          <p className="text-xs sm:text-sm font-medium text-[#475569] dark:text-[#C7D2FE] pt-1">
            في منصة أستاذ علي غالب · الأحياء السادس العلمي
          </p>
        </div>

        <button
          type="button"
          onClick={onDone}
          className="rounded-xl border border-[#312E81]/25 dark:border-white/25 bg-white/70 dark:bg-white/10 px-5 py-1.5 text-xs font-semibold text-[#1E1B4B] dark:text-white hover:bg-white dark:hover:bg-white/20 transition-colors cursor-pointer"
        >
          متابعة
        </button>
      </div>
    </div>
  );
}
