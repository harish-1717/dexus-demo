import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Ticket,
  Plus,
  CheckCircle2,
  Clock3,
  XCircle,
  Users,
  Building2,
  GraduationCap,
  CreditCard,
  Loader2,
  LogOut,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Compass,
  Lock,
  Info,
  Pencil,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useEvents } from '../../hooks/useEvents';
import { fetchAllocationForTeam } from '../../firebase/lotAllocation';
import { sanitizeIndividualProgramme } from '../../utils/departmentEligibility';
import { fadeUp, staggerContainer, cardItem } from '../../animations/variants';
import TeamIdentityCard from '../../components/TeamIdentityCard/TeamIdentityCard';
import IdentityRevealModal from '../../components/IdentityReveal/IdentityRevealModal';
import TeamAuthPanel from '../../components/TeamAuthPanel/TeamAuthPanel';
import LotEmblem from '../../components/LotEmblem/LotEmblem';
import EditParticipantsModal from '../../components/EditParticipantsModal/EditParticipantsModal';

const PYTHON_CLASH_PORTAL_URL = 'https://python-clash.anjac-datascience.workers.dev/';

function isPythonClashEvent(reg) {
  return (
    reg?.eventId === 'python-clash' ||
    (reg?.eventName || '').toLowerCase().includes('python clash')
  );
}

function StatusBadge({ type, status }) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'verified' || s === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/35 bg-emerald-50 px-3 py-1 text-[11px] font-bold capitalize text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {type}: {s}
      </span>
    );
  }
  if (s === 'rejected' || s === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-600/35 bg-rose-50 px-3 py-1 text-[11px] font-bold capitalize text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        {type}: {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/35 bg-amber-50 px-3 py-1 text-[11px] font-bold capitalize text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-300">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-75 dark:bg-amber-400" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-300" />
      </span>
      {type}: {s}
    </span>
  );
}

