import { useEffect, useState } from 'react';
import { useT } from '../i18n';

const LETTERS = [
  { l: 'R', w: 'Read' },
  { l: 'I', w: 'Inspire' },
  { l: 'G', w: 'Grow' },
];

/** Opening animation (~6 s, with a skip button): R · I · G appear, each word unfolds under its letter. Tap to skip. */
export function Splash({ onDone }: { onDone: () => void }) {
  const t = useT();
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = reduced ? 3500 : 6000;
    const a = window.setTimeout(() => setLeaving(true), total - 450);
    const b = window.setTimeout(onDone, total);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      className={`splash fixed inset-0 z-[100] flex flex-col items-center justify-center bg-sage-700 text-white transition-opacity duration-500 ${leaving ? 'opacity-0' : 'opacity-100'}`}
      role="img"
      aria-label="RIG – Read · Inspire · Grow"
    >
      <div className="grid grid-cols-3 gap-5 sm:gap-10">
        {LETTERS.map((x, i) => (
          <div key={x.l} className="flex flex-col items-center">
            <span className="splash-letter font-serif text-[88px] font-semibold leading-none sm:text-[128px]" style={{ animationDelay: `${150 + i * 250}ms` }}>
              {x.l}
            </span>
            <span
              lang="en"
              className="splash-word mt-3 text-[15px] font-medium tracking-[0.18em] uppercase sm:text-lg"
              style={{ animationDelay: `${1200 + i * 400}ms`, color: i === 2 ? '#e0a84f' : undefined }}
            >
              {x.w}
            </span>
          </div>
        ))}
      </div>
      <span className="splash-line mt-8 h-px w-40 bg-white/40" />
      <p className="splash-tag mt-5 px-6 text-center font-serif text-lg italic text-white/90">{t('app.tagline')}</p>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
        className="absolute bottom-[max(28px,env(safe-area-inset-bottom))] right-5 rounded-full border border-white/40 px-4 py-2 text-sm font-medium text-white/90 active:bg-white/10"
      >
        {t('splash.skip')} →
      </button>
    </div>
  );
}
