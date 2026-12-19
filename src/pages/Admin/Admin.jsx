import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  Shield,
  LayoutDashboard,
  Users,
  FileText,
  Ticket,
  FileSpreadsheet,
  Loader2,
  Lock,
  AlertCircle,
  RefreshCw,
  LogOut,
  Menu,
  X,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle';
import { app as firebaseApp } from '../../firebase/firebase';
import { getFriendlyAuthError } from '../../firebase/auth';
import {
  getAdminRegistrations,
  fetchEvents,
  fetchAllStudentsAdmin,
  seedInitialDataAdmin,
  fetchGlobalLotOverviewAdmin,
  fetchResultsDashboardDataAdmin,
} from '../../services/adminService';
import { invalidateEventsCache } from '../../hooks/useEvents';
import AdminOverview from './components/AdminOverview';
import AdminRegistrations from './components/AdminRegistrations';
import AdminLotArena from './components/AdminLotArena';
import AdminParticipants from './components/AdminParticipants';
import AdminPdfExport from './components/AdminPdfExport';
import { AdminReports } from './components/AdminReportsSettings';
import AdminResultsSection from './components/results/AdminResultsSection';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'registrations', label: 'Registrations', icon: Ticket },
  { id: 'lots', label: 'Lot Arena', icon: Shield },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'results', label: 'Results & Rankings', icon: Trophy },
  { id: 'pdf-export', label: 'PDF Export', icon: FileText },
  { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
];

