import { useState } from 'react';
import {
  Building2,
  ShieldAlert,
  CheckCircle2,
  Clock3,
  XCircle,
  Copy,
  Check,
  Info,
} from 'lucide-react';
import { ASSET_MANIFEST } from '../../assets/assetManifest';
import { SYMPOSIUM_INFO } from '../../data/symposiumData';
import { usePaymentSettings } from '../../hooks/useEvents';

export default function PaymentSection({
  interactive = false,
  transactionId = '',
  onTransactionIdChange,
  errors = {},
}) {
  const { settings } = usePaymentSettings();
  const [copiedUpi, setCopiedUpi] = useState(false);

  const handleCopyUpi = () => {
    if (!settings.upiId) return;
    navigator.clipboard?.writeText(settings.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };
  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header Fee Banner */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-cyan-600/20 bg-white/95 p-5 shadow-sm dark:border-cyan-400/25 dark:bg-[#070E23]/80 dark:shadow-none sm:flex-row sm:items-center lg:p-7">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-cyan-700 dark:text-[#40F0FF] lg:text-sm">
            Official Registration Fee
          </span>
          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="font-display text-3xl font-black text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
              ₹{SYMPOSIUM_INFO.registrationFee}
            </span>
            <span className="text-sm text-slate-600 dark:text-slate-300 lg:text-base">starting fee (event-specific)</span>
          </div>
          <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-300 lg:text-sm">
            Includes symposium participation, e-certificate, and lunch on {SYMPOSIUM_INFO.dateDisplay}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200 lg:text-sm">
            <Clock3 className="h-4 w-4" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 lg:text-sm">
            <CheckCircle2 className="h-4 w-4" />
            Verified
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-600/30 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200 lg:text-sm">
            <XCircle className="h-4 w-4" />
            Rejected
          </span>
        </div>
      </div>

      {/* QR Code + Bank Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Official UPI QR Code */}
        <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-slate-900/[0.08] bg-white/95 p-5 text-center shadow-sm dark:border-cyan-400/30 dark:bg-[#050b1d]/90 dark:shadow-none sm:p-6 lg:p-8">
          <div className="aspect-square w-full max-w-[184px] rounded-2xl bg-white p-2 shadow-[0_6px_24px_rgba(15,23,42,0.1)] ring-1 ring-slate-900/10 dark:shadow-[0_0_24px_rgba(4,210,253,0.16)] dark:ring-cyan-400/30 sm:max-w-[208px] sm:p-2.5 lg:max-w-[224px]">
            <img
              src={ASSET_MANIFEST.paymentQr}
              alt="DEXUS 2K26 Official UPI QR Code"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = ASSET_MANIFEST.paymentQrFallback;
              }}
              className="h-full w-full select-none rounded-xl object-contain"
              loading="lazy"
            />
          </div>
          <p className="mt-3 text-xs font-medium text-slate-700 dark:text-slate-300 lg:text-sm">
            Scan to pay with any UPI app
          </p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400 lg:text-sm">
            {settings.instructions}
          </p>
          <div className="mt-3 flex w-full max-w-md min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left dark:border-cyan-400/25 dark:bg-[#0B1534] sm:px-4">
            <div className="min-w-0 flex-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                UPI ID
              </span>
              <span className="mt-0.5 block break-all font-mono text-xs font-bold text-cyan-800 dark:text-[#9AD8F5] lg:text-sm">
                {settings.upiId}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-600/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-600/20 dark:bg-cyan-400/15 dark:text-[#40F0FF] dark:hover:bg-cyan-400/25"
              title="Copy UPI ID"
              aria-label="Copy UPI ID"
            >
              {copiedUpi ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bank Account Details */}
        <div className="rounded-2xl border border-slate-900/[0.08] bg-white/95 p-6 shadow-sm dark:border-cyan-400/20 dark:bg-[#050b1d]/90 dark:shadow-none lg:p-8">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-fuchsia-700 dark:text-[#D946EF] lg:h-6 lg:w-6" />
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white lg:text-base">
              Bank Account Details
            </h4>
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 lg:text-sm">
            Official bank coordinates configured by the Organizing Committee.
          </p>

          <dl className="mt-5 space-y-3 text-xs lg:text-sm">
            {[
              ['Account Holder Name', settings.accountHolder],
              ['Bank Name', settings.bankName],
              ['Account Number', settings.accountNumber],
              ['IFSC Code', settings.ifscCode],
              ['Branch', settings.branch],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col justify-between gap-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-white/5 dark:bg-[#0B1534]/75 sm:flex-row sm:items-center"
              >
                <dt className="font-medium text-slate-600 dark:text-slate-400">{label}</dt>
                <dd className="font-mono font-semibold text-amber-800 dark:font-normal dark:text-amber-200">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Scan & Pay Instructions + Verification Policy */}
      <div className="rounded-2xl border border-amber-600/25 bg-amber-50/90 p-5 text-xs leading-relaxed text-amber-950 dark:border-amber-400/25 dark:bg-amber-500/[0.07] dark:text-amber-100 lg:p-6 lg:text-sm">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              Scan &amp; Pay Verification Policy (Important)
            </p>
            <ol className="mt-2 list-inside list-decimal space-y-1.5 text-slate-700 dark:text-slate-200">
              <li>
                Pay the exact calculated event fee via the official UPI ID (<span className="break-all font-mono font-semibold text-amber-900 dark:font-normal dark:text-amber-200">{settings.upiId}</span>) or bank account above.
              </li>
              <li>
                Note down your UPI Reference / UTR / Bank Transaction ID accurately and enter it below.
              </li>
              <li>
                All new submissions automatically enter <strong className="text-amber-800 dark:text-amber-300">Pending</strong> status. Submitting a Transaction ID does <strong>not</strong> auto-verify payment — an authorized administrator verifies your transaction before marking it <strong className="text-emerald-700 dark:text-emerald-300">Verified</strong>.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Interactive Transaction ID Input when inside Registration Wizard */}
      {interactive && (
        <div className="rounded-2xl border border-slate-900/[0.08] bg-white/95 p-5 shadow-sm dark:border-cyan-400/25 dark:bg-[#070E23]/80 dark:shadow-none lg:p-7">
          <label htmlFor="transactionId" className="dexus-label">
            Transaction / UPI Reference ID *
          </label>
          <input
            id="transactionId"
            type="text"
            value={transactionId}
            onChange={(e) => onTransactionIdChange?.(e.target.value)}
            placeholder="e.g., 435812904412"
            className="dexus-input font-mono lg:max-w-xl"
          />
          {errors.transactionId && (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400 lg:text-sm">{errors.transactionId}</p>
          )}
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Info className="h-4 w-4 text-cyan-700 dark:text-[#04D2FD]" />
            Enter the 6–40 alphanumeric UPI UTR / Bank reference number from your payment confirmation.
          </p>
        </div>
      )}
    </div>
  );
}
