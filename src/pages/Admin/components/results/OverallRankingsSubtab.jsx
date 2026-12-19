import { useMemo, useState, useEffect } from 'react';
import { Trophy, Award, Medal, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  AdminTableContainer,
  AdminDataTable,
  AdminThead,
  AdminTbody,
  AdminTr,
  AdminTh,
  AdminTd,
} from '../AdminTable';

const PAGE_SIZE = 15;

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/55 bg-amber-400/20 px-3 py-1 font-mono text-xs font-black text-amber-800 dark:text-amber-200">
        <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
        #1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/45 bg-slate-300/15 px-3 py-1 font-mono text-xs font-black text-slate-700 dark:text-slate-200">
        <Award className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
        #2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/45 bg-orange-500/20 px-3 py-1 font-mono text-xs font-black text-orange-200">
        <Medal className="h-3.5 w-3.5 text-orange-300" />
        #3
      </span>
    );
  }
  return <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">#{rank}</span>;
}

export default function OverallRankingsSubtab({ overallRankings = [], onSelectTeam }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return overallRankings;
    return overallRankings.filter(
      (t) =>
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
    );
  }, [overallRankings, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const podiumTeams = overallRankings.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Podium Highlights */}
      {podiumTeams.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {podiumTeams.map((t) => {
            const style =
              t.overallRank === 1
                ? 'border-amber-400/45 bg-gradient-to-br from-amber-400/15 to-orange-500/10'
                : t.overallRank === 2
                  ? 'border-slate-300/35 bg-slate-300/10'
                  : 'border-orange-400/35 bg-orange-500/10';
            return (
              <button
                key={t.normalizedTeamName}
                type="button"
                onClick={() => onSelectTeam(t)}
                className={`rounded-2xl border p-5 text-left transition hover:brightness-110 ${style}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <RankBadge rank={t.overallRank} />
                  <span className="font-display text-2xl font-black text-slate-900 dark:text-white">
                    {t.totalAwardPoints} <span className="text-xs font-semibold text-orange-300">pts</span>
                  </span>
                </div>
                <div className="mt-3 font-display text-lg font-black uppercase text-slate-900 dark:text-white">
                  {t.teamName}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                  {t.collegeName || 'College not recorded'}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.eventBreakdown.map((ev) => (
                    <span
                      key={`${ev.eventId}-${ev.resultId}`}
                      className="rounded-lg border border-slate-300/80 dark:border-white/10 bg-slate-950/60 dark:bg-black/$1 px-2 py-0.5 font-mono text-[10px] text-slate-700 dark:text-slate-200"
                    >
                      {ev.eventName}: <strong className="text-orange-300">{ev.overallPoints}</strong>
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
              Accumulated Award Points
            </span>
            <h3 className="font-display text-lg font-black text-slate-900 dark:text-white sm:text-xl">
              Overall DEXUS Championship Leaderboard ({filtered.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team, college, department..."
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-50/95 dark:bg-[#050b1d]/80 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:border-orange-400 focus:outline-none"
            />
          </div>
        </div>

        {overallRankings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.02] p-8 text-center">
            <Trophy className="mx-auto h-9 w-9 text-amber-800 dark:text-amber-300/60" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Your championship leaderboard will appear here once results are published.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Award points from all events (20 pts for 1st place, 10 pts for 2nd place) are summed automatically per team.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No teams match your search query.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <AdminTableContainer>
                <AdminDataTable className="min-w-[1040px]">
                  <AdminThead>
                    <AdminTr>
                      <AdminTh>Overall Rank</AdminTh>
                      <AdminTh>Team Name</AdminTh>
                      <AdminTh>College</AdminTh>
                      <AdminTh>Department</AdminTh>
                      <AdminTh align="right">Events</AdminTh>
                      <AdminTh align="right">1st Places</AdminTh>
                      <AdminTh align="right">2nd Places</AdminTh>
                      <AdminTh align="right">Total Award Points</AdminTh>
                    </AdminTr>
                  </AdminThead>
                  <AdminTbody>
                    {pageRows.map((t) => (
                      <AdminTr
                        key={t.normalizedTeamName}
                        onClick={() => onSelectTeam(t)}
                        className={`cursor-pointer transition ${
                          t.overallRank === 1
                            ? 'bg-amber-400/[0.06] hover:bg-amber-400/[0.11]'
                            : t.overallRank === 2
                              ? 'bg-slate-300/[0.05] hover:bg-slate-300/[0.09]'
                              : t.overallRank === 3
                                ? 'bg-orange-500/[0.05] hover:bg-orange-500/[0.10]'
                                : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <AdminTd>
                          <RankBadge rank={t.overallRank} />
                        </AdminTd>
                        <AdminTd>
                          <div className="font-display font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                            {t.teamName}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {t.eventBreakdown.map((ev) => (
                              <span
                                key={`${ev.eventId}-${ev.resultId}`}
                                className="rounded bg-slate-100/80 dark:bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-300"
                              >
                                {ev.eventName}: {ev.overallPoints}
                              </span>
                            ))}
                          </div>
                        </AdminTd>
                        <AdminTd>
                          <span className="line-clamp-2 text-slate-600 dark:text-slate-300">
                            {t.collegeName || 'Not recorded'}
                          </span>
                        </AdminTd>
                        <AdminTd>
                          <span className="text-slate-600 dark:text-slate-300">{t.department || 'Not recorded'}</span>
                        </AdminTd>
                        <AdminTd align="right">
                          <span className="font-mono text-slate-900 dark:text-white">{t.eventsParticipated}</span>
                        </AdminTd>
                        <AdminTd align="right">
                          <span className="font-mono font-bold text-amber-800 dark:text-amber-300">{t.firstPlaces}</span>
                        </AdminTd>
                        <AdminTd align="right">
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{t.secondPlaces}</span>
                        </AdminTd>
                        <AdminTd align="right">
                          <span className="font-display text-lg font-black text-orange-300">
                            {t.totalAwardPoints}
                          </span>
                        </AdminTd>
                      </AdminTr>
                    ))}
                  </AdminTbody>
                </AdminDataTable>
              </AdminTableContainer>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {pageRows.map((t) => (
                <button
                  key={t.normalizedTeamName}
                  type="button"
                  onClick={() => onSelectTeam(t)}
                  className="w-full rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-4 text-left transition hover:border-orange-400/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <RankBadge rank={t.overallRank} />
                      <div className="mt-2 font-display text-base font-black uppercase text-slate-900 dark:text-white">
                        {t.teamName}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">{t.collegeName || 'College not recorded'}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-xl font-black text-orange-300">
                        {t.totalAwardPoints}
                      </div>
                      <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Points</div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-300/80 dark:border-white/10 pt-2.5">
                    {t.eventBreakdown.map((ev) => (
                      <span
                        key={`${ev.eventId}-${ev.resultId}`}
                        className="rounded bg-slate-100/80 dark:bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:text-slate-300"
                      >
                        {ev.eventName}: <strong className="text-orange-300">{ev.overallPoints}</strong>
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-300/80 dark:border-white/10 pt-4 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Page <strong className="text-slate-900 dark:text-white">{safePage}</strong> of <strong className="text-slate-900 dark:text-white">{totalPages}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 font-semibold text-slate-900 dark:text-white transition hover:bg-slate-200/80 dark:hover:bg-white/10 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 font-semibold text-slate-900 dark:text-white transition hover:bg-slate-200/80 dark:hover:bg-white/10 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
