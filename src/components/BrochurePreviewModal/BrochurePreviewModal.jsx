import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileImage } from 'lucide-react';
import { BROCHURE_IMAGES } from '../../data/symposiumData';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { modalBackdrop, modalDialog } from '../../animations/variants';

export default function BrochurePreviewModal({ page, onChangePage, onClose }) {
  useBodyScrollLock(Boolean(page));

  useEffect(() => {
    if (!page) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [page, onClose]);

  const src = page === 'backpage' ? BROCHURE_IMAGES.backpage : BROCHURE_IMAGES.frontpage;
  const fallbackSrc =
    page === 'backpage' ? BROCHURE_IMAGES.backpageFallback : BROCHURE_IMAGES.frontpageFallback;

  const modalTree = (
    <AnimatePresence>
      {page && (
        <motion.div
          key="brochure-backdrop"
          variants={modalBackdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#010309]/90 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Official Brochure Preview"
        >
          <motion.div
            variants={modalDialog}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="dexus-glass relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl p-4 sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileImage className="h-5 w-5 text-cyan-300" />
                <h3 className="font-display text-base font-bold text-white sm:text-lg">
                  Official DEXUS 2K26 Invitation Brochure
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangePage?.('frontpage')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    page === 'frontpage'
                      ? 'bg-white text-[#06070B]'
                      : 'border border-white/15 bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  Front Cover &amp; Committee
                </button>
                <button
                  type="button"
                  onClick={() => onChangePage?.('backpage')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    page === 'backpage'
                      ? 'bg-cyan-300 text-[#06070B]'
                      : 'border border-white/15 bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  Events &amp; General Rules
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="rounded-full border border-white/15 bg-white/5 p-2 text-slate-300 transition hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              data-lenis-prevent
              data-modal-scroll-region="true"
              className="overflow-auto overscroll-contain rounded-xl border border-white/10 bg-[#06070B] p-2"
            >
              <img
                src={src}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackSrc;
                }}
                alt={`DEXUS 2K26 official brochure ${page}`}
                className="mx-auto h-auto w-full rounded-xl object-contain"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalTree, document.body);
}
