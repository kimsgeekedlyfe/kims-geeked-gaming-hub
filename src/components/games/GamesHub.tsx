import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CarFront,
  ChevronRight,
  Circle,
  CircleDot,
  Cpu,
  Gamepad2,
  Gauge,
  Layers,
  Map,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import type { Game } from '../../types';
import type { QualityLevel } from '../../engine/types';
import {
  QUALITY_PRESETS,
  isMobileDevice,
  loadQualityPreference,
  saveQualityPreference,
} from '../../engine/quality';
import { storage } from '../../engine/storage';
import { ENGINE_FEATURES, GAME_DEFINITIONS } from '../../games/catalog';
import { GamesSection } from '../GamesSection';
import { DownloadableGamesSection } from '../DownloadableGamesSection';
import { PlayableGameContainer } from '../PlayableGameContainer';

interface Props {
  games: Game[];
  loading: boolean;
  onSelectGame: (game: Game) => void;
  onPlayLegacy: (game: Game) => void;
  legacyGame: Game | null;
  onCloseLegacy: () => void;
  onPlayEngine: (slug: string) => void;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  car: CarFront,
  trophy: Trophy,
  football: CircleDot,
  map: Map,
  ball: Circle,
};

const UPCOMING = [
  {
    title: 'KimsGeeked Team Football',
    status: 'In development',
    description:
      'Full 11-v-11 match simulation with team AI, set pieces and season mode. Not claimed as finished — the penalty challenge is the shipped football experience.',
  },
  {
    title: 'KimsGeeked Drift Trials',
    status: 'Concept',
    description:
      'A score-attack drift mode on the racing circuit with combo chaining and ghost replays. Design only, no playable build yet.',
  },
];

