import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Download,
  Sparkles,
  Grid3X3,
  Table2,
  MonitorPlay,
  AlertTriangle,
  Database,
  Loader2,
  X,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Users,
  CheckCircle2,
  History,
  IdCard,
  Eye,
} from 'lucide-react';
import LotEmblem from '../../../components/LotEmblem/LotEmblem';
import TeamIdentityCard from '../../../components/TeamIdentityCard/TeamIdentityCard';
import IdentityRevealModal from '../../../components/IdentityReveal/IdentityRevealModal';
import { exportLotAllocationsCsv } from '../../../utils/csvExport';
import {
  initializeLotPoolAdmin,
  manualAllocateLotAdmin,
  reassignLotAdmin,
} from '../../../services/adminService';
import { LOT_IDENTITIES } from '../../../data/lotIdentities';
import {
  AdminActionGroup,
  AdminCellText,
  AdminDataTable,
  AdminEmptyRow,
  AdminIconButton,
  AdminTableContainer,
  AdminTbody,
  AdminTd,
  AdminTh,
  AdminThead,
  AdminTr,
} from './AdminTable';

const TABLE_PAGE_SIZE = 15;

const LOT_TABLE_COLUMNS = [
  { key: 'dexusId', widthClass: 'w-[116px]' },
  { key: 'lotName', widthClass: 'w-[190px]' },
  { key: 'college', widthClass: 'w-[240px]' },
  { key: 'department', widthClass: 'w-[210px]' },
  { key: 'teamEmail', widthClass: 'w-[200px]' },
  { key: 'status', widthClass: 'w-[118px]' },
  { key: 'actions', widthClass: 'w-[80px]' },
];

