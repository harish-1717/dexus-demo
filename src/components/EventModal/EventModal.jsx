import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, User, Sparkles } from 'lucide-react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { modalBackdrop, modalDialog } from '../../animations/variants';
import EditorialHandbookRules from '../editorial/EditorialHandbookRules';
import EditorialCommittee from '../editorial/EditorialCommittee';

export default function EventModal({ event, isSelected, onClose, onRegister }) {
  useBodyScrollLock(Boolean(event));

  useEffect(() => {
    if (!event) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event, onClose]);

  const accent = event?.accentColor || '#22D3EE';
  const rulesList = Array.isArray(event?.rules) ? event.rules.filter(Boolean) : [];
  const topicsList = Array.isArray(event?.topics) ? event.topics.filter(Boolean) : [];
  const committeeGroups = Array.isArray(event?.committee)
    ? event.committee.filter((g) => g && (g.name || (Array.isArray(g.members) && g.members.length > 0)))
    : [];
  const categoryLabel =
    event?.subCategory ||
    (event?.category && event.category !== 'Technical' && event.category !== 'Non-Technical'
      ? event.category
      : event?.participationType || event?.modeBadge || null);

  const modalTree = (
    <AnimatePresence>
      {event && (
        <motion.div
          key="event-modal-backdrop"
          variants={modalBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
        >
          <motion.div
            key={event.id}
            variants={modalDialog}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="dexus-glass relative flex h-[100dvh] w-full flex-col overflow-hidden rounded-none sm:h-auto sm:max-h-[88dvh] sm:max-w-3xl sm:rounded-2xl lg:max-w-4xl"
          >
            {/* Sticky Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.1] bg-[#070B14]/95 px-4 py-3.5 sm:px-6">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
                  style={{
                    borderColor: `${accent}55`,
                    backgroundColor: `${accent}18`,
                    color: accent,
                  }}
                >
                  {event.teamBased || event.modeBadge?.startsWith('Team') ? (
                    <Users className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <User className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{event.participationType || event.modeBadge}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close event details"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition hover:border-white/40 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Independently Scrollable Body */}
            <div
              data-lenis-prevent
              data-modal-scroll-region="true"
              className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4 sm:p-6 lg:p-8"
            >
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                {/* 1. Event Artwork */}
                <div className="flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#050812] p-5 lg:col-span-5 lg:self-start">
                  <img
                    src={event.image}
                    onError={(e) => {
                      if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
                    }}
                    alt={`${event.name} official artwork`}
                    className="max-h-48 w-full object-contain drop-shadow-[0_0_24px_rgba(4,210,253,0.25)] sm:max-h-60 lg:max-h-72"
                  />
                </div>

                {/* 2-6. Title, Category, Description, Editorial Rules, Editorial Committee */}
                <div className="min-w-0 space-y-7 lg:col-span-7">
                  <div>
                    {categoryLabel && (
                      <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
                        {categoryLabel}
                      </p>
                    )}

                    <h2
                      id="event-modal-title"
                      className="mt-1.5 break-words font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
                    >
                      {event.name}
                    </h2>

                    {(event.shortDescription || event.description) && (
                      <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                        {event.shortDescription || event.description}
                      </p>
                    )}
                  </div>

                  {/* Event-Specific Editorial Handbook Rules (if available) */}
                  {rulesList.length > 0 && (
                    <section className="space-y-4">
                      <EditorialHandbookRules
                        rules={rulesList}
                        heading="EVENT RULES"
                        accentColor={accent}
                        compact
                        scrollReveal={false}
                      />

                      {topicsList.length > 0 && (
                        <div className="border-l-2 border-cyan-400/50 pl-4 text-sm text-slate-200">
                          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                            Official Topics
                          </p>
                          <ol className="mt-2 list-inside list-decimal space-y-1.5">
                            {topicsList.map((topic) => (
                              <li key={topic}>{topic}</li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </section>
                  )}

                  {/* Event Committee Editorial Credits (only when available) */}
                  {committeeGroups.length > 0 && (
                    <section>
                      <EditorialCommittee
                        groups={committeeGroups}
                        eyebrow=""
                        heading="EVENT COMMITTEE"
                        compact
                        scrollReveal={false}
                      />
                    </section>
                  )}
                </div>
              </div>
            </div>

            {/* 7. Sticky Register Now Action */}
            <div className="flex shrink-0 items-center justify-end border-t border-white/10 bg-[#070B14]/95 px-4 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  if (onRegister) {
                    requestAnimationFrame(() => {
                      requestAnimationFrame(() => onRegister(event));
                    });
                  }
                }}
                className="dexus-btn-primary w-full sm:w-auto sm:min-w-[240px]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{isSelected ? 'Proceed to Registration' : 'Register Now'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalTree, document.body);
}
