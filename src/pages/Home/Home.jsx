import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Calendar,
  MapPin,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Award,
  FileImage,
  GraduationCap,
  Clock,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import {
  BROCHURE_IMAGES,
  COLLEGE_INFO,
  DEPARTMENT_INFO,
  GENERAL_RULES,
  ORGANIZING_COMMITTEE,
  STUDENT_REP_SLOTS,
  SYMPOSIUM_INFO,
} from '../../data/symposiumData';
import { useEvents } from '../../hooks/useEvents';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import MagneticButton from '../../components/common/MagneticButton';
import HeroAtmosphere from '../../components/HeroAtmosphere/HeroAtmosphere';
import EventShowcase from '../../components/EventShowcase/EventShowcase';
import EventModal from '../../components/EventModal/EventModal';
import RegistrationForm from '../../components/RegistrationForm/RegistrationForm';
import EditorialCommittee from '../../components/editorial/EditorialCommittee';
import EditorialHandbookRules from '../../components/editorial/EditorialHandbookRules';

gsap.registerPlugin(ScrollTrigger);

function getCountdown() {
  const target = new Date(SYMPOSIUM_INFO.eventDateISO).getTime();
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function Home({ onOpenBrochure, loaderFinished = true }) {
  const prefersReduced = useReducedMotion();
  const { isDark } = useTheme();
  const pageRef = useRef(null);
  const heroScrollRef = useRef(0);
  const portalFormRef = useRef(null);

  const { events, loading: eventsLoading } = useEvents();
  const [countdown, setCountdown] = useState(getCountdown);
  const [eventFilter, setEventFilter] = useState('All');
  const [modalEvent, setModalEvent] = useState(null);
  const [preselectedEventId, setPreselectedEventId] = useState(null);
  const [selectedEventIds, setSelectedEventIds] = useState([]);
  const [rulesExpanded, setRulesExpanded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getCountdown()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (prefersReduced || !pageRef.current) return undefined;

    const ctx = gsap.context(() => {
      // Subtle atmospheric beam progress (never moves or hides Hero heading)
      ScrollTrigger.create({
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          heroScrollRef.current = self.progress;
        },
      });

      // Beam dividers sweeping open on scroll
      gsap.utils.toArray('.section-beam-divider').forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0.25, opacity: 0.35 },
          {
            scaleX: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: line,
              start: 'top 92%',
              end: 'top 50%',
              scrub: true,
            },
          }
        );
      });

      // About brochure gentle depth parallax & background watermark
      gsap.to('.brochure-sheet-front', {
        y: -18,
        rotation: -1.2,
        ease: 'none',
        scrollTrigger: {
          trigger: '#about',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to('.brochure-sheet-back', {
        y: 18,
        rotation: 1.5,
        ease: 'none',
        scrollTrigger: {
          trigger: '#about',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to('.about-watermark', {
        xPercent: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: '#about',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  const filteredEvents = events.filter((ev) => {
    if (eventFilter === 'All') return true;
    if (eventFilter === 'Solo') return !ev.teamBased;
    if (eventFilter === 'Team') return Boolean(ev.teamBased);
    return true;
  });

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectForRegister = (event) => {
    setPreselectedEventId(event.id);
    setSelectedEventIds((prev) => (prev.includes(event.id) ? prev : [...prev, event.id]));
    scrollToSection('register');
  };

  return (
    <div ref={pageRef} className="relative z-10 bg-[#F3F5F9] text-slate-900 dark:bg-[#030407] dark:text-slate-100">
      {/* =====================================================================
          HERO — CINEMATIC ATMOSPHERIC OPENING
      ====================================================================== */}
      <section
        id="hero"
        className="relative flex min-h-[100dvh] flex-col justify-between overflow-x-clip bg-[#F3F5F9] pb-5 pt-16 dark:bg-[#030407] sm:pb-8 sm:pt-24 lg:pt-28"
      >
        <HeroAtmosphere scrollProgressRef={heroScrollRef} />

        {/* Compact Institutional Header Bar */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="dexus-container relative z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-900/[0.08] pb-2.5 text-[11px] font-medium text-slate-600 dark:border-white/[0.08] dark:text-slate-300 sm:pb-3.5 sm:font-mono sm:text-xs sm:uppercase sm:tracking-[0.16em]"
        >
          <span className="flex min-w-0 items-center gap-2 text-slate-800 dark:text-slate-200">
            <img
              src={COLLEGE_INFO.logoUrl}
              onError={(e) => {
                e.currentTarget.src = COLLEGE_INFO.logoFallbackUrl;
              }}
              alt={COLLEGE_INFO.shortName}
              className="h-5 w-5 shrink-0 rounded-full bg-white p-0.5 object-contain shadow-sm ring-1 ring-slate-900/10 dark:shadow-none dark:ring-0 sm:h-6 sm:w-6"
            />
            <span className="truncate font-semibold sm:font-normal">{COLLEGE_INFO.name}</span>
          </span>
          <span className="hidden text-cyan-700 dark:text-cyan-300 lg:inline">
            {DEPARTMENT_INFO.name} · {SYMPOSIUM_INFO.level}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-cyan-700 dark:text-cyan-300 sm:text-xs sm:text-slate-600 dark:sm:text-slate-300">
            {SYMPOSIUM_INFO.dateDisplay}
          </span>
        </motion.div>

        {/* Centerpiece Composition — Tailored for Mobile (320px–425px) & Desktop */}
        <div className="dexus-container relative z-10 my-auto flex flex-col items-center py-3 text-center sm:py-6">
          {/* Official DEXUS Logo & Host Department */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mb-2.5 flex flex-col items-center sm:mb-5"
          >
            <img
              src={isDark ? DEPARTMENT_INFO.dexusLogoUrl : DEPARTMENT_INFO.dexusLogoLightUrl}
              onError={(e) => {
                e.currentTarget.src = isDark
                  ? DEPARTMENT_INFO.dexusLogoFallbackUrl
                  : DEPARTMENT_INFO.dexusLogoLightFallbackUrl;
              }}
              alt="DEXUS 2K26 Official Logo"
              className="h-14 w-auto object-contain drop-shadow-[0_10px_28px_rgba(8,145,178,0.22)] dark:drop-shadow-[0_10px_32px_rgba(34,211,238,0.32)] sm:h-24 lg:h-28"
            />
            <span className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-cyan-700 dark:text-cyan-300 sm:mt-3 sm:text-xs sm:tracking-[0.22em]">
              {DEPARTMENT_INFO.name}
            </span>
          </motion.div>

          {/* Main Display Heading — Crisp Horizontal Lockup & Permanently Visible */}
          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={loaderFinished ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full flex-row flex-wrap items-baseline justify-center gap-x-2.5 font-display font-black uppercase tracking-[-0.03em] text-slate-900 dark:text-white sm:gap-x-5"
          >
            <span className="block text-[clamp(2.5rem,11.5vw,9.75rem)] leading-[0.94]">
              DEXUS
            </span>
            <span className="block font-serif italic font-normal text-cyan-700 dark:text-cyan-300 text-[clamp(2.4rem,11vw,9.5rem)] leading-[0.94]">
              2K26
            </span>
          </motion.h1>

          {/* Tagline & Event Details */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={loaderFinished ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-2.5 flex max-w-2xl flex-col items-center sm:mt-4"
          >
            <p className="font-display text-base font-semibold tracking-tight text-slate-800 dark:text-slate-100 sm:text-2xl lg:text-[1.85rem]">
              Think Bold.{' '}
              <span className="font-serif italic text-indigo-700 dark:text-indigo-300">Build Beyond.</span>
            </p>
            <p className="mt-1.5 max-w-[36ch] text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:mt-2.5 sm:max-w-2xl sm:text-base">
              State-level intercollegiate technology symposium uniting coders, prompt engineers, and AI creators across seven live arenas.
            </p>
          </motion.div>

          {/* Prominent Actions */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={loaderFinished ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 flex w-full max-w-md flex-col items-stretch justify-center gap-2.5 min-[380px]:flex-row sm:mt-7 sm:w-auto sm:max-w-none sm:items-center sm:gap-3.5"
          >
            <MagneticButton
              onClick={() => scrollToSection('register')}
              className="dexus-shimmer-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-2.5 font-display text-xs font-bold tracking-wide text-white shadow-[0_14px_34px_rgba(11,18,32,0.22)] transition hover:bg-slate-800 dark:bg-white dark:text-[#030407] dark:shadow-[0_14px_40px_rgba(34,211,238,0.28)] dark:hover:bg-cyan-50 min-[380px]:flex-1 sm:min-h-[48px] sm:w-auto sm:flex-none sm:px-8 sm:py-3.5 sm:text-sm"
            >
              <span>Register Now</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </MagneticButton>

            <MagneticButton
              onClick={() => scrollToSection('events')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/85 px-5 py-2.5 font-display text-xs font-semibold text-slate-900 shadow-sm backdrop-blur-md transition hover:border-cyan-600/50 hover:bg-white dark:border-white/20 dark:bg-white/[0.04] dark:text-white dark:shadow-none dark:hover:border-cyan-400/50 dark:hover:bg-white/[0.08] min-[380px]:flex-1 sm:min-h-[48px] sm:w-auto sm:flex-none sm:px-7 sm:py-3.5 sm:text-sm"
            >
              <span>Explore Events</span>
              <ArrowDown className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
            </MagneticButton>
          </motion.div>
        </div>

        {/* Bottom Dock: Date/Location + Tabular Countdown */}
        <div className="dexus-container relative z-10 flex flex-col items-center justify-between gap-2.5 border-t border-slate-900/[0.08] pt-3 dark:border-white/[0.08] sm:gap-4 sm:pt-4 lg:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-sm">
            <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
              <Calendar className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300 sm:h-4 sm:w-4" />
              <span>{SYMPOSIUM_INFO.dateDisplay}</span>
            </span>
            <span className="h-3 w-px bg-slate-900/15 dark:bg-white/15" />
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300 sm:h-4 sm:w-4" />
              <span>ANJAC, Sivakasi</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums sm:gap-2 sm:text-sm">
            {[
              ['D', countdown.days],
              ['H', countdown.hours],
              ['M', countdown.minutes],
              ['S', countdown.seconds],
            ].map(([unit, val]) => (
              <div
                key={unit}
                className="rounded-lg border border-slate-300/90 bg-white/90 px-2 py-1 text-slate-900 shadow-sm dark:border-white/15 dark:bg-[#070B14]/85 dark:text-white dark:shadow-none sm:px-2.5"
              >
                <span className="font-bold">{String(val).padStart(2, '0')}</span>
                <span className="ml-0.5 text-[10px] text-cyan-700 dark:text-cyan-300">{unit}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('events')}
            className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 transition hover:text-cyan-700 dark:text-slate-400 dark:hover:text-cyan-300 lg:inline-flex"
          >
            <span>Explore Arenas</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* =====================================================================
          EVENTS: EXPLORE THE ARENAS
      ====================================================================== */}
      <EventShowcase
        events={filteredEvents}
        loading={eventsLoading}
        eventFilter={eventFilter}
        onChangeFilter={setEventFilter}
        selectedEventIds={selectedEventIds}
        onOpenModal={setModalEvent}
        onSelectForRegister={handleSelectForRegister}
      />

      {/* =====================================================================
          ABOUT DEXUS — EDITORIAL STORYTELLING
      ====================================================================== */}
      <section
        id="about"
        className="relative overflow-hidden bg-[#F7F9FC] py-20 text-slate-900 dark:bg-[#060913] dark:text-slate-100 lg:py-28"
      >
        <div
          className="section-beam-divider pointer-events-none absolute inset-x-0 top-0 h-px origin-left"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, transparent 5%, rgba(34,211,238,0.55) 45%, rgba(129,140,248,0.5) 75%, transparent 95%)'
              : 'linear-gradient(90deg, transparent 5%, rgba(8,145,178,0.45) 45%, rgba(99,102,241,0.4) 75%, transparent 95%)',
          }}
        />

        {/* Deep Indigo & Cyan Editorial Lighting */}
        <div
          className="pointer-events-none absolute -left-32 top-16 h-[480px] w-[480px] rounded-full opacity-10 blur-[160px] dark:opacity-20"
          style={{ backgroundColor: '#6366F1' }}
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-24 h-[420px] w-[420px] rounded-full opacity-10 blur-[150px] dark:opacity-15"
          style={{ backgroundColor: '#0EA5E9' }}
        />

        <div
          aria-hidden="true"
          className="about-watermark pointer-events-none absolute -right-10 top-6 select-none whitespace-nowrap font-display text-[11rem] font-black leading-none text-slate-900/[0.04] dark:text-white/[0.03] sm:text-[18rem]"
        >
          DEXUS
        </div>

        <div className="dexus-container relative z-10">
          {/* Asymmetrical Narrative + Official Brochure Visuals */}
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-cyan-700 dark:text-cyan-300 sm:tracking-[0.2em]">
                  {DEPARTMENT_INFO.name}
                </span>
                <h2 className="mt-2.5 font-display text-3xl font-black leading-[1.02] tracking-tight text-slate-900 dark:text-white sm:mt-3 sm:text-5xl lg:text-[3.3rem]">
                  Where Data Science{' '}
                  <span className="font-serif italic font-normal text-indigo-700 dark:text-indigo-300">
                    Takes Stage.
                  </span>
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                <strong className="text-slate-950 dark:text-white">DEXUS 2K26</strong> is the inaugural state-level intercollegiate technology event hosted by the{' '}
                <strong className="text-cyan-800 dark:text-cyan-200">{DEPARTMENT_INFO.name}</strong> at{' '}
                {COLLEGE_INFO.name}, Sivakasi.
              </p>

              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Built around the spirit of analytical rigor, rapid prompt engineering, and bold experimentation, DEXUS brings UG &amp; PG students from colleges across Tamil Nadu together for one decisive day of competition.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenBrochure?.('frontpage')}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-cyan-600/30 bg-cyan-50 px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-cyan-800 shadow-sm transition hover:bg-cyan-100 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200 dark:shadow-none dark:hover:bg-cyan-400/20 sm:w-auto"
                >
                  <FileImage className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
                  <span>Inspect Official Brochure</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            <div className="grid items-center gap-6 sm:grid-cols-2 lg:col-span-7">
              <button
                type="button"
                onClick={() => onOpenBrochure?.('frontpage')}
                className="brochure-sheet-front group text-left"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-900/[0.1] bg-white p-2 shadow-[0_20px_50px_rgba(15,23,42,0.12)] transition duration-300 group-hover:border-cyan-600/50 dark:border-white/[0.12] dark:bg-[#0B1020] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] dark:group-hover:border-cyan-400/45">
                  <img
                    src={BROCHURE_IMAGES.frontpage}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = BROCHURE_IMAGES.frontpageFallback;
                    }}
                    alt="DEXUS 2K26 Front Brochure"
                    loading="lazy"
                    className="aspect-[1024/724] w-full rounded-xl object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <span>Official Poster</span>
                  <span className="text-cyan-700 dark:text-cyan-300">Zoom ↗</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenBrochure?.('backpage')}
                className="brochure-sheet-back group text-left lg:mt-14"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-900/[0.1] bg-white p-2 shadow-[0_20px_50px_rgba(15,23,42,0.12)] transition duration-300 group-hover:border-cyan-600/50 dark:border-white/[0.12] dark:bg-[#0B1020] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] dark:group-hover:border-cyan-400/45">
                  <img
                    src={BROCHURE_IMAGES.backpage}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = BROCHURE_IMAGES.backpageFallback;
                    }}
                    alt="DEXUS 2K26 Events & Rules Brochure"
                    loading="lazy"
                    className="aspect-[1024/724] w-full rounded-xl object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between px-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <span>Events &amp; Rules</span>
                  <span className="text-cyan-700 dark:text-cyan-300">Zoom ↗</span>
                </div>
              </button>
            </div>
          </div>

          {/* Host College, Accreditations & Organizing Committee Editorial Directory */}
          <div id="organizers" className="mt-20 border-t border-slate-900/[0.1] pt-16 dark:border-white/[0.1] lg:mt-24">
            <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
                <img
                  src={COLLEGE_INFO.logoUrl}
                  onError={(e) => {
                    e.currentTarget.src = COLLEGE_INFO.logoFallbackUrl;
                  }}
                  alt={COLLEGE_INFO.name}
                  className="h-16 w-16 shrink-0 rounded-full bg-white p-1.5 object-contain shadow-sm ring-1 ring-slate-900/15 dark:shadow-none dark:ring-white/25 sm:h-20 sm:w-20"
                />
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-700 dark:text-indigo-300">
                    Host Institution · {COLLEGE_INFO.motto}
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                    {COLLEGE_INFO.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                    <MapPin className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                    {COLLEGE_INFO.location} · {DEPARTMENT_INFO.name}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 lg:items-end">
                <div className="flex flex-wrap gap-2">
                  {DEPARTMENT_INFO.eligibleStreams.map((stream) => (
                    <span
                      key={stream}
                      className="rounded-full border border-slate-300/90 bg-white px-3.5 py-1.5 font-mono text-xs text-slate-700 shadow-sm dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200 dark:shadow-none"
                    >
                      {stream}
                    </span>
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 lg:text-right">
                  <strong className="text-indigo-700 dark:text-indigo-300">UG &amp; PG Teams Allowed:</strong> {DEPARTMENT_INFO.ugPgNote}
                </p>
              </div>
            </div>

            <div className="mb-12 grid gap-4 border-y border-slate-900/[0.08] py-8 dark:border-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
              {COLLEGE_INFO.accreditations.map((acc) => (
                <div key={acc} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                  <Award className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
                  <span>{acc}</span>
                </div>
              ))}
            </div>

            <EditorialCommittee
              eyebrow="Department of Data Science · ANJAC"
              heading="EVENT COMMITTEE"
              subtitle="Organizing committee, faculty leadership, and student representatives guiding DEXUS 2K26."
              groups={[
                ...ORGANIZING_COMMITTEE,
                {
                  role: 'STUDENT REPRESENTATIVES',
                  members: STUDENT_REP_SLOTS.map((name) => ({ name, title: '' })),
                },
              ]}
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          REGISTRATION — INVITATION & LIVE PORTAL
      ====================================================================== */}
      <section
        id="register"
        className="relative overflow-hidden bg-[#EEF2F7] py-20 dark:bg-[#030407] lg:py-28"
      >
        <div
          className="section-beam-divider pointer-events-none absolute inset-x-0 top-0 h-px origin-left"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, transparent 5%, rgba(129,140,248,0.5) 35%, rgba(34,211,238,0.6) 65%, transparent 95%)'
              : 'linear-gradient(90deg, transparent 5%, rgba(99,102,241,0.4) 35%, rgba(8,145,178,0.5) 65%, transparent 95%)',
          }}
        />

        {/* Atmospheric Vertical Light Horizon */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-full max-w-5xl -translate-x-1/2 opacity-75"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 65% 55% at 50% 8%, rgba(34,211,238,0.16) 0%, rgba(129,140,248,0.1) 45%, transparent 100%)'
              : 'radial-gradient(ellipse 65% 55% at 50% 8%, rgba(8,145,178,0.12) 0%, rgba(99,102,241,0.08) 45%, transparent 100%)',
          }}
        />

        <div className="dexus-container relative z-10">
          <div className="mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-cyan-700 dark:text-cyan-300 sm:tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Team &amp; Participant Registration</span>
            </span>
            <h2 className="mt-3 font-display text-3xl font-black uppercase leading-[0.98] tracking-tight text-slate-900 dark:text-white sm:text-6xl lg:text-7xl">
              Enter the{' '}
              <span className="font-serif italic font-normal text-cyan-700 dark:text-cyan-300">Experience.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Register your department squad once using a shared team email and password. Confirm selected arenas, submit UPI payment details, and claim your official team pass.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/90 px-3.5 py-1.5 shadow-sm dark:border-white/15 dark:bg-white/[0.03] dark:shadow-none">
                <Calendar className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                {SYMPOSIUM_INFO.dateDisplay}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/90 px-3.5 py-1.5 shadow-sm dark:border-white/15 dark:bg-white/[0.03] dark:shadow-none">
                <Clock className="h-3.5 w-3.5 text-rose-600 dark:text-rose-300" />
                On-Spot Cutoff: {SYMPOSIUM_INFO.onSpotCutoff}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/90 px-3.5 py-1.5 shadow-sm dark:border-white/15 dark:bg-white/[0.03] dark:shadow-none">
                <GraduationCap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                College ID + HOD Bonafide Mandatory
              </span>
            </div>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <MagneticButton
                onClick={() => portalFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="dexus-shimmer-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#0B1220] px-8 py-3.5 font-display text-sm font-bold tracking-wide text-white shadow-[0_14px_34px_rgba(11,18,32,0.22)] transition hover:bg-slate-800 dark:bg-white dark:text-[#030407] dark:shadow-[0_14px_40px_rgba(34,211,238,0.28)] dark:hover:bg-cyan-50 sm:w-auto"
              >
                <span>Register Now</span>
                <ArrowDown className="h-4 w-4 shrink-0" />
              </MagneticButton>

              <button
                type="button"
                onClick={() => setRulesExpanded((v) => !v)}
                aria-expanded={rulesExpanded}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/90 px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider text-cyan-800 shadow-sm transition hover:border-cyan-600/50 hover:text-slate-950 dark:border-white/15 dark:bg-white/[0.03] dark:text-cyan-300 dark:shadow-none dark:hover:border-cyan-400/40 dark:hover:text-white sm:w-auto"
              >
                <span>{rulesExpanded ? 'Hide General Rules' : 'Official Rules (10)'}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
                    rulesExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {rulesExpanded && (
              <div className="mx-auto mt-8 max-w-3xl text-left">
                <EditorialHandbookRules
                  rules={GENERAL_RULES}
                  eyebrow="Symposium Protocol"
                  heading="GENERAL RULES"
                  compact
                  scrollReveal={false}
                />
              </div>
            )}
          </div>

          <div
            ref={portalFormRef}
            className="dexus-glass dexus-animated-border mx-auto mt-12 max-w-5xl scroll-mt-24 rounded-2xl p-3.5 sm:p-7 lg:p-10"
          >
            <RegistrationForm preselectedEventId={preselectedEventId} />
          </div>
        </div>
      </section>

      {/* Event Details Modal */}
      <EventModal
        event={modalEvent}
        isSelected={modalEvent ? selectedEventIds.includes(modalEvent.id) : false}
        onClose={() => setModalEvent(null)}
        onRegister={handleSelectForRegister}
      />
    </div>
  );
}
