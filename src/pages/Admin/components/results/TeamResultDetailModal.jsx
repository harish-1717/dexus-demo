import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trophy,
  Award,
  Building2,
  GraduationCap,
  Users,
  CheckCircle2,
  Clock3,
  KeyRound,
  CalendarClock,
  FileCheck2,
} from 'lucide-react';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

function formatMarks(value) {
  return value === null || value === undefined ? '—' : value;
}

export default function TeamResultDetailModal({ result, onClose }) {
  useBodyScrollLock(Boolean(result));

  useEffect(() => {
    if (!result) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result, onClose]);

  return (
    <AnimatePresence>
      {result && (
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
            className="dexus-glass max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-300/80 dark:border-white/15 p-5 sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-300/80 dark:border-white/10 pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-orange-400/40 bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-orange-300">
                    {result.eventName}
                  </span>
                  {result.isFirstPlace && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                      <Trophy className="h-3 w-3 text-amber-800 dark:text-amber-300" />
                      First Place
                    </span>
                  )}
                  {result.isSecondPlace && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/45 bg-slate-300/15 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      <Award className="h-3 w-3 text-slate-700 dark:text-slate-200" />
                      Second Place
                    </span>
                  )}
                </div>
                <h2 className="mt-2 font-display text-2xl font-black uppercase tracking-wide text-slate-900 dark:text-white">
                  {result.teamName}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                    Team Key: <strong className="font-mono text-slate-900 dark:text-white">{result.teamKey || 'Not assigned'}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-orange-300" />
                    {result.collegeName || 'College not recorded'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-fuchsia-700 dark:text-fuchsia-300" />
                    {result.department || 'Department not recorded'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close team result details"
                className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 p-2 text-slate-600 dark:text-slate-300 transition hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Key Metrics Grid */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Rank</div>
                <div className="mt-1 font-display text-xl font-black text-slate-900 dark:text-white">
                  {result.rank !== null ? `#${result.rank}` : '—'}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Judge Score</div>
                <div className="mt-1 font-display text-xl font-black text-cyan-700 dark:text-cyan-300">
                  {result.judgeScore !== null ? result.judgeScore : '—'}
                  {result.maxJudgeScore !== null && (
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400"> / {result.maxJudgeScore}</span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-orange-400/30 bg-orange-500/10 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-200/80">
                  Overall Points
                </div>
                <div className="mt-1 font-display text-xl font-black text-orange-300">
                  {result.overallPoints} pts
                </div>
              </div>
              <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Prize Position
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{result.prizePosition || 'Participant'}</div>
              </div>
            </div>

            {/* Status & Timestamps */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <FileCheck2 className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                  Scoring Status
                </div>
                <div className="mt-1 font-semibold text-slate-900 dark:text-white">{result.scoringStatus || 'Completed'}</div>
              </div>
              <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  {result.isConfirmed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Clock3 className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
                  )}
                  Winner Confirmation
                </div>
                <div className={`mt-1 font-semibold ${result.isConfirmed ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-200'}`}>
                  {result.confirmationStatus || 'Pending'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                  Completed At
                </div>
                <div className="mt-1 font-mono text-slate-900 dark:text-white">{result.completedAt || 'Not recorded'}</div>
              </div>
              <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <CalendarClock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  Confirmed At
                </div>
                <div className="mt-1 font-mono text-slate-900 dark:text-white">{result.confirmedAt || 'Not recorded'}</div>
              </div>
            </div>

            {/* Members */}
            <div className="mt-6">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                <Users className="h-4 w-4 text-orange-300" />
                Team Members ({result.members.length})
              </h3>
              {result.members.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-4 text-xs text-slate-500 dark:text-slate-400">
                  No member records attached to this result document.
                </div>
              ) : (
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {result.members.map((m, idx) => (
                    <div
                      key={`${m.name}-${idx}`}
                      className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {idx + 1}. {m.name}
                        </span>
                        {m.individualProgramme && (
                          <span className="rounded bg-cyan-400/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-200">
                            {m.individualProgramme}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-slate-600 dark:text-slate-300">
                        {m.email ? (
                          <span className="font-mono">{m.email}</span>
                        ) : (
                          <span className="italic text-slate-500">Email not provided</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Question-wise Scores */}
            <div className="mt-6">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Question-Wise Scores ({result.questionScores.length})
              </h3>
              {result.questionScores.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-4 text-xs text-slate-500 dark:text-slate-400">
                  Question-wise breakdown is not recorded for this result.
                </div>
              ) : (
                <div className="mt-2.5 overflow-x-auto rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/80">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="px-3.5 py-2.5">Question</th>
                        <th className="px-3.5 py-2.5 text-right">Test Cases</th>
                        <th className="px-3.5 py-2.5 text-right">Time Comp.</th>
                        <th className="px-3.5 py-2.5 text-right">Space Comp.</th>
                        <th className="px-3.5 py-2.5 text-right">Explanation</th>
                        <th className="px-3.5 py-2.5 text-right">Judge Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-slate-700 dark:text-slate-200">
                      {result.questionScores.map((q, idx) => (
                        <tr key={`${q.questionTitle}-${idx}`} className="hover:bg-white/[0.02]">
                          <td className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">{q.questionTitle}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono">{formatMarks(q.testCaseMarks)}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono">{formatMarks(q.timeComplexityMarks)}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono">{formatMarks(q.spaceComplexityMarks)}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono">{formatMarks(q.explanationMarks)}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono font-bold text-cyan-700 dark:text-cyan-300">
                            {formatMarks(q.judgeScore)}
                            {q.maxJudgeScore !== null && (
                              <span className="text-slate-500 dark:text-slate-400"> / {q.maxJudgeScore}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
