import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Calendar, Mail, MapPin, Phone } from 'lucide-react';
import { COLLEGE_INFO, DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';

export default function Footer({ onOpenBrochure }) {
  const prefersReduced = useReducedMotion();
  const { isDark } = useTheme();

  return (
    <footer className="no-print relative z-10 overflow-hidden border-t border-slate-900/[0.08] bg-[#E8EDF5] dark:border-white/[0.08] dark:bg-[#040508]">
      {/* Subtle top electric light beam */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{
          background: isDark
            ? 'linear-gradient(90deg, transparent 5%, rgba(34,211,238,0.55) 35%, rgba(129,140,248,0.5) 65%, transparent 95%)'
            : 'linear-gradient(90deg, transparent 5%, rgba(8,145,178,0.45) 35%, rgba(99,102,241,0.4) 65%, transparent 95%)',
        }}
      />

      <div className="dexus-container relative z-10 pb-10 pt-14 lg:pt-20">
        {/* Top Brand + CTA Strip */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-slate-900/[0.08] pb-10 dark:border-white/[0.08] md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <img
              src={isDark ? DEPARTMENT_INFO.dexusLogoUrl : DEPARTMENT_INFO.dexusLogoLightUrl}
              onError={(e) => {
                e.currentTarget.src = isDark
                  ? DEPARTMENT_INFO.dexusLogoFallbackUrl
                  : DEPARTMENT_INFO.dexusLogoLightFallbackUrl;
              }}
              alt="DEXUS 2K26"
              className="h-11 w-auto lg:h-12"
            />
            <div>
              <div className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white lg:text-2xl">
                {SYMPOSIUM_INFO.title}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400 sm:tracking-[0.18em]">
                {SYMPOSIUM_INFO.tagline}
              </div>
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              to="/register"
              className="dexus-shimmer-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-[#06070B] dark:shadow-none dark:hover:bg-cyan-50 sm:w-auto lg:text-sm"
            >
              <span>Register Now</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={() => onOpenBrochure?.('frontpage')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 border-b border-slate-400 pb-1 font-mono text-xs font-medium text-slate-700 transition hover:border-cyan-700 hover:text-cyan-700 dark:border-white/25 dark:text-slate-300 dark:hover:border-cyan-300 dark:hover:text-cyan-300 sm:w-auto"
            >
              <span>Official Brochure</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Middle Info Grid */}
        <div className="grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-700 dark:text-cyan-300">
              Venue &amp; Schedule
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{COLLEGE_INFO.name}</p>
            <p className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 lg:text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              {COLLEGE_INFO.location}
            </p>
            <p className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 lg:text-sm">
              <Calendar className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
              {SYMPOSIUM_INFO.posterDateDisplay}
            </p>
          </div>

          <div id="contact" className="min-w-0 space-y-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-300">
              Organizing Desk
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{DEPARTMENT_INFO.name}</p>
            <a
              href={`mailto:${SYMPOSIUM_INFO.email}`}
              className="inline-flex max-w-full items-center gap-2 break-all text-xs font-medium text-cyan-700 transition hover:underline dark:text-cyan-300 sm:break-normal lg:text-sm"
            >
              <Mail className="h-4 w-4 shrink-0" />
              <span>{SYMPOSIUM_INFO.email}</span>
            </a>
            {SYMPOSIUM_INFO.phoneNumbers?.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-700 dark:text-slate-300 lg:text-sm">
                <Phone className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span>Queries:</span>
                {SYMPOSIUM_INFO.phoneNumbers.map((num, idx) => (
                  <span key={num}>
                    <a
                      href={`tel:${num}`}
                      className="font-mono text-slate-800 transition hover:text-cyan-700 hover:underline dark:text-slate-200 dark:hover:text-cyan-300"
                    >
                      {num}
                    </a>
                    {idx < SYMPOSIUM_INFO.phoneNumbers.length - 1 ? ',' : ''}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-600 dark:text-slate-500">
              {SYMPOSIUM_INFO.level}
            </p>
          </div>

          <div className="space-y-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">
              Navigation
            </span>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 lg:text-sm">
              <a href="/#hero" className="inline-flex min-h-[36px] items-center transition hover:text-cyan-700 dark:hover:text-cyan-300">
                Home
              </a>
              <a href="/#events" className="inline-flex min-h-[36px] items-center transition hover:text-cyan-700 dark:hover:text-cyan-300">
                Events
              </a>
              <a href="/#about" className="inline-flex min-h-[36px] items-center transition hover:text-cyan-700 dark:hover:text-cyan-300">
                About
              </a>
              <Link to="/register" className="inline-flex min-h-[36px] items-center transition hover:text-cyan-700 dark:hover:text-cyan-300">
                Register
              </Link>
              <Link to="/dashboard" className="inline-flex min-h-[36px] items-center transition hover:text-cyan-700 dark:hover:text-cyan-300">
                My Pass
              </Link>
            </div>
          </div>
        </div>

        {/* Cinematic Closing Typographic Horizon */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="select-none border-t border-slate-900/[0.08] py-6 text-center dark:border-white/[0.08]"
        >
          <div className="font-display text-4xl font-black tracking-[0.12em] text-slate-900/[0.06] dark:text-white/[0.06] sm:text-6xl lg:text-7xl">
            DEXUS 2K26
          </div>
        </motion.div>

        {/* Bottom Copyright Bar */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-900/[0.08] pt-6 text-xs text-slate-600 dark:border-white/[0.08] dark:text-slate-500 sm:flex-row">
          <p>
            © 2026 {SYMPOSIUM_INFO.title} · {DEPARTMENT_INFO.name}, {COLLEGE_INFO.shortName}.
          </p>
          <p className="font-mono uppercase tracking-[0.18em] text-slate-600 dark:text-slate-500">
            Data + Intelligence + Innovation
          </p>
        </div>
      </div>
    </footer>
  );
}
