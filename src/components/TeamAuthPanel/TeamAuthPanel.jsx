import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Users,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getFriendlyAuthError } from '../../firebase/auth';
import { DEPARTMENT_INFO } from '../../data/symposiumData';
import { scaleReveal } from '../../animations/variants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function TeamAuthPanel({
  defaultMode = 'register',
  stepLabel = 'Team Account Access',
  registerHeading = 'Create Your Team Account',
  loginHeading = 'Team Portal Sign In',
  subheading = 'One shared email and password represents your entire College + Department team across all devices.',
}) {
  const {
    isFirebaseConfigured,
    registerWithEmail,
    signInWithEmail,
    resetPasswordWithEmail,
  } = useAuth();

  const [mode, setMode] = useState(defaultMode); // 'register' | 'login' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [resetSentMsg, setResetSentMsg] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setErrorCode('');
    setResetSentMsg('');
    if (nextMode !== 'register') {
      setConfirmPassword('');
    }
  };

  const validate = () => {
    const cleanEmail = email.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return 'Please enter a valid team email address.';
    }
    if (mode === 'reset') {
      return '';
    }
    if (!password) {
      return 'Please enter a password.';
    }
    if (mode === 'register') {
      if (password.length < 6) {
        return 'Password must be at least 6 characters long.';
      }
      if (password !== confirmPassword) {
        return 'Passwords do not match. Please re-enter carefully.';
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setErrorCode('');
    setResetSentMsg('');

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        await registerWithEmail({ email: email.trim(), password });
      } else if (mode === 'login') {
        await signInWithEmail({ email: email.trim(), password });
      } else if (mode === 'reset') {
        await resetPasswordWithEmail(email.trim());
        setResetSentMsg(
          `Password reset link sent to ${email.trim().toLowerCase()}. Check your inbox or spam folder.`
        );
      }
    } catch (err) {
      setErrorCode(err?.code || '');
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const activeHeading =
    mode === 'register'
      ? registerHeading
      : mode === 'login'
      ? loginHeading
      : 'Reset Team Password';

  return (
    <motion.div
      variants={scaleReveal}
      initial="hidden"
      animate="visible"
      className="mx-auto w-full max-w-md py-2 sm:py-5"
    >
      <div className="text-center">
        <img
          src={DEPARTMENT_INFO.dexusLogoUrl}
          onError={(e) => {
            e.currentTarget.src = DEPARTMENT_INFO.dexusLogoFallbackUrl;
          }}
          alt="DEXUS 2K26"
          className="mx-auto mb-4 h-12 w-auto sm:h-14"
        />

        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
          {stepLabel}
        </span>

        <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {activeHeading}
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {subheading}
        </p>
      </div>

      {/* Mode Switcher */}
      {mode !== 'reset' && (
        <div
          className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#050814] p-1"
          role="tablist"
          aria-label="Team Authentication Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-bold transition sm:text-sm ${
              mode === 'register'
                ? 'bg-gradient-to-r from-[#04D2FD]/25 to-[#7C3AED]/25 text-white border border-cyan-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            New Team Register
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-bold transition sm:text-sm ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#04D2FD]/25 to-[#7C3AED]/25 text-white border border-cyan-400/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Team Sign In
          </button>
        </div>
      )}

      {!isFirebaseConfigured && (
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-left text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">Firebase is not configured</p>
            <p className="mt-1 text-amber-100/80">
              Please verify your `.env` Firebase keys to enable Email &amp; Password authentication.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 text-left">
        <div>
          <label className="dexus-label" htmlFor={`team-email-${defaultMode}`}>
            Team Email Address *
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id={`team-email-${defaultMode}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrorMsg('');
              }}
              placeholder="e.g., team-ds@college.edu"
              className="dexus-input pl-11"
              disabled={busy}
            />
          </div>
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="dexus-label mb-0" htmlFor={`team-pass-${defaultMode}`}>
                Team Password *
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[11px] font-semibold text-cyan-300 transition hover:text-cyan-200"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id={`team-pass-${defaultMode}`}
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={mode === 'register' ? 'Create a password (min 6 chars)' : 'Enter team password'}
                className="dexus-input pl-11 pr-12"
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        {mode === 'register' && (
          <div>
            <label className="dexus-label" htmlFor={`team-confirm-${defaultMode}`}>
              Confirm Password *
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id={`team-confirm-${defaultMode}`}
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Re-enter password"
                className="dexus-input pl-11 pr-12"
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="space-y-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {errorCode === 'auth/email-already-in-use' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="ml-6 inline-flex items-center gap-1 font-semibold text-cyan-300 underline hover:text-cyan-200"
              >
                Sign In with this email instead
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {resetSentMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{resetSentMsg}</span>
          </div>
        )}

        <motion.button
          type="submit"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          disabled={busy || !isFirebaseConfigured}
          className="dexus-shimmer-btn inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#06070B] shadow-[0_12px_30px_rgba(255,255,255,0.12)] transition hover:bg-cyan-50 disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-800" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
          <span>
            {busy
              ? mode === 'register'
                ? 'Creating Team Account...'
                : mode === 'login'
                ? 'Signing In...'
                : 'Sending Reset Link...'
              : mode === 'register'
              ? 'Create Account & Continue'
              : mode === 'login'
              ? 'Sign In to Team Portal'
              : 'Send Password Reset Email'}
          </span>
        </motion.button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="w-full py-2 text-center text-xs font-semibold text-slate-300 transition hover:text-white"
          >
            Back to Team Sign In
          </button>
        )}
      </form>

      <div className="mt-6 flex flex-col items-center gap-2 border-t border-white/[0.08] pt-4 text-center font-mono text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <Users className="h-3.5 w-3.5 text-cyan-300" />
          Shared by all members of one College &amp; Department
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-emerald-300" />
          Stays signed in on this browser until you sign out
        </span>
      </div>
    </motion.div>
  );
}
