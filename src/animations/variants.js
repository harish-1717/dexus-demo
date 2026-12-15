export const EASE_CINEMATIC = [0.16, 1, 0.3, 1];
export const SPRING_SNAPPY = { type: 'spring', stiffness: 360, damping: 28, mass: 0.7 };

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.9,
      delay,
      ease: EASE_CINEMATIC,
    },
  }),
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: (delay = 0) => ({
    opacity: 1,
    transition: { duration: 0.5, delay, ease: EASE_CINEMATIC },
  }),
};

export const scaleReveal = {
  hidden: { opacity: 0, scale: 0.93, y: 20 },
  visible: (delay = 0) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.55, delay, ease: EASE_CINEMATIC },
  }),
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.06,
    },
  },
};

export const cardItem = {
  hidden: { opacity: 0, y: 28, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: EASE_CINEMATIC },
  },
};

export const modalBackdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export const modalDialog = {
  hidden: { opacity: 0, scale: 0.94, y: 24 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.34, ease: EASE_CINEMATIC },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 12,
    transition: { duration: 0.2 },
  },
};

export const stepSlide = {
  enter: (direction) => ({
    x: direction > 0 ? 32 : -32,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.3, ease: EASE_CINEMATIC },
  },
  exit: (direction) => ({
    x: direction < 0 ? 32 : -32,
    opacity: 0,
    scale: 0.985,
    transition: { duration: 0.2, ease: EASE_CINEMATIC },
  }),
};
