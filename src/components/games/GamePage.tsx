import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Cpu,
  Gamepad2,
  Gauge,
  Loader2,
  Lock,
  Monitor,
  Play,
  ShieldAlert,
  Smartphone,
  Sparkles,
  TriangleAlert,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type { GameContext, GameModule, QualityLevel } from '../../engine/types';
import {
  QUALITY_PRESETS,
  loadQualityPreference,
  saveQualityPreference,
  suggestQuality,
  webglSupport,
} from '../../engine/quality';
import { storage } from '../../engine/storage';
import { findGameDefinition } from '../../games/catalog';

// Keep Three.js and the engine runtime out of the hub/briefing bundle.
const LazyGameShell = React.lazy(() =>
  import('./GameShell').then((module) => ({ default: module.GameShell })),
);

interface Props {
  slug: string;
  onBack: () => void;
  onHome: () => void;
}

export const GamePage: React.FC<Props> = ({ slug, onBack, onHome }) => {
  const definition = useMemo(() => findGameDefinition(slug), [slug]);
  const [factory, setFactory] = useState<((ctx: GameContext) => GameModule) | null>(null);
  const [loadingModule, setLoadingModule] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [quality, setQuality] = useState<QualityLevel>(() => loadQualityPreference());
  const [muted, setMuted] = useState(() => storage.get<boolean>('muted', false));
  const [gpu, setGpu] = useState<{ ok: boolean; reason?: string }>({ ok: true });

  useEffect(() => {
    setGpu(webglSupport());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  useEffect(() => {
    if (!definition) {
      document.title = 'Game not found — KIMS GEEKED GAMING HUB';
      return;
    }
    document.title = `${definition.title} — KIMS GEEKED GAMING HUB`;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = definition.description.slice(0, 160);
  }, [definition]);

  const launch = async () => {
    if (!definition) return;
    setLoadingModule(true);
    setLoadError('');
    try {
      const module = await definition.load();
      setFactory(() => module.default);
    } catch {
      setLoadError('The game bundle could not be loaded. Check your connection and try again.');
      setLoadingModule(false);
    }
  };

  if (!definition) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <div className="glass-card rounded-3xl p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/10">
            <WifiOff className="h-6 w-6 text-rose-300" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-black text-white">Game not found</h1>
          <p className="mt-2 text-sm text-neutral-400">
            That route is not part of the KimsGeeked Engine line-up yet. Head back to the hub to see every
            playable experience.
          </p>
          <button type="button" onClick={onBack} className="btn-gloss mt-6 px-6 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-white">
            Back to the games hub
          </button>
        </div>
      </section>
    );
  }

  if (factory) {
    return (
      <div className="px-0 pb-0 pt-0">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-300/80">
                Starting KimsGeeked Engine
              </p>
            </div>
          }
        >
          <LazyGameShell definition={definition} factory={factory} onExit={onBack} onHome={onHome} />
        </Suspense>
      </div>
    );
  }

  if (loadingModule) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6 py-20 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 via-purple-500 to-pink-500 p-[2px]">
          <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#06080f]">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-300" />
          </div>
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">Loading {definition.title}</h2>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-300/80">
            Powered by KimsGeeked Engine
          </p>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-neutral-500">
          Streaming the game chunk, building the scene and warming up the renderer. Everything stays on this
          device — no account or download required.
        </p>
      </section>
    );
  }

  const qualityLabel = QUALITY_PRESETS[quality].label;
  const suggested = suggestQuality();

  return (
    <section className="relative px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute left-1/2 top-0 h-80 w-[46rem] -translate-x-1/2 rounded-full opacity-25 blur-[130px]"
          style={{ background: `linear-gradient(120deg, ${definition.accent}, ${definition.accentTo})` }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All games
        </button>

        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#070a12] p-6 sm:p-8">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-30 blur-[90px]"
              style={{ background: definition.accent }}
            />
            <div
              className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full opacity-25 blur-[90px]"
              style={{ background: definition.accentTo }}
            />

            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full border border-cyan-300/40 bg-cyan-500/10 px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                  <Sparkles className="h-3 w-3" />
                  KimsGeeked Engine
                </span>
                <span
                  className={`rounded-full border px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] ${
                    definition.status === 'playable'
                      ? 'border-emerald-300/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-300/40 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {definition.statusLabel}
                </span>
              </div>

              <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.24em] text-neutral-500">
                {definition.genre}
              </p>
              <h1 className="mt-2 font-display text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {definition.title}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-300">{definition.description}</p>

              <div className="mt-6 flex flex-wrap gap-2">
                {definition.features.slice(0, 4).map((feature) => (
                  <span
                    key={feature}
                    className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px] leading-tight text-neutral-300"
                  >
                    <Check className="h-3 w-3 shrink-0 text-cyan-300" />
                    {feature}
                  </span>
                ))}
              </div>

              {definition.notes && (
                <p className="mt-5 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-500/[0.06] px-3 py-2.5 text-[11px] leading-relaxed text-amber-200/90">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {definition.notes}
                </p>
              )}
            </div>
          </div>

          {/* Launch card */}
          <div className="rounded-3xl border border-white/10 bg-[#070a12]/90 p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-500">Local best</div>
                <div className="font-display text-lg font-black text-amber-300">{definition.readBest()}</div>
                <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-neutral-600">
                  {definition.bestLabel}
                </div>
              </div>
              <Gauge className="h-8 w-8 text-cyan-300/70" />
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                <span>Graphics quality</span>
                {quality !== suggested && <span className="text-cyan-300/80">suggested: {suggested}</span>}
              </div>
              <div className="inline-flex w-full rounded-xl border border-white/10 bg-black/40 p-1">
                {(['low', 'medium', 'high'] as QualityLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setQuality(level);
                      saveQualityPreference(level);
                    }}
                    aria-pressed={quality === level}
                    className={`flex-1 rounded-lg px-2 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.14em] transition ${
                      quality === level
                        ? 'bg-gradient-to-b from-cyan-400/90 to-purple-500/80 text-black'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[10px] leading-relaxed text-neutral-500">{qualityLabel}</p>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
              <span className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                Game audio
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  storage.set('muted', next);
                }}
                className={`rounded-lg border px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em] transition ${
                  muted
                    ? 'border-rose-300/40 bg-rose-500/10 text-rose-200'
                    : 'border-emerald-300/40 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {muted ? 'Muted' : 'On'}
              </button>
            </div>

            {!gpu.ok && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2.5 text-[11px] leading-relaxed text-rose-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {gpu.reason ?? 'WebGL is unavailable.'} Enable hardware acceleration or try another browser.
              </p>
            )}

            {loadError && (
              <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3 py-2.5 text-[11px] leading-relaxed text-rose-200">
                {loadError}
              </p>
            )}

            <button
              type="button"
              onClick={() => void launch()}
              disabled={definition.status !== 'playable' || !gpu.ok}
              className="btn-gloss mt-5 flex w-full items-center justify-center gap-2 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {definition.status === 'playable' ? (
                <>
                  <Play className="h-4 w-4 fill-current" /> Launch game
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> In development
                </>
              )}
            </button>

            <p className="mt-3 text-center font-mono text-[8px] uppercase tracking-[0.2em] text-neutral-600">
              Powered by KimsGeeked Engine
            </p>

            <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Before you launch</div>
              {[
                { icon: Monitor, text: 'Desktop: keyboard + mouse · gamepad supported' },
                { icon: Smartphone, text: 'Mobile: on-screen stick and pedals' },
                { icon: Cpu, text: 'Tab-out auto-pauses and mutes the engine' },
                { icon: Gamepad2, text: 'Esc pauses · F fullscreen · M mute' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-2 text-[11px] leading-relaxed text-neutral-400">
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300/70" />
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { title: 'Keyboard & mouse', items: definition.controls.desktop, icon: Monitor },
            { title: 'Touch', items: definition.controls.mobile, icon: Smartphone },
            { title: 'Gamepad', items: definition.controls.gamepad, icon: Gamepad2 },
          ].map(({ title, items, icon: Icon }) => (
            <div key={title} className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300/80">
                <Icon className="h-3.5 w-3.5" />
                {title}
              </div>
              <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-neutral-400">
                {items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-cyan-400/80">·</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">
            More engine experiences
          </p>
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-300 hover:text-cyan-200"
          >
            Back to hub <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </section>
  );
};
