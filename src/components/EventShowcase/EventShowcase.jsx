import { motion } from 'framer-motion';
import { Layers, User, Users } from 'lucide-react';
import {
  DEPARTMENT_INFO,
  GENERAL_RULES,
  SYMPOSIUM_INFO,
} from '../../data/symposiumData';
import { ELIGIBLE_PROGRAMME_GROUPS } from '../../utils/departmentEligibility';
import { staggerContainer } from '../../animations/variants';
import EventCard from '../EventCard/EventCard';
import EditorialHandbookRules from '../editorial/EditorialHandbookRules';

const FILTER_OPTIONS = [
  { key: 'All', label: 'All', icon: Layers },
  { key: 'Solo', label: 'Solo', icon: User },
  { key: 'Team', label: 'Team', icon: Users },
];

export default function EventShowcase({
  events = [],
  loading = false,
  eventFilter = 'All',
  onChangeFilter,
  selectedEventIds = [],
  onOpenModal,
  onSelectForRegister,
}) {
  // Desktop 3-col rule: if the final row has exactly 1 remaining card, span it across all 3 columns
  const hasSingleFinalCard = events.length > 0 && events.length % 3 === 1;

  return (
    <section
      id="events"
      className="relative overflow-x-clip border-t border-slate-900/[0.08] bg-[#EBF0F7] py-14 dark:border-white/[0.08] dark:bg-[#040713] sm:py-20 lg:py-28"
    >
      {/* Subtle Ambient Lighting */}
      <div
        className="pointer-events-none absolute -left-24 top-24 h-[420px] w-[420px] rounded-full opacity-10 blur-[150px] dark:opacity-15"
        style={{ backgroundColor: '#22D3EE' }}
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-24 h-[420px] w-[420px] rounded-full opacity-10 blur-[150px] dark:opacity-15"
        style={{ backgroundColor: '#6366F1' }}
      />

      <div className="dexus-container relative z-10">
        {/* Top Editorial Heading + Balanced Responsive Solo/Team Filter Group */}
        <div className="mb-8 flex flex-col justify-between gap-6 border-b border-slate-900/[0.1] pb-6 dark:border-white/[0.1] sm:mb-10 sm:pb-7 lg:mb-12 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="dexus-eyebrow">Intercollegiate Competitions</span>
            <h2 className="mt-2 font-display text-3xl font-black uppercase leading-[0.98] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Explore the{' '}
              <span className="font-serif italic font-normal text-cyan-700 dark:text-cyan-300">Arenas</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Select an arena below to read its official rules or add it directly to your symposium pass.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-between lg:justify-end">
            <div
              className="grid w-full grid-cols-3 gap-1 rounded-full border border-slate-300/80 bg-slate-200/80 p-1 dark:border-white/[0.14] dark:bg-[#070B18] sm:inline-flex sm:w-auto sm:gap-1"
              role="group"
              aria-label="Filter events by Solo or Team"
            >
              {FILTER_OPTIONS.map((tab) => {
                const Icon = tab.icon;
                const active = eventFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onChangeFilter?.(tab.key)}
                    aria-pressed={active}
                    className={`relative inline-flex h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${
                      active
                        ? 'text-slate-950 dark:text-[#040713]'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="arena-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="shrink-0 text-right font-mono text-xs text-slate-500 dark:text-slate-400 sm:text-left">
              Showing <strong className="text-slate-900 dark:text-white">{events.length}</strong> Arenas
            </span>
          </div>
        </div>

        {/* Responsive Event Grid: 1-col Mobile / 2-col Tablet / 3-col Desktop */}
        {loading && events.length === 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[420px] animate-pulse rounded-2xl border border-slate-200 bg-white/70 dark:border-white/10 dark:bg-white/[0.03]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white/70 py-16 text-center dark:border-white/10 dark:bg-white/[0.02]">
            <p className="font-display text-xl font-bold text-slate-900 dark:text-white">No Events Match Filter</p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Switch back to All to view every available arena.
            </p>
          </div>
        ) : (
          <motion.div
            key={eventFilter}
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.08 }}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"
          >
            {events.map((ev, idx) => (
              <EventCard
                key={ev.id}
                event={ev}
                index={idx}
                isSelected={selectedEventIds.includes(ev.id)}
                featuredWide={hasSingleFinalCard && idx === events.length - 1}
                onOpenModal={onOpenModal}
                onSelectForRegister={onSelectForRegister}
              />
            ))}
          </motion.div>
        )}

        {/* Editorial Competition Handbook & Combined UG/PG Eligibility */}
        <div
          id="rules-eligibility"
          className="mt-16 border-t border-slate-900/[0.1] pt-14 dark:border-white/[0.12] lg:mt-24 lg:pt-16"
        >
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Editorial Eligibility Column (No Boxed Container) */}
            <div className="space-y-6 lg:col-span-5">
              <div className="border-b border-slate-900/[0.1] pb-4 dark:border-white/[0.12]">
                <p className="dexus-eyebrow">Eligibility &amp; Participation</p>
                <h3 className="mt-1.5 font-display text-2xl font-black uppercase tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  Combined <span className="font-serif italic font-normal text-indigo-700 dark:text-indigo-300">UG &amp; PG</span> Teams
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                  {DEPARTMENT_INFO.ugPgNote}
                </p>
              </div>

              <div className="divide-y divide-slate-900/[0.08] border-b border-slate-900/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
                {ELIGIBLE_PROGRAMME_GROUPS.map((group) => (
                  <div key={group.groupId} className="py-3.5">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
                      {group.shortLabel}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                      {group.programmes.map((p) => p.label).join(' + ')}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                <p>
                  <strong className="text-slate-900 dark:text-white">Registration Fee:</strong> Rs. {SYMPOSIUM_INFO.registrationFee}/- (incl. 18% GST · Lunch &amp; E-Certificate included)
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-white">Prerequisites:</strong> Original College ID Card, HOD Bonafide Certificate, and on-spot cutoff at {SYMPOSIUM_INFO.onSpotCutoff}.
                </p>
              </div>
            </div>

            {/* Right Competition Handbook Rules */}
            <div className="lg:col-span-7">
              <EditorialHandbookRules
                rules={GENERAL_RULES}
                eyebrow="Competition Handbook"
                heading="GENERAL RULES"
                subtitle="Official regulations applicable to every participating college squad across DEXUS 2K26."
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
