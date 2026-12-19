import { useMemo, useState } from 'react';
import {
  Users,
  Search,
  X,
  Building2,
  GraduationCap,
  Shield,
  Loader2,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  getAdminEventOptions,
  buildEventParticipantRows,
  filterParticipantTeams,
} from '../../../utils/adminParticipants';
import {
  AdminTableContainer,
  AdminDataTable,
  AdminThead,
  AdminTbody,
  AdminTr,
  AdminTh,
  AdminTd,
} from './AdminTable';

const TABLE_COLUMNS = [
  { key: 'sno', widthClass: 'w-[72px]' },
  { key: 'teamName', widthClass: 'w-[200px]' },
  { key: 'participants', widthClass: 'w-[280px]' },
  { key: 'department', widthClass: 'w-[210px]' },
  { key: 'college', widthClass: 'w-[260px]' },
];

export default function AdminParticipants({
  events = [],
  registrations = [],
  students = [],
  lotAllocations = [],
  dataLoading = false,
  dataError = '',
  onRefresh,
}) {
  const [selectedEventId, setSelectedEventId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const eventOptions = useMemo(() => getAdminEventOptions(events), [events]);

  const selectedEvent = useMemo(
    () => eventOptions.find((ev) => ev.id === selectedEventId) || null,
    [eventOptions, selectedEventId]
  );

  const eventData = useMemo(
    () =>
      buildEventParticipantRows({
        eventId: selectedEventId,
        registrations,
        students,
        lotAllocations,
      }),
    [selectedEventId, registrations, students, lotAllocations]
  );

  const filteredTeams = useMemo(
    () => filterParticipantTeams(eventData.teams, searchQuery),
    [eventData.teams, searchQuery]
  );

  const filteredParticipantCount = useMemo(
    () => filteredTeams.reduce((sum, t) => sum + t.participants.length, 0),
    [filteredTeams]
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Controls Card */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#04D2FD]/30 bg-[#04D2FD]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-700 dark:text-[#40F0FF]">
              <Users className="h-3.5 w-3.5" />
              Event Participant Directory
            </div>
            <h2 className="mt-2.5 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              Participants List
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
              Select a DEXUS event to view all registered teams, members, departments, and colleges.
            </p>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={dataLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-[#04D2FD]/40 hover:text-slate-950 dark:hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
              Sync Latest
            </button>
          )}
        </div>

        {/* Event Dropdown & Search */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="participants-event-select" className="dexus-label">
              Select Event
            </label>
            <select
              id="participants-event-select"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSearchQuery('');
              }}
              className="dexus-input w-full text-sm"
            >
              <option value="">-- Choose a DEXUS Event --</option>
              {eventOptions.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="participants-search" className="dexus-label">
              Search Teams or Participants
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
              <input
                id="participants-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={!selectedEventId}
                placeholder={
                  selectedEventId
                    ? 'Search by team name, participant name, or college...'
                    : 'Select an event first to search...'
                }
                className="dexus-input w-full pl-10 pr-9 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Summary Stats Bar */}
        {selectedEvent && (
          <div className="mt-5 grid gap-3 border-t border-slate-300/80 dark:border-white/10 pt-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/70 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Selected Event
              </span>
              <p className="mt-1 truncate font-display text-base font-bold text-cyan-700 dark:text-[#40F0FF]">
                {selectedEvent.name}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/70 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Registered Teams
              </span>
              <p className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                {searchQuery
                  ? `${filteredTeams.length} of ${eventData.totalTeams}`
                  : eventData.totalTeams}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/70 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Participants
              </span>
              <p className="mt-1 font-display text-base font-bold text-[#D946EF]">
                {searchQuery
                  ? `${filteredParticipantCount} of ${eventData.totalParticipants}`
                  : eventData.totalParticipants}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {dataError && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* Loading State */}
      {dataLoading && registrations.length === 0 ? (
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-700 dark:text-[#04D2FD]" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            Loading event registrations...
          </p>
        </div>
      ) : !selectedEvent ? (
        /* No Event Selected State */
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-10 text-center sm:p-14">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#04D2FD]/30 bg-[#04D2FD]/10 text-cyan-700 dark:text-[#40F0FF]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Select an Event to View Participants
          </h3>
          <p className="mt-1.5 max-w-md text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Choose any of the seven DEXUS events from the dropdown above to inspect registered teams, participant names, departments, and colleges.
          </p>
        </div>
      ) : eventData.teams.length === 0 ? (
        /* Empty Event Registrations State */
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-10 text-center sm:p-14">
          <Users className="h-10 w-10 text-slate-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            No Teams Registered Yet
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            There are currently no active registrations for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedEvent.name}</span>.
          </p>
        </div>
      ) : filteredTeams.length === 0 ? (
        /* Empty Search Results State */
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-10 text-center">
          <Search className="h-9 w-9 text-slate-500" />
          <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            No Matching Teams Found
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            No teams or participants matched &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-4 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-200/80 dark:hover:bg-white/10"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block">
            <AdminTableContainer>
              <AdminDataTable columns={TABLE_COLUMNS} minWidthClass="min-w-[820px]">
                <AdminThead>
                  <tr>
                    <AdminTh className="text-center">S.No.</AdminTh>
                    <AdminTh>Team Name</AdminTh>
                    <AdminTh>Participants</AdminTh>
                    <AdminTh>Department</AdminTh>
                    <AdminTh>College</AdminTh>
                  </tr>
                </AdminThead>
                <AdminTbody>
                  {filteredTeams.map((team, idx) => (
                    <AdminTr key={team.teamKey}>
                      <AdminTd className="text-center font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {idx + 1}
                      </AdminTd>
                      <AdminTd>
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-white break-words">
                            {team.teamName}
                          </p>
                          {team.lotName && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#04D2FD]/30 bg-[#04D2FD]/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-700 dark:text-[#40F0FF]">
                              <Shield className="h-2.5 w-2.5" />
                              Lot: {team.lotName}
                            </span>
                          )}
                        </div>
                      </AdminTd>
                      <AdminTd>
                        {team.participants.length > 0 ? (
                          <ul className="space-y-1.5">
                            {team.participants.map((p) => (
                              <li
                                key={p.participantId}
                                className="flex flex-wrap items-baseline gap-1.5 text-slate-900 dark:text-slate-100"
                              >
                                <span className="font-medium break-words">{p.name}</span>
                                {p.programme && (
                                  <span className="rounded bg-slate-200/75 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                                    {p.programme}
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-xs italic text-slate-500">
                            No participant names recorded
                          </span>
                        )}
                      </AdminTd>
                      <AdminTd>
                        <span className="text-slate-700 dark:text-slate-200 break-words">{team.department}</span>
                      </AdminTd>
                      <AdminTd>
                        <span className="text-slate-700 dark:text-slate-200 break-words">{team.college}</span>
                      </AdminTd>
                    </AdminTr>
                  ))}
                </AdminTbody>
              </AdminDataTable>
            </AdminTableContainer>
          </div>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filteredTeams.map((team, idx) => (
              <div
                key={team.teamKey}
                className="dexus-glass rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-300/80 dark:border-white/10 pb-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-slate-200/75 dark:bg-white/10 px-1.5 font-mono text-[11px] font-bold text-cyan-700 dark:text-[#40F0FF]">
                        #{idx + 1}
                      </span>
                      <h3 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {team.teamName}
                      </h3>
                    </div>
                    {team.lotName && (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#04D2FD]/30 bg-[#04D2FD]/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-700 dark:text-[#40F0FF]">
                        <Shield className="h-2.5 w-2.5" />
                        Lot: {team.lotName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D946EF]" />
                    <span className="break-words">{team.department}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-[#04D2FD]" />
                    <span className="break-words">{team.college}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/70 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Participants ({team.participants.length})
                  </p>
                  {team.participants.length > 0 ? (
                    <ul className="mt-1.5 space-y-1.5">
                      {team.participants.map((p) => (
                        <li
                          key={p.participantId}
                          className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-900 dark:text-slate-100"
                        >
                          <span className="font-medium break-words">{p.name}</span>
                          {p.programme && (
                            <span className="rounded bg-slate-200/75 dark:bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                              {p.programme}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs italic text-slate-500">
                      No participant names recorded
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
