import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, LayoutDashboard, ArrowRight, LogOut } from 'lucide-react';
import { DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import { EASE_CINEMATIC } from '../../animations/variants';

const NAV_ITEMS = [
  { id: 'hero', label: 'Home', hash: '#hero' },
  { id: 'events', label: 'Events', hash: '#events' },
  { id: 'about', label: 'About', hash: '#about' },
  { id: 'register', label: 'Register', hash: '#register' },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const [activeId, setActiveId] = useState('hero');
  const [hoveredId, setHoveredId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) {
      setActiveId('');
      return undefined;
    }

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [isHome]);

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (isHome) {
      const target = document.getElementById(item.id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    navigate(`/${item.hash}`);
  };

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: EASE_CINEMATIC }}
      className={`no-print fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-slate-900/[0.08] bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#06070B]/85'
          : 'bg-gradient-to-b from-[#F3F5F9]/90 via-[#F3F5F9]/55 to-transparent dark:from-[#06070B]/85 dark:via-[#06070B]/40 dark:to-transparent'
      }`}
    >
      <nav
        className="dexus-container flex items-center justify-between gap-2 py-2.5 sm:py-3.5"
        aria-label="Primary Navigation"
      >
        {/* Brand */}
        <Link
          to="/"
          onClick={() => isHome && window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="group flex min-w-0 items-center gap-2.5 sm:gap-3"
        >
          <img
            src={isDark ? DEPARTMENT_INFO.dexusLogoUrl : DEPARTMENT_INFO.dexusLogoLightUrl}
            onError={(e) => {
              e.currentTarget.src = isDark
                ? DEPARTMENT_INFO.dexusLogoFallbackUrl
                : DEPARTMENT_INFO.dexusLogoLightFallbackUrl;
            }}
            alt="DEXUS 2K26"
            className="h-7 w-auto shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-9"
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-display text-sm font-bold tracking-normal text-slate-900 dark:text-white sm:text-base sm:tracking-tight">
              {SYMPOSIUM_INFO.title}
            </div>
            <div className="hidden truncate font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 sm:block">
              Data Science · ANJAC
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden items-center gap-1 lg:flex xl:gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = isHome && activeId === item.id;
            const showUnderline = hoveredId ? hoveredId === item.id : isActive;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                {showUnderline && (
                  <motion.span
                    layoutId="dexus-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-3.5 bottom-0.5 h-[1.5px] bg-cyan-600 dark:bg-cyan-300"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-3.5 lg:flex">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition sm:text-sm ${
                  location.pathname === '/dashboard'
                    ? 'text-cyan-700 dark:text-cyan-300'
                    : 'text-emerald-700 hover:text-emerald-600 dark:text-emerald-300 dark:hover:text-emerald-200'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                My Pass
              </Link>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="border-l border-slate-300 pl-3 text-slate-500 transition hover:text-rose-600 dark:border-white/10 dark:text-slate-400 dark:hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/register"
              className="dexus-shimmer-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0B1220] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-[#06070B] dark:shadow-none dark:hover:bg-cyan-50 sm:text-sm"
            >
              <span>Register</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          )}
        </div>

        {/* Mobile Actions: Theme Toggle + Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle variant="compact" />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle Menu"
            className="relative z-50 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300/80 bg-white/90 text-slate-900 shadow-sm transition hover:border-slate-400 dark:border-white/15 dark:bg-[#0B0E16] dark:text-white dark:shadow-none dark:hover:border-white/30"
          >
            {mobileOpen ? <X className="h-5 w-5 text-cyan-600 dark:text-cyan-300" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE_CINEMATIC }}
            className="overflow-hidden border-t border-slate-900/[0.08] bg-white/95 backdrop-blur-2xl dark:border-white/[0.08] dark:bg-[#06070B]/95 lg:hidden"
          >
            <div className="dexus-container flex flex-col py-5">
              <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.06]">
                {NAV_ITEMS.map((item, idx) => {
                  const isActive = isHome && activeId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className={`flex min-h-[46px] w-full items-center justify-between py-3.5 text-left transition ${
                        isActive
                          ? 'text-cyan-700 dark:text-cyan-300'
                          : 'text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 font-display text-base font-semibold">
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500">0{idx + 1}</span>
                        {item.label}
                      </span>
                      {isActive && <span className="h-1.5 w-1.5 rounded-full bg-cyan-600 dark:bg-cyan-300" />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-col gap-2.5 border-t border-slate-900/[0.08] pt-5 dark:border-white/[0.08]">
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200"
                    >
                      <LayoutDashboard className="h-4 w-4 shrink-0" />
                      <span>My Pass</span>
                    </Link>

                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-3.5 text-xs font-bold text-white dark:bg-white dark:text-[#06070B]"
                    >
                      <span>Add Events</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 break-all rounded-xl border border-rose-600/25 bg-rose-50 px-4 py-2.5 text-center text-xs font-semibold text-rose-700 dark:border-rose-400/25 dark:bg-rose-500/10 dark:text-rose-200"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      <span>Sign Out ({user.email})</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 py-3.5 text-xs font-bold text-white dark:bg-white dark:text-[#06070B]"
                  >
                    <span>Register</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
