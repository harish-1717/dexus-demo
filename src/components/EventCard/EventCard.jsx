import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Users,
  User,
  ArrowRight,
  GraduationCap,
  Clock,
  Smartphone,
  QrCode,
  Code2,
} from 'lucide-react';
import { cardItem } from '../../animations/variants';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import EventEnquirySection from '../EventDetails/EventEnquirySection';

export default function EventCard({
  event,
  isSelected = false,
  featuredWide = false,
  onOpenModal,
  onSelectForRegister,
}) {
  const cardRef = useRef(null);
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const isTeam = Boolean(event.teamBased || event.modeBadge?.startsWith('Team'));
  const accent = event.accentColor || '#22D3EE';
  const rulesList = Array.isArray(event.rules) ? event.rules : [];

  const handleMouseMove = (e) => {
    if (prefersReduced || !cardRef.current) return;
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    if (isTouch) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -y * 3.5,
      rotateY: x * 3.5,
    });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.article
      ref={cardRef}
      variants={cardItem}
      whileHover={prefersReduced ? undefined : { y: -4 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transformPerspective: 1000,
        rotateX: prefersReduced ? 0 : tilt.rotateX,
        rotateY: prefersReduced ? 0 : tilt.rotateY,
      }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white/95 transition-colors duration-300 dark:bg-[#090D18]/95 ${
        isSelected
          ? 'border-cyan-600/60 shadow-[0_12px_32px_rgba(8,145,178,0.14)] dark:border-cyan-400/65 dark:shadow-[0_0_28px_rgba(34,211,238,0.12)]'
          : 'border-slate-900/[0.09] shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:border-slate-900/20 dark:border-white/[0.1] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] dark:hover:border-white/25'
      } ${featuredWide ? 'lg:col-span-3 lg:grid lg:grid-cols-12' : ''}`}
    >
      {/* Top specular accent hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] opacity-40 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
        }}
      />

      {/* Event Artwork Stage */}
      <div
        onClick={() => onOpenModal?.(event)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenModal?.(event);
          }
        }}
        className={`relative flex cursor-pointer items-center justify-center overflow-hidden border-b border-slate-900/[0.08] bg-[#050812] dark:border-white/[0.08] ${
          featuredWide
            ? 'aspect-[16/10] w-full lg:col-span-5 lg:aspect-auto lg:h-full lg:min-h-[340px] lg:border-b-0 lg:border-r'
            : 'aspect-[16/10] w-full'
        }`}
      >
        {/* Subtle event-tinted backlight */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl transition-opacity duration-500 group-hover:opacity-35"
          style={{ backgroundColor: accent }}
        />

        <img
          src={event.image}
          onError={(e) => {
            if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
          }}
          alt={`${event.name} official artwork`}
          loading="lazy"
          className={`relative z-10 h-full w-full object-contain p-5 transition-transform duration-500 ease-out lg:p-8 ${
            isHovered && !prefersReduced ? 'scale-[1.04]' : 'scale-100'
          }`}
        />

        {/* Participation & Selection Badges */}
        <div className="absolute inset-x-3.5 top-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold backdrop-blur-md"
            style={{
              borderColor: `${accent}45`,
              backgroundColor: 'rgba(5, 8, 18, 0.88)',
              color: accent,
            }}
          >
            {isTeam ? <Users className="h-3.5 w-3.5 shrink-0" /> : <User className="h-3.5 w-3.5 shrink-0" />}
            <span>{event.modeBadge || (isTeam ? 'Team' : 'Solo')}</span>
          </span>

          {isSelected && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-200 backdrop-blur-md">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Selected</span>
            </span>
          )}
        </div>
      </div>

      {/* Content & Details */}
      <div
        className={`relative z-10 flex min-w-0 flex-1 flex-col justify-between p-5 sm:p-6 ${
          featuredWide ? 'lg:col-span-7 lg:p-8 xl:p-9' : ''
        }`}
      >
        <div className="min-w-0">
          {/* Category + Fee */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-cyan-700 dark:text-cyan-300 sm:tracking-[0.14em]">
              {event.subCategory ||
                (event.category && event.category !== 'Technical' && event.category !== 'Non-Technical'
                  ? event.category
                  : isTeam
                  ? 'Team Arena'
                  : 'Solo Arena')}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                ₹{event.registrationFee ?? 200}
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  /{event.pricingModel === 'per_team' ? 'team' : 'person'}
                </span>
              </span>
              {event.registrationOpen === false && (
                <span className="rounded bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                  Closed
                </span>
              )}
            </div>
          </div>

          {/* Event Title & Alternative Name */}
          <h3
            onClick={() => onOpenModal?.(event)}
            className="mt-2.5 cursor-pointer break-words font-display text-xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-cyan-700 dark:text-white dark:group-hover:text-cyan-300 sm:text-2xl"
          >
            {event.name}
          </h3>

          {event.alternativeName && (
            <p className="mt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-indigo-700 dark:text-indigo-300">
              Alt: <span className="text-slate-700 dark:text-slate-200">{event.alternativeName}</span>
            </p>
          )}

          {event.tagline && (
            <p className="mt-1.5 font-serif text-sm italic text-cyan-800 dark:text-cyan-200">
              &ldquo;{event.tagline}&rdquo;
            </p>
          )}

          {/* Duration / Special Highlight Badges */}
          {(event.duration || event.writingDuration || event.bringRequirement || event.languageRestriction) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {event.duration && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-600/25 bg-cyan-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-800 dark:border-cyan-400/30 dark:bg-cyan-400/10 dark:text-cyan-200">
                  <Clock className="h-3 w-3 shrink-0 text-cyan-700 dark:text-cyan-300" />
                  <span>{event.writingDuration ? `${event.duration} Overall` : event.duration}</span>
                </span>
              )}
              {event.writingDuration && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/25 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
                  <Clock className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" />
                  <span>{event.writingDuration} Writing</span>
                </span>
              )}
              {event.languageRestriction && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/30 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                  <Code2 className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" />
                  <span>{event.languageRestriction}</span>
                </span>
              )}
              {event.bringRequirement && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/25 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
                  {event.bringRequirement.icon === 'qr' ? (
                    <QrCode className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" />
                  ) : (
                    <Smartphone className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" />
                  )}
                  <span>{event.bringRequirement.badge}</span>
                </span>
              )}
            </div>
          )}

          {/* Short Readable Description */}
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {event.shortDescription || event.description}
          </p>

          {/* Featured Final Row Layout Extra Composition */}
          {featuredWide && Array.isArray(event.topics) && event.topics.length > 0 && (
            <div className="mt-5 border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.08]">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                Official Video Topics
              </p>
              <ol className="mt-2.5 grid list-inside list-decimal gap-x-6 gap-y-1.5 text-xs text-slate-700 dark:text-slate-200 sm:grid-cols-2 sm:text-sm">
                {event.topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Direct Rules & Eligibility Snapshot (Never Hidden on Hover) */}
          <div className="mt-5 space-y-3 border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                <span>{event.participationType || event.modeBadge}</span>
              </span>
              {rulesList.length > 0 && (
                <span className="font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
                  {rulesList.length} Rules
                </span>
              )}
            </div>

            {rulesList.length > 0 && (
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {rulesList.slice(0, featuredWide ? 3 : 2).map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: accent }}
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            )}

            <EventEnquirySection contacts={event.enquiries} compact />
          </div>
        </div>

        {/* Clean Responsive Actions */}
        <div className="mt-6 flex flex-col gap-2.5 border-t border-slate-900/[0.08] pt-4 dark:border-white/[0.08] min-[380px]:flex-row min-[380px]:items-center">
          <button
            type="button"
            onClick={() => onOpenModal?.(event)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-100 hover:text-slate-950 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:border-white/35 dark:hover:bg-white/[0.08] dark:hover:text-white min-[380px]:flex-1 sm:text-sm"
          >
            <span>View Details</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
          </button>

          <button
            type="button"
            onClick={() => onSelectForRegister?.(event)}
            className={`dexus-shimmer-btn inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition min-[380px]:flex-1 sm:text-sm ${
              isSelected
                ? 'border border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25'
                : 'bg-[#0B1220] text-white hover:bg-slate-800 dark:bg-white dark:text-[#06070B] dark:hover:bg-cyan-50'
            }`}
          >
            <span>{isSelected ? 'Selected' : 'Select Event'}</span>
            {isSelected ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <ArrowRight className="h-4 w-4 shrink-0" />
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