export default function AdminLotArena({
  lotOverview,
  registrations = [],
  students = [],
  adminUid,
  onRefresh,
}) {
  const { allocations = [], pool = LOT_IDENTITIES, alerts = [] } = lotOverview || {};

  const [viewMode, setViewMode] = useState('arena'); // 'arena' | 'table'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'allocated' | 'available'
  const [sortBy, setSortBy] = useState('sequence'); // 'sequence' | 'lotName' | 'collegeName' | 'departmentName'
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedLot, setSelectedLot] = useState(null);
  const [showIdentityCard, setShowIdentityCard] = useState(false);

  // Manual allocation form (when inspecting an AVAILABLE lot)
  const [manualCollege, setManualCollege] = useState('');
  const [manualDept, setManualDept] = useState('');

  // Exceptional reassignment state (when inspecting an ALLOCATED lot)
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignTargetLotId, setReassignTargetLotId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [reassignConfirmed, setReassignConfirmed] = useState(false);

  // Stage presentation mode
  const [stageOpen, setStageOpen] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);

  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');

  const allocatedCount = allocations.length;
  const availableCount = Math.max(0, 30 - allocatedCount);
  const completionPct = Math.round((allocatedCount / 30) * 100);
  const distinctColleges = useMemo(
    () => new Set(allocations.map((a) => a.collegeId).filter(Boolean)).size,
    [allocations]
  );

  const allocationById = useMemo(() => {
    const map = new Map();
    allocations.forEach((a) => map.set(a.allocationId, a));
    return map;
  }, [allocations]);

  const teamEmailByAllocId = useMemo(() => {
    const map = new Map();
    registrations.forEach((r) => {
      const email = (r.userEmail || r.email || '').trim();
      if (!email) return;
      const allocId =
        r.allocationId ||
        (r.collegeId && r.departmentId ? `${r.collegeId}__${r.departmentId}` : '');
      if (allocId && !map.has(allocId)) {
        map.set(allocId, email);
      }
    });
    return map;
  }, [registrations]);

  const availableLots = useMemo(
    () => pool.filter((p) => p.status !== 'allocated'),
    [pool]
  );

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = pool.filter((item) => {
      const status = item.status === 'allocated' ? 'allocated' : 'available';
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.dexusNumber?.toLowerCase().includes(q) ||
        item.collegeName?.toLowerCase().includes(q) ||
        item.departmentName?.toLowerCase().includes(q) ||
        (item.allocationId && (teamEmailByAllocId.get(item.allocationId) || '').toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortBy === 'lotName') return dir * (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'collegeName') return dir * (a.collegeName || 'zzz').localeCompare(b.collegeName || 'zzz');
      if (sortBy === 'departmentName') return dir * (a.departmentName || 'zzz').localeCompare(b.departmentName || 'zzz');
      const sa = a.dexusSequence || 999 + (a.order || 0);
      const sb = b.dexusSequence || 999 + (b.order || 0);
      return dir * (sa - sb);
    });
  }, [pool, searchQuery, statusFilter, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredPool.length / TABLE_PAGE_SIZE));
  const pagedRows = useMemo(() => {
    const start = (page - 1) * TABLE_PAGE_SIZE;
    return filteredPool.slice(start, start + TABLE_PAGE_SIZE);
  }, [filteredPool, page]);

  const selectedAllocation = useMemo(() => {
    if (!selectedLot) return null;
    if (selectedLot.allocationId && allocationById.has(selectedLot.allocationId)) {
      return allocationById.get(selectedLot.allocationId);
    }
    return selectedLot.status === 'allocated' ? selectedLot : null;
  }, [selectedLot, allocationById]);

  const selectedDeptStudents = useMemo(() => {
    if (!selectedAllocation) return [];
    return students.filter(
      (s) =>
        s.collegeId === selectedAllocation.collegeId &&
        s.departmentId === selectedAllocation.departmentId
    );
  }, [selectedAllocation, students]);

  const selectedDeptRegs = useMemo(() => {
    if (!selectedAllocation) return [];
    return registrations.filter(
      (r) =>
        r.collegeId === selectedAllocation.collegeId &&
        r.departmentId === selectedAllocation.departmentId &&
        r.registrationStatus !== 'cancelled'
    );
  }, [selectedAllocation, registrations]);

  const openInspector = (lotItem) => {
    setSelectedLot(lotItem);
    setShowIdentityCard(false);
    setReassignOpen(false);
    setReassignTargetLotId('');
    setReassignReason('');
    setReassignConfirmed(false);
    setManualCollege('');
    setManualDept('');
    setActionMsg('');
    setActionErr('');
  };

  const handleInitializePool = async () => {
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      await initializeLotPoolAdmin();
      await onRefresh?.();
      setActionMsg('30-lot global pool synchronized in Firestore.');
    } catch (err) {
      setActionErr(err.message || 'Failed to initialize lot pool.');
    } finally {
      setBusy(false);
    }
  };

  const handleManualAllocate = async (e) => {
    e.preventDefault();
    if (!selectedLot) return;
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      const created = await manualAllocateLotAdmin({
        lotId: selectedLot.id,
        collegeName: manualCollege,
        departmentName: manualDept,
        adminUid,
      });
      await onRefresh?.();
      setSelectedLot({ ...selectedLot, ...created, status: 'allocated' });
      setActionMsg(`Assigned ${created.lotName} (${created.dexusNumber}) to ${created.collegeName} — ${created.departmentName}.`);
    } catch (err) {
      setActionErr(err.message || 'Manual allocation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    if (!selectedAllocation || !reassignConfirmed) return;
    setBusy(true);
    setActionErr('');
    setActionMsg('');
    try {
      const updated = await reassignLotAdmin({
        allocationId: selectedAllocation.allocationId,
        newLotId: reassignTargetLotId,
        reason: reassignReason,
        adminUid,
      });
      await onRefresh?.();
      const newLotMeta = LOT_IDENTITIES.find((l) => l.id === updated.lotId) || selectedLot;
      setSelectedLot({ ...newLotMeta, ...updated, status: 'allocated' });
      setReassignOpen(false);
      setActionMsg(`Reassigned ${updated.collegeName} (${updated.departmentName}) to ${updated.lotName} while keeping ${updated.dexusNumber}.`);
    } catch (err) {
      setActionErr(err.message || 'Reassignment failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortAsc((a) => !a);
    } else {
      setSortBy(col);
      setSortAsc(true);
    }
  };

  const currentStageAllocation = allocations[stageIdx] || null;

  return (
    <div className="space-y-6">
      {/* Pool Exhaustion Alert Banner */}
      {(allocatedCount >= 30 || alerts.length > 0) && (
        <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-rose-400/50 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200 sm:text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="font-display font-bold text-slate-900 dark:text-white">
              Global 30-Lot Pool Exhausted
            </p>
            <p className="mt-1 text-rose-700 dark:text-rose-200/85">
              All 30 official DEXUS lot names have been assigned. Further unique college-department allocations are blocked to prevent duplicates.
            </p>
          </div>
        </div>
      )}

      {/* A. Global Overview Header & KPI Stats */}
      <div className="dexus-glass rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-900/[0.08] dark:border-white/[0.08] pb-5">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">
              DEXUS LOT MANAGEMENT // GLOBAL POOL
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              DEXUS Lot Arena
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleInitializePool}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-white/30 hover:text-slate-950 dark:hover:text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />}
              Sync 30-Lot Pool
            </button>

            <button
              type="button"
              onClick={() => exportLotAllocationsCsv(allocations)}
              disabled={allocations.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition hover:border-white/30 hover:text-slate-950 dark:hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-amber-800 dark:text-amber-300" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => {
                setStageIdx(0);
                setStageOpen(true);
              }}
              disabled={allocations.length === 0}
              className="dexus-shimmer-btn inline-flex items-center gap-1.5 rounded-full bg-[#0B1220] px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-[#06070B] transition hover:bg-cyan-50 disabled:opacity-40"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              Stage Reveal Mode
            </button>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Total Lots', value: '30', accent: 'text-slate-900 dark:text-white' },
            { label: 'Allocated', value: allocatedCount, accent: 'text-cyan-700 dark:text-cyan-300' },
            { label: 'Available', value: availableCount, accent: 'text-emerald-700 dark:text-emerald-300' },
            { label: 'Colleges', value: distinctColleges, accent: 'text-amber-800 dark:text-amber-300' },
            { label: 'Departments', value: allocations.length, accent: 'text-indigo-700 dark:text-indigo-300' },
            { label: 'Completion', value: `${completionPct}%`, accent: 'text-slate-900 dark:text-white' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/80 p-3.5"
            >
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.label}
              </div>
              <div className={`mt-1 font-display text-2xl font-bold tabular-nums ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Completion Progress Bar */}
        <div className="mt-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Controls: Search, Filter, View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search DEXUS-01, lot name, college, dept..."
              className="dexus-input pl-11 text-xs sm:text-sm"
            />
          </div>

          <div className="inline-flex rounded-full border border-slate-300/80 dark:border-white/10 bg-[#06070B] p-1 text-xs font-semibold">
            {[
              { key: 'ALL', label: `All (${pool.length})` },
              { key: 'allocated', label: `Allocated (${allocatedCount})` },
              { key: 'available', label: `Available (${availableCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 transition ${
                  statusFilter === tab.key
                    ? 'bg-white text-[#06070B]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-300/80 dark:border-white/10 bg-[#06070B] p-1 text-xs font-semibold sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('arena')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              viewMode === 'arena' ? 'bg-cyan-400/20 text-cyan-700 dark:text-cyan-300' : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Lot Arena
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              viewMode === 'table' ? 'bg-cyan-400/20 text-cyan-700 dark:text-cyan-300' : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* B. Arena Grid View OR C. Table View */}
      {viewMode === 'arena' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {filteredPool.map((item) => {
            const isAllocated = item.status === 'allocated';
            const isSelected = selectedLot?.id === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => openInspector(item)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-white ring-2 ring-cyan-300/60 bg-[#101625]'
                    : isAllocated
                    ? 'border-slate-300/80 dark:border-white/20 bg-[#0B0E16] hover:border-white/40'
                    : 'border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/80 opacity-85 hover:border-cyan-400/45 hover:opacity-100'
                }`}
              >
                {/* Top Color Strip */}
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1"
                  style={{
                    background: `linear-gradient(90deg, ${item.primaryColor}, ${item.secondaryColor})`,
                    opacity: isAllocated ? 1 : 0.4,
                  }}
                />

                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold text-slate-500">
                    #{String(item.order).padStart(2, '0')}
                  </span>
                  {isAllocated ? (
                    <span
                      className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold"
                      style={{
                        borderColor: `${item.primaryColor}66`,
                        backgroundColor: item.surfaceTint,
                        color: item.secondaryColor,
                      }}
                    >
                      {item.dexusNumber}
                    </span>
                  ) : (
                    <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      AVAILABLE
                    </span>
                  )}
                </div>

                <div className="my-4 flex justify-center">
                  <LotEmblem lot={item} size={68} />
                </div>

                <div>
                  <div className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                    {item.name}
                  </div>
                  {isAllocated ? (
                    <div className="mt-1.5 space-y-0.5 border-t border-slate-900/[0.08] dark:border-white/[0.08] pt-2">
                      <p className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {item.collegeName}
                      </p>
                      <p className="truncate font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                        {item.departmentName}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5 border-t border-slate-900/[0.08] dark:border-white/[0.06] pt-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Ready for Allocation
                    </p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <AdminTableContainer
          footer={
            totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-900/[0.08] dark:border-white/[0.08] px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300/80 dark:border-white/15 p-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-300/80 dark:border-white/15 p-1.5 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : null
          }
        >
          <AdminDataTable columns={LOT_TABLE_COLUMNS} minWidthClass="min-w-[1154px]">
            <AdminThead subtle>
              <tr>
                <AdminTh>
                  <button
                    type="button"
                    onClick={() => toggleSort('sequence')}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    DEXUS ID
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </AdminTh>
                <AdminTh>
                  <button
                    type="button"
                    onClick={() => toggleSort('lotName')}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    Lot Name
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </AdminTh>
                <AdminTh>
                  <button
                    type="button"
                    onClick={() => toggleSort('collegeName')}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    College
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </AdminTh>
                <AdminTh>
                  <button
                    type="button"
                    onClick={() => toggleSort('departmentName')}
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white"
                  >
                    Department
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </AdminTh>
                <AdminTh>Team Email</AdminTh>
                <AdminTh>Status</AdminTh>
                <AdminTh align="right">Action</AdminTh>
              </tr>
            </AdminThead>
            <AdminTbody>
              {pagedRows.length === 0 ? (
                <AdminEmptyRow colSpan={7} message="No lot allocations match your search." />
              ) : (
                pagedRows.map((row) => {
                  const isAllocated = row.status === 'allocated';
                  const teamEmail = row.allocationId ? teamEmailByAllocId.get(row.allocationId) || '' : '';
                  return (
                    <AdminTr key={row.id} onClick={() => openInspector(row)}>
                      <AdminTd>
                        <AdminCellText
                          value={row.dexusNumber}
                          mono
                          lines={1}
                          className="font-bold text-cyan-700 dark:text-cyan-300"
                        />
                      </AdminTd>
                      <AdminTd>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <LotEmblem lot={row} size={28} className="shrink-0" />
                          <span
                            title={row.name}
                            className="truncate font-display font-bold text-slate-900 dark:text-white"
                          >
                            {row.name}
                          </span>
                        </div>
                      </AdminTd>
                      <AdminTd>
                        <AdminCellText
                          value={row.collegeName}
                          lines={2}
                          className="text-slate-700 dark:text-slate-200"
                        />
                      </AdminTd>
                      <AdminTd>
                        <AdminCellText
                          value={row.departmentName}
                          mono
                          lines={2}
                          className="text-xs text-slate-600 dark:text-slate-300"
                        />
                      </AdminTd>
                      <AdminTd>
                        <AdminCellText
                          value={teamEmail}
                          mono
                          lines={1}
                          className="text-xs text-cyan-700 dark:text-cyan-200"
                        />
                      </AdminTd>
                      <AdminTd>
                        {isAllocated ? (
                          <span className="inline-flex whitespace-nowrap rounded-full border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                            Allocated
                          </span>
                        ) : (
                          <span className="inline-flex whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            Available
                          </span>
                        )}
                      </AdminTd>
                      <AdminTd align="right">
                        <AdminActionGroup>
                          <AdminIconButton
                            icon={Eye}
                            label="Inspect Lot Allocation"
                            variant="amber"
                            onClick={(e) => {
                              e.stopPropagation();
                              openInspector(row);
                            }}
                          />
                        </AdminActionGroup>
                      </AdminTd>
                    </AdminTr>
                  );
                })
              )}
            </AdminTbody>
          </AdminDataTable>
        </AdminTableContainer>
      )}

      {/* D. Allocation Details / Manual Allocation / Exceptional Reassignment Modal */}
      <AnimatePresence>
        {selectedLot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedLot(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 dark:bg-black/$1 p-3 backdrop-blur-md sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="dexus-glass relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-5 sm:p-7"
            >
              <button
                type="button"
                onClick={() => setSelectedLot(null)}
                className="absolute right-4 top-4 rounded-full border border-slate-300/80 dark:border-white/15 bg-[#06070B] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center gap-4 border-b border-slate-900/[0.08] dark:border-white/[0.08] pb-5 pr-10">
                <LotEmblem lot={selectedLot} size={64} animate />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                      {selectedAllocation ? selectedAllocation.dexusNumber : `LOT #${selectedLot.order}`}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        selectedAllocation
                          ? 'bg-cyan-400/15 text-cyan-700 dark:text-cyan-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {selectedAllocation ? 'Allocated' : 'Available'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedLot.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedLot.tagline}</p>
                </div>
              </div>

              {actionMsg && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{actionMsg}</span>
                </div>
              )}
              {actionErr && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{actionErr}</span>
                </div>
              )}

              {selectedAllocation ? (
                <div className="mt-5 space-y-6">
                  <div className="grid gap-4 rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#06070B]/75 p-4 sm:grid-cols-2">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        College
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {selectedAllocation.collegeName}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Department
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-cyan-700 dark:text-cyan-300">
                        {selectedAllocation.departmentName}
                      </div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Assigned Date
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {selectedAllocation.assignedAtIso
                          ? new Date(selectedAllocation.assignedAtIso).toLocaleString()
                          : 'Recorded'}
                      </div>
                    </div>
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => setShowIdentityCard((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:border-cyan-400/50"
                      >
                        <IdCard className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
                        {showIdentityCard ? 'Hide Identity Card' : 'View Identity Card'}
                      </button>
                    </div>
                  </div>

                  {showIdentityCard && (
                    <TeamIdentityCard allocation={selectedAllocation} compact />
                  )}

                  {/* Registered Students & Event Entries */}
                  <div>
                    <h4 className="mb-2.5 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <Users className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />
                      Department Registrations ({selectedDeptRegs.length}) · Students ({selectedDeptStudents.length})
                    </h4>
                    {selectedDeptRegs.length === 0 ? (
                      <p className="rounded-xl border border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/60 p-3 text-xs text-slate-500 dark:text-slate-400">
                        No active registration documents linked to this college-department yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedDeptRegs.map((r) => (
                          <div
                            key={r.registrationId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-900/[0.08] dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#06070B]/70 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">{r.registrationId}</span>
                              <span className="ml-2 font-semibold text-slate-900 dark:text-white">{r.eventName}</span>
                            </div>
                            <div className="text-slate-500 dark:text-slate-400">
                              {(r.members || [])
                                .map((m) => {
                                  const indProg = m.individualProgramme || m.programme;
                                  return indProg ? `${m.name} (${indProg})` : m.name;
                                })
                                .join(', ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Audit History */}
                  {Array.isArray(selectedAllocation.auditHistory) && selectedAllocation.auditHistory.length > 0 && (
                    <div>
                      <h4 className="mb-2 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <History className="h-3.5 w-3.5" />
                        Audit History
                      </h4>
                      <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {selectedAllocation.auditHistory.map((h, i) => (
                          <div key={i} className="rounded-lg border border-slate-900/[0.08] dark:border-white/[0.06] bg-slate-50/95 dark:bg-[#06070B]/60 px-3 py-2 font-mono text-[11px]">
                            [{h.action}] {h.fromLotName ? `${h.fromLotName} → ${h.toLotName}` : h.lotName} ({h.dexusNumber}) — {h.reason}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* F. Exceptional Reassignment */}
                  <div className="border-t border-slate-900/[0.08] dark:border-white/[0.08] pt-4">
                    {!reassignOpen ? (
                      <button
                        type="button"
                        onClick={() => setReassignOpen(true)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Exceptional Lot Reassignment (Audit Logged)
                      </button>
                    ) : (
                      <form onSubmit={handleReassign} className="space-y-3 rounded-xl border border-amber-400/30 bg-amber-500/[0.06] p-4">
                        <p className="text-xs text-amber-800 dark:text-amber-200">
                          Reassigning replaces the lot name while keeping <strong>{selectedAllocation.dexusNumber}</strong> permanent. Only unused lots are selectable.
                        </p>
                        <div>
                          <label className="dexus-label">Replacement Available Lot *</label>
                          <select
                            required
                            value={reassignTargetLotId}
                            onChange={(e) => setReassignTargetLotId(e.target.value)}
                            className="dexus-input text-xs"
                          >
                            <option value="">Select available lot...</option>
                            {availableLots.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="dexus-label">Mandatory Reason *</label>
                          <input
                            type="text"
                            required
                            minLength={5}
                            value={reassignReason}
                            onChange={(e) => setReassignReason(e.target.value)}
                            placeholder="Explain why exceptional reassignment is required"
                            className="dexus-input text-xs"
                          />
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={reassignConfirmed}
                            onChange={(e) => setReassignConfirmed(e.target.checked)}
                          />
                          I confirm this permanent audit-logged reassignment.
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busy || !reassignConfirmed || !reassignTargetLotId}
                            className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-[#06070B] disabled:opacity-50"
                          >
                            {busy ? 'Saving...' : 'Confirm Reassignment'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReassignOpen(false)}
                            className="rounded-lg border border-slate-300/80 dark:border-white/15 px-3 py-2 text-xs text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              ) : (
                /* Manual Allocation for AVAILABLE Lot */
                <form onSubmit={handleManualAllocate} className="mt-5 space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Manually assign <strong>{selectedLot.name}</strong> to a participating college and department. The next sequential DEXUS number will be assigned atomically.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="dexus-label">College Name *</label>
                      <input
                        type="text"
                        required
                        value={manualCollege}
                        onChange={(e) => setManualCollege(e.target.value)}
                        placeholder="e.g., Mepco Schlenk Engineering College"
                        className="dexus-input text-xs"
                      />
                    </div>
                    <div>
                      <label className="dexus-label">Department Name *</label>
                      <input
                        type="text"
                        required
                        value={manualDept}
                        onChange={(e) => setManualDept(e.target.value)}
                        placeholder="e.g., MCA"
                        className="dexus-input text-xs"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="dexus-shimmer-btn inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-6 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-[#06070B] disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {busy ? 'Allocating...' : `Allocate ${selectedLot.name}`}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage Presentation Mode (Projector View — strictly read-only) */}
      {stageOpen && currentStageAllocation && (
        <div className="fixed inset-0 z-[140] flex flex-col justify-between bg-[#040508]">
          <IdentityRevealModal
            open={stageOpen}
            allocation={currentStageAllocation}
            mode="quick"
            ctaLabel={
              stageIdx < allocations.length - 1
                ? `Next Team (${stageIdx + 2}/${allocations.length})`
                : 'Restart Stage Deck'
            }
            onComplete={() =>
              setStageIdx((idx) => (idx < allocations.length - 1 ? idx + 1 : 0))
            }
            onClose={() => setStageOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
