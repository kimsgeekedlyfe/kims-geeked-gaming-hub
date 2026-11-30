import React, { useEffect, useRef } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Flame,
  Gamepad2,
  Lightbulb,
  MapPin,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { ParticleField } from './ParticleField';
import { TiltCard } from './TiltCard';
import heroImage from '../assets/images/kims_hero_banner_1786527029690.jpg';
import cyberpunkCover from '../assets/images/nairobi_cyberpunk_cover_1786527041437.jpg';

interface HeroProps {
  onExploreGames: () => void;
  onShareIdea: () => void;
  onExploreVehicles: () => void;
  onPlayFeatured: () => void;
  gameCount: number;
}

const TICKER = [
  'NAIROBI CYBERPUNK 2088',
  'GEEKED RACER: NEON VELOCITY',
  'RIFT VALLEY LEGENDS',
  'SHADOWS OF SAVANNA',
  'HYPERCAR SHOWROOM',
  '100% INDEPENDENT',
];

const STATS = [
  { value: '04+', label: 'Studio projects', icon: Gamepad2, tone: 'text-cyan-300' },
  { value: '14', label: 'Library titles', icon: Trophy, tone: 'text-purple-300' },
  { value: '4.9', label: 'Avg. rating', icon: Star, tone: 'text-amber-300' },
  { value: 'KE 🇰🇪', label: 'Built in Nairobi', icon: MapPin, tone: 'text-pink-300' },
];

