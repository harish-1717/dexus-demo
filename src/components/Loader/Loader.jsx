import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';

export default function Loader({ onComplete }) {
  const prefersReduced = useReducedMotion();
  const { isDark } = useTheme();
  const [progress, setProgress] = useState(prefersReduced ? 100 : 0);
  const [done, setDone] = useState(false);
  const finishedRef = useRef(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setDone(true);
    onComplete?.();
  };

  useEffect(() => {
    if (prefersReduced) {
      const t = setTimeout(finishIntro, 140);
      return () => clearTimeout(t);
    }

    let frame;
    let closeTimer;
    const start = performance.now();
    const duration = 900;

    const tick = (now) => {
      if (finishedRef.current) return;
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);

      if (elapsed < duration) {
        frame = requestAnimationFrame(tick);
      } else {
        closeTimer = setTimeout(finishIntro, 160);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="dexus-loader"
          initial={{ opacity: 1 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden bg-[#F3F5F9] px-6 py-8 dark:bg-[#040509] sm:px-12 sm:py-10"
          aria-label="Loading DEXUS 2K26"
        >
          {/* Ambient radial light & reticle */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/15 blur-[120px] dark:bg-cyan-500/10" />

          {/* Top Telemetry Strip + Skip Button */}
          <div className="relative z-10 flex items-center justify-between border-b border-slate-900/[0.08] pb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-600 dark:border-white/[0.08] dark:text-slate-400 sm:text-xs">
            <span>ANJAC · {SYMPOSIUM_INFO.dateDisplay.toUpperCase()}</span>
            <button
              type="button"
              onClick={finishIntro}
              className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white/90 px-3 py-1 text-[10px] font-semibold text-slate-800 shadow-sm transition hover:border-cyan-600/50 hover:text-cyan-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:shadow-none dark:hover:border-cyan-400/50 dark:hover:text-cyan-300"
            >
              Skip
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Center Editorial Lockup */}
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
            <motion.img
              src={isDark ? DEPARTMENT_INFO.dexusLogoUrl : DEPARTMENT_INFO.dexusLogoLightUrl}
              onError={(e) => {
                e.currentTarget.src = isDark
                  ? DEPARTMENT_INFO.dexusLogoFallbackUrl
                  : DEPARTMENT_INFO.dexusLogoLightFallbackUrl;
              }}
              alt="DEXUS 2K26 Official Logo"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mb-5 h-16 w-auto drop-shadow-[0_10px_24px_rgba(8,145,178,0.18)] dark:drop-shadow-[0_0_24px_rgba(34,211,238,0.28)] sm:h-20"
            />

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.05 }}
              className="font-mono text-[10px] uppercase tracking-[0.28em] text-cyan-700 dark:text-cyan-300 sm:text-xs"
            >
              {DEPARTMENT_INFO.name} Presents
            </motion.span>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-2 font-display text-5xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl"
            >
              DEXUS <span className="font-serif italic font-normal text-cyan-700 dark:text-cyan-300">2K26</span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.18 }}
              className="mt-2 font-mono text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400"
            >
              {SYMPOSIUM_INFO.tagline}
            </motion.p>
          </div>

          {/* Bottom Hairline Progress */}
          <div className="relative z-10 mx-auto w-full max-w-md">
            <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <span className="uppercase tracking-[0.2em]">Initializing Experience</span>
              <span className="tabular-nums text-slate-900 dark:text-white">{String(progress).padStart(3, '0')}%</span>
            </div>
            <div className="h-[2px] w-full overflow-hidden bg-slate-900/10 dark:bg-white/10">
              <motion.div
                className="h-full bg-gradient-to-r from-cyan-600 via-indigo-600 to-slate-900 dark:from-cyan-400 dark:via-indigo-400 dark:to-white"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
