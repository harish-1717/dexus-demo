import { motion } from 'framer-motion';
import {
  Building2,
  GraduationCap,
  Users,
  Ticket,
  Clock3,
  CheckCircle2,
  IndianRupee,
  Database,
  Loader2,
} from 'lucide-react';
import { fadeUp, staggerContainer, cardItem } from '../../../animations/variants';

export default function AdminOverview({
  colleges,
  departments,
  students,
  registrations,
  events,
  onSeedData,
  seeding,
}) {
  const activeRegs = registrations.filter((r) => r.registrationStatus !== 'cancelled');
  const pendingPayments = activeRegs.filter((r) => (r.paymentStatus || 'pending') === 'pending').length;
  const verifiedPayments = activeRegs.filter((r) => r.paymentStatus === 'verified').length;
  const verifiedRevenue = activeRegs
    .filter((r) => r.paymentStatus === 'verified')
    .reduce((sum, r) => sum + Number(r.totalAmount ?? r.registrationFee ?? 0), 0);

  const eventCounts = events.map((ev) => ({
    id: ev.id,
    name: ev.name,
    category: ev.category,
    count: activeRegs.filter((r) => r.eventId === ev.id).length,
  }));
  const maxEventCount = Math.max(1, ...eventCounts.map((e) => e.count));

  const recentRegs = registrations.slice(0, 6);

  const statCards = [
    { label: 'Total Colleges', value: colleges.length, icon: Building2, color: 'text-cyan-700 dark:text-[#04D2FD]', border: 'border-cyan-400/25' },
    { label: 'Departments', value: departments.length, icon: GraduationCap, color: 'text-[#D946EF]', border: 'border-fuchsia-400/25' },
    { label: 'Registered Students', value: students.length, icon: Users, color: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-400/25' },
    { label: 'Total Registrations', value: registrations.length, icon: Ticket, color: 'text-slate-900 dark:text-white', border: 'border-slate-300/80 dark:border-white/15' },
    { label: 'Pending Payments', value: pendingPayments, icon: Clock3, color: 'text-amber-800 dark:text-amber-300', border: 'border-amber-400/25' },
    { label: 'Verified Payments', value: verifiedPayments, icon: CheckCircle2, color: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-400/25' },
    { label: 'Verified Revenue', value: `₹${verifiedRevenue}`, icon: IndianRupee, color: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-400/30' },
  ];

  return (
    <div className="space-y-6">
      {/* Seed / Initialize Banner when events or colleges are empty */}
      {(events.length === 0 || colleges.length === 0) && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5">
          <div>
            <h3 className="font-display text-base font-bold text-amber-800 dark:text-amber-200">
              Initialize Firestore Collections
            </h3>
            <p className="mt-1 text-xs text-amber-800 dark:text-amber-100/80">
              Seed the 7 official DEXUS 2K26 events, sample colleges/departments, and default payment settings in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onSeedData}
            disabled={seeding}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-xs font-black text-[#070E23] transition hover:brightness-110 disabled:opacity-60"
          >
            {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
            {seeding ? 'Seeding Firestore...' : 'Seed Initial Data'}
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              variants={cardItem}
              className={`dexus-glass rounded-2xl border ${card.border} p-5`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <div className={`mt-2 font-display text-2xl font-black ${card.color}`}>
                {card.value}
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Event-wise Chart + Recent Registrations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="dexus-glass rounded-3xl p-6 lg:col-span-6"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Event-wise Registrations
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active registrations per event (excluding cancelled)
          </p>

          <div className="mt-5 space-y-3.5">
            {eventCounts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No events configured yet.</p>
            ) : (
              eventCounts.map((ev) => {
                const pct = Math.round((ev.count / maxEventCount) * 100);
                return (
                  <div key={ev.id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{ev.name}</span>
                      <span className="font-mono font-bold text-cyan-700 dark:text-[#40F0FF]">{ev.count}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(ev.count > 0 ? 6 : 0, pct)}%` }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#04D2FD] to-[#D946EF]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="dexus-glass rounded-3xl p-6 lg:col-span-6"
        >
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent Registrations
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Latest submissions across all colleges
          </p>

          <div className="mt-4 space-y-2.5">
            {recentRegs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No registrations yet.</p>
            ) : (
              recentRegs.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-300/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050b1d]/80 px-4 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {r.teamName || r.userName}{' '}
                      <span className="font-mono text-[11px] text-cyan-700 dark:text-[#40F0FF]">({r.registrationId})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {r.eventName} · {r.collegeName}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                      r.paymentStatus === 'verified'
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : r.paymentStatus === 'rejected'
                        ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                        : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {r.paymentStatus || 'pending'}
                  </span>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
