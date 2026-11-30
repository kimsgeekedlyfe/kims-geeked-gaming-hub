import React, { useEffect, useRef } from 'react';

interface Props {
  className?: string;
  /** Particles per CSS pixel of area. Lower = sparser. */
  density?: number;
  hue?: 'cyan' | 'violet' | 'mixed';
  speed?: number;
  /** Cap the particle count so low-end phones stay smooth. */
  maxParticles?: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  phase: number;
}

const PALETTES: Record<string, string[]> = {
  cyan: ['#22d3ee', '#67e8f9', '#a5f3fc'],
  violet: ['#a855f7', '#c084fc', '#f472b6'],
  mixed: ['#22d3ee', '#a855f7', '#f472b6', '#e2e8f0'],
};

export const ParticleField: React.FC<Props> = ({
  className = '',
  density = 0.00008,
  hue = 'mixed',
  speed = 1,
  maxParticles = 120,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const palette = PALETTES[hue] ?? PALETTES.mixed;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let visible = true;

    const spawn = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.9 + 0.5,
      vx: (Math.random() - 0.5) * 0.16 * speed,
      vy: -(Math.random() * 0.22 + 0.04) * speed,
      alpha: Math.random() * 0.55 + 0.12,
      color: palette[Math.floor(Math.random() * palette.length)],
      phase: Math.random() * Math.PI * 2,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(maxParticles, Math.max(24, Math.floor(width * height * density)));
      particles = Array.from({ length: count }, spawn);
    };

    const paint = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.012;

        if (p.y < -12) {
          p.y = height + 8;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 8;
        if (p.x > width + 12) p.x = -8;

        const twinkle = 0.65 + Math.sin(p.phase) * 0.35;
        const alpha = p.alpha * twinkle;

        // Soft halo
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 7);
        glow.addColorStop(0, `${p.color}${Math.round(alpha * 0.55 * 255).toString(16).padStart(2, '0')}`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 7, 0, Math.PI * 2);
        ctx.fill();

        // Core
        ctx.globalAlpha = Math.min(1, alpha + 0.18);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    const loop = () => {
      if (visible) paint();
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (reduced) {
      paint();
    } else {
      raf = requestAnimationFrame(loop);
    }

    const onResize = () => {
      resize();
      if (reduced) paint();
    };

    const onVisibility = () => {
      visible = document.visibilityState === 'visible';
    };

    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [density, hue, speed, maxParticles]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
};