export default function Dashboard() {
  const {
    user,
    teamIdentity,
    authLoading,
    userRegistrations,
    existingRegistration,
    refreshRegistrations,
    logout,
  } = useAuth();
  const { events } = useEvents();

  const [copiedId, setCopiedId] = useState(null);
  const [teamAllocation, setTeamAllocation] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editSuccessBanner, setEditSuccessBanner] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user || !existingRegistration) {
      setTeamAllocation(null);
      return undefined;
    }
    if (existingRegistration.lotName) {
      setTeamAllocation({
        allocationId: existingRegistration.allocationId || '',
        collegeId: existingRegistration.collegeId,
        departmentId: existingRegistration.departmentId,
        collegeName: existingRegistration.collegeName,
        departmentName: existingRegistration.departmentName,
        lotId: existingRegistration.lotId || existingRegistration.lotName.toLowerCase(),
        lotName: existingRegistration.lotName,
        dexusNumber: existingRegistration.dexusNumber || '',
      });
      return undefined;
    }
    fetchAllocationForTeam({
      collegeId: existingRegistration.collegeId,
      collegeName: existingRegistration.collegeName,
      departmentId: existingRegistration.departmentId,
      departmentName: existingRegistration.departmentName,
    })
      .then((alloc) => {
        if (!active) return;
        if (alloc) {
          setTeamAllocation(alloc);
        } else if (existingRegistration.lotName) {
          setTeamAllocation({
            allocationId: existingRegistration.allocationId || '',
            collegeId: existingRegistration.collegeId,
            departmentId: existingRegistration.departmentId,
            collegeName: existingRegistration.collegeName,
            departmentName: existingRegistration.departmentName,
            lotId: existingRegistration.lotId || existingRegistration.lotName.toLowerCase(),
            lotName: existingRegistration.lotName,
          });
        }
      })
      .catch(() => {
        if (!active) return;
        if (existingRegistration.lotName) {
          setTeamAllocation({
            allocationId: existingRegistration.allocationId || '',
            collegeId: existingRegistration.collegeId,
            departmentId: existingRegistration.departmentId,
            collegeName: existingRegistration.collegeName,
            departmentName: existingRegistration.departmentName,
            lotId: existingRegistration.lotId || existingRegistration.lotName.toLowerCase(),
            lotName: existingRegistration.lotName,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [user, existingRegistration]);

  const activeRegs = (userRegistrations || []).filter(
    (r) => r.registrationStatus !== 'cancelled'
  );
  const activeEventIds = new Set(activeRegs.map((r) => r.eventId));
  const remainingEvents = events.filter(
    (ev) => ev.registrationOpen !== false && !activeEventIds.has(ev.id)
  );

  const verifiedCount = activeRegs.filter((r) => r.paymentStatus === 'verified').length;
  const pendingCount = activeRegs.filter((r) => (r.paymentStatus || 'pending') === 'pending').length;

  const handleCopyId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (authLoading) {
    return (
      <div className="dexus-container relative z-10 flex min-h-[70vh] flex-col items-center justify-center gap-4 pb-20 pt-28 text-center lg:pt-32">
        <Loader2 className="h-9 w-9 animate-spin text-cyan-600 dark:text-[#04D2FD]" />
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-slate-600 dark:text-slate-300">
          Restoring Team Session...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-28 sm:pt-32">
        <div className="dexus-glass dexus-animated-border mx-auto max-w-lg rounded-2xl p-5 sm:p-8">
          <TeamAuthPanel
            defaultMode="login"
            stepLabel="Team Portal // Shared Access"
            registerHeading="Create Team Account"
            loginHeading="Team Dashboard Sign In"
            subheading="Sign in with your college-department team's shared email and password to access your passes, payment status, and official Team Name."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="dexus-container relative z-10 pb-24 pt-24 sm:pt-28 lg:pt-32">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none fixed left-0 top-24 h-72 w-72 rounded-full bg-[#04D2FD]/10 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-10 right-0 h-80 w-80 rounded-full bg-[#D946EF]/10 blur-[130px]" />

      {/* Open Shared Team Header */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="flex flex-col justify-between gap-5 border-b border-slate-900/[0.08] pb-8 dark:border-white/[0.08] sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <LotEmblem
              lot={
                teamAllocation
                  ? teamAllocation.lotId || teamAllocation.lotName
                  : teamIdentity?.lotId || teamIdentity?.lotName || null
              }
              size={60}
              className="h-14 w-14 sm:h-16 sm:w-16"
            />
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#F3F5F9] bg-emerald-500 dark:border-[#06070B] dark:bg-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300 sm:text-xs">
                Shared Team Dashboard
              </span>
              {teamAllocation?.lotName && (
                <span className="rounded-full border border-cyan-600/30 bg-cyan-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-800 dark:border-cyan-400/40 dark:bg-cyan-400/10 dark:text-cyan-200">
                  Team Name: {teamAllocation.lotName}
                </span>
              )}
            </div>
            <h1 className="break-words font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl lg:text-3xl">
              {teamIdentity?.collegeName
                ? `${teamIdentity.collegeName} — ${teamIdentity.departmentName}`
                : 'Team Portal'}
            </h1>
            <p className="truncate text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              Shared Account: <span className="font-mono text-slate-800 dark:text-slate-200">{user.email}</span>
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          {activeRegs.length > 0 && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setEditSuccessBanner(false);
                setEditModalOpen(true);
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-cyan-600/30 bg-cyan-50 px-4 py-2.5 text-xs font-semibold text-cyan-800 transition hover:border-cyan-600/50 hover:bg-cyan-100 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-[#40F0FF] dark:hover:border-cyan-300/60 dark:hover:bg-cyan-400/20 sm:w-auto sm:text-sm"
            >
              <Pencil className="h-4 w-4 shrink-0" />
              <span>Edit Participant Names</span>
            </motion.button>
          )}
          {remainingEvents.length > 0 && (
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
              <Link
                to="/register"
                className="dexus-shimmer-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-[#06070B] dark:hover:bg-cyan-50 sm:w-auto sm:text-sm"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Add Event ({remainingEvents.length} left)</span>
              </Link>
            </motion.div>
          )}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={logout}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-rose-500/40 hover:text-rose-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:shadow-none dark:hover:border-rose-400/40 dark:hover:text-rose-200 sm:w-auto sm:text-sm"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Animated KPI Stats Strip */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="my-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4"
      >
        {[
          {
            label: 'Team Events',
            value: activeRegs.length,
            color: 'text-slate-900 dark:text-white',
            accent: 'border-cyan-600/50 dark:border-[#04D2FD]/40',
          },
          {
            label: 'Verified Passes',
            value: verifiedCount,
            color: 'text-emerald-700 dark:text-emerald-300',
            accent: 'border-emerald-600/50 dark:border-emerald-400/40',
          },
          {
            label: 'Pending Verification',
            value: pendingCount,
            color: 'text-amber-700 dark:text-amber-300',
            accent: 'border-amber-600/50 dark:border-amber-400/40',
          },
          {
            label: 'Events Remaining',
            value: remainingEvents.length,
            color: 'text-cyan-700 dark:text-[#40F0FF]',
            accent: 'border-fuchsia-600/50 dark:border-[#D946EF]/40',
          },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            variants={cardItem}
            whileHover={{ y: -3 }}
            className={`border-l-2 ${stat.accent} py-1 pl-4`}
          >
            <div className={`font-display text-2xl font-black sm:text-3xl lg:text-4xl ${stat.color}`}>
              {String(stat.value).padStart(2, '0')}
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 sm:text-xs">
              {stat.label}
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Permanent Collectible Team Identity Card */}
      {teamAllocation && (
        <div className="mb-10">
          <TeamIdentityCard
            allocation={teamAllocation}
            onReplayReveal={() => setRevealOpen(true)}
          />
          <IdentityRevealModal
            open={revealOpen}
            allocation={teamAllocation}
            mode="quick"
            ctaLabel="Back to Dashboard"
            onComplete={() => setRevealOpen(false)}
            onClose={() => setRevealOpen(false)}
          />
        </div>
      )}

      {/* Shared Team Login Credentials Reminder */}
      <motion.section
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        aria-label="Shared Team Login Credentials Reminder"
        className="dexus-glass mb-10 rounded-2xl border border-amber-600/25 bg-gradient-to-br from-amber-50/90 via-white to-slate-50 p-5 dark:border-amber-400/25 dark:from-[#0B1120]/90 dark:via-[#070B14]/95 dark:to-[#120D1F]/90 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-600/30 bg-amber-100 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300">
            <Info className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                Important: Keep Your Team Login Credentials Safe!
              </h2>
              {user?.email && (
                <span className="max-w-full truncate rounded-full border border-cyan-600/25 bg-cyan-50 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-800 dark:border-cyan-400/25 dark:bg-cyan-400/10 dark:text-cyan-200">
                  Team Email: {user.email}
                </span>
              )}
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              The registered team email address and password may be required to access other event websites and participate in different DEXUS events. All team members must remember and securely keep these shared login credentials.
            </p>

            <div className="border-t border-slate-900/[0.08] pt-3 dark:border-white/[0.08]">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Remember:
              </p>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-300" />
                  <span>Team members share the same team login credentials.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-300" />
                  <span>Keep the registered email address and password accessible to all team members.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-300" />
                  <span>Do not lose or forget these credentials, as they may be needed for other event registrations and participation.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </motion.section>

      {/* My Registrations Section */}
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white sm:text-xl lg:text-2xl">
          Registered Events ({userRegistrations.length})
        </h2>
        <Link
          to="/#events"
          className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline dark:text-[#40F0FF] sm:text-sm"
        >
          <Compass className="h-4 w-4" />
          Browse All Events
        </Link>
      </div>

      {userRegistrations.length === 0 ? (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="rounded-3xl border border-dashed border-cyan-600/30 bg-white/80 p-8 text-center dark:border-cyan-400/30 dark:bg-[#050b1d]/60 sm:p-12"
        >
          <Sparkles className="mx-auto h-10 w-10 text-cyan-700 dark:text-[#04D2FD]" />
          <h3 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            No Team Registrations Yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            Your team hasn&apos;t registered for any DEXUS 2K26 events yet. Select one or multiple events and get your shared team pass in minutes.
          </p>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="mt-6 inline-block">
            <Link
              to="/register"
              className="dexus-shimmer-btn inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-7 py-3 text-sm font-bold text-white dark:bg-white dark:text-[#06070B]"
            >
              <Plus className="h-4 w-4" />
              Register Now
            </Link>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid gap-6 md:grid-cols-2"
        >
          {userRegistrations.map((reg) => (
            <motion.article
              key={reg.id}
              variants={cardItem}
              whileHover={{ y: -3 }}
              className="dexus-glass group flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-slate-900/20 dark:hover:border-white/25 sm:p-6"
            >
              <div>
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-900/[0.08] pb-4 dark:border-white/10">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-700 dark:text-[#40F0FF]">
                        {reg.registrationId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(reg.registrationId)}
                        className="rounded-md p-1 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                        title="Copy Registration ID"
                      >
                        {copiedId === reg.registrationId ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-black text-slate-900 dark:text-white sm:text-xl">
                      {reg.eventName}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {reg.eventCategory || 'Technical'} Event
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 sm:flex-col sm:items-end">
                    <StatusBadge type="Payment" status={reg.paymentStatus} />
                    <StatusBadge type="Status" status={reg.registrationStatus} />
                  </div>
                </div>

                {/* Institution & Payment Meta */}
                <div className="mt-4 grid gap-2.5 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2 sm:text-sm">
                  <div className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-[#04D2FD]" />
                    <span className="line-clamp-2">{reg.collegeName}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-700 dark:text-[#D946EF]" />
                    <span>{reg.departmentName || reg.department}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                    <span>{reg.participantCount || reg.members?.length || 1} Participant(s)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <span>
                      ₹{reg.totalAmount ?? reg.registrationFee ?? 200} ·{' '}
                      {reg.paymentMode === 'offline' ? (
                        <span className="font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                          Offline Payment
                          {reg.transactionId ? (
                            <span className="ml-1 font-mono text-xs font-normal text-slate-700 dark:text-slate-200">
                              ({reg.transactionId})
                            </span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-slate-900 dark:text-white">
                          {reg.transactionId || 'Online Payment'}
                        </span>
                      )}
                    </span>
                  </div>
                  {(teamAllocation?.lotName || reg.lotName) && (
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <Ticket className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
                      <span>
                        Team Name:{' '}
                        <strong className="font-mono uppercase tracking-wider text-cyan-800 dark:text-cyan-200">
                          {teamAllocation?.lotName || reg.lotName}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Open Participants List (No Nested Box) */}
                {Array.isArray(reg.members) && reg.members.length > 0 && (
                  <div className="mt-4 border-t border-slate-900/[0.08] pt-3.5 dark:border-white/10">
                    <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      Participants
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {reg.members.map((m, idx) => {
                        const indProg = sanitizeIndividualProgramme(
                          m.individualProgramme || m.programme || ''
                        );
                        return (
                          <div key={m.participantId || idx} className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-700 dark:text-slate-200 sm:justify-start sm:gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">{idx + 1}. {m.name}</span>
                            {indProg && (
                              <span className="rounded bg-cyan-600/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
                                {indProg}
                              </span>
                            )}
                            <span className="font-mono text-slate-500 dark:text-slate-400">{m.phone}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {reg.adminRemarks && (
                  <div className="mt-3 border-l-2 border-amber-500 pl-3 text-xs text-amber-900 dark:border-amber-400 dark:text-amber-200">
                    <strong>Organizer Note:</strong> {reg.adminRemarks}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.08] pt-4 text-xs dark:border-white/[0.08]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  Registration Locked
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {isPythonClashEvent(reg) && reg.registrationStatus !== 'cancelled' && (
                    <a
                      href={PYTHON_CLASH_PORTAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/35 bg-amber-50 px-3 py-1 font-mono text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200 dark:hover:border-amber-300 dark:hover:bg-amber-400/20 dark:hover:text-white"
                    >
                      Open Event Portal
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {reg.registrationId && (
                    <Link
                      to={`/confirmation/${reg.registrationId}`}
                      state={{ registration: reg }}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-cyan-700 transition hover:text-slate-950 dark:text-cyan-300 dark:hover:text-white"
                    >
                      View Pass
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}

      {/* Remaining Available Events Strip */}
      {remainingEvents.length > 0 && (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mt-14 border-t border-slate-900/[0.1] pt-10 dark:border-white/10"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-fuchsia-700 dark:text-[#D946EF]">
                More Arenas Open
              </span>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                Add Another Event ({remainingEvents.length} Available)
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline dark:text-[#40F0FF] sm:text-sm"
            >
              Select Multiple
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {remainingEvents.map((ev) => (
              <motion.div
                key={ev.id}
                whileHover={{ y: -4 }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-900/[0.08] bg-white/95 p-4 shadow-sm transition hover:border-cyan-600/40 dark:border-white/10 dark:bg-[#050b1d]/75 dark:shadow-none dark:hover:border-cyan-400/40"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-700 dark:text-[#40F0FF]">
                    {ev.category}
                  </span>
                  <div className="truncate font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                    {ev.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    ₹{ev.registrationFee} · {ev.teamBased ? `${ev.minMembers}–${ev.maxMembers} members` : 'Individual'}
                  </div>
                </div>
                <Link
                  to={`/register?event=${ev.id}`}
                  className="shrink-0 rounded-full border border-cyan-600/30 bg-cyan-50 px-3.5 py-1.5 text-xs font-bold text-cyan-800 transition hover:bg-cyan-100 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-[#40F0FF] dark:hover:bg-cyan-400/20"
                >
                  Add +
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {editSuccessBanner && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200 sm:text-sm"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
            <span>
              Participant names updated. Your allocated lot name, college, department, and event registrations remain unchanged.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditSuccessBanner(false)}
            className="shrink-0 text-xs font-semibold text-emerald-700 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <EditParticipantsModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        userId={user?.uid}
        teamIdentity={teamIdentity}
        registrations={userRegistrations}
        onSaved={async () => {
          if (typeof refreshRegistrations === 'function' && user?.uid) {
            await refreshRegistrations(user.uid);
          }
          setEditSuccessBanner(true);
        }}
      />
    </div>
  );
}
