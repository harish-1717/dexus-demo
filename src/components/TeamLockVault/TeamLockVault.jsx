import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Unlock, ShieldCheck, Sparkles, Clock3 } from 'lucide-react';
import { isTeamNameRevealed, TEAM_REVEAL_ISO } from '../../utils/idGenerator';

function getRevealCountdown() {
  const diff = Math.max(0, new Date(TEAM_REVEAL_ISO).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function TeamLockVault({ teamName = '' }) {
  const [revealed, setRevealed] = useState(() => isTeamNameRevealed());
  const [countdown, setCountdown] = useState(getRevealCountdown);

  useEffect(() => {
    const timer = setInterval(() => {
      const nowRevealed = isTeamNameRevealed();
      setRevealed(nowRevealed);
      if (!nowRevealed) {
        setCountdown(getRevealCountdown());
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl border border-cyan-600/25 bg-gradient-to-br from-sky-50 via-white to-indigo-50/80 p-5 shadow-[0_16px_42px_rgba(15,23,42,0.08)] dark:border-cyan-400/25 dark:from-[#0B1534]/90 dark:via-[#070E23]/95 dark:to-[#140B2E]/90 dark:shadow-[0_0_50px_rgba(4,210,253,0.14)] sm:p-8"
    >
      {/* Animated Shimmer Sweep */}
      <motion.div
        animate={{ x: ['-120%', '220%'] }}
        transition={{ duration: 4.5, repeat: Infinity, repeatDelay: 3, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-cyan-400/[0.07] to-transparent"
      />

      {/* Ambient Animated Orbs */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.22, 0.42, 0.22] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#04D2FD]/20 blur-3xl sm:h-56 sm:w-56"
      />
      <motion.div
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.2, 0.38, 0.2] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#D946EF]/20 blur-3xl sm:h-56 sm:w-56"
      />

      <div className="relative z-10 flex flex-col items-center gap-5 text-center md:flex-row md:gap-8 md:text-left">
        {/* Big Animated Lock Emblem */}
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-36 sm:w-36">
          {/* Outer Rotating Dashed Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className={`pointer-events-none absolute inset-0 rounded-full border-2 border-dashed ${
              revealed ? 'border-emerald-400/50' : 'border-[#04D2FD]/45'
            }`}
          />
          {/* Inner Counter-Rotating Ring */}
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
            className={`pointer-events-none absolute inset-2.5 rounded-full border ${
              revealed ? 'border-emerald-400/40' : 'border-[#D946EF]/45'
            }`}
          />
          {/* Pulsing Core Glow */}
          <motion.div
            animate={{ scale: [0.9, 1.12, 0.9], opacity: [0.45, 0.85, 0.45] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className={`pointer-events-none absolute inset-4 rounded-full blur-xl ${
              revealed ? 'bg-emerald-400/35' : 'bg-[#04D2FD]/35'
            }`}
          />

          {/* Levitating Lock Icon */}
          <motion.div
            animate={revealed ? { scale: [1, 1.08, 1] } : { y: [0, -6, 0], rotate: [0, -2, 2, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border shadow-xl dark:shadow-2xl sm:h-20 sm:w-20 ${
              revealed
                ? 'border-emerald-600/40 bg-emerald-50 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'border-cyan-600/35 bg-white text-cyan-700 dark:border-cyan-400/50 dark:bg-[#050b1d]/90 dark:text-[#40F0FF]'
            }`}
          >
            {revealed ? (
              <Unlock className="h-8 w-8 sm:h-10 sm:w-10" />
            ) : (
              <Lock className="h-8 w-8 sm:h-10 sm:w-10" />
            )}
          </motion.div>
        </div>

        {/* Vault Details */}
        <div className="flex-1 space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${
                revealed
                  ? 'border-emerald-600/35 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-amber-600/35 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {revealed ? 'Team Unlocked' : 'Team Locked'}
            </span>
          </div>

          {revealed && teamName ? (
            <div>
              <h3 className="font-display text-2xl font-black tracking-wider text-emerald-700 dark:text-emerald-300 sm:text-3xl">
                {teamName}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                Your official DEXUS 2K26 team name is now unlocked!
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-center gap-2 md:justify-start">
                <motion.span
                  animate={{ opacity: [0.35, 0.7, 0.35] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="select-none font-mono text-xl font-black tracking-[0.2em] text-slate-900/35 dark:text-white/40 sm:text-3xl"
                >
                  DX-••••-••••
                </motion.span>
                <Sparkles className="h-4 w-4 animate-pulse text-fuchsia-600 dark:text-[#D946EF] sm:h-5 sm:w-5" />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                Your team name is locked and will automatically reveal on{' '}
                <strong className="text-cyan-700 dark:text-[#40F0FF]">23 December 2026 at 9:00 AM</strong>.
              </p>

              {/* Live Mini Reveal Countdown */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:justify-start">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                  <Clock3 className="h-3.5 w-3.5 text-cyan-700 dark:text-[#04D2FD]" />
                  Reveals in:
                </span>
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-900 dark:text-white sm:gap-2 sm:text-sm">
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-cyan-700 shadow-sm dark:border-transparent dark:bg-white/10 dark:text-[#40F0FF] dark:shadow-none sm:px-2.5">
                    {String(countdown.days).padStart(2, '0')}d
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-cyan-700 shadow-sm dark:border-transparent dark:bg-white/10 dark:text-[#40F0FF] dark:shadow-none sm:px-2.5">
                    {String(countdown.hours).padStart(2, '0')}h
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-cyan-700 shadow-sm dark:border-transparent dark:bg-white/10 dark:text-[#40F0FF] dark:shadow-none sm:px-2.5">
                    {String(countdown.minutes).padStart(2, '0')}m
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-fuchsia-700 shadow-sm dark:border-transparent dark:bg-white/10 dark:text-[#D946EF] dark:shadow-none sm:px-2.5">
                    {String(countdown.seconds).padStart(2, '0')}s
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
