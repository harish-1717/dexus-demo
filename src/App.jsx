import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthProvider } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';
import { useReducedMotion } from './hooks/useReducedMotion';
import AnimatedBackground from './components/AnimatedBackground/AnimatedBackground';
import Loader from './components/Loader/Loader';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import BrochurePreviewModal from './components/BrochurePreviewModal/BrochurePreviewModal';
import Home from './pages/Home/Home';
import Register from './pages/Register/Register';
import Dashboard from './pages/Dashboard/Dashboard';

gsap.registerPlugin(ScrollTrigger);

const EventDetails = lazy(() => import('./pages/EventDetails/EventDetails'));
const Confirmation = lazy(() => import('./pages/Confirmation/Confirmation'));
const Admin = lazy(() => import('./pages/Admin/Admin'));

function ScrollToHashOrTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const t = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center pt-28">
      <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const [brochurePage, setBrochurePage] = useState(null);
  const [loaderFinished, setLoaderFinished] = useState(false);
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute || prefersReduced || typeof window === 'undefined') {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.35,
    });

    window.__dexusLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      if (window.__dexusLenis === lenis) {
        delete window.__dexusLenis;
      }
      lenis.destroy();
    };
  }, [isAdminRoute, prefersReduced]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F3F5F9] text-slate-900 dark:bg-[#06070B] dark:text-slate-100">
      {!isAdminRoute && <Loader onComplete={() => setLoaderFinished(true)} />}
      <AnimatedBackground />
      <ScrollToHashOrTop />
      {!isAdminRoute && <Navbar />}

      <main className={`transition-opacity duration-500 ${loaderFinished || isAdminRoute ? 'opacity-100' : 'opacity-0'}`}>
        <Suspense fallback={<RouteFallback />}>
          <motion.div
            key={location.pathname}
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Routes location={location}>
              <Route path="/" element={<Home onOpenBrochure={setBrochurePage} loaderFinished={loaderFinished} />} />
              <Route path="/events/:eventId" element={<EventDetails />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/confirmation" element={<Confirmation />} />
              <Route path="/confirmation/:registrationId" element={<Confirmation />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<Home onOpenBrochure={setBrochurePage} loaderFinished={loaderFinished} />} />
            </Routes>
          </motion.div>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer onOpenBrochure={setBrochurePage} />}

      <BrochurePreviewModal
        page={brochurePage}
        onChangePage={setBrochurePage}
        onClose={() => setBrochurePage(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
