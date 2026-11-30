import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';

interface Props {
  onComplete: () => void;
}

type Phase = 'black' | 'smoke' | 'reveal' | 'hold' | 'shatter' | 'exit';

const TIMELINE: { phase: Phase; at: number }[] = [
  { phase: 'smoke', at: 140 },
  { phase: 'reveal', at: 1750 },
  { phase: 'hold', at: 3500 },
  { phase: 'shatter', at: 5450 },
  { phase: 'exit', at: 6600 },
];

const FINISH_AT = 7300;

const LINES = ['KIMS', 'GEEKED', 'GAMING HUB'];

/** Deterministic scatter so the break-up looks organic but identical each replay. */
const scatterFor = (index: number) => {
  const angle = ((index * 137.508) % 360) * (Math.PI / 180);
  const distance = 70 + ((index * 53) % 130);
  return {
    dx: Math.cos(angle) * distance,
    dy: Math.sin(angle) * distance - 55,
    rot: ((index * 47) % 76) - 38,
    delay: (index % 9) * 45,
  };
};

/**
 * Cinematic cold open: black → volumetric smoke → metallic wordmark rises from
 * the haze → logo fractures into drifting smoke particles → homepage.
 * Canvas work is DPR-capped and rAF-driven; timeline is pure state so the
 * sequence stays cheap on mobile.
 */
