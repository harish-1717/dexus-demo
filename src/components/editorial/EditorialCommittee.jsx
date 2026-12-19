import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const EASE = [0.16, 1, 0.3, 1];

/**
 * Editorial typographic credits layout for committee groups.
 * Never wraps individual members in cards or borders; uses role headings,
 * restrained accent labels, and delicate group hairlines.
 */
export default function EditorialCommittee({
  groups = [],
  eyebrow = 'Programme Credits',
  heading = 'EVENT COMMITTEE',
  subtitle = '',
  compact = false,
  scrollReveal = true,
}) {
  const prefersReduced = useReducedMotion();

  const cleanGroups = (Array.isArray(groups) ? groups : [])
    .map((group) => {
      if (!group) return null;
      if (Array.isArray(group.members)) {
        const members = group.members
          .filter(Boolean)
          .map((m) => (typeof m === 'string' ? { name: m, title: '' } : m))
          .filter((m) => m.name);
        return members.length > 0 ? { role: group.role || '', members } : null;
      }
      if (group.name) {
        return {
          role: group.role || '',
          members: [{ name: group.name, title: group.title || '' }],
        };
      }
      return null;
    })
    .filter(Boolean);

  if (cleanGroups.length === 0) return null;

  return (
    <div className={compact ? 'space-y-6' : 'space-y-10'}>
      {/* Editorial Credits Header */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
        animate={!scrollReveal ? { opacity: 1, y: 0 } : undefined}
        whileInView={scrollReveal ? { opacity: 1, y: 0 } : undefined}
        viewport={scrollReveal ? { once: true, amount: 0.2 } : undefined}
        transition={{ duration: 0.45, ease: EASE }}
        className="border-b border-slate-900/[0.1] pb-4 dark:border-white/[0.12]"
      >
        {eyebrow && (
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300/90 sm:tracking-[0.2em]">
            {eyebrow}
          </p>
        )}
        <h3
          className={`mt-1.5 font-display font-black uppercase tracking-tight text-slate-900 dark:text-white ${
            compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl lg:text-4xl'
          }`}
        >
          {heading}
        </h3>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
            {subtitle}
          </p>
        )}
      </motion.div>

      {/* Continuous Editorial Multi-Column Credits */}
      <div
        className={`grid grid-cols-1 ${
          compact
            ? 'gap-x-8 gap-y-7 sm:grid-cols-2'
            : 'gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {cleanGroups.map((group, gIdx) => {
          const isWideRepGroup =
            !compact &&
            group.members.length >= 6 &&
            group.role.toUpperCase().includes('REPRESENTATIVE');

          return (
            <motion.div
              key={group.role || gIdx}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={!scrollReveal ? { opacity: 1, y: 0 } : undefined}
              whileInView={scrollReveal ? { opacity: 1, y: 0 } : undefined}
              viewport={scrollReveal ? { once: true, amount: 0.15 } : undefined}
              transition={{ duration: 0.4, delay: Math.min(gIdx * 0.05, 0.25), ease: EASE }}
              className={`min-w-0 border-t border-slate-900/[0.09] pt-4 dark:border-white/[0.1] ${
                isWideRepGroup ? 'sm:col-span-2 lg:col-span-3' : ''
              }`}
            >
              {group.role && (
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                  {group.role}
                </p>
              )}

              <ul
                className={`mt-3 ${
                  isWideRepGroup
                    ? 'grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4'
                    : 'space-y-3'
                }`}
              >
                {group.members.map((member, mIdx) => (
                  <li key={`${member.name}-${mIdx}`} className="min-w-0">
                    <div
                      className={`break-words font-display font-semibold leading-snug text-slate-900 dark:text-white ${
                        compact ? 'text-sm sm:text-[15px]' : 'text-[15px] sm:text-base'
                      }`}
                    >
                      {member.name}
                    </div>
                    {member.title && (
                      <div className="mt-0.5 break-words font-mono text-[11px] uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                        {member.title}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