export const GamesHub: React.FC<Props> = ({
  games,
  loading,
  onSelectGame,
  onPlayLegacy,
  legacyGame,
  onCloseLegacy,
  onPlayEngine,
}) => {
  const [quality, setQuality] = useState<QualityLevel>(() => loadQualityPreference());
  const [muted, setMuted] = useState(() => storage.get<boolean>('muted', false));
  const touch = useMemo(() => isMobileDevice(), []);

  useEffect(() => {
    document.title = 'Games — KimsGeeked Engine | KIMS GEEKED GAMING HUB';
  }, []);

  const playable = GAME_DEFINITIONS.filter((game) => game.status === 'playable').length;

  return (
    <div className="page-enter">
      {/* Engine hero */}
      <section className="relative px-4 pb-8 pt-8 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-0 h-96 w-[52rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[140px]" />
          <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-purple-600/15 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-7xl">
          <div className="engine-hero overflow-hidden rounded-[2rem] border border-white/10">
            <div className="engine-hero-grid" aria-hidden="true" />
            <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/40 bg-cyan-500/10 px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-200">
                  <Sparkles className="h-3 w-3" />
                  Powered by KimsGeeked Engine
                </div>
                <h1 className="mt-4 font-display text-4xl font-black leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Play the
                  <br />
                  <span className="text-gradient-neon">KimsGeeked Engine</span>
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-300">
                  Five original 3D browser games built on one shared framework: a neon race circuit, a
                  floodlit penalty challenge, a compact open-world city, a supercar studio and an arcade
                  car-football arena. No installs, no accounts, no downloads — just play.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <a href="#engine-games" className="btn-gloss flex items-center gap-2 px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                    <Play className="h-4 w-4 fill-current" />
                    Jump to games
                  </a>
                  <a href="#engine-info" className="btn-glass flex items-center gap-2 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.16em]">
                    <Layers className="h-4 w-4" />
                    Engine systems
                  </a>
                </div>

                <div className="mt-7 grid max-w-md grid-cols-3 gap-3">
                  {[
                    { value: String(playable), label: 'Playable now' },
                    { value: '3', label: 'Quality presets' },
                    { value: '0', label: 'Downloads' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                      <div className="tabular font-display text-xl font-black text-white">{stat.value}</div>
                      <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-neutral-500">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Engine panel */}
              <div className="rounded-2xl border border-white/12 bg-black/45 p-4 backdrop-blur-xl sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-300 via-purple-500 to-pink-500 p-[1.5px]">
                      <span className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#05070d]">
                        <Gamepad2 className="h-4 w-4 text-cyan-300" />
                      </span>
                    </span>
                    <div>
                      <div className="font-display text-sm font-bold text-white">KimsGeeked Engine</div>
                      <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-cyan-300/70">Runtime v1.0</div>
                    </div>
                  </div>
                  <span className="rounded-md border border-emerald-300/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                    Online
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">
                      <span className="flex items-center gap-1.5">
                        <Gauge className="h-3 w-3" /> Default quality
                      </span>
                      <span className="text-cyan-300/80">{quality}</span>
                    </div>
                    <div className="inline-flex w-full rounded-lg border border-white/10 bg-black/40 p-1">
                      {(['low', 'medium', 'high'] as QualityLevel[]).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => {
                            setQuality(level);
                            saveQualityPreference(level);
                          }}
                          aria-pressed={quality === level}
                          className={`flex-1 rounded-md px-2 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.12em] transition ${
                            quality === level
                              ? 'bg-gradient-to-b from-cyan-400/90 to-purple-500/80 text-black'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[10px] leading-relaxed text-neutral-500">{QUALITY_PRESETS[quality].label}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !muted;
                      setMuted(next);
                      storage.set('muted', next);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400 transition hover:text-white"
                  >
                    <span className="flex items-center gap-2">
                      {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      Game audio
                    </span>
                    <span className={muted ? 'text-rose-300' : 'text-emerald-300'}>{muted ? 'Muted' : 'On'}</span>
                  </button>

                  <div className="flex items-start gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-[10px] leading-relaxed text-neutral-500">
                    {touch ? <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300/70" /> : <Monitor className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300/70" />}
                    {touch
                      ? 'Touch controls detected: on-screen stick, pedals and action buttons.'
                      : 'Keyboard + mouse detected. Standard gamepads work automatically.'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Game cards */}
      <section id="engine-games" className="relative px-4 pb-4 pt-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/8 pb-4">
            <div>
              <div className="eyebrow flex items-center gap-2 text-cyan-300">
                <Zap className="h-3.5 w-3.5" /> Engine titles
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                Five games. One framework.
              </h2>
            </div>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
              Each title lazy-loads separately
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {GAME_DEFINITIONS.map((game, index) => {
              const Icon = ICONS[game.icon] ?? Gamepad2;
              return (
                <article
                  key={game.id}
                  className="engine-card group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070a12]"
                  style={{ borderTopColor: game.accent }}
                >
                  <div
                    className="relative h-36 overflow-hidden"
                    style={{ background: `radial-gradient(120% 140% at 15% 0%, ${game.accent}44 0%, #06080f 62%)` }}
                  >
                    <div className="engine-card-grid absolute inset-0 opacity-40" aria-hidden="true" />
                    <span className="absolute -right-4 -top-4 text-[7rem] font-black leading-none text-white/[0.04]">
                      0{index + 1}
                    </span>
                    <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                      <span className="rounded-full border border-emerald-300/40 bg-black/60 px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-emerald-300 backdrop-blur-md">
                        {game.statusLabel}
                      </span>
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl border backdrop-blur-md"
                        style={{ borderColor: `${game.accent}66`, color: game.accent, background: `${game.accent}18` }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-3">
                      <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-white/50">{game.genre}</div>
                      <div className="font-display text-lg font-black leading-tight text-white">{game.title}</div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[11px] leading-relaxed text-neutral-400">{game.tagline}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {game.highlight && (
                        <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-neutral-300">
                          {game.highlight}
                        </span>
                      )}
                      <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-neutral-300">
                        {touch ? 'Touch ready' : 'Keyboard + pad'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2.5 font-mono text-[8px] uppercase tracking-[0.14em] text-neutral-500">
                      <span>{game.bestLabel}</span>
                      <span className="text-amber-300">{game.readBest()}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPlayEngine(game.slug)}
                      className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white transition group-hover:border-cyan-300/50 group-hover:bg-cyan-400/10"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Play {game.title.replace('KimsGeeked ', '')}
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Honest in-development tile */}
            <article className="flex flex-col justify-between rounded-2xl border border-dashed border-white/12 bg-white/[0.015] p-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  <Wrench className="h-3.5 w-3.5" /> Next on the roadmap
                </div>
                <div className="mt-2 space-y-3">
                  {UPCOMING.map((item) => (
                    <div key={item.title}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-neutral-200">{item.title}</span>
                        <span className="shrink-0 rounded-full border border-amber-300/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-amber-300">
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[10px] leading-relaxed text-neutral-500">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-4 border-t border-white/8 pt-3 font-mono text-[8px] uppercase tracking-[0.16em] text-neutral-600">
                Labelled honestly — no playable build yet
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Legacy playable demo */}
      {legacyGame && legacyGame.playableType && (
        <section className="px-4 pt-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <PlayableGameContainer
              playableType={legacyGame.playableType}
              gameTitle={legacyGame.title}
              onClose={onCloseLegacy}
            />
          </div>
        </section>
      )}

      {/* Engine information */}
      <section id="engine-info" className="relative px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-3xl border border-white/10 bg-[#060910] p-5 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <div className="eyebrow flex items-center gap-2 text-cyan-300">
                  <Cpu className="h-3.5 w-3.5" /> Under the hood
                </div>
                <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
                  What KimsGeeked Engine actually is
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
                  KimsGeeked Engine is the studio&apos;s reusable 3D game framework — not a new low-level
                  renderer. It runs on Three.js (MIT licence) and adds the shared services every game here
                  needs, so gameplay code stays separate from engine code.
                </p>

                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {ENGINE_FEATURES.map((feature) => (
                    <div key={feature} className="flex items-start gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2 text-[11px] leading-relaxed text-neutral-300">
                      <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400" />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                  <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Runs on</div>
                  <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-neutral-400">
                    <div className="flex items-center gap-2"><Monitor className="h-3.5 w-3.5 text-cyan-300/70" /> Desktop browsers with WebGL 2</div>
                    <div className="flex items-center gap-2"><Smartphone className="h-3.5 w-3.5 text-cyan-300/70" /> Modern Android / iOS browsers</div>
                    <div className="flex items-center gap-2"><Gamepad2 className="h-3.5 w-3.5 text-cyan-300/70" /> Standard gamepad mapping</div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                  <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Performance targets</div>
                  <p className="mt-2 text-[11px] leading-relaxed text-neutral-400">
                    Tuned for Intel Core i3-class CPUs, 8&nbsp;GB RAM and Intel UHD integrated graphics.
                    Low is the safe automatic default on weaker hardware; weak frame rates trigger an
                    automatic quality downgrade. No fixed frame rate is promised on every device.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                  <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Best score keys</div>
                  <p className="mt-2 text-[11px] leading-relaxed text-neutral-400">
                    Best times and scores live in this browser only using localStorage. Clearing site data
                    resets them.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Existing studio library preserved below */}
      <GamesSection
        games={games}
        loading={loading}
        onSelectGame={onSelectGame}
        onPlayDirect={onPlayLegacy}
      />
      <DownloadableGamesSection />

      <section className="px-4 pb-12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">
            Kims Geeked Gaming Hub · browser games by Simon Kimutai Ronoh Yegon 🇰🇪
          </p>
          <button
            type="button"
            onClick={() => onPlayEngine(GAME_DEFINITIONS[0].slug)}
            className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-300 hover:text-cyan-200"
          >
            Start with the showroom <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </section>
    </div>
  );
};
