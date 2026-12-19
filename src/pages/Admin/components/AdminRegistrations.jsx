import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  Clock3,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Building2,
  GraduationCap,
  CreditCard,
  Copy,
  Check,
  Layers,
  Table2,
  Download,
  ArrowUpDown,
  Shield,
} from 'lucide-react';
import { verifyOrRejectPayment, setRegistrationStatus } from '../../../services/adminService';
import { buildAllocationKey } from '../../../firebase/lotAllocation';
import {
  resolveDepartmentIdentity,
  sanitizeIndividualProgramme,
} from '../../../utils/departmentEligibility';
import { exportRegistrationsCsv } from '../../../utils/csvExport';
import { PAYMENT_STATUSES, REGISTRATION_STATUSES } from '../../../data/symposiumData';
import { modalBackdrop, modalDialog } from '../../../animations/variants';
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

const PAGE_SIZE = 20;

const REGISTRATIONS_COLUMNS = [
  { key: 'regId', widthClass: 'w-[122px]' },
  { key: 'college', widthClass: 'w-[172px]' },
  { key: 'department', widthClass: 'w-[172px]' },
  { key: 'lotName', widthClass: 'w-[124px]' },
  { key: 'teamName', widthClass: 'w-[120px]' },
  { key: 'teamEmail', widthClass: 'w-[196px]' },
  { key: 'event', widthClass: 'w-[138px]' },
  { key: 'members', widthClass: 'w-[232px]' },
  { key: 'txId', widthClass: 'w-[152px]' },
  { key: 'amount', widthClass: 'w-[86px]' },
  { key: 'payment', widthClass: 'w-[110px]' },
  { key: 'actions', widthClass: 'w-[92px]' },
];

