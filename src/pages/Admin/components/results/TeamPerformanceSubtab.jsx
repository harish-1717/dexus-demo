import { useMemo, useState, useEffect } from 'react';
import { Users, Search, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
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

export default function TeamPerformanceSubtab({ teamPerformances = [], onSelectTeam }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teamPerformances;
    return teamPerformances.filter(
      (t) =>
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
    );
  }, [teamPerformances, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  return (
    <div className="dexus-glass rounded-3xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
            All Registered & Scored Teams
          </span>
          <h3 className="font-display text-lg font-black text-slate-900 dark:text-white sm:text-xl">
            Team Performance ({filtered.length})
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

      {teamPerformances.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.02] p-8 text-center">
          <Users className="mx-auto h-9 w-9 text-slate-500" />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            Team performance data will appear here.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Registered teams and their event-wise award points across DEXUS 2K26 will be listed here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.02] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No teams match your search query.
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <AdminTableContainer>
              <AdminDataTable className="min-w-[960px]">
                <AdminThead>
                  <AdminTr>
                    <AdminTh>Team Name</AdminTh>
                    <AdminTh>College</AdminTh>
                    <AdminTh>Department</AdminTh>
                    <AdminTh align="right">Events Participated</AdminTh>
                    <AdminTh align="right">First Places</AdminTh>
                    <AdminTh align="right">Second Places</AdminTh>
                    <AdminTh align="right">Total Award Points</AdminTh>
                    <AdminTh align="right">History</AdminTh>
                  </AdminTr>
                </AdminThead>
                <AdminTbody>
                  {pageRows.map((t) => (
                    <AdminTr
                      key={t.normalizedTeamName}
                      onClick={() => onSelectTeam(t)}
                      className="cursor-pointer transition hover:bg-white/[0.04]"
                    >
                      <AdminTd>
                        <div className="font-display font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                          {t.teamName}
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
                        <span
                          className={`font-mono text-base font-black ${
                            t.totalAwardPoints > 0 ? 'text-orange-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {t.totalAwardPoints}
                        </span>
                      </AdminTd>
                      <AdminTd align="right">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                          View
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </AdminTd>
                    </AdminTr>
                  ))}
                </AdminTbody>
              </AdminDataTable>
            </AdminTableContainer>
          </div>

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
                    <div className="font-display text-sm font-black uppercase text-slate-900 dark:text-white">
                      {t.teamName}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {t.collegeName || 'College not recorded'}
                    </div>
                    {t.department && <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.department}</div>}
                  </div>
                  <span className="rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-orange-300">
                    {t.totalAwardPoints} pts
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-300/80 dark:border-white/10 pt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                  <span>Events: <strong className="text-slate-900 dark:text-white">{t.eventsParticipated}</strong></span>
                  <span>1st: <strong className="text-amber-800 dark:text-amber-300">{t.firstPlaces}</strong></span>
                  <span>2nd: <strong className="text-slate-700 dark:text-slate-200">{t.secondPlaces}</strong></span>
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
  );
}
