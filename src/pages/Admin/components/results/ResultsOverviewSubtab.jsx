import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Users,
  Trophy,
  Award,
  Flame,
  ArrowRight,
  Clock3,
} from 'lucide-react';
import { staggerContainer, cardItem } from '../../../../animations/variants';

export default function ResultsOverviewSubtab({
  overviewStats,
  eventOverviews = [],
  hasAnyResults,
  hasAnySummaries,
  onSelectEvent,
}) {
  const statCards = [
    {
      label: 'Total Events',
      value: overviewStats.totalEvents,
      icon: Calendar,
      accent: 'text-orange-300',
      border: 'border-orange-400/25',
    },
    {
      label: 'Events With Results',
      value: overviewStats.eventsWithResults,
      icon: CheckCircle2,
      accent: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-400/25',
    },
    {
      label: 'Total Participating Teams',
      value: overviewStats.totalParticipatingTeams,
      icon: Users,
      accent: 'text-cyan-700 dark:text-[#04D2FD]',
      border: 'border-cyan-400/25',
    },
    {
      label: 'Total Confirmed Winners',
      value: overviewStats.totalConfirmedWinners,
      icon: Trophy,
      accent: 'text-amber-800 dark:text-amber-300',
      border: 'border-amber-400/30',
    },
    {
      label: 'Total Award Points Distributed',
      value: overviewStats.totalAwardPointsDistributed,
      icon: Award,
      accent: 'text-orange-300',
      border: 'border-orange-400/30',
    },
    {
      label: 'Highest Scoring Team',
      value: overviewStats.highestScoringTeam
        ? `${overviewStats.highestScoringTeam.teamName} (${overviewStats.highestScoringTeam.totalAwardPoints} pts)`
        : '—',
      icon: Flame,
      accent: 'text-amber-800 dark:text-amber-200',
      border: 'border-amber-400/35',
    },
  ];

  return (
    <div className="space-y-6">
      {/* 6 Dynamic Statistic Cards (Always Visible) */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              variants={cardItem}
              className={`dexus-glass rounded-2xl border ${card.border} p-5 transition hover:border-white/25`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] p-2">
                  <Icon className={`h-4 w-4 ${card.accent}`} />
                </div>
              </div>
              <div className="mt-2.5 truncate font-display text-2xl font-black text-slate-900 dark:text-white">
                {card.value}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Scenario A Empty Banner (still keeps the full event grid below) */}
      {!hasAnyResults && !hasAnySummaries && (
        <div className="rounded-2xl border border-orange-400/30 bg-orange-500/10 p-4 text-xs text-orange-100 sm:text-sm">
          <p className="font-semibold text-orange-200">No event results have been imported yet.</p>
          <p className="mt-0.5 text-orange-100/80">
            All configured DEXUS events are listed below. Once results are imported into Firestore, winner standings and award points will populate automatically.
          </p>
        </div>
      )}

      {/* Event Results Overview Grid */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
              Championship Arenas
            </span>
            <h3 className="font-display text-lg font-black text-slate-900 dark:text-white sm:text-xl">
              Event Results Overview
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Click any event card to open full results
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {eventOverviews.map((ev) => {
            const isConfirmed = /confirm|publish/i.test(ev.confirmationStatus) && ev.isPublished;
            return (
              <button
                key={ev.eventId}
                type="button"
                onClick={() => onSelectEvent(ev.eventId)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/80 p-5 text-left transition hover:border-orange-400/45 hover:bg-white/[0.04]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {ev.eventId}
                      </span>
                      <h4 className="mt-0.5 truncate font-display text-base font-black text-slate-900 dark:text-white group-hover:text-orange-200">
                        {ev.eventName}
                      </h4>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        isConfirmed
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : ev.isPublished
                            ? 'border-orange-400/40 bg-orange-500/15 text-orange-200'
                            : 'border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock3 className="h-3 w-3" />
                      )}
                      {ev.confirmationStatus}
                    </span>
                  </div>

                  {!ev.isPublished ? (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-3 text-xs text-slate-500 dark:text-slate-400">
                      <div className="font-semibold text-slate-600 dark:text-slate-300">Results not published</div>
                      <div className="mt-1 flex items-center justify-between text-[11px]">
                        <span>0 teams scored</span>
                        <span>0 award points</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
                          <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
                          1st Place
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {ev.firstPlaceWinner || 'Pending'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl border border-slate-300/20 bg-slate-300/10 px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                          <Award className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                          2nd Place
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {ev.secondPlaceWinner || 'Pending'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-300/80 dark:border-white/10 pt-3 text-xs">
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                    <span>
                      <strong className="font-mono text-slate-900 dark:text-white">{ev.totalParticipatingTeams}</strong> teams
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      <strong className="font-mono text-orange-300">{ev.totalAwardPoints}</strong> pts
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-orange-300 group-hover:translate-x-0.5 transition-transform">
                    View
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
