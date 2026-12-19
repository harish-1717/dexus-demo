import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const EASE = [0.16, 1, 0.3, 1];

/**
 * Editorial competition handbook presentation for Rules.
 * Renders a continuous typographic list with large subtle numerals as visual anchors
 * and delicate horizontal hairlines — never individual cards or boxes.
 */
export default function EditorialHandbookRules({
  rules = [],
  heading = 'EVENT RULES',
  subtitle = '',
  eyebrow = '',
  accentColor = '#22D3EE',
  compact = false,
  scrollReveal = true,
}) {
  const prefersReduced = useReducedMotion();
  const cleanRules = (Array.isArray(rules) ? rules : []).filter(Boolean);

  if (cleanRules.length === 0) return null;

  return (
    <div className="w-full">
      {(heading || eyebrow || subtitle) && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={!scrollReveal ? { opacity: 1, y: 0 } : undefined}
          whileInView={scrollReveal ? { opacity: 1, y: 0 } : undefined}
          viewport={scrollReveal ? { once: true, amount: 0.2 } : undefined}
          transition={{ duration: 0.4, ease: EASE }}
          className="border-b border-slate-900/[0.1] pb-3.5 dark:border-white/[0.12]"
        >
          {eyebrow && (
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300/90 sm:tracking-[0.2em]">
              {eyebrow}
            </p>
          )}
          {heading && (
            <h3
              className={`font-display font-black uppercase tracking-tight text-slate-900 dark:text-white ${
                eyebrow ? 'mt-1.5 ' : ''
              }${compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl lg:text-3xl'}`}
            >
              {heading}
            </h3>
          )}
          {subtitle && (
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              {subtitle}
            </p>
          )}
        </motion.div>
      )}

      <ol className="divide-y divide-slate-900/[0.08] border-b border-slate-900/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
        {cleanRules.map((rule, idx) => (
          <motion.li
            key={idx}
            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
            animate={!scrollReveal ? { opacity: 1, y: 0 } : undefined}
            whileInView={scrollReveal ? { opacity: 1, y: 0 } : undefined}
            viewport={scrollReveal ? { once: true, amount: 0.1 } : undefined}
            transition={{
              duration: 0.32,
              delay: Math.min(idx * 0.035, 0.25),
              ease: EASE,
            }}
            className={`flex items-baseline gap-4 sm:gap-6 ${
              compact ? 'py-3' : 'py-3.5 sm:py-4'
            }`}
          >
            <span
              className={`w-7 shrink-0 font-mono font-light tabular-nums opacity-85 sm:w-8 ${
                compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
              }`}
              style={{ color: accentColor }}
            >
              {String(idx + 1).padStart(2, '0')}
            </span>
            <p
              className={`min-w-0 flex-1 break-words leading-relaxed text-slate-700 dark:text-slate-200 ${
                compact ? 'text-sm' : 'text-sm sm:text-[15px]'
              }`}
            >
              {rule}
            </p>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
