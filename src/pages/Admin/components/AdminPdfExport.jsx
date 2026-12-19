import { useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Users,
  Sparkles,
  Shield,
  Building2,
  GraduationCap,
} from 'lucide-react';
import {
  getAdminEventOptions,
  buildEventParticipantRows,
  formatParticipantLine,
} from '../../../utils/adminParticipants';
import { downloadEventParticipantsPdf } from '../../../utils/pdfExport';

export default function AdminPdfExport({
  events = [],
  registrations = [],
  students = [],
  lotAllocations = [],
  dataLoading = false,
  dataError = '',
}) {
  const [selectedEventId, setSelectedEventId] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [downloadSuccess, setDownloadSuccess] = useState('');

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

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    []
  );

  const handleDownloadPdf = async () => {
    if (!selectedEvent || eventData.teams.length === 0) return;
    setDownloading(true);
    setDownloadError('');
    setDownloadSuccess('');
    try {
      const result = await downloadEventParticipantsPdf({
        eventId: selectedEvent.id,
        eventName: selectedEvent.name,
        teams: eventData.teams,
        totalTeams: eventData.totalTeams,
        totalParticipants: eventData.totalParticipants,
      });
      setDownloadSuccess(
        `Downloaded ${result.filename} (${result.pageCount} A4 ${
          result.pageCount === 1 ? 'page' : 'pages'
        }).`
      );
    } catch (err) {
      setDownloadError(err?.message || 'Failed to generate PDF document.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D946EF]/35 bg-[#D946EF]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F0ABFC]">
          <FileText className="h-3.5 w-3.5" />
          Official A4 Participant Sheet
        </div>
        <h2 className="mt-2.5 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          PDF Export
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
          Select a DEXUS event to preview its participant registration list and download a print-ready A4 PDF.
        </p>

        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="w-full md:max-w-md">
            <label htmlFor="pdf-export-event-select" className="dexus-label">
              Select Event
            </label>
            <select
              id="pdf-export-event-select"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setDownloadError('');
                setDownloadSuccess('');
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

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!selectedEvent || eventData.teams.length === 0 || downloading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-6 py-3 text-sm font-bold text-slate-900 dark:text-white shadow-glow-cyan transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 md:w-auto"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
        </div>

        {downloadError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{downloadError}</span>
          </div>
        )}

        {downloadSuccess && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{downloadSuccess}</span>
          </div>
        )}
      </div>

      {/* Data Error */}
      {dataError && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* States */}
      {dataLoading && registrations.length === 0 ? (
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-700 dark:text-[#04D2FD]" />
          <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            Loading event registrations...
          </p>
        </div>
      ) : !selectedEvent ? (
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-10 text-center sm:p-14">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D946EF]/35 bg-[#D946EF]/10 text-[#F0ABFC]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Select an Event to Preview PDF
          </h3>
          <p className="mt-1.5 max-w-md text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Choose an event from the dropdown above to preview the exact participant list and generate a printable A4 landscape PDF.
          </p>
        </div>
      ) : eventData.teams.length === 0 ? (
        <div className="dexus-glass flex flex-col items-center justify-center rounded-3xl p-10 text-center sm:p-14">
          <Users className="h-10 w-10 text-slate-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            No Teams to Export
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            There are currently no active registrations for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedEvent.name}</span>.
          </p>
        </div>
      ) : (
        /* Live Print-Style PDF Preview */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              PDF Document Preview (A4 Landscape)
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {eventData.totalTeams} {eventData.totalTeams === 1 ? 'Team' : 'Teams'} ·{' '}
              {eventData.totalParticipants}{' '}
              {eventData.totalParticipants === 1 ? 'Participant' : 'Participants'}
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200/20 bg-white text-slate-900 shadow-2xl">
            {/* Document Header Preview */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/assets/dexus-logo.png"
                  alt="DEXUS Logo"
                  className="h-11 w-11 rounded-lg object-contain bg-slate-100 dark:bg-slate-900 p-1"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div>
                  <h3 className="font-display text-lg font-black tracking-tight text-slate-900 sm:text-xl">
                    DEXUS – {selectedEvent.name}
                  </h3>
                  <p className="text-xs font-medium text-slate-600 sm:text-sm">
                    Participant Registration List
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs font-bold text-slate-800">
                  Teams: {eventData.totalTeams} &nbsp;|&nbsp; Participants:{' '}
                  {eventData.totalParticipants}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Generated: {todayDisplay}
                </p>
              </div>
            </div>

            {/* Desktop Preview Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <colgroup>
                  <col className="w-[64px]" />
                  <col className="w-[190px]" />
                  <col className="w-[270px]" />
                  <col className="w-[190px]" />
                  <col className="w-[260px]" />
                </colgroup>
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900 text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    <th className="border border-slate-700 px-3 py-2.5 text-center">S.No.</th>
                    <th className="border border-slate-700 px-3 py-2.5">Team Name</th>
                    <th className="border border-slate-700 px-3 py-2.5">Participant Name(s)</th>
                    <th className="border border-slate-700 px-3 py-2.5">Department</th>
                    <th className="border border-slate-700 px-3 py-2.5">College Name</th>
                  </tr>
                </thead>
                <tbody>
                  {eventData.teams.map((team, idx) => (
                    <tr
                      key={team.teamKey}
                      className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                    >
                      <td className="border border-slate-200 px-3 py-2.5 text-center align-top font-mono font-semibold text-slate-600">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-200 px-3 py-2.5 align-top">
                        <p className="font-bold text-slate-900 break-words">{team.teamName}</p>
                        {team.lotName && team.lotName !== team.teamName && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Lot: {team.lotName}
                          </p>
                        )}
                      </td>
                      <td className="border border-slate-200 px-3 py-2.5 align-top">
                        {team.participants.length > 0 ? (
                          <div className="space-y-1">
                            {team.participants.map((p) => (
                              <p key={p.participantId} className="text-slate-800 break-words">
                                {formatParticipantLine(p)}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <span className="italic text-slate-500 dark:text-slate-400">—</span>
                        )}
                      </td>
                      <td className="border border-slate-200 px-3 py-2.5 align-top text-slate-700 break-words">
                        {team.department}
                      </td>
                      <td className="border border-slate-200 px-3 py-2.5 align-top text-slate-700 break-words">
                        {team.college}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Preview Cards */}
            <div className="divide-y divide-slate-200 md:hidden">
              {eventData.teams.map((team, idx) => (
                <div key={team.teamKey} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-500">
                        #{idx + 1}
                      </span>{' '}
                      <span className="font-bold text-slate-900 break-words">
                        {team.teamName}
                      </span>
                      {team.lotName && team.lotName !== team.teamName && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          <Shield className="h-2.5 w-2.5" />
                          Lot: {team.lotName}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-700">
                    <div className="flex items-start gap-1.5">
                      <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="break-words">{team.department}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="break-words">{team.college}</span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-2.5 text-xs">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Participant Name(s)
                    </p>
                    <ul className="mt-1 space-y-1 text-slate-800">
                      {team.participants.map((p) => (
                        <li key={p.participantId} className="break-words">
                          {formatParticipantLine(p)}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            {/* Document Footer Preview */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] text-slate-500 sm:px-7">
              <span>DEXUS · {selectedEvent.name}</span>
              <span>Generated: {todayDisplay}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
