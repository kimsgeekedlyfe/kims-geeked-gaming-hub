import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Car, Gauge, MousePointer2, Settings2, Sparkles, Zap } from 'lucide-react';
import { Reveal } from './Reveal';

interface Vehicle {
  id: string;
  name: string;
  className: string;
  image: string;
  accent: string;
  glow: string;
  topSpeed: number;
  topSpeedLabel: string;
  power: string;
  zeroToHundred: string;
  drivetrain: string;
  tagline: string;
  bars: { label: string; value: number }[];
}

const VEHICLES: Vehicle[] = [
  {
    id: 'vanta',
    name: 'Geeked Vanta GT',
    className: 'Hypercar',
    image: '/images/vehicles/hypercar.jpg',
    accent: '#22d3ee',
    glow: 'rgba(34,211,238,0.55)',
    topSpeed: 412,
    topSpeedLabel: '412 km/h',
    power: '1,180 hp',
    zeroToHundred: '2.1 s',
    drivetrain: 'AWD',
    tagline: 'Carbon monocoque, active aero and a quad-motor torque vectoring core.',
    bars: [
      { label: 'Top speed', value: 100 },
      { label: 'Acceleration', value: 96 },
      { label: 'Handling', value: 88 },
      { label: 'Braking', value: 91 },
    ],
  },
  {
    id: 'street',
    name: 'Neon Ripper RS',
    className: 'Street racer',
    image: '/images/vehicles/street-racer.jpg',
    accent: '#fb923c',
    glow: 'rgba(251,146,60,0.5)',
    topSpeed: 348,
    topSpeedLabel: '348 km/h',
    power: '940 hp',
    zeroToHundred: '2.6 s',
    drivetrain: 'RWD',
    tagline: 'Widebody street build tuned for wet asphalt and midnight light trails.',
    bars: [
      { label: 'Top speed', value: 84 },
      { label: 'Acceleration', value: 90 },
      { label: 'Handling', value: 94 },
      { label: 'Braking', value: 82 },
    ],
  },
  {
    id: 'rally',
    name: 'Dust Circuit X1',
    className: 'Rally buggy',
    image: '/images/vehicles/rally-buggy.jpg',
    accent: '#a855f7',
    glow: 'rgba(168,85,247,0.55)',
    topSpeed: 286,
    topSpeedLabel: '286 km/h',
    power: '760 hp',
    zeroToHundred: '3.0 s',
    drivetrain: '4WD',
    tagline: 'Long-travel suspension and a sealed drivetrain built for dust arenas.',
    bars: [
      { label: 'Top speed', value: 68 },
      { label: 'Acceleration', value: 79 },
      { label: 'Handling', value: 86 },
      { label: 'Braking', value: 74 },
    ],
  },
];

interface Props {
  onExploreGames: () => void;
}

