import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export default function ThemeToggle({ variant = 'pill', className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const prefersReduced = useReducedMotion();

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300/80 bg-white/90 text-slate-700 shadow-sm transition hover:border-cyan-600/50 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:border-white/15 dark:bg-[#0B0E16] dark:text-slate-200 dark:shadow-none dark:hover:border-cyan-400/50 dark:hover:text-cyan-300 ${className}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon-compact"
              initial={prefersReduced ? false : { rotate: -45, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? undefined : { rotate: 45, scale: 0.7, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center"
            >
              <Moon className="h-4 w-4 text-cyan-300" />
            </motion.span>
          ) : (
            <motion.span
              key="sun-compact"
              initial={prefersReduced ? false : { rotate: 45, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? undefined : { rotate: -45, scale: 0.7, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center"
            >
              <Sun className="h-4 w-4 text-amber-600" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={!isDark}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`group relative inline-flex h-9 w-[66px] shrink-0 items-center rounded-full border border-slate-300/90 bg-slate-200/80 p-1 shadow-inner transition-colors duration-300 hover:border-cyan-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:border-white/15 dark:bg-white/[0.06] dark:shadow-none dark:hover:border-cyan-400/50 ${className}`}
    >
      {/* Background icons */}
      <span className="pointer-events-none flex w-full items-center justify-between px-1.5">
        <Moon
          className={`h-3.5 w-3.5 transition-opacity duration-200 ${
            isDark ? 'opacity-0' : 'text-slate-500 opacity-70'
          }`}
        />
        <Sun
          className={`h-3.5 w-3.5 transition-opacity duration-200 ${
            isDark ? 'text-slate-400 opacity-70' : 'opacity-0'
          }`}
        />
      </span>

      {/* Animated sliding thumb */}
      <motion.span
        layout={false}
        animate={{ x: isDark ? 0 : 28 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 480, damping: 32 }
        }
        className="absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 dark:bg-[#0B111E] dark:shadow-[0_0_12px_rgba(34,211,238,0.28)] dark:ring-cyan-400/30"
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="thumb-moon"
              initial={prefersReduced ? false : { rotate: -35, scale: 0.75, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? undefined : { rotate: 35, scale: 0.75, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center"
            >
              <Moon className="h-3.5 w-3.5 text-cyan-300" />
            </motion.span>
          ) : (
            <motion.span
              key="thumb-sun"
              initial={prefersReduced ? false : { rotate: 35, scale: 0.75, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? undefined : { rotate: -35, scale: 0.75, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex items-center justify-center"
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </button>
  );
}
