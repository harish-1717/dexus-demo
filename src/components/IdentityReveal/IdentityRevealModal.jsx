import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Volume2, VolumeX, X, Sparkles } from 'lucide-react';
import { getLotIdentity } from '../../data/lotIdentities';
import { DEPARTMENT_INFO } from '../../data/symposiumData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import LotEmblem from '../LotEmblem/LotEmblem';

function playRevealTone(type = 'reveal', enabled = false) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'reveal' ? 'triangle' : 'sine';
    if (type === 'reveal') {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.35);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    } else {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.4);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.0);
  } catch {
    // Ignore blocked audio context
  }
}

export default function IdentityRevealModal({
  open,
  allocation,
  mode = 'full', // 'full' | 'quick' | 'stage'
  onComplete,
  onClose,
  ctaLabel = 'Continue to Dashboard',
}) {
  const prefersReduced = useReducedMotion();
  const [scene, setScene] = useState(1);
  const [soundOn, setSoundOn] = useState(false);

  const identity = getLotIdentity(allocation?.lotId || allocation?.lotName);

  useBodyScrollLock(Boolean(open && allocation));

  useEffect(() => {
    if (!open || !allocation) return undefined;

    if (prefersReduced) {
      setScene(4);
      return undefined;
    }

    if (mode === 'quick') {
      setScene(2);
      const t1 = setTimeout(() => {
        setScene(3);
        playRevealTone('reveal', soundOn);
      }, 900);
      const t2 = setTimeout(() => setScene(4), 2100);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    setScene(1);
    playRevealTone('anticipation', soundOn);
    const t1 = setTimeout(() => setScene(2), 1850);
    const t2 = setTimeout(() => {
      setScene(3);
      playRevealTone('reveal', soundOn);
    }, 3400);
    const t3 = setTimeout(() => setScene(4), 5200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [open, allocation, mode, prefersReduced, soundOn]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (typeof document === 'undefined' || !open || !allocation) return null;

  const modal = (
    <AnimatePresence>
      <motion.div
        key="identity-reveal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        data-modal-scroll-region="true"
        className="fixed inset-0 z-[130] flex flex-col justify-between overflow-y-auto bg-[#040508] px-4 py-6 sm:px-8 sm:py-8"
        role="dialog"
        aria-modal="true"
        aria-label="DEXUS Team Identity Reveal"
      >
        {/* Lot-colored atmospheric light wash */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <motion.div
            animate={
              prefersReduced
                ? undefined
                : {
                    opacity: scene >= 3 ? [0.22, 0.38, 0.24] : [0.08, 0.16, 0.08],
                    scale: scene >= 3 ? [1, 1.15, 1] : 1,
                  }
            }
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[150px]"
            style={{ backgroundColor: scene >= 3 ? identity.primaryColor : '#22D3EE' }}
          />
          {/* Subtle light streaks */}
          {!prefersReduced && scene >= 2 && (
            <motion.div
              initial={{ x: '-120%', opacity: 0 }}
              animate={{ x: '160%', opacity: [0, 0.35, 0] }}
              transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-y-0 w-44 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            />
          )}
        </div>

        {/* Top Bar */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <img
              src={DEPARTMENT_INFO.dexusLogoUrl}
              onError={(e) => {
                e.currentTarget.src = DEPARTMENT_INFO.dexusLogoFallbackUrl;
              }}
              alt="DEXUS 2K26"
              className="h-8 w-auto"
            />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 sm:text-xs">
              DEXUS 2K26 // IDENTITY PROTOCOL
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] font-semibold text-slate-300 transition hover:border-white/30 hover:text-white sm:text-xs"
              title="Toggle reveal audio"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5 text-cyan-300" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{soundOn ? 'Sound On' : 'Muted'}</span>
            </button>

            {scene < 4 && (
              <button
                type="button"
                onClick={() => setScene(4)}
                className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] font-semibold text-slate-300 transition hover:text-white sm:text-xs"
              >
                Skip
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reveal"
              className="rounded-full border border-white/15 bg-white/[0.04] p-2 text-slate-300 transition hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center Stage */}
        <div className="relative z-10 mx-auto my-auto flex w-full max-w-3xl flex-col items-center py-8 text-center">
          <AnimatePresence mode="wait">
            {/* SCENE 1: ANTICIPATION */}
            {scene === 1 && (
              <motion.div
                key="scene-1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300 sm:text-sm">
                  Every Team Has An Identity.
                </p>
                <motion.h2
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.75, duration: 0.5 }}
                  className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
                >
                  Your DEXUS Identity Is Ready.
                </motion.h2>
              </motion.div>
            )}

            {/* SCENE 2: SEALED CARD SELECTION */}
            {scene === 2 && (
              <motion.div
                key="scene-2"
                initial={{ opacity: 0, scale: 0.85, rotateY: -35 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 1.08, rotateY: 90 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center"
              >
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : {
                          boxShadow: [
                            `0 0 24px ${identity.primaryColor}33`,
                            `0 0 64px ${identity.primaryColor}77`,
                            `0 0 24px ${identity.primaryColor}33`,
                          ],
                          rotateZ: [0, 3, -3, 0],
                        }
                  }
                  transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-52 w-40 flex-col items-center justify-center rounded-2xl border border-white/25 bg-[#0B0E16] p-5 sm:h-64 sm:w-48"
                >
                  <Sparkles className="h-10 w-10 text-cyan-300" />
                  <span className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-slate-300">
                    Unsealing Identity
                  </span>
                </motion.div>
              </motion.div>
            )}

            {/* SCENE 3 & 4: GRAND REVEAL + FINAL IDENTITY */}
            {scene >= 3 && (
              <motion.div
                key="scene-3-4"
                initial={{ opacity: 0, scale: 0.86, rotateY: -25 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="flex w-full flex-col items-center"
              >
                <div className="mb-5">
                  <LotEmblem lot={identity} size={136} animate />
                </div>

                <span
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-1 font-mono text-xs font-bold uppercase tracking-[0.25em]"
                  style={{
                    borderColor: `${identity.primaryColor}66`,
                    backgroundColor: identity.surfaceTint,
                    color: identity.secondaryColor,
                  }}
                >
                  TEAM NAME
                </span>

                <h1
                  className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl"
                  style={{
                    color: '#FFFFFF',
                    textShadow: `0 0 42px ${identity.primaryColor}66`,
                  }}
                >
                  {identity.name}
                </h1>

                <p className="mt-3 font-mono text-xs uppercase tracking-[0.22em] text-slate-300 sm:text-sm">
                  {allocation.collegeName} <span className="text-slate-500">|</span> {allocation.departmentName}
                </p>

                <p
                  className="mt-4 font-serif text-xl italic sm:text-2xl"
                  style={{ color: identity.secondaryColor }}
                >
                  {identity.name} — {identity.tagline}
                </p>

                {scene >= 4 && (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-8 flex flex-col items-center gap-5"
                  >
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-300 sm:text-xs">
                      YOUR IDENTITY. YOUR TEAM. YOUR DEXUS.
                    </p>

                    <button
                      type="button"
                      onClick={() => (onComplete ? onComplete() : onClose?.())}
                      className="dexus-shimmer-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-bold text-[#06070B] shadow-[0_12px_36px_rgba(255,255,255,0.16)] transition hover:bg-cyan-50"
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Telemetry */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between border-t border-white/[0.08] pt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
          <span>OFFICIAL TEAM IDENTITY</span>
          <span>PERMANENT DEPARTMENT ASSIGNMENT</span>
        </div>
      </motion.div>
    </AnimatePresence>
  );

  return createPortal(modal, document.body);
}
