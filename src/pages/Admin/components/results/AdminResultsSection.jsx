import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  Trophy,
  ListOrdered,
  Users,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { buildResultsDashboardModel } from '../../../../utils/resultsData';
import ResultsOverviewSubtab from './ResultsOverviewSubtab';
import EventResultsSubtab from './EventResultsSubtab';
import OverallRankingsSubtab from './OverallRankingsSubtab';
import TeamPerformanceSubtab from './TeamPerformanceSubtab';
import TeamResultDetailModal from './TeamResultDetailModal';
import TeamPerformanceModal from './TeamPerformanceModal';

const SUBTABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'event-results', label: 'Event Results', icon: ListOrdered },
  { id: 'overall-rankings', label: 'Overall Rankings', icon: Trophy },
  { id: 'team-performance', label: 'Team Performance', icon: Users },
];

export default function AdminResultsSection({
  events = [],
  registrations = [],
  lotAllocations = [],
  summaries = [],
  results = [],
  resultsLoading = false,
  resultsError = '',
  resultsFetchedAt = '',
  onRefreshResults,
}) {
  const [subTab, setSubTab] = useState('overview');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedTeamResult, setSelectedTeamResult] = useState(null);
  const [selectedTeamPerf, setSelectedTeamPerf] = useState(null);

  const model = useMemo(
    () =>
      buildResultsDashboardModel({
        events,
        summaries,
        results,
        registrations,
        lotAllocations,
      }),
    [events, summaries, results, registrations, lotAllocations]
  );

  const handleOpenEventResults = (eventId) => {
    setSelectedEventId(eventId);
    setSubTab('event-results');
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-orange-300">
              DEXUS 2K26 · Championship Results Engine
            </span>
            <h2 className="mt-1 font-display text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
              Results &amp; Overall Championship Rankings
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Read-only view of imported event summaries, individual judge scores, and accumulated championship award points.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg border border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
              Summaries: <strong className="text-slate-900 dark:text-white">{summaries.length}</strong> · Results:{' '}
              <strong className="text-slate-900 dark:text-white">{results.length}</strong>
            </span>
            {resultsFetchedAt && (
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Synced {new Date(resultsFetchedAt).toLocaleTimeString('en-IN', { timeStyle: 'short' })}
              </span>
            )}
            <button
              type="button"
              onClick={onRefreshResults}
              disabled={resultsLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-400/40 bg-orange-500/15 px-4 py-2 text-xs font-bold text-orange-200 transition hover:bg-orange-500/25 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resultsLoading ? 'animate-spin' : ''}`} />
              {resultsLoading ? 'Refreshing...' : 'Refresh Results'}
            </button>
          </div>
        </div>

        {/* 4 Sub-Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-300/80 dark:border-white/10 pt-4" role="tablist">
          {SUBTABS.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-orange-400/60 bg-gradient-to-r from-orange-500/25 to-amber-500/20 text-slate-900 dark:text-white'
                    : 'border-slate-300/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:border-white/25 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-orange-300' : 'text-slate-500 dark:text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State */}
      {resultsError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{resultsError}</span>
          </div>
          <button
            type="button"
            onClick={onRefreshResults}
            className="rounded-lg border border-rose-300/40 bg-rose-500/20 px-3 py-1 font-bold text-white hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {/* Scenario E: Unmatched Registration Warning (never discards imported results) */}
      {!resultsLoading && model.unmatchedResultTeams.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-300" />
          <div>
            <p className="font-bold text-amber-800 dark:text-amber-200">
              {model.hasAnyRegistrations
                ? `${model.unmatchedResultTeams.length} result team(s) did not match an active registration record.`
                : 'Registration database is empty — displaying imported results from stored team records.'}
            </p>
            <p className="mt-0.5 text-amber-800 dark:text-amber-100/80">
              All imported results are preserved and included in rankings:{' '}
              <span className="font-mono">
                {model.unmatchedResultTeams.slice(0, 6).map((t) => t.teamName).join(', ')}
                {model.unmatchedResultTeams.length > 6 ? ` (+${model.unmatchedResultTeams.length - 6} more)` : ''}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Loading Skeleton (first fetch) */}
      {resultsLoading && summaries.length === 0 && results.length === 0 ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-200/75 dark:bg-white/10" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-3xl bg-slate-100/80 dark:bg-white/5" />
        </div>
      ) : (
        <>
          {subTab === 'overview' && (
            <ResultsOverviewSubtab
              overviewStats={model.overviewStats}
              eventOverviews={model.eventOverviews}
              hasAnyResults={model.hasAnyResults}
              hasAnySummaries={model.hasAnySummaries}
              onSelectEvent={handleOpenEventResults}
            />
          )}

          {subTab === 'event-results' && (
            <EventResultsSubtab
              eventOverviews={model.eventOverviews}
              selectedEventId={selectedEventId}
              onSelectEventId={setSelectedEventId}
              onSelectTeamResult={setSelectedTeamResult}
            />
          )}

          {subTab === 'overall-rankings' && (
            <OverallRankingsSubtab
              overallRankings={model.overallRankings}
              onSelectTeam={setSelectedTeamPerf}
            />
          )}

          {subTab === 'team-performance' && (
            <TeamPerformanceSubtab
              teamPerformances={model.teamPerformances}
              onSelectTeam={setSelectedTeamPerf}
            />
          )}
        </>
      )}

      {/* Modals */}
      <TeamResultDetailModal
        result={selectedTeamResult}
        onClose={() => setSelectedTeamResult(null)}
      />
      <TeamPerformanceModal
        team={selectedTeamPerf}
        onClose={() => setSelectedTeamPerf(null)}
        onSelectEventResult={(res) => {
          setSelectedTeamPerf(null);
          setSelectedTeamResult(res);
        }}
      />
    </div>
  );
}
