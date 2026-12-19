import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useEvents } from '../../hooks/useEvents';
import { fadeUp } from '../../animations/variants';
import EventDetailsContent from '../../components/EventDetails/EventDetailsContent';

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
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200/80 dark:bg-white/10" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-24 text-center sm:pt-28">
        <div className="dexus-glass mx-auto max-w-xl rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            This event is not available or events have not been initialized yet.
          </p>
          <Link to="/" className="dexus-btn-primary mt-6 inline-flex">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dexus-container relative z-10 pb-20 pt-20 sm:pt-28 lg:pt-32">
      <Link
        to="/#events"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-cyan-600/40 hover:text-slate-950 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:shadow-none dark:hover:border-cyan-400/40 dark:hover:text-white sm:text-sm"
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
          {/* Event Artwork */}
          <div className="flex items-center justify-center border-b border-slate-900/[0.08] bg-[#06070B] p-6 dark:border-white/[0.08] sm:p-8 lg:col-span-4 lg:border-b-0 lg:border-r lg:p-10">
            <img
              src={event.image}
              onError={(e) => {
                if (event.fallbackImage) e.currentTarget.src = event.fallbackImage;
              }}
              alt={event.name}
              className="max-h-56 w-full object-contain drop-shadow-[0_0_28px_rgba(4,210,253,0.35)] sm:max-h-72 lg:max-h-80"
            />
          </div>

          {/* Complete Structured Event Details + Register Action */}
          <div className="min-w-0 space-y-8 p-5 sm:p-8 lg:col-span-8 lg:p-10">
            <EventDetailsContent event={event} />

            <div className="border-t border-slate-900/[0.08] pt-6 dark:border-white/10">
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