export const HeroSection: React.FC<HeroProps> = ({
  onExploreGames,
  onShareIdea,
  onExploreVehicles,
  onPlayFeatured,
  gameCount,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const fogRef = useRef<HTMLDivElement | null>(null);
  const lightingRef = useRef<HTMLDivElement | null>(null);

  /* Scroll parallax — direct style writes, throttled with rAF */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (mediaRef.current) {
          mediaRef.current.style.transform = `translate3d(0, ${Math.min(y * 0.22, 180)}px, 0) scale(1.08)`;
        }
        if (fogRef.current) {
          fogRef.current.style.transform = `translate3d(0, ${Math.min(y * 0.12, 90)}px, 0)`;
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  /* Mouse-driven ambient light */
  const handlePointer = (event: React.MouseEvent<HTMLElement>) => {
    if (!sectionRef.current || !lightingRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const mx = (event.clientX - rect.left) / rect.width - 0.5;
    const my = (event.clientY - rect.top) / rect.height - 0.5;
    lightingRef.current.style.transform = `translate3d(${mx * 44}px, ${my * 34}px, 0)`;
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      onMouseMove={handlePointer}
      className="relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden px-4 pb-14 pt-28 sm:px-6 lg:px-8 lg:pt-32"
    >
      {/* ── Cinematic background image ── */}
      <div ref={mediaRef} className="absolute inset-0 -z-20 will-change-transform">
        <img
          src={heroImage}
          alt="KIMS GEEKED cinematic gaming backdrop"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full scale-110 object-cover object-center"
        />
      </div>

      {/* ── Colour grade / lighting ── */}
      <div ref={lightingRef} className="absolute inset-0 -z-10 transition-transform duration-300 ease-out">
        <div className="absolute -left-20 top-10 h-[30rem] w-[30rem] rounded-full bg-cyan-500/20 blur-[130px]" />
        <div className="absolute -right-24 top-1/3 h-[34rem] w-[34rem] rounded-full bg-purple-600/25 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[22rem] w-[30rem] rounded-full bg-pink-500/15 blur-[120px]" />
      </div>

      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#04060a]/80 via-[#04060a]/55 to-[#04060a]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#04060a] via-[#04060a]/55 to-transparent" />
      <div className="vignette pointer-events-none absolute inset-0 -z-10" />
      <div className="scanlines pointer-events-none absolute inset-0 -z-10 opacity-40" />
      <div className="grid-floor pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64 opacity-40" />

      {/* ── Fog + particles ── */}
      <div ref={fogRef} className="pointer-events-none absolute inset-0 -z-10">
        <div className="fog-layer absolute -left-10 top-1/4 h-[28rem] w-[28rem]" />
        <div className="fog-layer violet absolute right-0 top-10 h-[26rem] w-[26rem]" />
        <div className="fog-layer pink absolute bottom-0 left-1/2 h-[24rem] w-[24rem]" />
      </div>
      <ParticleField className="-z-10 opacity-80" density={0.00009} hue="mixed" maxParticles={110} />

      {/* ── Content ── */}
      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-950/30 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-200 backdrop-blur-md">
            <Flame className="h-3.5 w-3.5 text-orange-400" />
            <span>Independent studio</span>
            <span className="h-1 w-1 rounded-full bg-cyan-400/60" />
            <span>Nairobi, Kenya 🇰🇪</span>
          </div>

          <h1 className="mt-6 font-display text-[13vw] font-black leading-[0.88] tracking-tight sm:text-6xl lg:text-7xl xl:text-[5.4rem]">
            <span className="text-gloss block">KIMS GEEKED</span>
            <span className="text-gradient-neon block drop-shadow-[0_0_38px_rgba(168,85,247,0.45)]">GAMING HUB</span>
          </h1>

          <p className="mt-5 max-w-xl font-mono text-[11px] uppercase tracking-[0.34em] text-cyan-200/80 sm:text-xs">
            Where ideas become games
          </p>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            A AAA-grade indie launcher for original worlds built by{' '}
            <strong className="font-semibold text-white">Simon Kimutai Ronoh Yegon</strong>. Play browser
            demos, browse the download library, explore the hypercar showroom and pitch ideas that shape the
            next release.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              onClick={onExploreGames}
              className="btn-gloss group inline-flex items-center justify-center gap-3 px-7 py-4 font-mono text-xs font-bold uppercase tracking-[0.18em]"
            >
              <Gamepad2 className="relative h-4 w-4" />
              Enter the hub
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={onShareIdea}
              className="btn-glass inline-flex items-center justify-center gap-3 px-7 py-4 font-mono text-xs font-bold uppercase tracking-[0.18em]"
            >
              <Lightbulb className="h-4 w-4 text-amber-300" />
              Share an idea
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
            <span className="flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-cyan-400" /> PC
            </span>
            <span className="flex items-center gap-1.5">
              <Gamepad2 className="h-3.5 w-3.5 text-purple-400" /> Console
            </span>
            <span className="flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-pink-400" /> Mobile
            </span>
            <button
              onClick={onExploreVehicles}
              className="flex items-center gap-1.5 text-cyan-300 transition hover:text-cyan-200"
            >
              <Zap className="h-3.5 w-3.5" /> Vehicle showroom
            </button>
          </div>
        </div>

        {/* ── Featured launcher card ── */}
        <div className="lg:col-span-5">
          <TiltCard className="float-slow" maxTilt={6} hoverScale={1}>
          <div className="glass-card sheen neon-edge relative overflow-hidden rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="eyebrow text-cyan-300">Featured project</span>
              <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Alpha live
              </span>
            </div>

            <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10">
              <img
                src={cyberpunkCover}
                alt="Nairobi Cyberpunk 2088 cover art"
                className="h-40 w-full object-cover sm:h-44"
                loading="eager"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-transparent to-transparent" />
              <div className="sweep-light absolute inset-0" />
              <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                <div>
                  <div className="font-display text-lg font-bold text-white">Nairobi Cyberpunk 2088</div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/80">
                    Action RPG · Browser demo
                  </div>
                </div>
                <span className="flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 font-mono text-[10px] text-amber-300 backdrop-blur">
                  <Star className="h-3 w-3 fill-current" /> 4.9
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400">
                <span>Build progress</span>
                <span className="tabular text-cyan-300">65%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[65%] rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 shadow-[0_0_12px_rgba(34,211,238,0.6)]" />
              </div>
            </div>

            <button
              onClick={onPlayFeatured}
              className="btn-glass mt-5 flex w-full items-center justify-center gap-2 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-100"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Launch featured build
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
              <Sparkles className="h-3 w-3 text-purple-400" />
              {gameCount} live projects in the hub
            </p>
          </div>
          </TiltCard>
        </div>
      </div>

      {/* ── Stats + ticker ── */}
      <div className="relative mx-auto mt-12 w-full max-w-7xl">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATS.map(({ value, label, icon: Icon, tone }) => (
            <div
              key={label}
              className="glass glass-hover flex items-center gap-3 rounded-2xl px-4 py-3.5"
            >
              <Icon className={`h-5 w-5 shrink-0 ${tone}`} />
              <div className="min-w-0">
                <div className="tabular font-display text-lg font-bold leading-none text-white">{value}</div>
                <div className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                  {label}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="marquee mt-5 border-y border-white/8 py-3">
          <div className="marquee-track gap-10">
            {[...TICKER, ...TICKER].map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="flex shrink-0 items-center gap-4 font-mono text-[10px] uppercase tracking-[0.32em] text-neutral-500"
              >
                <span className="h-1 w-1 rounded-full bg-cyan-400/70" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-neutral-500 lg:flex">
        <span className="font-mono text-[9px] uppercase tracking-[0.3em]">Scroll</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </div>
    </section>
  );
};