export default function AdminRegistrations({
  registrations,
  students = [],
  lotAllocations = [],
  colleges,
  departments,
  events,
  adminUid,
  onRefresh,
}) {
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'table'
  const [searchQuery, setSearchQuery] = useState('');
  const [txFilter, setTxFilter] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [lotFilter, setLotFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [paymentModeFilter, setPaymentModeFilter] = useState('ALL');
  const [regStatusFilter, setRegStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('default');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [activeReg, setActiveReg] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmingRowId, setConfirmingRowId] = useState(null);
  const [confirmingTxGroup, setConfirmingTxGroup] = useState(null);
  const [copiedTx, setCopiedTx] = useState(null);

  const studentById = useMemo(() => {
    const map = new Map();
    (students || []).forEach((s) => {
      if (!s) return;
      const pid = s.participantId || s.id;
      if (pid) map.set(pid, s);
      if (s.id && !map.has(s.id)) map.set(s.id, s);
    });
    return map;
  }, [students]);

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

  const enrichedRegistrations = useMemo(() => {
    return registrations.map((r) => {
      const key =
        r.allocationId ||
        buildAllocationKey(r.collegeId || r.collegeName, r.departmentId || r.departmentName || r.department);
      const liveAlloc = lotByKey.get(key);
      const resolvedLotName = liveAlloc?.lotName || r.lotName || 'Not Assigned';
      const resolvedDexusNumber = liveAlloc?.dexusNumber || r.dexusNumber || '';
      const deptMeta = resolveDepartmentIdentity(r.departmentId || r.departmentName || r.department);
      const isCombined = Boolean(r.isCombinedTeam || deptMeta.isCombinedTeam);
      const combinedProgrammes =
        Array.isArray(r.combinedProgrammes) && r.combinedProgrammes.length > 0
          ? r.combinedProgrammes
          : deptMeta.combinedProgrammes;
      return {
        ...r,
        _resolvedLotName: resolvedLotName,
        _resolvedDexusNumber: resolvedDexusNumber,
        _isCombinedTeam: isCombined,
        _combinedProgrammes: combinedProgrammes,
      };
    });
  }, [registrations, lotByKey]);

  const lotFilterOptions = useMemo(() => {
    const names = new Set();
    enrichedRegistrations.forEach((r) => {
      if (r._resolvedLotName && r._resolvedLotName !== 'Not Assigned') {
        names.add(r._resolvedLotName);
      }
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [enrichedRegistrations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const txQ = txFilter.trim().toLowerCase();
    const list = enrichedRegistrations.filter((r) => {
      const membersMatch =
        Array.isArray(r.members) &&
        r.members.some(
          (m) =>
            m.name?.toLowerCase().includes(q) ||
            m.phone?.toLowerCase().includes(q) ||
            m.programme?.toLowerCase().includes(q)
        );
      const matchesSearch =
        !q ||
        r.registrationId?.toLowerCase().includes(q) ||
        r.userName?.toLowerCase().includes(q) ||
        r.collegeName?.toLowerCase().includes(q) ||
        (r.departmentName || r.department || '').toLowerCase().includes(q) ||
        (r.programmeName || '').toLowerCase().includes(q) ||
        r._resolvedLotName.toLowerCase().includes(q) ||
        r._resolvedDexusNumber.toLowerCase().includes(q) ||
        (r.teamName || '').toLowerCase().includes(q) ||
        (r.userEmail || r.email || '').toLowerCase().includes(q) ||
        r.transactionId?.toLowerCase().includes(q) ||
        membersMatch;

      const matchesTx = !txQ || r.transactionId?.toLowerCase().includes(txQ);
      const matchesCollege = collegeFilter === 'ALL' || r.collegeId === collegeFilter;
      const matchesDept = deptFilter === 'ALL' || r.departmentId === deptFilter;
      const matchesLot =
        lotFilter === 'ALL' ||
        (lotFilter === 'NOT_ASSIGNED'
          ? r._resolvedLotName === 'Not Assigned'
          : r._resolvedLotName === lotFilter);
      const matchesEvent = eventFilter === 'ALL' || r.eventId === eventFilter;
      const matchesPay =
        paymentFilter === 'ALL' || (r.paymentStatus || 'pending').toLowerCase() === paymentFilter;
      const regPaymentMode =
        String(r.paymentMode || '').trim().toLowerCase() === 'offline' ? 'offline' : 'online';
      const matchesPaymentMode =
        paymentModeFilter === 'ALL' || regPaymentMode === paymentModeFilter;
      const matchesReg =
        regStatusFilter === 'ALL' ||
        (r.registrationStatus || 'pending').toLowerCase() === regStatusFilter;

      return (
        matchesSearch &&
        matchesTx &&
        matchesCollege &&
        matchesDept &&
        matchesLot &&
        matchesEvent &&
        matchesPay &&
        matchesPaymentMode &&
        matchesReg
      );
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      let valA = '';
      let valB = '';
      if (sortBy === 'registrationId') {
        valA = a.registrationId || '';
        valB = b.registrationId || '';
      } else if (sortBy === 'collegeName') {
        valA = a.collegeName || '';
        valB = b.collegeName || '';
      } else if (sortBy === 'departmentName') {
        valA = a.departmentName || a.department || '';
        valB = b.departmentName || b.department || '';
      } else if (sortBy === 'lotName') {
        valA = a._resolvedLotName === 'Not Assigned' ? 'zzzz' : a._resolvedLotName;
        valB = b._resolvedLotName === 'Not Assigned' ? 'zzzz' : b._resolvedLotName;
      } else if (sortBy === 'teamName') {
        valA = a.teamName || '';
        valB = b.teamName || '';
      } else if (sortBy === 'totalAmount') {
        const diff = Number(a.totalAmount ?? a.registrationFee ?? 0) - Number(b.totalAmount ?? b.registrationFee ?? 0);
        return sortAsc ? diff : -diff;
      }
      const cmp = String(valA).localeCompare(String(valB));
      return sortAsc ? cmp : -cmp;
    });
  }, [
    enrichedRegistrations,
    searchQuery,
    txFilter,
    collegeFilter,
    deptFilter,
    lotFilter,
    eventFilter,
    paymentFilter,
    paymentModeFilter,
    regStatusFilter,
    sortBy,
    sortAsc,
  ]);

  // Group by College -> Department -> Transaction ID
  const groupedHierarchy = useMemo(() => {
    const collegeMap = new Map();
    filtered.forEach((r) => {
      const colKey = r.collegeName || 'Unknown College';
      if (!collegeMap.has(colKey)) {
        collegeMap.set(colKey, {
          collegeName: colKey,
          totalAmount: 0,
          count: 0,
          departments: new Map(),
        });
      }
      const colGroup = collegeMap.get(colKey);
      colGroup.count += 1;
      colGroup.totalAmount += Number(r.totalAmount ?? r.registrationFee ?? 0);

      const deptKey = r.departmentName || r.department || 'General';
      if (!colGroup.departments.has(deptKey)) {
        colGroup.departments.set(deptKey, {
          departmentName: deptKey,
          lotName: r._resolvedLotName || 'Not Assigned',
          count: 0,
          transactions: new Map(),
        });
      }
      const deptGroup = colGroup.departments.get(deptKey);
      if (deptGroup.lotName === 'Not Assigned' && r._resolvedLotName !== 'Not Assigned') {
        deptGroup.lotName = r._resolvedLotName;
      }
      deptGroup.count += 1;

      const isOffline = String(r.paymentMode || '').trim().toLowerCase() === 'offline';
      const txKey = isOffline
        ? r.transactionId
          ? `OFFLINE::${r.transactionId}`
          : 'OFFLINE::NO-REF'
        : r.transactionId || 'ONLINE::NO-TX-ID';
      if (!deptGroup.transactions.has(txKey)) {
        deptGroup.transactions.set(txKey, {
          txKey,
          paymentMode: isOffline ? 'offline' : 'online',
          transactionId: r.transactionId || null,
          totalAmount: 0,
          items: [],
        });
      }
      const txGroup = deptGroup.transactions.get(txKey);
      txGroup.totalAmount += Number(r.totalAmount ?? r.registrationFee ?? 0);
      txGroup.items.push(r);
    });

    return Array.from(collegeMap.values())
      .sort((a, b) => a.collegeName.localeCompare(b.collegeName))
      .map((col) => ({
        ...col,
        departments: Array.from(col.departments.values())
          .sort((a, b) => a.departmentName.localeCompare(b.departmentName))
          .map((dept) => ({
            ...dept,
            transactions: Array.from(dept.transactions.values()),
          })),
      }));
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopyTx = (tx) => {
    if (!tx) return;
    navigator.clipboard?.writeText(tx);
    setCopiedTx(tx);
    setTimeout(() => setCopiedTx(null), 1600);
  };

  const handleQuickConfirmPayment = async (reg) => {
    setConfirmingRowId(reg.id);
    try {
      await verifyOrRejectPayment({
        registrationDocId: reg.id,
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
        adminUid,
        remarks: reg.adminRemarks || 'Confirmed by admin',
      });
      await onRefresh();
    } finally {
      setConfirmingRowId(null);
    }
  };

  const handleConfirmAllInTx = async (txGroupKey, items) => {
    setConfirmingTxGroup(txGroupKey);
    try {
      const pendingItems = items.filter((r) => r.paymentStatus !== 'verified');
      await Promise.all(
        pendingItems.map((reg) =>
          verifyOrRejectPayment({
            registrationDocId: reg.id,
            paymentStatus: 'verified',
            registrationStatus: 'confirmed',
            adminUid,
            remarks: reg.adminRemarks || 'Confirmed by admin',
          })
        )
      );
      await onRefresh();
    } finally {
      setConfirmingTxGroup(null);
    }
  };

  const handleVerifyPayment = async (paymentStatus) => {
    if (!activeReg) return;
    setActionBusy(true);
    try {
      await verifyOrRejectPayment({
        registrationDocId: activeReg.id,
        paymentStatus,
        adminUid,
        remarks,
      });
      await onRefresh();
      setActiveReg(null);
      setRemarks('');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusChange = async (registrationStatus) => {
    if (!activeReg) return;
    setActionBusy(true);
    try {
      await setRegistrationStatus({
        registrationDocId: activeReg.id,
        registrationStatus,
        adminUid,
        remarks,
      });
      await onRefresh();
      setActiveReg(null);
      setRemarks('');
    } finally {
      setActionBusy(false);
    }
  };

  const renderTableHead = (subtle = false) => (
    <AdminThead subtle={subtle}>
      <tr>
        <AdminTh>Registration ID</AdminTh>
        <AdminTh>College</AdminTh>
        <AdminTh>Department</AdminTh>
        <AdminTh>Lot Name</AdminTh>
        <AdminTh>Team Name</AdminTh>
        <AdminTh>Team Email</AdminTh>
        <AdminTh>Event</AdminTh>
        <AdminTh>Participants &amp; Phones</AdminTh>
        <AdminTh>Transaction ID</AdminTh>
        <AdminTh align="right">Amount</AdminTh>
        <AdminTh>Payment</AdminTh>
        <AdminTh align="right">Action</AdminTh>
      </tr>
    </AdminThead>
  );

  const renderTableRows = (rows) =>
    rows.map((r) => {
      const membersList =
        Array.isArray(r.members) && r.members.length > 0
          ? r.members
          : [{ name: r.userName || '—', phone: '' }];
      const deptLabel = r.departmentName || r.department || '—';
      const resolvedTeamDisplay =
        r.teamName || (r._resolvedLotName && r._resolvedLotName !== 'Not Assigned' ? r._resolvedLotName : '—');

      return (
        <AdminTr key={r.id}>
          <AdminTd>
            <AdminCellText
              value={r.registrationId}
              mono
              lines={1}
              className="font-bold text-cyan-700 dark:text-[#40F0FF]"
            />
          </AdminTd>

          <AdminTd>
            <AdminCellText
              value={r.collegeName}
              lines={2}
              className="text-slate-700 dark:text-slate-200"
            />
          </AdminTd>

          <AdminTd>
            <AdminCellText
              value={deptLabel}
              lines={2}
              className="text-slate-600 dark:text-slate-300"
            />
            {r._isCombinedTeam && (
              <span
                title={
                  r._combinedProgrammes?.length > 0
                    ? `${r._combinedProgrammes.join(' & ')} Combined`
                    : 'UG & PG Combined'
                }
                className="mt-1 inline-block max-w-full truncate rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 dark:text-cyan-200"
              >
                {r._combinedProgrammes?.length > 0
                  ? `${r._combinedProgrammes.join(' & ')} Combined`
                  : 'UG & PG Combined'}
              </span>
            )}
          </AdminTd>

          <AdminTd>
            {r._resolvedLotName && r._resolvedLotName !== 'Not Assigned' ? (
              <div className="flex min-w-0 flex-col items-start gap-1">
                <span
                  title={r._resolvedLotName}
                  className="inline-flex max-w-full items-center truncate rounded-full border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-cyan-700 dark:text-cyan-200"
                >
                  {r._resolvedLotName}
                </span>
                {r._resolvedDexusNumber && (
                  <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {r._resolvedDexusNumber}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs italic text-slate-500 dark:text-slate-400">Not Assigned</span>
            )}
          </AdminTd>

          <AdminTd>
            <AdminCellText
              value={resolvedTeamDisplay}
              lines={1}
              className="font-medium text-slate-900 dark:text-white"
            />
          </AdminTd>

          <AdminTd>
            <AdminCellText
              value={r.userEmail || r.email || ''}
              mono
              lines={1}
              className="text-xs text-cyan-700 dark:text-cyan-200"
            />
          </AdminTd>

          <AdminTd>
            <AdminCellText
              value={r.eventName}
              lines={2}
              className="font-semibold text-slate-900 dark:text-white"
            />
          </AdminTd>

          <AdminTd>
            <div className="space-y-1 text-xs">
              {membersList.map((m, idx) => {
                const linkedStu = m.participantId ? studentById.get(m.participantId) : null;
                const indProg = sanitizeIndividualProgramme(
                  linkedStu?.individualProgramme ||
                    m.individualProgramme ||
                    m.programme ||
                    linkedStu?.programme ||
                    ''
                );
                const fullMemberTitle = `${m.name || '—'}${indProg ? ` [${indProg}]` : ''}${m.phone ? ` (${m.phone})` : ''}`;
                return (
                  <div
                    key={m.participantId || idx}
                    title={fullMemberTitle}
                    className="flex min-w-0 items-center justify-between gap-2 text-slate-700 dark:text-slate-200"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium text-slate-900 dark:text-white">
                      {m.name || '—'}
                      {indProg && (
                        <span className="ml-1.5 rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-200">
                          {indProg}
                        </span>
                      )}
                    </span>
                    {m.phone && (
                      <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {m.phone}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </AdminTd>

          <AdminTd>
            {String(r.paymentMode || '').trim().toLowerCase() === 'offline' ? (
              <div className="flex flex-col items-start gap-1">
                <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/35 bg-fuchsia-500/15 px-2.5 py-0.5 text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-200">
                  Offline Payment
                </span>
                {r.transactionId ? (
                  <div className="inline-flex max-w-full items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    <span title={r.transactionId} className="min-w-0 truncate">
                      {r.transactionId}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyTx(r.transactionId)}
                      className="shrink-0 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
                      title="Copy Reference ID"
                      aria-label="Copy Reference ID"
                    >
                      {copiedTx === r.transactionId ? (
                        <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-1">
                <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-800 dark:text-cyan-200">
                  Online
                </span>
                <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-[#050b1d] px-2.5 py-1 font-mono text-xs font-bold text-cyan-700 dark:text-[#40F0FF]">
                  <span
                    title={r.transactionId || undefined}
                    className="min-w-0 truncate"
                  >
                    {r.transactionId || '—'}
                  </span>
                  {r.transactionId && (
                    <button
                      type="button"
                      onClick={() => handleCopyTx(r.transactionId)}
                      className="shrink-0 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
                      title="Copy Transaction ID"
                      aria-label="Copy Transaction ID"
                    >
                      {copiedTx === r.transactionId ? (
                        <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </AdminTd>

          <AdminTd align="right">
            <span className="whitespace-nowrap font-mono font-bold text-emerald-700 dark:text-emerald-300">
              ₹{r.totalAmount ?? r.registrationFee ?? 0}
            </span>
          </AdminTd>

          <AdminTd>
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                r.paymentStatus === 'verified'
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : r.paymentStatus === 'rejected'
                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
              }`}
            >
              {r.paymentStatus === 'verified' ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              ) : r.paymentStatus === 'rejected' ? (
                <XCircle className="h-3 w-3 shrink-0" />
              ) : (
                <Clock3 className="h-3 w-3 shrink-0" />
              )}
              {r.paymentStatus === 'verified' ? 'confirmed' : r.paymentStatus || 'pending'}
            </span>
          </AdminTd>

          <AdminTd align="right">
            <AdminActionGroup>
              {r.paymentStatus !== 'verified' && (
                <AdminIconButton
                  icon={CheckCircle2}
                  label="Confirm Payment"
                  variant="emerald"
                  loading={confirmingRowId === r.id}
                  onClick={() => handleQuickConfirmPayment(r)}
                />
              )}
              <AdminIconButton
                icon={Eye}
                label="Review Registration Details"
                variant="cyan"
                onClick={() => {
                  setActiveReg(r);
                  setRemarks(r.adminRemarks || '');
                }}
              />
            </AdminActionGroup>
          </AdminTd>
        </AdminTr>
      );
    });

  return (
    <div className="w-full space-y-5">
      {/* Search, Transaction ID Filter, Lot Filter & View Switcher */}
      <div className="dexus-glass w-full rounded-3xl p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-8">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, lot, college, student..."
              className="dexus-input pl-11 text-xs"
            />
          </div>

          <div className="relative">
            <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-cyan-700 dark:text-[#40F0FF]" />
            <input
              type="text"
              value={txFilter}
              onChange={(e) => {
                setTxFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by Transaction ID..."
              className="dexus-input pl-11 font-mono text-xs"
            />
          </div>

          <select
            value={collegeFilter}
            onChange={(e) => {
              setCollegeFilter(e.target.value);
              setDeptFilter('ALL');
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Colleges</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Departments</option>
            {departments
              .filter((d) => collegeFilter === 'ALL' || d.collegeId === collegeFilter)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>

          <select
            value={lotFilter}
            onChange={(e) => {
              setLotFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Lot Names</option>
            <option value="NOT_ASSIGNED">Not Assigned</option>
            {lotFilterOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs capitalize"
          >
            <option value="ALL">All Payments</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s === 'verified' ? 'confirmed' : s}
              </option>
            ))}
          </select>

          <select
            value={paymentModeFilter}
            onChange={(e) => {
              setPaymentModeFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
            aria-label="Filter by Payment Mode"
          >
            <option value="ALL">All Payment Modes</option>
            <option value="online">Online Payments</option>
            <option value="offline">Offline Payments</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-300/80 dark:border-white/10 pt-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> registration(s) across{' '}
            <strong className="text-cyan-700 dark:text-[#40F0FF]">{groupedHierarchy.length}</strong> college(s)
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300/80 dark:border-white/15 bg-[#050b1d] px-2.5 py-1 text-xs text-slate-900 dark:text-white"
              >
                <option value="default">Default (Latest)</option>
                <option value="registrationId">Registration ID</option>
                <option value="collegeName">College</option>
                <option value="departmentName">Department</option>
                <option value="lotName">Lot Name</option>
                <option value="teamName">Team Name</option>
                <option value="totalAmount">Amount</option>
              </select>
              {sortBy !== 'default' && (
                <button
                  type="button"
                  onClick={() => setSortAsc((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-white/15 bg-[#050b1d] px-2 py-1 text-xs text-cyan-700 dark:text-cyan-300 hover:border-cyan-400/40"
                  title={sortAsc ? 'Ascending' : 'Descending'}
                >
                  <ArrowUpDown className="h-3 w-3" />
                  {sortAsc ? 'ASC' : 'DESC'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span>Status:</span>
              <select
                value={regStatusFilter}
                onChange={(e) => {
                  setRegStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300/80 dark:border-white/15 bg-[#050b1d] px-2.5 py-1 text-xs capitalize text-slate-900 dark:text-white"
              >
                <option value="ALL">All</option>
                {REGISTRATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => exportRegistrationsCsv(filtered, 'dexus-2k26-registrations.csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3 py-1.5 text-xs font-bold text-cyan-700 dark:text-[#40F0FF] transition hover:bg-cyan-400/20 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <div className="inline-flex rounded-xl border border-slate-300/80 dark:border-white/15 bg-[#050b1d] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                  viewMode === 'grouped'
                    ? 'bg-gradient-to-r from-[#04D2FD] to-[#D946EF] text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Grouped
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-r from-[#04D2FD] to-[#D946EF] text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Flat Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* GROUPED VIEW: COLLEGE -> DEPARTMENT -> TRANSACTION ID                 */}
      {/* ===================================================================== */}
      {viewMode === 'grouped' ? (
        <div className="space-y-6">
          {groupedHierarchy.length === 0 ? (
            <div className="dexus-glass rounded-3xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No registrations match the current filters.
            </div>
          ) : (
            groupedHierarchy.map((col) => (
              <motion.div
                key={col.collegeName}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="dexus-glass w-full overflow-hidden rounded-3xl"
              >
                {/* Level 1: College Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/20 bg-gradient-to-r from-[#04D2FD]/15 via-[#0B1534] to-[#D946EF]/10 px-4 py-4 sm:px-6">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Building2 className="h-5 w-5 shrink-0 text-cyan-700 dark:text-[#04D2FD]" />
                    <div className="min-w-0">
                      <div className="break-words font-display text-base font-black text-slate-900 dark:text-white sm:text-lg">
                        {col.collegeName}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {col.departments.length} department(s) · {col.count} registration(s)
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 font-display text-lg font-black text-emerald-700 dark:text-emerald-300">
                    ₹{col.totalAmount}
                  </div>
                </div>

                {/* Level 2: Departments */}
                <div className="divide-y divide-slate-200 dark:divide-white/10">
                  {col.departments.map((dept) => (
                    <div key={dept.departmentName} className="min-w-0 p-4 sm:p-6">
                      <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold text-[#D946EF]">
                        <GraduationCap className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 break-words">{dept.departmentName}</span>
                        <span className="shrink-0 rounded-full bg-slate-200/75 dark:bg-white/10 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {dept.count}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-700 dark:text-cyan-200">
                          <Shield className="h-3 w-3 shrink-0" />
                          {dept.lotName}
                        </span>
                      </div>

                      {/* Level 3: Transaction IDs */}
                      <div className="space-y-4">
                        {dept.transactions.map((tx) => {
                          const txGroupKey = `${col.collegeName}-${dept.departmentName}-${tx.txKey}`;
                          const hasPending = tx.items.some((i) => i.paymentStatus !== 'verified');
                          return (
                            <AdminTableContainer
                              key={txGroupKey}
                              variant="nested"
                              header={
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/80 dark:border-white/10 bg-white/95 dark:bg-[#070E23]/90 px-4 py-3">
                                  <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
                                    {tx.paymentMode === 'offline' ? (
                                      <>
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/35 bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-fuchsia-700 dark:text-fuchsia-200">
                                          Offline Payment
                                        </span>
                                        {tx.transactionId && (
                                          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/10 px-3 py-1 font-mono text-xs font-bold text-fuchsia-700 dark:text-fuchsia-200">
                                            <span className="truncate">{tx.transactionId}</span>
                                            <button
                                              type="button"
                                              onClick={() => handleCopyTx(tx.transactionId)}
                                              className="shrink-0 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                                              title="Copy Reference ID"
                                              aria-label="Copy Reference ID"
                                            >
                                              {copiedTx === tx.transactionId ? (
                                                <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                                              ) : (
                                                <Copy className="h-3.5 w-3.5" />
                                              )}
                                            </button>
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      <>
                                        <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-200">
                                          Online
                                        </span>
                                        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                          Transaction ID:
                                        </span>
                                        <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 font-mono text-xs font-bold text-cyan-700 dark:text-[#40F0FF]">
                                          <span className="truncate">{tx.transactionId || '—'}</span>
                                          {tx.transactionId && (
                                            <button
                                              type="button"
                                              onClick={() => handleCopyTx(tx.transactionId)}
                                              className="shrink-0 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                                              title="Copy Transaction ID"
                                              aria-label="Copy Transaction ID"
                                            >
                                              {copiedTx === tx.transactionId ? (
                                                <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                                              ) : (
                                                <Copy className="h-3.5 w-3.5" />
                                              )}
                                            </button>
                                          )}
                                        </span>
                                      </>
                                    )}
                                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                      Batch Total: ₹{tx.totalAmount}
                                    </span>
                                  </div>

                                  {hasPending && (
                                    <motion.button
                                      type="button"
                                      whileHover={{ scale: 1.03 }}
                                      whileTap={{ scale: 0.97 }}
                                      disabled={confirmingTxGroup === txGroupKey}
                                      onClick={() => handleConfirmAllInTx(txGroupKey, tx.items)}
                                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                                    >
                                      {confirmingTxGroup === txGroupKey ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                      )}
                                      Confirm Payment
                                    </motion.button>
                                  )}
                                </div>
                              }
                            >
                              <AdminDataTable
                                columns={REGISTRATIONS_COLUMNS}
                                minWidthClass="min-w-[1636px]"
                              >
                                {renderTableHead(true)}
                                <AdminTbody>{renderTableRows(tx.items)}</AdminTbody>
                              </AdminDataTable>
                            </AdminTableContainer>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : (
        /* ===================================================================== */
        /* FLAT FULL-WIDTH TABLE VIEW                                            */
        /* ===================================================================== */
        <AdminTableContainer
          footer={
            totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-300/80 dark:border-white/10 px-5 py-3 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null
          }
        >
          <AdminDataTable
            columns={REGISTRATIONS_COLUMNS}
            minWidthClass="min-w-[1636px]"
          >
            {renderTableHead(false)}
            <AdminTbody>
              {paginated.length === 0 ? (
                <AdminEmptyRow
                  colSpan={12}
                  message="No registrations match the current filters."
                />
              ) : (
                renderTableRows(paginated)
              )}
            </AdminTbody>
          </AdminDataTable>
        </AdminTableContainer>
      )}

      {/* Review & Verification Modal */}
      <AnimatePresence>
        {activeReg && (
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => !actionBusy && setActiveReg(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#010309]/85 p-4 backdrop-blur-md"
          >
            <motion.div
              variants={modalDialog}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="dexus-glass relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8"
            >
              <button
                type="button"
                onClick={() => setActiveReg(null)}
                className="absolute right-4 top-4 rounded-full border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 p-2 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="font-mono text-xs text-cyan-700 dark:text-[#40F0FF]">{activeReg.registrationId}</div>
              <h3 className="mt-1 font-display text-2xl font-black text-slate-900 dark:text-white">
                {activeReg.eventName}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {activeReg.collegeName} · {activeReg.departmentName}
              </p>

              <div className="mt-5 grid gap-3 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/80 p-4 text-xs sm:grid-cols-2">
                <p><span className="text-slate-500 dark:text-slate-400">Account:</span> {activeReg.userEmail}</p>
                <p><span className="text-slate-500 dark:text-slate-400">Amount:</span> <strong className="text-emerald-700 dark:text-emerald-300">₹{activeReg.totalAmount ?? activeReg.registrationFee}</strong></p>
                <p><span className="text-slate-500 dark:text-slate-400">Lot Name:</span> <strong className="font-mono text-cyan-700 dark:text-cyan-300">{activeReg._resolvedLotName || 'Not Assigned'}</strong></p>
                <p><span className="text-slate-500 dark:text-slate-400">Team Name:</span> <strong className="text-slate-900 dark:text-white">{activeReg.teamName || '—'}</strong></p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400">Payment Mode:</span>{' '}
                  <strong className={String(activeReg.paymentMode || '').toLowerCase() === 'offline' ? 'text-fuchsia-700 dark:text-fuchsia-300' : 'text-cyan-700 dark:text-[#40F0FF]'}>
                    {String(activeReg.paymentMode || '').toLowerCase() === 'offline' ? 'Offline Payment' : 'Online Payment'}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500 dark:text-slate-400">Transaction ID:</span>{' '}
                  <span className="font-mono font-bold text-cyan-700 dark:text-[#40F0FF]">
                    {String(activeReg.paymentMode || '').toLowerCase() === 'offline'
                      ? activeReg.transactionId || 'Offline Payment'
                      : activeReg.transactionId || '—'}
                  </span>
                </p>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/80 p-4">
                <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#9AD8F5]">
                  Participants ({activeReg.members?.length || 0})
                </div>
                <div className="space-y-1.5 text-xs">
                  {(activeReg.members || []).map((m, i) => {
                    const linkedStu = m.participantId ? studentById.get(m.participantId) : null;
                    const indProg = sanitizeIndividualProgramme(
                      linkedStu?.individualProgramme ||
                        m.individualProgramme ||
                        m.programme ||
                        linkedStu?.programme ||
                        ''
                    );
                    return (
                      <div key={m.participantId || i} className="flex flex-wrap items-center justify-between gap-2 text-slate-700 dark:text-slate-200">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {i + 1}. {m.name}
                          {indProg && (
                            <span className="ml-2 rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-200">
                              {indProg}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">{m.phone}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <label className="dexus-label">Admin Remarks (Optional)</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g., UTR verified in bank statement"
                  className="dexus-input text-xs"
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleVerifyPayment('verified')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Payment
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleVerifyPayment('rejected')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject Payment
                </button>

                <select
                  value={activeReg.registrationStatus || 'pending'}
                  disabled={actionBusy}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="ml-auto rounded-xl border border-slate-300/80 dark:border-white/15 bg-[#050b1d] px-3 py-2 text-xs font-semibold capitalize text-slate-900 dark:text-white"
                >
                  {REGISTRATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Set Status: {s}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