export const IntroCinematic: React.FC<Props> = ({ onComplete }) => {
  const [phase, setPhase] = useState<Phase>('black');
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const smokeRef = useRef<HTMLCanvasElement | null>(null);
  const shatterRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }, [onComplete]);

  /* Timeline + progress */
  useEffect(() => {
    const started = performance.now();
    const timers = TIMELINE.map(({ phase: nextPhase, at }) =>
      window.setTimeout(() => setPhase(nextPhase), at)
    );
    timers.push(window.setTimeout(finish, FINISH_AT));

    const tick = window.setInterval(() => {
      setProgress(Math.min(100, ((performance.now() - started) / FINISH_AT) * 100));
    }, 90);

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(tick);
    };
  }, [finish]);

  /* Lock page scroll while the intro plays */
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  /* Skip with Escape / Enter */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  /* Volumetric smoke */
  useEffect(() => {
    const canvas = smokeRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let raf = 0;

    interface Puff {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      alpha: number;
      tint: string;
      phase: number;
    }

    let puffs: Puff[] = [];

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = reduced ? 10 : width < 640 ? 16 : 30;
      puffs = Array.from({ length: count }, () => ({
        x: width * (0.1 + Math.random() * 0.8),
        y: height * (0.35 + Math.random() * 0.6),
        r: 90 + Math.random() * 260,
        vx: (Math.random() - 0.5) * 0.32,
        vy: -(0.08 + Math.random() * 0.26),
        alpha: 0.03 + Math.random() * 0.07,
        tint:
          Math.random() > 0.6
            ? '34,211,238'
            : Math.random() > 0.45
            ? '168,85,247'
            : Math.random() > 0.7
            ? '236,72,153'
            : '226,232,240',
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const paint = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';

      for (const p of puffs) {
        p.phase += 0.006;
        p.x += p.vx + Math.sin(p.phase) * 0.16;
        p.y += p.vy;
        if (p.y + p.r < 0) {
          p.y = height + p.r;
          p.x = width * (0.1 + Math.random() * 0.8);
        }
        if (p.x < -p.r) p.x = width + p.r;
        if (p.x > width + p.r) p.x = -p.r;

        const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        gradient.addColorStop(0, `rgba(${p.tint},${p.alpha})`);
        gradient.addColorStop(0.55, `rgba(${p.tint},${p.alpha * 0.45})`);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = () => {
      paint();
      raf = requestAnimationFrame(loop);
    };

    build();
    if (reduced) paint();
    else raf = requestAnimationFrame(loop);

    const onResize = () => {
      build();
      if (reduced) paint();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  /* Logo shatter particle burst */
  useEffect(() => {
    if (phase !== 'shatter') return;
    const canvas = shatterRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const letters = Array.from(stage.querySelectorAll<HTMLElement>('.intro-letter'));
    const stageRect = stage.getBoundingClientRect();

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      max: number;
      tint: string;
    }

    const sparks: Spark[] = [];
    const palette = ['#67e8f9', '#a855f7', '#f472b6', '#e2e8f0'];

    letters.forEach((letter) => {
      const box = letter.getBoundingClientRect();
      const cx = box.left - stageRect.left + box.width / 2;
      const cy = box.top - stageRect.top + box.height / 2;
      const per = 5;
      for (let i = 0; i < per; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 180;
        sparks.push({
          x: cx + (Math.random() - 0.5) * box.width,
          y: cy + (Math.random() - 0.5) * box.height,
          vx: Math.cos(angle) * speed * 0.4,
          vy: Math.sin(angle) * speed * 0.4 - 40,
          r: 0.7 + Math.random() * 2.4,
          life: 0,
          max: 900 + Math.random() * 900,
          tint: palette[Math.floor(Math.random() * palette.length)],
        });
      }
    });

    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.globalCompositeOperation = 'screen';

      let alive = 0;
      for (const spark of sparks) {
        spark.life += dt;
        if (spark.life > spark.max) continue;
        alive += 1;
        const t = spark.life / spark.max;
        spark.x += spark.vx * (dt / 16);
        spark.y += spark.vy * (dt / 16);
        spark.vy -= 0.035 * (dt / 16);
        spark.vx *= 0.992;

        const alpha = (1 - t) * 0.8;
        const glow = ctx.createRadialGradient(spark.x, spark.y, 0, spark.x, spark.y, spark.r * 7);
        glow.addColorStop(0, spark.tint);
        glow.addColorStop(1, 'transparent');
        ctx.globalAlpha = alpha * 0.5;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.r * 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = spark.tint;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (alive > 0) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  /* Optional synthesised sound bed */
  const toggleSound = () => {
    if (soundOn) {
      audioRef.current?.gain.gain.exponentialRampToValueAtTime(
        0.0001,
        (audioRef.current?.ctx.currentTime ?? 0) + 0.4
      );
      setSoundOn(false);
      return;
    }

    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 46;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.5;
      sub.connect(subGain).connect(master);

      const pad = ctx.createOscillator();
      pad.type = 'sawtooth';
      pad.frequency.value = 92;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime + 3.4);
      const padGain = ctx.createGain();
      padGain.gain.value = 0.14;
      pad.connect(filter).connect(padGain).connect(master);

      sub.start();
      pad.start();
      master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 1.2);

      audioRef.current = { ctx, gain: master };
      setSoundOn(true);

      window.setTimeout(() => {
        try {
          master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
        } catch {
          /* already closed */
        }
      }, 5200);
    } catch {
      setSoundOn(false);
    }
  };

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.ctx.close();
        } catch {
          /* noop */
        }
      }
    };
  }, []);

  const shattered = phase === 'shatter' || phase === 'exit';
  const visible = phase !== 'black' && phase !== 'exit';
  const titleStyle = useMemo(
    () => ({
      opacity: visible ? 1 : 0,
      filter: visible ? 'blur(0px)' : 'blur(26px)',
      transform: visible ? 'scale(1)' : 'scale(0.94)',
      transition:
        'opacity 1.4s ease, filter 2s cubic-bezier(0.16,1,0.3,1), transform 2.6s cubic-bezier(0.16,1,0.3,1)',
    }),
    [visible]
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-black"
      role="dialog"
      aria-label="KIMS GEEKED GAMING HUB intro sequence"
      style={{
        opacity: phase === 'exit' ? 0 : 1,
        transition: 'opacity 0.7s ease',
      }}
    >
      {/* Base volumetric smoke */}
      <div
        className="absolute inset-0"
        style={{
          opacity: phase === 'black' ? 0 : 1,
          transition: 'opacity 2.2s ease',
        }}
      >
        <canvas ref={smokeRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        <div className="intro-smoke-veil absolute left-[10%] top-[20%] h-[34rem] w-[34rem]" />
        <div className="intro-smoke-veil absolute bottom-[6%] right-[4%] h-[30rem] w-[30rem] [animation-delay:-6s]" />
        <div className="intro-smoke-veil absolute bottom-[14%] left-[36%] h-[26rem] w-[26rem] [animation-delay:-11s]" />
      </div>

      {/* Light rig */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute left-1/2 top-[62%] h-[20rem] w-[48rem] -translate-x-1/2 rounded-full bg-purple-600/12 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.85)_85%)]" />
      </div>

      {/* Top HUD */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.26em] text-cyan-300/80 sm:text-[10px]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <span>{phase === 'shatter' || phase === 'exit' ? 'Entering hub' : 'Initialising experience'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSound}
            aria-pressed={soundOn}
            className="btn-glass flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] sm:text-[10px]"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundOn ? 'Sound on' : 'Sound off'}</span>
          </button>
          <button
            onClick={finish}
            className="btn-glass flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] sm:text-[10px]"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Skip intro</span>
          </button>
        </div>
      </div>

      {/* Wordmark */}
      <div className="pointer-events-none relative z-10 flex w-full flex-col items-center px-5">
        <div
          ref={stageRef}
          className={`intro-stage relative px-3 text-center ${shattered ? 'is-shattered' : ''}`}
          style={titleStyle}
        >
          <div
            className="mb-5 flex items-center justify-center gap-3 font-mono text-[8px] uppercase tracking-[0.4em] text-cyan-300/70 sm:text-[10px]"
            style={{
              opacity: phase === 'reveal' || phase === 'hold' || shattered ? 1 : 0,
              transition: 'opacity 1.2s ease 0.4s',
            }}
          >
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-400/70" />
            Nairobi · Kenya 🇰🇪
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-cyan-400/70" />
          </div>

          <h1 className="intro-logo font-display font-black leading-[0.88] tracking-tight">
            {LINES.map((line, lineIndex) => (
              <span
                key={line}
                className={`intro-logo-line block ${
                  lineIndex === 2
                    ? 'mt-2 text-[6vw] tracking-[0.18em] sm:text-4xl lg:text-5xl'
                    : 'text-[15vw] sm:text-7xl lg:text-[6.4rem]'
                }`}
              >
                {Array.from(line).map((char, charIndex) => {
                  const scatter = scatterFor(lineIndex * 11 + charIndex);
                  return (
                    <span
                      key={`${char}-${charIndex}`}
                      className={char === ' ' ? 'intro-space inline-block w-[0.35em]' : 'intro-letter'}
                      style={
                        char === ' '
                          ? undefined
                          : ({
                              '--dx': `${scatter.dx.toFixed(0)}px`,
                              '--dy': `${scatter.dy.toFixed(0)}px`,
                              '--rot': `${scatter.rot}deg`,
                              '--delay': `${scatter.delay}ms`,
                            } as React.CSSProperties)
                      }
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>

          {/* Mirror reflection */}
          <div className="intro-reflection intro-logo pointer-events-none absolute inset-x-0 top-full select-none" aria-hidden="true">
            {LINES.map((line, lineIndex) => (
              <span
                key={`ref-${line}`}
                className={`block ${
                  lineIndex === 2
                    ? 'mt-2 text-[6vw] tracking-[0.18em] sm:text-4xl lg:text-5xl'
                    : 'text-[15vw] sm:text-7xl lg:text-[6.4rem]'
                }`}
              >
                {line}
              </span>
            ))}
          </div>
        </div>

        <p
          className="mt-10 font-mono text-[9px] uppercase tracking-[0.46em] text-neutral-400 sm:text-[11px]"
          style={{
            opacity: phase === 'hold' || phase === 'shatter' ? 1 : 0,
            transition: 'opacity 1.4s ease',
          }}
        >
          Where ideas become games
        </p>
      </div>

      {/* Shatter particles */}
      <canvas ref={shatterRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full" />

      {/* Progress */}
      <div className="absolute inset-x-0 bottom-0 z-30 px-5 pb-6 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center gap-4 font-mono text-[9px] uppercase tracking-[0.26em] text-neutral-500">
          <span className="shrink-0">{phase === 'exit' ? 'Entering hub' : 'Loading assets'}</span>
          <span className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-white/10">
            <span
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 shadow-[0_0_12px_rgba(34,211,238,0.7)]"
              style={{ width: `${progress}%`, transition: 'width 0.2s linear' }}
            />
          </span>
          <span className="tabular w-8 text-right text-cyan-300/80">{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
};
