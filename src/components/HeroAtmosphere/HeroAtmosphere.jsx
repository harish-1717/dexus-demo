import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Pure dark volumetric cinema-title backdrop for the Hero stage:
 * - Layered obsidian midnight horizon & subtle coordinate grid
 * - Moving diagonal atmospheric light beams reacting gently to pointer & scroll
 * - Fine filmic atmospheric texture without any spinning 3D globe or wireframe ball
 */
export default function HeroAtmosphere({ scrollProgressRef }) {
  const prefersReduced = useReducedMotion();
  const beamLeftRef = useRef(null);
  const beamRightRef = useRef(null);
  const coreGlowRef = useRef(null);

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let animId = null;

    const onMove = (e) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const tick = () => {
      animId = requestAnimationFrame(tick);
      if (document.visibilityState === 'hidden') return;

      const s =
        typeof scrollProgressRef?.current === 'number'
          ? scrollProgressRef.current
          : Math.min(1, window.scrollY / Math.max(window.innerHeight, 600));

      smoothX += (pointerX - smoothX) * 0.04;
      smoothY += (pointerY - smoothY) * 0.04;

      if (beamLeftRef.current) {
        beamLeftRef.current.style.transform = `translate3d(${smoothX * 26 - s * 40}px, ${smoothY * 14 - s * 30}px, 0) rotate(${-18 + smoothX * 2}deg)`;
      }
      if (beamRightRef.current) {
        beamRightRef.current.style.transform = `translate3d(${-smoothX * 24 + s * 45}px, ${smoothY * 18 - s * 20}px, 0) rotate(${22 - smoothX * 2}deg)`;
      }
      if (coreGlowRef.current) {
        coreGlowRef.current.style.transform = `translate3d(${smoothX * 18}px, ${smoothY * 12 - s * 50}px, 0) scale(${1 + s * 0.18})`;
      }
    };

    animId = requestAnimationFrame(tick);
    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [prefersReduced, scrollProgressRef]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#030407]" aria-hidden="true">
      {/* Base midnight gradient depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 50% 34%, rgba(12, 24, 52, 0.72) 0%, rgba(5, 8, 18, 0.92) 55%, #030407 100%)',
        }}
      />

      {/* Fine precision coordinate mesh */}
      <div
        className="cyber-grid absolute inset-0 opacity-45"
        style={{
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black 15%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black 15%, transparent 80%)',
        }}
      />

      {/* Sweeping Volumetric Diagonal Light Beams */}
      <div
        ref={beamLeftRef}
        className="absolute -left-24 -top-40 h-[140%] w-[340px] opacity-30 blur-[85px] sm:w-[460px]"
        style={{
          background:
            'linear-gradient(180deg, rgba(34,211,238,0.28) 0%, rgba(56,189,248,0.08) 55%, transparent 100%)',
          transform: 'rotate(-18deg)',
        }}
      />
      <div
        ref={beamRightRef}
        className="absolute -right-24 -top-40 h-[140%] w-[340px] opacity-25 blur-[95px] sm:w-[480px]"
        style={{
          background:
            'linear-gradient(180deg, rgba(129,140,248,0.28) 0%, rgba(139,92,246,0.08) 55%, transparent 100%)',
          transform: 'rotate(22deg)',
        }}
      />

      {/* Central Cinema Backlight Halo */}
      <div
        ref={coreGlowRef}
        className="absolute left-1/2 top-[38%] h-[420px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.16) 0%, rgba(99,102,241,0.1) 45%, transparent 75%)',
        }}
      />

      {/* Crisp Horizon Rim Line */}
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background: 'linear-gradient(to top, #040713 0%, rgba(4,7,19,0.5) 45%, transparent 100%)',
        }}
      />
    </div>
  );
}
