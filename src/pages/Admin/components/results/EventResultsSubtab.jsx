import { useMemo, useState, useEffect } from 'react';
import {
  Trophy,
  Award,
  Search,
  CheckCircle2,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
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

export default function EventResultsSubtab({
  eventOverviews = [],
  selectedEventId,
  onSelectEventId,
  onSelectTeamResult,
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const selectedEvent = useMemo(() => {
    if (!eventOverviews.length) return null;
    return (
      eventOverviews.find((ev) => ev.eventId === selectedEventId) ||
      eventOverviews.find((ev) => ev.isPublished) ||
      eventOverviews[0]
    );
  }, [eventOverviews, selectedEventId]);

  useEffect(() => {
    setPage(1);
  }, [selectedEvent?.eventId, search]);

  const filteredResults = useMemo(() => {
    const list = selectedEvent?.results || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.teamName.toLowerCase().includes(q) ||
        r.collegeName.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.members.some((m) => m.name.toLowerCase().includes(q))
    );
  }, [selectedEvent, search]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredResults.slice(start, start + PAGE_SIZE);
  }, [filteredResults, safePage]);

  if (!selectedEvent) {
    return (
      <div className="dexus-glass rounded-3xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        No events configured.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Event Selector Strip */}
      <div className="dexus-glass rounded-2xl p-4">
        <div className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-orange-300">
          Select Event Arena
        </div>
        <div className="flex flex-wrap gap-2">
          {eventOverviews.map((ev) => {
            const active = ev.eventId === selectedEvent.eventId;
            return (
              <button
                key={ev.eventId}
                type="button"
                onClick={() => onSelectEventId(ev.eventId)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-orange-400/60 bg-orange-500/20 text-slate-900 dark:text-white'
                    : 'border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:border-white/25 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <span>{ev.eventName}</span>
                {ev.isPublished && (
                  <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                    {ev.results.length > 0 ? ev.results.length : 'Sum'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Event Summary Header */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300/80 dark:border-white/10 pb-4">
          <div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">Event ID: {selectedEvent.eventId}</span>
            <h2 className="mt-1 font-display text-2xl font-black text-slate-900 dark:text-white">
              {selectedEvent.eventName}
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
              selectedEvent.isPublished
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 text-slate-600 dark:text-slate-300'
            }`}
          >
            {selectedEvent.isPublished ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock3 className="h-3.5 w-3.5" />
            )}
            {selectedEvent.confirmationStatus}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Participating Teams</div>
            <div className="mt-1 font-display text-xl font-black text-slate-900 dark:text-white">
              {selectedEvent.totalParticipatingTeams}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">Scored Teams</div>
            <div className="mt-1 font-display text-xl font-black text-cyan-700 dark:text-cyan-300">
              {selectedEvent.totalScoredTeams}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-amber-800 dark:text-amber-200">
              <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
              First Place
            </div>
            <div className="mt-1 truncate font-display text-base font-black text-slate-900 dark:text-white">
              {selectedEvent.firstPlaceWinner || 'Not published'}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-300/25 bg-slate-300/10 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Award className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              Second Place
            </div>
            <div className="mt-1 truncate font-display text-base font-black text-slate-900 dark:text-white">
              {selectedEvent.secondPlaceWinner || 'Not published'}
            </div>
          </div>
          <div className="rounded-2xl border border-orange-400/30 bg-orange-500/10 p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-orange-200">Total Award Points</div>
            <div className="mt-1 font-display text-xl font-black text-orange-300">
              {selectedEvent.totalAwardPoints} pts
            </div>
          </div>
        </div>
      </div>

      {/* Search & Results Table / Mobile Cards */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Team Standings ({filteredResults.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team, college, member..."
              className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-50/95 dark:bg-[#050b1d]/80 py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:border-orange-400 focus:outline-none"
            />
          </div>
        </div>

        {selectedEvent.results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.02] p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              {selectedEvent.hasSummary
                ? 'Summary is available, but no individual team result records were found.'
                : 'No event results have been imported for this event yet.'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Individual team scores, judge breakdowns, and winner confirmations will appear here once imported.
            </p>
          </div>
        ) : filteredResults.length === 0 ? (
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
                      <AdminTh>Rank</AdminTh>
                      <AdminTh>Team Name</AdminTh>
                      <AdminTh>College</AdminTh>
                      <AdminTh>Department</AdminTh>
                      <AdminTh>Members</AdminTh>
                      <AdminTh align="right">Judge Score</AdminTh>
                      <AdminTh>Prize Position</AdminTh>
                      <AdminTh align="right">Award Points</AdminTh>
                      <AdminTh>Confirmation</AdminTh>
                    </AdminTr>
                  </AdminThead>
                  <AdminTbody>
                    {pageRows.map((r) => {
                      const rowHighlight = r.isFirstPlace
                        ? 'bg-amber-400/[0.06] hover:bg-amber-400/[0.11]'
                        : r.isSecondPlace
                          ? 'bg-slate-300/[0.05] hover:bg-slate-300/[0.09]'
                          : 'hover:bg-white/[0.04]';

                      return (
                        <AdminTr
                          key={r.id}
                          onClick={() => onSelectTeamResult(r)}
                          className={`cursor-pointer transition ${rowHighlight}`}
                        >
                          <AdminTd>
                            {r.isFirstPlace ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/20 px-2.5 py-0.5 font-mono text-xs font-black text-amber-800 dark:text-amber-200">
                                <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
                                #1
                              </span>
                            ) : r.isSecondPlace ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/45 bg-slate-300/15 px-2.5 py-0.5 font-mono text-xs font-black text-slate-700 dark:text-slate-200">
                                <Award className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
                                #2
                              </span>
                            ) : (
                              <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                                {r.rank !== null ? `#${r.rank}` : '—'}
                              </span>
                            )}
                          </AdminTd>
                          <AdminTd>
                            <div className="font-display font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                              {r.teamName}
                            </div>
                          </AdminTd>
                          <AdminTd>
                            <span className="line-clamp-2 text-slate-600 dark:text-slate-300">
                              {r.collegeName || 'Not recorded'}
                            </span>
                          </AdminTd>
                          <AdminTd>
                            <span className="text-slate-600 dark:text-slate-300">{r.department || 'Not recorded'}</span>
                          </AdminTd>
                          <AdminTd>
                            <span className="font-mono text-slate-600 dark:text-slate-300">{r.members.length}</span>
                          </AdminTd>
                          <AdminTd align="right">
                            <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                              {r.judgeScore !== null ? r.judgeScore : '—'}
                            </span>
                          </AdminTd>
                          <AdminTd>
                            {r.isFirstPlace ? (
                              <span className="font-semibold text-amber-800 dark:text-amber-200">First Place</span>
                            ) : r.isSecondPlace ? (
                              <span className="font-semibold text-slate-700 dark:text-slate-200">Second Place</span>
                            ) : (
                              <span className="text-slate-500 dark:text-slate-400">{r.prizePosition || 'Participant'}</span>
                            )}
                          </AdminTd>
                          <AdminTd align="right">
                            <span
                              className={`font-mono font-black ${
                                r.overallPoints > 0 ? 'text-orange-300' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {r.overallPoints}
                            </span>
                          </AdminTd>
                          <AdminTd>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                r.isConfirmed
                                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'border-amber-400/35 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {r.confirmationStatus}
                            </span>
                          </AdminTd>
                        </AdminTr>
                      );
                    })}
                  </AdminTbody>
                </AdminDataTable>
              </AdminTableContainer>
            </div>

            {/* Mobile Compact Cards */}
            <div className="space-y-3 md:hidden">
              {pageRows.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectTeamResult(r)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    r.isFirstPlace
                      ? 'border-amber-400/45 bg-amber-400/10'
                      : r.isSecondPlace
                        ? 'border-slate-300/35 bg-slate-300/10'
                        : 'border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-orange-300">
                          {r.rank !== null ? `#${r.rank}` : '—'}
                        </span>
                        {r.isFirstPlace && <Trophy className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />}
                        {r.isSecondPlace && <Award className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />}
                        <span className="font-display text-sm font-black uppercase text-slate-900 dark:text-white">
                          {r.teamName}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {r.collegeName || 'College not recorded'}
                      </div>
                      {r.department && <div className="text-[11px] text-slate-500 dark:text-slate-400">{r.department}</div>}
                    </div>
                    <span className="rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-0.5 font-mono text-xs font-black text-orange-300">
                      {r.overallPoints} pts
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300/80 dark:border-white/10 pt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Judge: <strong className="font-mono text-cyan-700 dark:text-cyan-300">{r.judgeScore ?? '—'}</strong></span>
                    <span>Members: <strong className="font-mono text-slate-900 dark:text-white">{r.members.length}</strong></span>
                    <span className={r.isConfirmed ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-200'}>
                      {r.confirmationStatus}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination */}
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
