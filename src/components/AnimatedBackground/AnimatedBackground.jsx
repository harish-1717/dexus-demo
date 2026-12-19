import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';

export default function AnimatedBackground() {
  const prefersReduced = useReducedMotion();
  const { isDark } = useTheme();
  const canvasRef = useRef(null);
  const glowRef = useRef(null);
  const violetShiftRef = useRef(null);

  // Scroll-driven environmental lighting shift (direct opacity transform, zero re-renders)
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;
    let rafId = null;
    const updateScrollEnv = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const docH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const progress = Math.max(0, Math.min(1, window.scrollY / docH));
        if (violetShiftRef.current) {
          // Peaks cleanly across mid-page storytelling & lot identity chapters
          const intensity = Math.sin(progress * Math.PI) * 0.9;
          violetShiftRef.current.style.opacity = String(intensity.toFixed(3));
        }
        rafId = null;
      });
    };
    window.addEventListener('scroll', updateScrollEnv, { passive: true });
    updateScrollEnv();
    return () => {
      window.removeEventListener('scroll', updateScrollEnv);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  // Interactive mouse-follow glow (direct DOM transform, zero React re-renders)
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    let rafId = null;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;

    const handleMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          if (glowRef.current) {
            glowRef.current.style.transform = `translate3d(${targetX - 240}px, ${targetY - 240}px, 0)`;
          }
          rafId = null;
        });
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  // Lightweight floating data particles & neural constellation links
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const isMobile = width < 768;
    const particleCount = isMobile ? 22 : 48;

    const particles = Array.from({ length: particleCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.38,
      vy: (Math.random() - 0.5) * 0.38,
      radius: Math.random() * 1.8 + 0.9,
      color: isDark
        ? idx % 4 === 0
          ? '245, 158, 11'
          : idx % 3 === 0
            ? '148, 163, 184'
            : '34, 211, 238'
        : idx % 4 === 0
          ? '217, 119, 6'
          : idx % 3 === 0
            ? '71, 85, 105'
            : '8, 145, 178',
      alpha: isDark ? Math.random() * 0.35 + 0.12 : Math.random() * 0.25 + 0.09,
    }));

    let animId;
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();

        if (!isMobile) {
          for (let j = i + 1; j < particles.length; j += 1) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 15500) {
              const opacity = (1 - distSq / 15500) * 0.14;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = isDark ? `rgba(4, 210, 253, ${opacity})` : `rgba(8, 145, 178, ${opacity * 0.85})`;
              ctx.lineWidth = 0.7;
              ctx.stroke();
            }
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [prefersReduced, isDark]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F3F5F9] dark:bg-[#06070B]">
      {/* Subtle architectural top light wash */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(34, 211, 238, 0.11) 0%, rgba(12, 15, 23, 0.72) 55%, #06070B 100%)'
            : 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(8, 145, 178, 0.10) 0%, rgba(232, 237, 245, 0.72) 55%, #F3F5F9 100%)',
        }}
      />

      {/* Precision coordinate dot + line grid */}
      <div
        className="cyber-grid absolute inset-0 opacity-50 dark:opacity-60"
        style={{
          maskImage: 'radial-gradient(ellipse at 50% 28%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 28%, black 20%, transparent 78%)',
        }}
      />

      {/* Scroll-driven violet/indigo atmospheric transition layer */}
      <div
        ref={violetShiftRef}
        className="absolute inset-0 opacity-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 75% 55% at 65% 42%, rgba(129, 140, 248, 0.12) 0%, rgba(34, 211, 238, 0.05) 45%, transparent 78%)'
            : 'radial-gradient(ellipse 75% 55% at 65% 42%, rgba(99, 102, 241, 0.08) 0%, rgba(8, 145, 178, 0.04) 45%, transparent 78%)',
        }}
      />

      {/* Restrained ambient lighting */}
      <div className="animate-aurora-slow absolute -left-32 top-12 h-[420px] w-[420px] rounded-full bg-cyan-500/[0.07] blur-[130px] dark:bg-cyan-500/[0.06]" />
      <div className="animate-aurora-reverse absolute -right-28 top-1/3 h-[440px] w-[440px] rounded-full bg-indigo-500/[0.07] blur-[140px] dark:bg-indigo-500/[0.06]" />
      <div className="animate-aurora-slow absolute bottom-0 left-1/3 h-[340px] w-[340px] rounded-full bg-amber-500/[0.05] blur-[130px] dark:bg-amber-500/[0.04]" />

      {/* Interactive desktop cursor spotlight */}
      {!prefersReduced && (
        <div
          ref={glowRef}
          className="hidden h-[480px] w-[480px] rounded-full opacity-70 transition-opacity duration-300 md:block"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(34,211,238,0.08) 0%, rgba(129,140,248,0.03) 38%, transparent 70%)'
              : 'radial-gradient(circle, rgba(8,145,178,0.08) 0%, rgba(99,102,241,0.03) 38%, transparent 70%)',
            willChange: 'transform',
          }}
        />
      )}

      {/* Subtle constellation canvas */}
      {!prefersReduced && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-65" />
      )}
    </div>
  );
}
