import { Phone } from 'lucide-react';
import { EVENT_ENQUIRY_CONTACTS } from '../../data/symposiumData';

export default function EventEnquirySection({
  contacts = EVENT_ENQUIRY_CONTACTS,
  compact = false,
  stopPropagation = false,
  className = '',
}) {
  const list = Array.isArray(contacts) && contacts.length > 0 ? contacts : EVENT_ENQUIRY_CONTACTS;

  const handleLinkClick = (e) => {
    if (stopPropagation) {
      e.stopPropagation();
    }
  };

  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-slate-900/[0.08] pt-3 text-xs dark:border-white/[0.08] ${className}`}
      >
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-700 dark:text-cyan-300">
          <Phone className="h-3 w-3 shrink-0" />
          <span>For Queries:</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {list.map((num) => (
            <a
              key={num}
              href={`tel:${num}`}
              onClick={handleLinkClick}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300/80 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 transition hover:border-cyan-600/50 hover:bg-cyan-50 hover:text-cyan-800 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400/50 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-200"
            >
              <Phone className="h-3 w-3 shrink-0 text-cyan-700 dark:text-cyan-300" />
              <span>{num}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Event Enquiries"
      className={`rounded-2xl border border-cyan-600/20 bg-cyan-50/70 p-4 dark:border-cyan-400/25 dark:bg-[#070E23]/75 sm:p-5 ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span>Event Enquiries · For Queries</span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Tap a number below to call the event coordinators directly.
          </p>
        </div>

        <div className="flex flex-col gap-2 min-[380px]:flex-row min-[380px]:flex-wrap">
          {list.map((num) => (
            <a
              key={num}
              href={`tel:${num}`}
              onClick={handleLinkClick}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-600/30 bg-white px-4 py-2 font-mono text-xs font-bold text-cyan-800 shadow-sm transition hover:border-cyan-600 hover:bg-cyan-50 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-100 dark:shadow-none dark:hover:border-cyan-300 dark:hover:bg-cyan-400/20 dark:hover:text-white sm:text-sm"
            >
              <Phone className="h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
              <span>{num}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