export const VehicleShowcase: React.FC<Props> = ({ onExploreGames }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const active = VEHICLES[activeIndex];

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % VEHICLES.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [paused, activeIndex]);

  const handleGlare = (event: React.MouseEvent<HTMLDivElement>) => {
    const node = stageRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--gx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
    node.style.setProperty('--gy', `${((event.clientY - rect.top) / rect.height) * 100}%`);
  };

  return (
    <section
      id="vehicles"
      className="relative overflow-hidden border-y border-white/8 px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute -right-16 bottom-0 h-96 w-96 rounded-full bg-purple-600/12 blur-[130px]" />
        <div className="grid-floor absolute inset-x-0 bottom-0 h-56 opacity-25" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2 text-cyan-300">
              <Car className="h-3.5 w-3.5" />
              Vehicle showroom
            </div>
            <h2 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Machine <span className="text-gradient-neon">Garage</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
              The performance fleet that defines the next generation of Geeked racing. Headlights on, road lit,
              wheels spinning.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-neutral-500">
            <MousePointer2 className="h-3.5 w-3.5 text-cyan-400" />
            Hover to light the stage
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Stage */}
          <Reveal className="lg:col-span-8" variant="zoom">
            <div
              ref={stageRef}
              onMouseMove={handleGlare}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="group relative aspect-[16/11] w-full overflow-hidden rounded-3xl border border-white/10 bg-[#05080f] shadow-[0_40px_100px_-50px_#000] sm:aspect-[16/9]"
              style={{ ['--gx' as string]: '50%', ['--gy' as string]: '40%' }}
            >
              {VEHICLES.map((vehicle, index) => (
                <img
                  key={vehicle.id}
                  src={vehicle.image}
                  alt={`${vehicle.name} — ${vehicle.className}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    index === activeIndex
                      ? 'scale-100 opacity-100 group-hover:scale-[1.04]'
                      : 'scale-105 opacity-0'
                  }`}
                />
              ))}

              {/* Colour grade */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#04060a] via-[#04060a]/25 to-transparent" />
              <div
                className="pointer-events-none absolute inset-0 opacity-45 mix-blend-screen transition-opacity duration-700"
                style={{
                  background: `radial-gradient(circle at 50% 80%, ${active.glow}, transparent 62%)`,
                }}
              />

              {/* Headlights */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 overflow-hidden opacity-70">
                <div className="headlight-beam absolute bottom-0 left-[16%] h-full w-[34%]" />
                <div
                  className="headlight-beam absolute bottom-0 right-[16%] h-full w-[34%]"
                  style={{ animationDelay: '-2.2s' }}
                />
              </div>

              {/* Reflective floor */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 to-transparent" />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-40 blur-md"
                style={{
                  background: `linear-gradient(to top, ${active.glow}, transparent)`,
                }}
              />

              {/* Scrolling road */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 overflow-hidden opacity-50">
                <div className="road-plane absolute inset-0" />
              </div>

              {/* Cursor glare */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(320px circle at var(--gx) var(--gy), rgba(255,255,255,0.16), transparent 62%)',
                }}
              />

              <div className="sweep-light pointer-events-none absolute inset-0" />

              {/* HUD */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
                <div className="flex items-start justify-between">
                  <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-cyan-200 backdrop-blur-md">
                    Showroom // 0{activeIndex + 1}
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-300 backdrop-blur-md">
                    <Zap className="h-3 w-3" style={{ color: active.accent }} />
                    Live telemetry
                  </span>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div
                      className="font-mono text-[10px] uppercase tracking-[0.3em]"
                      style={{ color: active.accent }}
                    >
                      {active.className}
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-black text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)] sm:text-4xl">
                      {active.name}
                    </h3>
                    <p className="mt-2 hidden max-w-md text-xs leading-relaxed text-neutral-300 sm:block">
                      {active.tagline}
                    </p>
                  </div>

                  <div className="text-right">
                    <div
                      className="tabular font-display text-3xl font-black leading-none sm:text-5xl"
                      style={{ color: active.accent }}
                    >
                      {active.topSpeed}
                    </div>
                    <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.24em] text-neutral-400">
                      km/h top speed
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stage dots */}
            <div className="mt-4 flex items-center justify-center gap-2">
              {VEHICLES.map((vehicle, index) => (
                <button
                  key={vehicle.id}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${vehicle.name}`}
                  aria-pressed={index === activeIndex}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === activeIndex ? 'w-10' : 'w-4 bg-white/20 hover:bg-white/40'
                  }`}
                  style={index === activeIndex ? { backgroundColor: vehicle.accent } : undefined}
                />
              ))}
            </div>
          </Reveal>

          {/* Spec panel */}
          <Reveal className="lg:col-span-4" variant="right" delay={120}>
            <div className="glass flex h-full flex-col gap-5 rounded-3xl p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="eyebrow text-purple-300">Fleet selector</span>
                <Settings2 className="h-4 w-4 text-neutral-500" />
              </div>

              <div className="space-y-2">
                {VEHICLES.map((vehicle, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={vehicle.id}
                      onClick={() => setActiveIndex(index)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all duration-300 ${
                        isActive
                          ? 'border-white/25 bg-white/[0.08]'
                          : 'border-white/8 bg-white/[0.02] hover:border-white/15'
                      }`}
                    >
                      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10">
                        <img
                          src={vehicle.image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-sm font-bold text-white">
                          {vehicle.name}
                        </span>
                        <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-400">
                          {vehicle.className} · {vehicle.power}
                        </span>
                      </span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full transition"
                        style={{
                          backgroundColor: isActive ? vehicle.accent : 'rgba(255,255,255,0.18)',
                          boxShadow: isActive ? `0 0 12px ${vehicle.glow}` : 'none',
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '0–100', value: active.zeroToHundred },
                  { label: 'Power', value: active.power },
                  { label: 'Drive', value: active.drivetrain },
                  { label: 'Class', value: active.className },
                ].map((spec) => (
                  <div key={spec.label} className="rounded-xl border border-white/8 bg-black/25 px-3 py-2.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                      {spec.label}
                    </div>
                    <div className="tabular mt-1 font-display text-sm font-bold text-white">{spec.value}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                {active.bars.map((bar) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      <span>{bar.label}</span>
                      <span className="tabular" style={{ color: active.accent }}>
                        {bar.value}
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${bar.value}%`,
                          background: `linear-gradient(90deg, ${active.accent}, rgba(168,85,247,0.9))`,
                          boxShadow: `0 0 10px ${active.glow}`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-black/25 p-3">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10">
                    <span className="wheel-spin absolute inset-0 rounded-full opacity-70" />
                    <span className="absolute inset-[3px] rounded-full bg-[#05080f]" />
                    <Gauge className="relative h-4 w-4" style={{ color: active.accent }} />
                  </span>
                  <div>
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                      Wheel rpm
                    </div>
                    <div className="tabular font-display text-sm font-bold text-white">
                      {(active.topSpeed * 4.2).toFixed(0)}
                    </div>
                  </div>
                </div>
                <Sparkles className="h-4 w-4 text-purple-400" />
              </div>

              <button
                onClick={onExploreGames}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500/90 to-purple-600/90 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-white transition hover:from-cyan-400 hover:to-purple-500"
              >
                Race in the hub
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
