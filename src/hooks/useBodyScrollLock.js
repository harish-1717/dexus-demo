import { useEffect } from 'react';

let activeLockCount = 0;
let savedScrollY = 0;
let savedPathname = '';
let previousStyles = null;
let lastTouchY = 0;

function getScrollRegion(target) {
  if (!target || typeof target.closest !== 'function') return null;
  return target.closest('[data-modal-scroll-region="true"]');
}

function handleTouchStart(event) {
  if (event.touches && event.touches.length > 0) {
    lastTouchY = event.touches[0].clientY;
  }
}

function handleWheel(event) {
  const region = getScrollRegion(event.target);
  if (!region) {
    event.preventDefault();
    return;
  }

  // Prevent scroll chaining to background when at modal top/bottom bounds
  const { scrollTop, scrollHeight, clientHeight } = region;
  const canScroll = scrollHeight > clientHeight;
  if (!canScroll) {
    event.preventDefault();
    return;
  }
  if (event.deltaY < 0 && scrollTop <= 0) {
    event.preventDefault();
  } else if (event.deltaY > 0 && scrollTop + clientHeight >= scrollHeight - 1) {
    event.preventDefault();
  }
}

function handleTouchMove(event) {
  const region = getScrollRegion(event.target);
  if (!region) {
    event.preventDefault();
    return;
  }

  const { scrollTop, scrollHeight, clientHeight } = region;
  if (scrollHeight <= clientHeight) {
    event.preventDefault();
    return;
  }

  const currentY = event.touches?.[0]?.clientY ?? lastTouchY;
  const deltaY = lastTouchY - currentY;
  lastTouchY = currentY;

  if (deltaY < 0 && scrollTop <= 0) {
    event.preventDefault();
  } else if (deltaY > 0 && scrollTop + clientHeight >= scrollHeight - 1) {
    event.preventDefault();
  }
}

function getCurrentScrollY() {
  if (typeof window === 'undefined') return 0;
  if (window.__dexusLenis && typeof window.__dexusLenis.scroll === 'number') {
    return window.__dexusLenis.scroll;
  }
  return window.scrollY || window.pageYOffset || document.documentElement?.scrollTop || 0;
}

function lockBackgroundScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  activeLockCount += 1;
  if (activeLockCount > 1) return;

  savedScrollY = getCurrentScrollY();
  savedPathname = window.location.pathname;
  const html = document.documentElement;
  const body = document.body;

  previousStyles = {
    htmlOverflow: html.style.overflow,
    htmlOverscrollBehavior: html.style.overscrollBehavior,
    htmlScrollBehavior: html.style.scrollBehavior,
    bodyOverflow: body.style.overflow,
    bodyOverscrollBehavior: body.style.overscrollBehavior,
  };

  if (window.__dexusLenis && typeof window.__dexusLenis.stop === 'function') {
    window.__dexusLenis.stop();
  }

  // Lock background overflow without `position: fixed` so Lenis / ScrollTrigger / scrollY never reset to 0
  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  body.style.overflow = 'hidden';
  body.style.overscrollBehavior = 'none';

  document.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
  document.addEventListener('wheel', handleWheel, { passive: false, capture: true });
  document.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
}

function unlockBackgroundScroll() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (activeLockCount <= 0) return;
  activeLockCount -= 1;
  if (activeLockCount > 0) return;

  document.removeEventListener('touchstart', handleTouchStart, { capture: true });
  document.removeEventListener('wheel', handleWheel, { capture: true });
  document.removeEventListener('touchmove', handleTouchMove, { capture: true });

  const html = document.documentElement;
  const body = document.body;
  const lockPathname = savedPathname;
  const sameRoute = window.location.pathname === lockPathname;
  const restoreY = sameRoute ? savedScrollY : 0;
  const prevHtmlScrollBehavior = previousStyles?.htmlScrollBehavior ?? '';

  html.style.scrollBehavior = 'auto';
  if (previousStyles) {
    html.style.overflow = previousStyles.htmlOverflow;
    html.style.overscrollBehavior = previousStyles.htmlOverscrollBehavior;
    body.style.overflow = previousStyles.bodyOverflow;
    body.style.overscrollBehavior = previousStyles.bodyOverscrollBehavior;
  } else {
    html.style.overflow = '';
    html.style.overscrollBehavior = '';
    body.style.overflow = '';
    body.style.overscrollBehavior = '';
  }

  window.scrollTo(0, restoreY);

  if (window.__dexusLenis) {
    if (typeof window.__dexusLenis.scrollTo === 'function') {
      window.__dexusLenis.scrollTo(restoreY, { immediate: true, force: true });
    }
    if (typeof window.__dexusLenis.start === 'function') {
      window.__dexusLenis.start();
    }
  }

  requestAnimationFrame(() => {
    const finalY = window.location.pathname === lockPathname ? restoreY : 0;
    window.scrollTo(0, finalY);
    if (window.__dexusLenis && typeof window.__dexusLenis.scrollTo === 'function') {
      window.__dexusLenis.scrollTo(finalY, { immediate: true, force: true });
    }
    html.style.scrollBehavior = prevHtmlScrollBehavior;
    previousStyles = null;
  });
}

/**
 * Locks background window and Lenis scrolling while a modal is open,
 * preserving and restoring the exact scroll position without jumping to top/bottom.
 */
export function useBodyScrollLock(isLocked) {
  useEffect(() => {
    if (!isLocked) return undefined;
    lockBackgroundScroll();
    return () => {
      unlockBackgroundScroll();
    };
  }, [isLocked]);
}
