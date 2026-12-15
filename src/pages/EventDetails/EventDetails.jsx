import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles, Users, User } from 'lucide-react';
import { useEvents } from '../../hooks/useEvents';
import { fadeUp } from '../../animations/variants';
import EditorialHandbookRules from '../../components/editorial/EditorialHandbookRules';
import EditorialCommittee from '../../components/editorial/EditorialCommittee';

export default function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { events, loading } = useEvents();

  const event = useMemo(
    () => events.find((ev) => ev.id === eventId) || events[0] || null,
    [events, eventId]
  );

  if (loading && !event) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-24 sm:pt-28">
        <div className="h-96 animate-pulse rounded-3xl bg-white/10" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-24 text-center sm:pt-28">
        <div className="dexus-glass mx-auto max-w-xl rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-300">
            This event is not available or events have not been initialized yet.
          </p>
          <Link to="/" className="dexus-btn-primary mt-6 inline-flex">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const accent = event.accentColor || '#22D3EE';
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

  return (
    <div className="dexus-container relative z-10 pb-20 pt-20 sm:pt-28 lg:pt-32">
      <Link
        to="/#events"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-white sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span>Back to All Events</span>
      </Link>

      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="dexus-glass mt-6 overflow-hidden rounded-2xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* 1. Event Artwork */}
          <div className="flex items-center justify-center border-b border-white/[0.08] bg-[#06070B] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-12">
            <img
              src={event.image}
              onError={(e) => {
                if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
              }}
              alt={event.name}
              className="max-h-56 w-full object-contain drop-shadow-[0_0_28px_rgba(4,210,253,0.35)] sm:max-h-72 lg:max-h-96"
            />
          </div>

          {/* 2-7. Title, Category, Description, Editorial Rules, Editorial Committee, Register Now */}
          <div className="min-w-0 space-y-8 p-5 sm:p-8 lg:col-span-7 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold sm:text-sm"
                  style={{
                    borderColor: `${accent}55`,
                    backgroundColor: `${accent}18`,
                    color: accent,
                  }}
                >
                  {event.teamBased || event.modeBadge?.startsWith('Team') ? (
                    <Users className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <User className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{event.participationType}</span>
                </span>
                {categoryLabel && (
                  <span className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-slate-300 sm:text-sm">
                    {categoryLabel}
                  </span>
                )}
              </div>

              <h1 className="mt-4 break-words font-display text-3xl font-black text-white sm:text-4xl lg:text-5xl">
                {event.name}
              </h1>

              {(event.shortDescription || event.description) && (
                <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base lg:text-lg">
                  {event.shortDescription || event.description}
                </p>
              )}
            </div>

            {rulesList.length > 0 && (
              <section className="space-y-4">
                <EditorialHandbookRules
                  rules={rulesList}
                  heading="EVENT RULES"
                  accentColor={accent}
                />

                {topicsList.length > 0 && (
                  <div className="border-l-2 border-cyan-400/50 pl-4 text-sm text-slate-200">
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-cyan-300">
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
            )}

            {committeeGroups.length > 0 && (
              <section>
                <EditorialCommittee
                  groups={committeeGroups}
                  eyebrow=""
                  heading="EVENT COMMITTEE"
                />
              </section>
            )}

            <div className="border-t border-white/10 pt-6">
              <button
                type="button"
                onClick={() => navigate(`/register?event=${event.id}`)}
                className="dexus-btn-primary w-full sm:w-auto sm:min-w-[240px]"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Register Now</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
