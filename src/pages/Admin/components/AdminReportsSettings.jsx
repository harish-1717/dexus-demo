import { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileJson,
  Settings,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { exportRegistrationsCsv, exportRegistrationsExcel } from '../../../utils/csvExport';
import {
  downloadEventParticipantsJson,
  formatEventExportFilename,
} from '../../../utils/eventParticipantsExport';
import {
  exportEventParticipantsJsonAdmin,
  updatePaymentSettingsAdmin,
} from '../../../services/adminService';
import { invalidateSettingsCache } from '../../../hooks/useEvents';
import SearchableSelect from '../../../components/common/SearchableSelect';

import { buildAllocationKey } from '../../../firebase/lotAllocation';

export function AdminReports({ registrations, lotAllocations = [], colleges, departments, events }) {
  const [reportType, setReportType] = useState('overall');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [paymentModeFilter, setPaymentModeFilter] = useState('ALL');

  // Event-wise Participants JSON Export state
  const [selectedJsonEventId, setSelectedJsonEventId] = useState('');
  const [jsonExportBusy, setJsonExportBusy] = useState(false);
  const [jsonExportError, setJsonExportError] = useState('');
  const [jsonExportResult, setJsonExportResult] = useState(null);

  const eventSelectOptions = useMemo(
    () =>
      (events || []).map((ev) => ({
        value: ev.id,
        label: ev.name || ev.id,
        categoryGroup: ev.teamBased ? 'Team Events' : 'Solo Events',
      })),
    [events]
  );

  const selectedJsonEvent = useMemo(
    () => (events || []).find((ev) => ev.id === selectedJsonEventId) || null,
    [events, selectedJsonEventId]
  );

  const handleExportEventJson = async () => {
    setJsonExportError('');
    setJsonExportResult(null);

    if (!selectedJsonEvent) {
      setJsonExportError('No event selected. Please choose an event from the dropdown.');
      return;
    }

    setJsonExportBusy(true);
    try {
      const { payload, warnings } = await exportEventParticipantsJsonAdmin({
        event: selectedJsonEvent,
      });
      const filename = formatEventExportFilename(
        selectedJsonEvent.name,
        selectedJsonEvent.id
      );
      downloadEventParticipantsJson(payload, filename);
      setJsonExportResult({
        filename,
        totalTeams: payload.totalTeams,
        totalParticipants: payload.totalParticipants,
        warnings,
      });
    } catch (err) {
      setJsonExportError(
        err?.message || 'Export failed while retrieving approved event participants.'
      );
    } finally {
      setJsonExportBusy(false);
    }
  };

  const lotByKey = useMemo(() => {
    const map = new Map();
    lotAllocations.forEach((alloc) => {
      const key =
        alloc.allocationId ||
        buildAllocationKey(alloc.collegeId || alloc.collegeName, alloc.departmentId || alloc.departmentName);
      if (key) map.set(key, alloc);
    });
    return map;
  }, [lotAllocations]);

  const filtered = useMemo(() => {
    return registrations
      .map((r) => {
        const key =
          r.allocationId ||
          buildAllocationKey(r.collegeId || r.collegeName, r.departmentId || r.departmentName || r.department);
        const liveAlloc = lotByKey.get(key);
        return {
          ...r,
          _resolvedLotName: liveAlloc?.lotName || r.lotName || 'Not Assigned',
        };
      })
      .filter((r) => {
        if (collegeFilter !== 'ALL' && r.collegeId !== collegeFilter) return false;
        if (deptFilter !== 'ALL' && r.departmentId !== deptFilter) return false;
        if (eventFilter !== 'ALL' && r.eventId !== eventFilter) return false;
        if (paymentFilter !== 'ALL' && (r.paymentStatus || 'pending') !== paymentFilter) return false;
        if (paymentModeFilter !== 'ALL') {
          const mode = String(r.paymentMode || '').trim().toLowerCase() === 'offline' ? 'offline' : 'online';
          if (mode !== paymentModeFilter) return false;
        }
        return true;
      });
  }, [registrations, lotByKey, collegeFilter, deptFilter, eventFilter, paymentFilter, paymentModeFilter]);

  const exportMode = reportType === 'participants' || reportType === 'college' || reportType === 'department'
    ? 'participants'
    : 'overall';

  return (
    <div className="space-y-6">
      <div className="dexus-glass rounded-3xl p-6">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Reports &amp; Exports
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          Select filters and export filtered registration or participant data to CSV or Excel.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="dexus-label">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="overall">Overall Registrations</option>
              <option value="participants">Participant / Team List</option>
              <option value="college">College-wise Participants</option>
              <option value="department">Department-wise Participants</option>
              <option value="event">Event-wise Registrations</option>
              <option value="payment">Payment Report</option>
            </select>
          </div>

          <div>
            <label className="dexus-label">College</label>
            <select
              value={collegeFilter}
              onChange={(e) => {
                setCollegeFilter(e.target.value);
                setDeptFilter('ALL');
              }}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Department</label>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Departments</option>
              {departments
                .filter((d) => collegeFilter === 'ALL' || d.collegeId === collegeFilter)
                .map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Event</label>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Payment Status</label>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="dexus-label">Payment Mode</label>
            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Modes</option>
              <option value="online">Online Payments</option>
              <option value="offline">Offline Payments</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-300/80 dark:border-white/10 pt-5">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Matching records: <strong className="text-cyan-700 dark:text-[#40F0FF]">{filtered.length}</strong>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                exportRegistrationsCsv(
                  filtered,
                  `dexus-2k26-${reportType}-report.csv`,
                  exportMode
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-5 py-2.5 text-xs font-bold text-cyan-700 dark:text-[#40F0FF] transition hover:bg-cyan-400/20 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                exportRegistrationsExcel(
                  filtered,
                  `dexus-2k26-${reportType}-report.xls`,
                  exportMode
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-slate-900 dark:text-white transition hover:brightness-110 disabled:opacity-40"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel (.xls)
            </button>
          </div>
        </div>
      </div>

      {/* Export Event Participants (JSON) */}
      <div className="dexus-glass rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
              <FileJson className="h-5 w-5 shrink-0 text-cyan-700 dark:text-[#04D2FD]" />
              <span>Export Event Participants</span>
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Select an event to fetch live approved registrations, authoritative global team allocations, shared team login emails, and deduplicated participant records as JSON.
            </p>
          </div>
          {selectedJsonEvent && (
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-200">
              {formatEventExportFilename(selectedJsonEvent.name, selectedJsonEvent.id)}
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label className="dexus-label" htmlFor="admin-export-event-select">
              Select Event <span className="text-rose-400">*</span>
            </label>
            <SearchableSelect
              id="admin-export-event-select"
              value={selectedJsonEventId}
              selectedLabel={selectedJsonEvent?.name || ''}
              options={eventSelectOptions}
              onSelect={(opt) => {
                setSelectedJsonEventId(opt.value);
                setJsonExportError('');
                setJsonExportResult(null);
              }}
              placeholder="Select an event to export..."
              searchPlaceholder="Search events by name..."
              emptyMessage="No matching events available."
              icon={Sparkles}
              disabled={jsonExportBusy}
            />
          </div>

          <button
            type="button"
            disabled={!selectedJsonEventId || jsonExportBusy}
            onClick={handleExportEventJson}
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-slate-900 dark:text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:px-6 sm:text-sm"
          >
            {jsonExportBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Retrieving &amp; Exporting...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Export JSON</span>
              </>
            )}
          </button>
        </div>

        {!selectedJsonEventId && !jsonExportError && !jsonExportResult && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Choose an event from the searchable list above to enable JSON export. Only approved/confirmed registrations are included.
          </p>
        )}

        {jsonExportError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" />
            <span className="min-w-0 break-words leading-relaxed">{jsonExportError}</span>
          </div>
        )}

        {jsonExportResult && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-700 dark:text-emerald-200">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                <span className="min-w-0 break-words">
                  Downloaded <strong className="font-mono text-slate-900 dark:text-white">{jsonExportResult.filename}</strong>
                </span>
              </div>
              <span className="shrink-0 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                {jsonExportResult.totalTeams} Team(s) · {jsonExportResult.totalParticipants} Participant(s)
              </span>
            </div>

            {Array.isArray(jsonExportResult.warnings) && jsonExportResult.warnings.length > 0 && (
              <div className="space-y-2 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-100">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Data Integrity Notices ({jsonExportResult.warnings.length} issue{jsonExportResult.warnings.length === 1 ? '' : 's'} detected)
                  </span>
                </div>
                <ul className="list-inside list-disc space-y-1 text-amber-800 dark:text-amber-100/90">
                  {jsonExportResult.warnings.map((w, idx) => (
                    <li key={idx} className="break-words leading-relaxed">
                      {w.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettings({ initialSettings, adminUid, onRefresh }) {
  const [form, setForm] = useState(initialSettings);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    try {
      await updatePaymentSettingsAdmin(form, adminUid);
      invalidateSettingsCache();
      setSaved(true);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="dexus-glass rounded-3xl p-6">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
        <Settings className="h-5 w-5 text-cyan-700 dark:text-[#04D2FD]" />
        Payment &amp; Registration Settings
      </h3>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
        Configure official UPI payment details and participant self-service policies.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="dexus-label">Official UPI ID</label>
          <input
            type="text"
            value={form.upiId || ''}
            onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">Account Holder Name</label>
          <input
            type="text"
            value={form.accountHolder || ''}
            onChange={(e) => setForm((f) => ({ ...f, accountHolder: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div>
          <label className="dexus-label">Bank Name</label>
          <input
            type="text"
            value={form.bankName || ''}
            onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div>
          <label className="dexus-label">Account Number</label>
          <input
            type="text"
            value={form.accountNumber || ''}
            onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">IFSC Code</label>
          <input
            type="text"
            value={form.ifscCode || ''}
            onChange={(e) => setForm((f) => ({ ...f, ifscCode: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">Branch</label>
          <input
            type="text"
            value={form.branch || ''}
            onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="dexus-label">Payment Instructions</label>
          <textarea
            rows={2}
            value={form.instructions || ''}
            onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
            className="dexus-input"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-6">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={Boolean(form.allowUserCancel)}
            onChange={(e) => setForm((f) => ({ ...f, allowUserCancel: e.target.checked }))}
            className="h-4 w-4"
          />
          Allow participants to cancel their pending registrations
        </label>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-6 py-2.5 text-xs font-bold text-slate-900 dark:text-white disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Settings saved!
          </span>
        )}
      </div>
    </form>
  );
}
