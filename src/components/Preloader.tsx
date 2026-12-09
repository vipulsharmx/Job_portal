import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react';

const WORD = 'Rozgar'.split('');
const MESSAGES = ['Finding open roles', 'Matching your skills', 'Opening the door'];
const ARCH_W = 150;
const ARCH_H = 200;

/**
 * Full-screen intro. A door (the arch motif) fills with colour as the app loads, then swells
 * until it becomes the page itself. Shown in full on the first visit of a session, in short after.
 */
export function Preloader({ onReveal }: { onReveal: () => void }) {
  const reduce = useReducedMotion();
  const seen = useRef(false);
  try { seen.current = sessionStorage.getItem('rozgar_seen') === '1'; } catch { /* storage blocked */ }
  const total = reduce ? 0.5 : seen.current ? 1.1 : 2.9;

  const [gone, setGone] = useState(false);
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState(0);
  const p = useMotionValue(0);
  const fill = useTransform(p, [0, 100], [0, 1]);
  const archRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<SVGSVGElement>(null);
  const root = useRef<HTMLDivElement>(null);

  useMotionValueEvent(p, 'change', (v) => {
    setPct(Math.round(v));
    setMsg(v < 40 ? 0 : v < 85 ? 1 : 2);
  });

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    let cancelled = false;
    (async () => {
      // Progress eases like real loading: quick start, a pause near the end, then done.
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      await animate(p, 78, { duration: total * 0.62, ease: [0.3, 0.7, 0.2, 1] });
      await Promise.race([fontsReady, new Promise((r) => setTimeout(r, 800))]);
      await animate(p, 100, { duration: total * 0.38, ease: 'easeInOut' });
      if (cancelled) return;
      try { sessionStorage.setItem('rozgar_seen', '1'); } catch { /* storage blocked */ }

      if (reduce) { onReveal(); await animate(root.current!, { opacity: 0 }, { duration: 0.3 }); }
      else {
        const scale = (Math.hypot(window.innerWidth, window.innerHeight) / ARCH_W) * 1.35;
        void animate(uiRef.current!, { opacity: 0, y: -16 }, { duration: 0.35 });
        void animate([fillRef.current!, doorRef.current!], { opacity: 0 }, { duration: 0.45, delay: 0.1 });
        setTimeout(onReveal, 520);
        await animate(archRef.current!, { scale, backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#f3f5f1' }, { duration: 1.05, ease: [0.76, 0, 0.24, 1] });
        await animate(root.current!, { opacity: 0 }, { duration: 0.25 });
      }
      document.documentElement.style.overflow = '';
      setGone(true);
    })();
    return () => { cancelled = true; document.documentElement.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-field text-field-ink" role="status" aria-live="polite" aria-label="Loading Rozgar">
      {/* the door */}
      <div
        ref={archRef}
        className="absolute left-1/2 top-1/2 overflow-hidden"
        style={{ width: ARCH_W, height: ARCH_H, marginLeft: -ARCH_W / 2, marginTop: -ARCH_H / 2 - 36, borderRadius: '999px 999px 0 0', background: 'var(--field-2)' }}
      >
        <motion.div ref={fillRef} className="absolute inset-0 bg-accent" style={{ scaleY: fill, originY: 1 }} />
        <svg ref={doorRef} className="absolute inset-x-0 bottom-0 mx-auto" width="56" height="86" viewBox="0 0 56 86" aria-hidden>
          <path d="M0 86V28a28 28 0 0 1 56 0v58z" fill="var(--field)" opacity="0.92" />
        </svg>
      </div>

      <div ref={uiRef} className="pointer-events-none absolute inset-0">
        {/* wordmark */}
        <div className="absolute inset-x-0 top-1/2 flex justify-center" style={{ marginTop: ARCH_H / 2 - 4 }} aria-hidden>
          <div className="flex overflow-hidden pb-2 font-display text-[clamp(2.6rem,6vw,4rem)] font-bold leading-none tracking-[-0.05em]">
            {WORD.map((c, i) => (
              <motion.span key={i} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.15 + i * 0.07, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="inline-block">
                {c}
              </motion.span>
            ))}
          </div>
        </div>

        {/* counter */}
        <div className="absolute bottom-6 left-5 sm:bottom-10 sm:left-10">
          <div className="tnum flex items-start font-display font-bold leading-[0.8] tracking-[-0.06em]" style={{ fontSize: 'clamp(4.5rem, 14vw, 11rem)' }}>
            {pct}
            <span className="ml-1 mt-2 text-accent" style={{ fontSize: '0.28em' }}>%</span>
          </div>
        </div>
        <div className="absolute bottom-6 right-5 text-right sm:bottom-10 sm:right-10">
          <motion.p key={msg} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-sm font-medium text-field-ink-2 sm:text-base">
            {MESSAGES[msg]}
          </motion.p>
          <p className="mt-1 text-xs text-field-ink-2/70">Job Portal by Vipul Sharma</p>
        </div>
      </div>
    </div>
  );
}
