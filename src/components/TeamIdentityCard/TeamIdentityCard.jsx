import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Share2, Sparkles, Check, Shield } from 'lucide-react';
import { getLotIdentity } from '../../data/lotIdentities';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import LotEmblem from '../LotEmblem/LotEmblem';

/**
 * Generates a high-DPI (1200x675) PNG image of the team identity card
 * containing zero private student PII.
 */
async function renderIdentityCardPng(allocation, identity) {
  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#06070B';
  ctx.fillRect(0, 0, width, height);

  // Team ambient radial glow
  const rad = ctx.createRadialGradient(930, 320, 30, 930, 320, 420);
  rad.addColorStop(0, `${identity.primaryColor}40`);
  rad.addColorStop(1, 'rgba(6,7,11,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);

  // Outer architectural frame
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Top color accent bar
  const topGrad = ctx.createLinearGradient(28, 28, width - 28, 28);
  topGrad.addColorStop(0, identity.primaryColor);
  topGrad.addColorStop(1, identity.secondaryColor);
  ctx.fillStyle = topGrad;
  ctx.fillRect(28, 28, width - 56, 5);

  // DEXUS Header
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px monospace';
  ctx.fillText('DEXUS 2K26 // OFFICIAL TEAM IDENTITY', 72, 92);

  // TEAM NAME badge
  ctx.fillStyle = identity.surfaceTint;
  ctx.fillRect(72, 126, 200, 44);
  ctx.strokeStyle = identity.primaryColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(72, 126, 200, 44);
  ctx.fillStyle = identity.secondaryColor;
  ctx.font = '700 20px monospace';
  ctx.fillText('TEAM NAME', 112, 155);

  // Assigned Team Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 84px sans-serif';
  ctx.fillText(identity.name, 72, 275);

  // Tagline
  ctx.fillStyle = identity.secondaryColor;
  ctx.font = 'italic 28px Georgia, serif';
  ctx.fillText(`${identity.name} — ${identity.tagline}`, 72, 324);

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(72, 372);
  ctx.lineTo(740, 372);
  ctx.stroke();

  // College & Department
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px monospace';
  ctx.fillText('PARTICIPATING INSTITUTION', 72, 412);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px sans-serif';
  ctx.fillText((allocation.collegeName || '').toUpperCase().slice(0, 42), 72, 452);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 22px sans-serif';
  ctx.fillText((allocation.departmentName || '').toUpperCase().slice(0, 48), 72, 490);

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px monospace';
  ctx.fillText('YOUR IDENTITY. YOUR TEAM. YOUR DEXUS.', 72, 608);

  // Draw inline SVG emblem on right
  const svgEl = document.querySelector(`#identity-card-emblem-${identity.id} svg`);
  if (svgEl) {
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 820, 175, 290, 290);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export default function TeamIdentityCard({
  allocation,
  onReplayReveal,
  compact = false,
}) {
  const cardRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [busy, setBusy] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);

  if (!allocation) return null;

  const identity = getLotIdentity(allocation.lotId || allocation.lotName);

  const handleMouseMove = (e) => {
    if (prefersReduced || !cardRef.current) return;
    if (window.matchMedia?.('(pointer: coarse)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 5, rotateY: x * 5 });
  };

  const handleDownloadPng = async () => {
    setBusy(true);
    try {
      const blob = await renderIdentityCardPng(allocation, identity);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DEXUS-TEAM-${identity.name}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const blob = await renderIdentityCardPng(allocation, identity);
      const shareText = `TEAM ${identity.name} — ${allocation.collegeName} | ${allocation.departmentName} — DEXUS 2K26`;
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], `DEXUS-TEAM-${identity.name}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Team ${identity.name} · DEXUS 2K26`,
            text: shareText,
            files: [file],
          });
          setSharedOk(true);
          setTimeout(() => setSharedOk(false), 2000);
          return;
        }
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        setSharedOk(true);
        setTimeout(() => setSharedOk(false), 2000);
      } else {
        await handleDownloadPng();
      }
    } catch {
      // User cancelled share dialog
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rotateX: 0, rotateY: 0 })}
      style={{
        transformPerspective: 1000,
        rotateX: prefersReduced ? 0 : tilt.rotateX,
        rotateY: prefersReduced ? 0 : tilt.rotateY,
      }}
      className="relative overflow-hidden rounded-2xl border border-slate-900/[0.1] bg-white shadow-[0_18px_46px_rgba(15,23,42,0.1)] dark:border-white/15 dark:bg-[#0B0E16] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
    >
      {/* Top gradient bar */}
      <div
        className="h-1.5 w-full"
        style={{
          background: `linear-gradient(90deg, ${identity.primaryColor}, ${identity.secondaryColor})`,
        }}
      />

      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full opacity-15 blur-3xl dark:opacity-20"
        style={{ backgroundColor: identity.primaryColor }}
      />

      <div className={`relative z-10 ${compact ? 'p-5 sm:p-6' : 'p-5 sm:p-8'}`}>
        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] pb-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 sm:text-xs">
            <Shield className="h-3.5 w-3.5" style={{ color: identity.primaryColor }} />
            <span>DEXUS 2K26 · TEAM IDENTITY CARD</span>
          </div>

          <span
            className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-slate-800 dark:border-transparent dark:bg-transparent"
            style={{
              borderColor: `${identity.primaryColor}66`,
              backgroundColor: identity.surfaceTint,
            }}
          >
            TEAM NAME
          </span>
        </div>

        {/* Center Identity Content */}
        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-center sm:text-left">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              TEAM NAME
            </div>
            <h2
              className="mt-1 break-words font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl"
              style={{ textShadow: `0 0 32px ${identity.primaryColor}35` }}
            >
              {identity.name}
            </h2>
            <p className="mt-1.5 font-serif text-base italic text-slate-700 dark:text-slate-200 sm:text-lg">
              {identity.tagline}
            </p>

            <div className="mt-5 space-y-1">
              <p className="font-display text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white sm:text-base">
                {allocation.collegeName}
              </p>
              <p className="font-mono text-xs uppercase tracking-wider text-cyan-700 dark:text-cyan-200">
                {allocation.departmentName}
              </p>
            </div>
          </div>

          <div
            id={`identity-card-emblem-${identity.id}`}
            className="shrink-0"
          >
            <LotEmblem lot={identity} size={compact ? 96 : 124} animate />
          </div>
        </div>

        {/* Bottom Motto & Actions */}
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-900/[0.08] pt-5 dark:border-white/[0.08] sm:flex-row sm:items-center sm:justify-between">
          <span className="text-center font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400 sm:text-left">
            YOUR IDENTITY. YOUR TEAM. YOUR DEXUS.
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            {onReplayReveal && (
              <button
                type="button"
                onClick={onReplayReveal}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-100 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/30 dark:hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                View My Identity
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleDownloadPng}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/30 dark:hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleShare}
              className="dexus-shimmer-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#0B1220] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-[#06070B] dark:hover:bg-cyan-50"
            >
              {sharedOk ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              {sharedOk ? 'Shared' : 'Share'}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
