import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, User, Sparkles } from 'lucide-react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { modalBackdrop, modalDialog } from '../../animations/variants';
import EventDetailsContent from '../EventDetails/EventDetailsContent';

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
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-md dark:bg-black/80 sm:items-center sm:p-5"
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
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/[0.08] bg-white/95 px-4 py-3.5 dark:border-white/[0.1] dark:bg-[#070B14]/95 sm:px-6">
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
                {event.duration && (
                  <span className="hidden rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-800 dark:border-white/15 dark:bg-white/[0.04] dark:text-cyan-200 sm:inline-flex">
                    {event.duration}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close event details"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-slate-700 transition hover:border-slate-400 hover:text-slate-950 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-white/40 dark:hover:text-white"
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
                {/* Event Artwork */}
                <div className="flex items-center justify-center rounded-xl border border-slate-900/10 bg-[#050812] p-5 shadow-md dark:border-white/[0.08] dark:shadow-none lg:col-span-4 lg:self-start">
                  <img
                    src={event.image}
                    onError={(e) => {
                      if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
                    }}
                    alt={`${event.name} official artwork`}
                    className="max-h-44 w-full object-contain drop-shadow-[0_0_24px_rgba(4,210,253,0.25)] sm:max-h-56 lg:max-h-64"
                  />
                </div>

                {/* Rich Structured Event Details */}
                <div className="min-w-0 lg:col-span-8">
                  <EventDetailsContent event={event} compact />
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-slate-900/[0.08] bg-white/95 px-4 py-3.5 dark:border-white/10 dark:bg-[#070B14]/95 sm:px-6">
              {onRegister ? (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/35 dark:hover:text-white sm:text-sm"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      requestAnimationFrame(() => {
                        requestAnimationFrame(() => onRegister(event));
                      });
                    }}
                    className="dexus-btn-primary flex-1 sm:flex-none sm:min-w-[220px]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>{isSelected ? 'Proceed to Registration' : 'Register Now'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="dexus-btn-primary w-full sm:w-auto sm:min-w-[200px]"
                >
                  <span>Close Details</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalTree, document.body);
}
