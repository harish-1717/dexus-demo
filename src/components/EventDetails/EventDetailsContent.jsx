import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Code2,
  Compass,
  Image as ImageIcon,
  Monitor,
  PenLine,
  QrCode,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Target,
  User,
  Users,
} from 'lucide-react';
import EditorialHandbookRules from '../editorial/EditorialHandbookRules';
import EditorialCommittee from '../editorial/EditorialCommittee';
import EventEnquirySection from './EventEnquirySection';

export default function EventDetailsContent({
  event,
  compact = false,
  showArtwork = false,
  showParticipationChip = false,
}) {
  if (!event) return null;

  const accent = event.accentColor || '#22D3EE';
  const isTeam = Boolean(event.teamBased || event.modeBadge?.startsWith('Team'));
  const roundsList = Array.isArray(event.rounds) ? event.rounds.filter(Boolean) : [];
  const instructionsList = Array.isArray(event.instructions) ? event.instructions.filter(Boolean) : [];
  const conditionsList = Array.isArray(event.conditions) ? event.conditions.filter(Boolean) : [];
  const restrictionsList = Array.isArray(event.restrictions) ? event.restrictions.filter(Boolean) : [];
  const processFlowList = Array.isArray(event.processFlow) ? event.processFlow.filter(Boolean) : [];
  const rulesList = Array.isArray(event.rules) ? event.rules.filter(Boolean) : [];
  const topicsList = Array.isArray(event.topics) ? event.topics.filter(Boolean) : [];
  const committeeGroups = Array.isArray(event.committee)
    ? event.committee.filter((g) => g && (g.name || (Array.isArray(g.members) && g.members.length > 0)))
    : [];

  const categoryLabel =
    event.subCategory ||
    (event.category && event.category !== 'Technical' && event.category !== 'Non-Technical'
      ? event.category
      : event.participationType || event.modeBadge || null);

  const overviewText = event.overview || event.shortDescription || event.description || '';
  const hasCustomStructuredSteps = conditionsList.length > 0 || instructionsList.length > 0;

  return (
    <div className="min-w-0 space-y-6">
      {/* Header: Category, Primary Title, Alternative Name, Tagline & Meta Chips */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {showParticipationChip && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
              style={{
                borderColor: `${accent}55`,
                backgroundColor: `${accent}18`,
                color: accent,
              }}
            >
              {isTeam ? <Users className="h-3.5 w-3.5 shrink-0" /> : <User className="h-3.5 w-3.5 shrink-0" />}
              <span>{event.participationType || event.modeBadge}</span>
            </span>
          )}
          {categoryLabel && (
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
              {categoryLabel}
            </span>
          )}
        </div>

        <h2
          id="event-modal-title"
          className={`mt-2 break-words font-display font-extrabold tracking-tight text-slate-900 dark:text-white ${
            compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl lg:text-5xl'
          }`}
        >
          {event.name}
        </h2>

        {event.alternativeName && (
          <p className="mt-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-700 dark:text-indigo-300 sm:text-sm">
            Alternative Name:{' '}
            <span className="text-slate-900 dark:text-white">{event.alternativeName}</span>
          </p>
        )}

        {event.tagline && (
          <p className="mt-2 font-serif text-lg italic text-cyan-800 dark:text-cyan-200 sm:text-xl">
            &ldquo;{event.tagline}&rdquo;
          </p>
        )}

        {/* Duration, Participation & Key Highlight Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200">
            {isTeam ? (
              <Users className="h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-300" />
            ) : (
              <User className="h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-300" />
            )}
            <span>{event.participationType || event.modeBadge}</span>
          </span>

          {event.duration && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-600/25 bg-cyan-50 px-3 py-1.5 font-mono text-xs font-semibold text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200">
              <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-700 dark:text-cyan-300" />
              <span>
                {event.writingDuration ? `Overall Duration: ${event.duration}` : `Duration: ${event.duration}`}
              </span>
            </span>
          )}

          {event.writingDuration && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/25 bg-amber-50 px-3 py-1.5 font-mono text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-200">
              <PenLine className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>Writing Duration: {event.writingDuration}</span>
            </span>
          )}

          {event.languageRestriction && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/30 bg-amber-50 px-3 py-1.5 font-mono text-xs font-bold text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/15 dark:text-amber-200">
              <Code2 className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
              <span>{event.languageRestriction}</span>
            </span>
          )}

          {event.environmentHighlight && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-200">
              <Monitor className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <span>{event.environmentHighlight}</span>
            </span>
          )}

          {event.submissionNote && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-600/25 bg-fuchsia-50 px-3 py-1.5 font-mono text-xs font-semibold text-fuchsia-800 dark:border-fuchsia-400/35 dark:bg-fuchsia-500/10 dark:text-fuchsia-200">
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-fuchsia-700 dark:text-fuchsia-300" />
              <span>1 Final Image Submission</span>
            </span>
          )}
        </div>
      </div>

      {showArtwork && (
        <div className="flex items-center justify-center rounded-xl border border-slate-900/10 bg-[#050812] p-4 shadow-sm dark:border-white/[0.08] dark:shadow-none sm:hidden">
          <img
            src={event.image}
            onError={(e) => {
              if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
            }}
            alt={`${event.name} official artwork`}
            className="max-h-40 w-full object-contain"
          />
        </div>
      )}

      {/* Event Overview */}
      {overviewText && (
        <section className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-white/[0.09] dark:bg-[#060B18]/85 sm:p-5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>Event Overview</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200 sm:text-base">
            {overviewText}
          </p>
        </section>
      )}

      {/* Event Objective (e.g., Human vs AI) */}
      {event.objective && (
        <section className="rounded-2xl border border-indigo-600/20 bg-indigo-50/80 p-4 dark:border-indigo-400/25 dark:bg-indigo-500/[0.07] sm:p-5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">
            <Target className="h-3.5 w-3.5 shrink-0" />
            <span>Event Objective</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {event.objective}
          </p>
        </section>
      )}

      {/* Bring Mobile / QR Requirement Highlight (Treasure Hunt & Innovator Auction) */}
      {event.bringRequirement && (
        <section className="rounded-2xl border border-amber-600/25 bg-amber-50/90 p-4 dark:border-amber-400/35 dark:bg-amber-500/[0.08] sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-600/30 bg-amber-100 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300">
                {event.bringRequirement.icon === 'qr' ? (
                  <QrCode className="h-5 w-5" />
                ) : (
                  <Smartphone className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                    {event.bringRequirement.title}
                  </h3>
                  {event.bringRequirement.icon === 'qr' && (
                    <Smartphone className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/90 sm:text-sm">
                  {event.bringRequirement.detail}
                </p>
              </div>
            </div>
            {event.bringRequirement.badge && (
              <span className="inline-flex shrink-0 self-start rounded-full border border-amber-600/30 bg-amber-100 px-3 py-1 font-mono text-[11px] font-bold text-amber-900 dark:border-amber-400/45 dark:bg-amber-400/15 dark:text-amber-200">
                {event.bringRequirement.badge}
              </span>
            )}
          </div>
        </section>
      )}

      {/* Process Sequence Visual Flow (Innovator Auction) */}
      {processFlowList.length > 0 && (
        <section className="space-y-3">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Event Flow</span>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {processFlowList.map((stepLabel, idx) => (
              <div key={stepLabel} className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-semibold text-slate-900 shadow-sm dark:border-white/12 dark:bg-[#070E23]/80 dark:text-white dark:shadow-none sm:flex-none">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-600/15 font-mono text-[10px] font-bold text-cyan-800 dark:bg-cyan-400/20 dark:text-cyan-300">
                    {idx + 1}
                  </span>
                  <span>{stepLabel}</span>
                </div>
                {idx < processFlowList.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-cyan-600/70 dark:text-cyan-400/70 sm:block" />
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Two Separate Round Cards (Prompt Wars) */}
      {roundsList.length > 0 && (
        <section className="space-y-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
            Competition Rounds ({roundsList.length})
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {roundsList.map((round) => (
              <div
                key={round.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-white/12 dark:bg-[#070E23]/85 sm:p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-white/[0.08]">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                      {round.title}
                    </h3>
                    {round.duration && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-600/25 bg-cyan-50 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{round.duration}</span>
                      </span>
                    )}
                  </div>
                  <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                    {(round.instructions || []).map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Pixel Perfect Key Restrictions Callout */}
      {restrictionsList.length > 0 && (
        <section className="rounded-2xl border border-rose-600/25 bg-rose-50/90 p-4 dark:border-rose-400/30 dark:bg-rose-500/[0.07] sm:p-5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-rose-700 dark:text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>Key Restrictions &amp; Submission</span>
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-rose-950 dark:text-rose-100 sm:text-sm">
            {restrictionsList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500 dark:bg-rose-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Important Notice (Python Clash) */}
      {event.importantNotice && (
        <section className="rounded-2xl border border-amber-600/25 bg-amber-50/90 p-4 dark:border-amber-400/35 dark:bg-amber-500/[0.08] sm:p-5">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Important Notice</span>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-950 dark:text-amber-100 sm:text-sm">
            {event.importantNotice}
          </p>
        </section>
      )}

      {/* Numbered Instructions / Conditions OR Editorial Rules (preserving AI Director untouched) */}
      {hasCustomStructuredSteps ? (
        <section className="space-y-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
            {conditionsList.length > 0 ? 'Conditions' : 'Event Instructions'}
          </p>
          <ol className="space-y-2.5">
            {(conditionsList.length > 0 ? conditionsList : instructionsList).map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-white/[0.08] dark:bg-[#060B18]/75 dark:text-slate-200 sm:text-sm"
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold dark:border-white/15 dark:bg-white/[0.04]"
                  style={{ color: accent }}
                >
                  {idx + 1}
                </span>
                <span className="min-w-0 flex-1">{item}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        rulesList.length > 0 && (
          <section className="space-y-4">
            <EditorialHandbookRules
              rules={rulesList}
              heading="EVENT RULES"
              accentColor={accent}
              compact={compact}
              scrollReveal={false}
            />

            {topicsList.length > 0 && (
              <div className="border-l-2 border-cyan-600/50 pl-4 text-sm text-slate-700 dark:border-cyan-400/50 dark:text-slate-200">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                  Official Topics
                </p>
                <ol className="mt-2 list-inside list-decimal space-y-1.5">
                  {topicsList.map((topic) => (
                    <li key={topic}>{topic}</li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )
      )}

      {/* Event Committee Credits (if configured) */}
      {committeeGroups.length > 0 && (
        <section>
          <EditorialCommittee
            groups={committeeGroups}
            eyebrow=""
            heading="EVENT COMMITTEE"
            compact={compact}
            scrollReveal={false}
          />
        </section>
      )}

      {/* Event Enquiry Contact Numbers */}
      <EventEnquirySection contacts={event.enquiries} />
    </div>
  );
}