export default function Admin() {
  const {
    user,
    isAdmin: isFirebaseAdmin,
    authLoading,
    isFirebaseConfigured,
    signInAdminWithGoogle,
    completeGoogleRedirectSignIn,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const hasAdminAccess = isFirebaseAdmin;
  const adminUid = user?.uid || '';

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [events, setEvents] = useState([]);
  const [students, setStudents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [lotOverview, setLotOverview] = useState(null);

  const [resultsData, setResultsData] = useState({
    summaries: [],
    results: [],
    fetchedAt: '',
    loadedOnce: false,
  });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState('');

  const colleges = useMemo(() => {
    const map = new Map();
    registrations.forEach((r) => {
      if (r.collegeId && r.collegeName && !map.has(r.collegeId)) {
        map.set(r.collegeId, { id: r.collegeId, name: r.collegeName });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [registrations]);

  const departments = useMemo(() => {
    const map = new Map();
    registrations.forEach((r) => {
      if (r.departmentId && r.departmentName && !map.has(r.departmentId)) {
        map.set(r.departmentId, {
          id: r.departmentId,
          name: r.departmentName,
          collegeId: r.collegeId,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [registrations]);

  const loadAllAdminData = useCallback(async () => {
    if (!hasAdminAccess || !isFirebaseConfigured) return;
    setDataLoading(true);
    setDataError('');
    try {
      const [evs, stus, regs, lots] = await Promise.all([
        fetchEvents(),
        fetchAllStudentsAdmin(),
        getAdminRegistrations(),
        fetchGlobalLotOverviewAdmin().catch(() => null),
      ]);
      setEvents(evs);
      setStudents(stus);
      setRegistrations(regs);
      setLotOverview(lots);
    } catch (err) {
      setDataError(err.message || 'Failed to load admin data from Firestore.');
    } finally {
      setDataLoading(false);
    }
  }, [hasAdminAccess, isFirebaseConfigured]);

  useEffect(() => {
    if (import.meta.env.DEV) {
      console.info('[DEXUS Admin] Active Firebase projectId:', firebaseApp?.options?.projectId || 'not-configured');
    }
  }, []);

  useEffect(() => {
    if (hasAdminAccess && isFirebaseConfigured) {
      loadAllAdminData();
    }
  }, [hasAdminAccess, isFirebaseConfigured, loadAllAdminData]);

  const loadResultsData = useCallback(async () => {
    if (!hasAdminAccess || !isFirebaseConfigured) return;
    setResultsLoading(true);
    setResultsError('');
    try {
      const data = await fetchResultsDashboardDataAdmin();
      setResultsData({
        summaries: data.summaries,
        results: data.results,
        fetchedAt: data.fetchedAt,
        loadedOnce: true,
      });
      if (data.warning) {
        setResultsError(data.warning);
      }
    } catch (err) {
      setResultsError(err.message || 'Failed to load event results from Firestore.');
      setResultsData((prev) => ({ ...prev, loadedOnce: true }));
    } finally {
      setResultsLoading(false);
    }
  }, [hasAdminAccess, isFirebaseConfigured]);

  // Lazy-fetch results only when the Results & Rankings tab is opened for the first time
  useEffect(() => {
    if (
      activeTab === 'results' &&
      hasAdminAccess &&
      isFirebaseConfigured &&
      !resultsData.loadedOnce &&
      !resultsLoading
    ) {
      loadResultsData();
    }
  }, [activeTab, hasAdminAccess, isFirebaseConfigured, resultsData.loadedOnce, resultsLoading, loadResultsData]);

  const handleSeedData = async () => {
    setSeeding(true);
    setDataError('');
    try {
      await seedInitialDataAdmin(adminUid);
      invalidateEventsCache();
      await loadAllAdminData();
    } catch (err) {
      setDataError(err.message || 'Failed to seed initial data.');
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    completeGoogleRedirectSignIn().catch(() => {
      // Redirect errors handled on explicit login
    });
  }, [completeGoogleRedirectSignIn]);

  const handleGoogleLogin = async () => {
    setLoginError('');
    setLoginBusy(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setLoginError(getFriendlyAuthError(err));
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    if (user) {
      await logout();
    }
  };

  if (authLoading) {
    return (
      <div className="relative z-10 flex min-h-[70vh] items-center justify-center pt-28">
        <Loader2 className="h-9 w-9 animate-spin text-cyan-700 dark:text-[#04D2FD]" />
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="dexus-container relative z-10 flex min-h-screen items-center justify-center py-12">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="dexus-glass w-full max-w-md rounded-3xl p-8"
        >
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D946EF]/40 bg-[#D946EF]/15 text-[#D946EF] shadow-[0_0_24px_rgba(217,70,239,0.25)]"
          >
            <ShieldCheck className="h-7 w-7" />
          </motion.div>
          <h1 className="mt-4 text-center font-display text-2xl font-black text-slate-900 dark:text-white">
            Admin Login
          </h1>
          <p className="mt-1 text-center text-xs text-slate-600 dark:text-slate-300">
            DEXUS 2K26 Organizing Committee Control Center
          </p>

          <div className="mt-6 space-y-4">
            {user && !isFirebaseAdmin && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
                <p className="font-semibold">Not Authorized</p>
                <p className="mt-1 text-amber-800 dark:text-amber-200/80">
                  Signed in as <span className="font-mono">{user.email}</span>, which does not have admin privileges.
                </p>
              </div>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleGoogleLogin}
              disabled={loginBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] py-3 text-sm font-bold text-slate-900 dark:text-white shadow-glow-cyan transition hover:brightness-110 disabled:opacity-60"
            >
              {loginBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {user && !isFirebaseAdmin ? 'Switch Google Admin Account' : 'Sign in with Google'}
            </motion.button>

            {user && !isFirebaseAdmin && (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="w-full rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 transition hover:bg-slate-200/80 dark:hover:bg-white/10"
              >
                Sign Out
              </button>
            )}
          </div>

          {loginError && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </motion.div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-[1640px] min-w-0 px-4 pb-20 pt-6 sm:px-6 lg:px-10">
      {/* Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 p-2.5 text-slate-900 dark:text-white md:hidden"
            aria-label="Toggle Admin Menu"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-[#D946EF]">
              DEXUS 2K26 · Admin Control Center
            </span>
            <h1 className="font-display text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={loadAllAdminData}
            disabled={dataLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 py-2 text-xs font-bold text-cyan-700 dark:text-[#40F0FF] transition hover:bg-cyan-400/20"
          >
            <RefreshCw className={`h-4 w-4 ${dataLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/80 dark:border-white/15 bg-slate-100/80 dark:bg-white/5 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-400/40"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Top Navbar on top of Table / Content */}
      <nav
        aria-label="Admin Navigation"
        className={`${
          sidebarOpen ? 'flex' : 'hidden'
        } mb-6 flex-col gap-1.5 border-b border-slate-300/80 dark:border-white/10 pb-3 md:flex md:flex-row md:flex-wrap md:items-center md:gap-2`}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSidebarOpen(false);
              }}
              className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                active ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/5 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-tab-bg"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl border border-[#04D2FD]/45 bg-gradient-to-r from-[#04D2FD]/20 to-[#D946EF]/20"
                />
              )}
              <Icon className={`relative z-10 h-4 w-4 ${active ? 'text-cyan-700 dark:text-[#40F0FF]' : 'text-slate-500 dark:text-slate-400'}`} />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {dataError && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{dataError}</span>
          </div>
          {!isFirebaseAdmin && (
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-100"
            >
              Link Google Admin Session
            </button>
          )}
        </div>
      )}

      {/* Full-Width Main Content */}
      <div className="min-w-0 w-full">
          {dataLoading && registrations.length === 0 && events.length === 0 ? (
            <div className="space-y-4">
              <div className="h-32 animate-pulse rounded-3xl bg-slate-200/75 dark:bg-white/10" />
              <div className="h-64 animate-pulse rounded-3xl bg-slate-100/80 dark:bg-white/5" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="min-w-0 w-full"
              >
                {activeTab === 'overview' && (
                  <AdminOverview
                    colleges={colleges}
                    departments={departments}
                    students={students}
                    registrations={registrations}
                    events={events}
                    onSeedData={handleSeedData}
                    seeding={seeding}
                  />
                )}
                {activeTab === 'registrations' && (
                  <AdminRegistrations
                    registrations={registrations}
                    students={students}
                    lotAllocations={lotOverview?.allocations || []}
                    colleges={colleges}
                    departments={departments}
                    events={events}
                    adminUid={adminUid}
                    onRefresh={loadAllAdminData}
                  />
                )}
                {activeTab === 'lots' && (
                  <AdminLotArena
                    lotOverview={lotOverview}
                    registrations={registrations}
                    students={students}
                    adminUid={adminUid}
                    onRefresh={loadAllAdminData}
                  />
                )}
                {activeTab === 'participants' && (
                  <AdminParticipants
                    events={events}
                    registrations={registrations}
                    students={students}
                    lotAllocations={lotOverview?.allocations || []}
                    dataLoading={dataLoading}
                    dataError={dataError}
                    onRefresh={loadAllAdminData}
                  />
                )}
                {activeTab === 'results' && (
                  <AdminResultsSection
                    events={events}
                    registrations={registrations}
                    lotAllocations={lotOverview?.allocations || []}
                    summaries={resultsData.summaries}
                    results={resultsData.results}
                    resultsLoading={resultsLoading}
                    resultsError={resultsError}
                    resultsFetchedAt={resultsData.fetchedAt}
                    onRefreshResults={loadResultsData}
                  />
                )}
                {activeTab === 'pdf-export' && (
                  <AdminPdfExport
                    events={events}
                    registrations={registrations}
                    students={students}
                    lotAllocations={lotOverview?.allocations || []}
                    dataLoading={dataLoading}
                    dataError={dataError}
                  />
                )}
                {activeTab === 'reports' && (
                  <AdminReports
                    registrations={registrations}
                    lotAllocations={lotOverview?.allocations || []}
                    colleges={colleges}
                    departments={departments}
                    events={events}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
    </div>
  );
}
