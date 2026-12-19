import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, Award, Building2, GraduationCap, ArrowUpRight } from 'lucide-react';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

export default function TeamPerformanceModal({ team, onClose, onSelectEventResult }) {
  useBodyScrollLock(Boolean(team));

  useEffect(() => {
    if (!team) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [team, onClose]);

  return (
    <AnimatePresence>
      {team && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 dark:bg-black/$1 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="dexus-glass max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-300/80 dark:border-white/15 p-5 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-300/80 dark:border-white/10 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {team.overallRank !== null && team.overallRank !== undefined && (
                    <span className="rounded-full border border-orange-400/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-orange-300">
                      Overall Rank #{team.overallRank}
                    </span>
                  )}
                  {!team.isMatchedToRegistration && (
                    <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                      Unmatched Registration
                    </span>
                  )}
                </div>
                <h2 className="mt-2 font-display text-2xl font-black uppercase tracking-wide text-slate-900 dark:text-white">
                  {team.teamName}
                </h2>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-orange-300" />
                    {team.collegeName || 'College not recorded'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-fuchsia-700 dark:text-fuchsia-300" />
                    {team.department || 'Department not recorded'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close team performance"
                className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 p-2 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-orange-400/35 bg-orange-500/10 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-200/80">Total Points</div>
                <div className="mt-1 font-display text-xl font-black text-orange-300">
                  {team.totalAwardPoints} pts
                </div>
              </div>
              <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Events Scored</div>
                <div className="mt-1 font-display text-xl font-black text-slate-900 dark:text-white">{team.eventsParticipated}</div>
              </div>
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-200/80">First Places</div>
                <div className="mt-1 font-display text-xl font-black text-amber-800 dark:text-amber-300">{team.firstPlaces}</div>
              </div>
              <div className="rounded-2xl border border-slate-300/25 bg-slate-300/10 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Second Places</div>
                <div className="mt-1 font-display text-xl font-black text-slate-700 dark:text-slate-200">{team.secondPlaces}</div>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Event-Wise Performance History
              </h3>
              {team.eventBreakdown.length === 0 ? (
                <div className="mt-2.5 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                  No published event results for this team yet. Total award points: 0.
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {team.eventBreakdown.map((item) => (
                    <div
                      key={`${item.eventId}-${item.resultId}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-white">{item.eventName}</span>
                          {item.rank === 1 && <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />}
                          {item.rank === 2 && <Award className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />}
                        </div>
                        <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                          {item.prizePosition}
                          {item.rank !== null ? ` · Rank #${item.rank}` : ''}
                          {item.judgeScore !== null ? ` · Judge Score: ${item.judgeScore}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 font-mono font-bold text-orange-300">
                          {item.overallPoints} pts
                        </span>
                        {item.resultRef && onSelectEventResult && (
                          <button
                            type="button"
                            onClick={() => onSelectEventResult(item.resultRef)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-2.5 py-1 font-semibold text-cyan-700 dark:text-cyan-300 transition hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white"
                          >
                            Details
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
