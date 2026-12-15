import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { EASE_CINEMATIC } from '../../animations/variants';
import { useReducedMotion } from '../../hooks/useReducedMotion';

// Track headings that have already animated once this session so they never repeat
const revealedHeadings = new Set();

export default function RevealText({
  text,
  as: Tag = 'h2',
  className = '',
  delay = 0,
  immediate = false,
  ready = true,
}) {
  const prefersReduced = useReducedMotion();
  const alreadyRevealed = revealedHeadings.has(text);

  useEffect(() => {
    if (!immediate || ready) {
      revealedHeadings.add(text);
    }
  }, [immediate, ready, text]);

  if (prefersReduced || alreadyRevealed) {
    return <Tag className={className}>{text}</Tag>;
  }

  const MotionTag = motion.create ? motion.create(Tag) : motion[Tag] || motion.h2;

  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: 14 }}
      {...(immediate
        ? { animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 } }
        : {
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
          })}
      transition={{ duration: 0.7, delay, ease: EASE_CINEMATIC }}
      onAnimationComplete={() => revealedHeadings.add(text)}
    >
      {text}
    </MotionTag>
  );
}
