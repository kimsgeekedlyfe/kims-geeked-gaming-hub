import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Gamepad2,
  Gauge,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { KimsGeekedEngine } from '../../engine/Engine';
import type {
  GameAction,
  GameContext,
  GameDefinition,
  GameModule,
  GameResult,
  HudState,
  QualityLevel,
} from '../../engine/types';
import {
  QUALITY_PRESETS,
  isMobileDevice,
  loadQualityPreference,
  saveQualityPreference,
} from '../../engine/quality';
import { storage } from '../../engine/storage';
import { TouchControls } from './TouchControls';

type Phase = 'loading' | 'playing' | 'paused' | 'results' | 'error';

interface Props {
  definition: GameDefinition;
  factory: (ctx: GameContext) => GameModule;
  onExit: () => void;
  onHome: () => void;
}

const DEV = Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV);

function QualityPicker({
  value,
  onChange,
  compact = false,
}: {
  value: QualityLevel;
  onChange: (level: QualityLevel) => void;
  compact?: boolean;
}) {
  return (
    <div className={`inline-flex rounded-xl border border-white/10 bg-black/40 p-1 ${compact ? '' : 'w-full'}`}>
      {(['low', 'medium', 'high'] as QualityLevel[]).map((level) => (
        <button
          key={level}
          type="button"
          onClick={() => onChange(level)}
          aria-pressed={value === level}
          className={`flex-1 rounded-lg px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] transition ${
            value === level
              ? 'bg-gradient-to-b from-cyan-400/90 to-purple-500/80 text-black'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          {level}
        </button>
      ))}
    </div>
  );
}

function ActionsPanel({
  actions,
  onAction,
}: {
  actions: GameAction[];
  onAction: (id: string, value?: string) => void;
}) {
  if (!actions.length) return null;
  return (
    <div className="space-y-2">
      {actions.map((action) => (
        <div key={action.id} className="rounded-xl border border-white/10 bg-black/45 p-2 backdrop-blur-md">
          <div className="mb-1 font-mono text-[8px] uppercase tracking-[0.18em] text-neutral-500">{action.label}</div>
          {action.options && action.options.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {action.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onAction(action.id, option)}
                  aria-pressed={action.value === option}
                  className={`rounded-md border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] transition ${
                    action.value === option
                      ? 'border-cyan-300/60 bg-cyan-400/20 text-cyan-100'
                      : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:text-white'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAction(action.id)}
              className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-left font-mono text-[9px] uppercase tracking-[0.1em] text-neutral-300 hover:text-white"
            >
              {action.value ?? action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export const GameShell: React.FC<Props> = ({ definition, factory, onExit, onHome }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KimsGeekedEngine | null>(null);
  const gameRef = useRef<GameModule | null>(null);
  const hudRef = useRef<HudState>({});
  const hudJsonRef = useRef('');
  const phaseRef = useRef<Phase>('loading');
  const pauseRef = useRef<() => void>(() => undefined);
  const qualityRef = useRef<QualityLevel>(loadQualityPreference());

  const [phase, setPhase] = useState<Phase>('loading');
  const [hud, setHud] = useState<HudState>({});
  const [actions, setActions] = useState<GameAction[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const [progress, setProgress] = useState({ value: 0, label: 'Booting KimsGeeked Engine' });
  const [quality, setQuality] = useState<QualityLevel>(qualityRef.current);
  const [muted, setMuted] = useState(() => storage.get<boolean>('muted', false));
  const [volume, setVolume] = useState(() => storage.get<number>('volume', 0.7));
  const [fullscreen, setFullscreen] = useState(false);
  const [fps, setFps] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const isTouch = useMemo(() => isMobileDevice(), []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const pause = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    engineRef.current?.pause();
    setPhase('paused');
  }, []);

  const resume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    setPhase('playing');
    engineRef.current?.clearAutoPause();
    engineRef.current?.resume();
  }, []);

  useEffect(() => {
    pauseRef.current = pause;
  }, [pause]);

  /* ── Create engine + game once ── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let engine: KimsGeekedEngine | null = null;

    try {
      engine = new KimsGeekedEngine(
        canvas,
        qualityRef.current,
        {
          onHud: (state) => {
            hudRef.current = state;
          },
          onResult: (nextResult) => {
            engine?.pause();
            setResult(nextResult);
            setPhase('results');
          },
          onActions: (nextActions) => setActions(nextActions),
          onProgress: (value, label) => setProgress({ value, label: label ?? 'Loading' }),
          onAutoPause: () => pauseRef.current(),
          onFps: DEV ? (value) => setFps(value) : undefined,
          onPerfWarning: () => {
            if (qualityRef.current === 'low') return;
            qualityRef.current = 'low';
            saveQualityPreference('low');
            engine?.setQuality('low');
            setQuality('low');
            setNotice('KimsGeeked Engine lowered the graphics preset to protect the frame rate.');
            window.setTimeout(() => setNotice(''), 7000);
          },
        },
        DEV,
      );
    } catch (creationError) {
      setError(
        creationError instanceof Error
          ? creationError.message
          : 'This device could not start WebGL rendering.',
      );
      setPhase('error');
      return;
    }

    engineRef.current = engine;

    // Audio contexts must be unlocked by a gesture.
    const unlock = () => engine?.audio.resume();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    const game = factory(engine.context);
    gameRef.current = game;
    engine.attach(game);

    void (async () => {
      try {
        await game.init(engine!.context);
        await new Promise((resolve) => window.setTimeout(resolve, 520));
        if (cancelled) return;
        game.start();
        engine!.resize();
        engine!.start();
        setPhase('playing');
      } catch (initError) {
        if (cancelled) return;
        setError(initError instanceof Error ? initError.message : 'The game failed to initialise.');
        setPhase('error');
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      engine?.dispose();
      engineRef.current = null;
      gameRef.current = null;
      hudRef.current = {};
      hudJsonRef.current = '';
    };
  }, [definition.id, factory]);

  /* ── HUD updates at 8 Hz instead of every frame ── */
  useEffect(() => {
    const interval = window.setInterval(() => {
      const next = hudRef.current;
      const json = JSON.stringify(next);
      if (json !== hudJsonRef.current) {
        hudJsonRef.current = json;
        setHud(next);
      }
    }, 125);
    return () => window.clearInterval(interval);
  }, []);

  const toggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = !engine.audio.muted;
    engine.audio.setMuted(next);
    setMuted(next);
    if (!next) engine.audio.sfx('ui');
  }, []);

  const changeVolume = useCallback((value: number) => {
    setVolume(value);
    engineRef.current?.audio.setVolume(value);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else {
        setNotice('This browser does not support fullscreen for embedded games.');
        window.setTimeout(() => setNotice(''), 5000);
      }
    } catch {
      setNotice('Fullscreen was blocked by the browser.');
      window.setTimeout(() => setNotice(''), 5000);
    }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const restart = useCallback(() => {
    const engine = engineRef.current;
    const game = gameRef.current;
    if (!engine || !game) return;
    setResult(null);
    setPhase('playing');
    hudJsonRef.current = '';
    engine.clearAutoPause();
    game.onRestart?.();
    engine.resume();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /input|textarea|select/i.test(target.tagName)) return;
      if (event.code === 'Escape' || event.code === 'KeyP') {
        if (phaseRef.current === 'playing') {
          event.preventDefault();
          pause();
        } else if (phaseRef.current === 'paused') {
          event.preventDefault();
          resume();
        }
      } else if (event.code === 'KeyM') {
        toggleMute();
      } else if (event.code === 'KeyF') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pause, resume, toggleMute, toggleFullscreen]);

  const setQualityLevel = useCallback((level: QualityLevel) => {
    qualityRef.current = level;
    saveQualityPreference(level);
    setQuality(level);
    engineRef.current?.setQuality(level);
  }, []);

  const runAction = useCallback((id: string, value?: string) => {
    engineRef.current?.audio.sfx('ui');
    gameRef.current?.onAction?.(id, value);
  }, []);

  const stats = hud.stats ?? [];
  const cinematic = Boolean(hud.cinematic) && phase === 'playing';
  const showTouch = phase === 'playing' && isTouch && definition.touch === 'drive';

  return (
    <div
      ref={containerRef}
      className="engine-stage relative w-full overflow-hidden bg-black"
      data-phase={phase}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none" aria-label={`${definition.title} game canvas`} />

      {/* Cinematic vignette */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.65)_100%)]" aria-hidden="true" />

      {/* Loading screen */}
      {phase === 'loading' && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-[#04060c]/95 px-6 text-center">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 via-purple-500 to-pink-500 p-[2px] shadow-[0_0_60px_-10px_rgba(34,211,238,0.9)]">
            <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#06080f]">
              <Gamepad2 className="h-9 w-9 animate-pulse text-cyan-300" />
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-black tracking-tight text-white">{definition.title}</div>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-300/80">
              Powered by KimsGeeked Engine
            </p>
          </div>
          <div className="w-full max-w-sm">
            <div className="h-1.5 overflow-hidden rounded-full border border-white/10 bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 transition-[width] duration-300"
                style={{ width: `${Math.max(8, Math.round(progress.value * 100))}%` }}
              />
            </div>
            <p className="mt-2 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
              <Loader2 className="h-3 w-3 animate-spin" />
              {progress.label}
            </p>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-neutral-500">
            {definition.status === 'playable'
              ? 'Loading 3D assets, physics and audio. Only this game is loaded — the rest of the hub stays idle.'
              : definition.statusLabel}
          </p>
        </div>
      )}

      {/* Error screen */}
      {phase === 'error' && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-[#04060c]/97 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/10">
            <X className="h-7 w-7 text-rose-300" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">This game could not start</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-400">
              {error || 'WebGL may be disabled in this browser.'} Try a different browser, enable hardware
              acceleration, or pick the Low quality preset.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={onExit} className="btn-gloss px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white">
              Back to games hub
            </button>
            <button type="button" onClick={() => window.location.reload()} className="btn-glass px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em]">
              Reload page
            </button>
          </div>
        </div>
      )}

      {/* Top chrome */}
      {phase !== 'loading' && phase !== 'error' && (
        <div className={`absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-4 ${cinematic ? 'opacity-40 hover:opacity-100' : ''} transition-opacity`}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/55 px-3 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-200 backdrop-blur-md transition hover:border-rose-300/50 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Exit game
            </button>
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-black/45 px-3 py-2 backdrop-blur-md sm:flex">
              <Gamepad2 className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-300">{definition.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {DEV && <span className="rounded-lg bg-black/60 px-2 py-1 font-mono text-[9px] text-emerald-300">{fps} fps</span>}
            <button
              type="button"
              onClick={() => setShowHelp((value) => !value)}
              aria-label="Controls"
              aria-pressed={showHelp}
              className="rounded-xl border border-white/15 bg-black/55 p-2 text-neutral-300 backdrop-blur-md transition hover:text-white"
            >
              <Info className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="rounded-xl border border-white/15 bg-black/55 p-2 text-neutral-300 backdrop-blur-md transition hover:text-white"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="rounded-xl border border-white/15 bg-black/55 p-2 text-neutral-300 backdrop-blur-md transition hover:text-white"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={pause}
              aria-label="Pause game"
              className="rounded-xl border border-cyan-300/40 bg-cyan-400/15 p-2 text-cyan-100 backdrop-blur-md transition hover:bg-cyan-400/25"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* HUD */}
      {phase === 'playing' && !cinematic && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 pt-16 sm:p-4 sm:pt-20">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="min-w-[4.5rem] rounded-xl border border-white/12 bg-black/55 px-2.5 py-1.5 backdrop-blur-md sm:min-w-[5.5rem] sm:px-3 sm:py-2"
                >
                  <div className="font-mono text-[8px] uppercase tracking-[0.16em] text-neutral-500">{stat.label}</div>
                  <div
                    className={`tabular font-display text-sm font-black leading-tight sm:text-lg ${
                      stat.tone === 'cyan'
                        ? 'text-cyan-300'
                        : stat.tone === 'purple'
                          ? 'text-purple-300'
                          : stat.tone === 'amber'
                            ? 'text-amber-300'
                            : stat.tone === 'emerald'
                              ? 'text-emerald-300'
                              : stat.tone === 'rose'
                                ? 'text-rose-300'
                                : 'text-white'
                    }`}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {hud.compass != null && hud.compass !== undefined && (
              <div className="flex flex-col items-center rounded-2xl border border-cyan-300/25 bg-black/55 px-3 py-2 backdrop-blur-md">
                <div className="relative h-9 w-9 rounded-full border border-cyan-300/40">
                  <div
                    className="absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2"
                    style={{ transform: `translate(-50%, -50%) rotate(${hud.compass}deg)` }}
                  >
                    <span className="absolute -left-1.5 -top-4 block h-0 w-0 border-x-[6px] border-b-[12px] border-x-transparent border-b-cyan-300" />
                  </div>
                  <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300" />
                </div>
                <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.12em] text-cyan-200/80">
                  {hud.target ?? 'target'}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="max-w-[60%] space-y-2">
              {hud.banner && (
                <div
                  className={`inline-block rounded-xl border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] backdrop-blur-md sm:text-xs ${
                    hud.banner.tone === 'good'
                      ? 'border-emerald-300/50 bg-emerald-500/20 text-emerald-100'
                      : hud.banner.tone === 'warn'
                        ? 'border-amber-300/50 bg-amber-500/15 text-amber-100'
                        : 'border-cyan-300/40 bg-cyan-500/10 text-cyan-100'
                  }`}
                  aria-live="polite"
                >
                  {hud.banner.text}
                </div>
              )}
              {hud.objective && (
                <p className="line-clamp-2 text-[10px] leading-relaxed text-neutral-300/90 sm:text-xs">{hud.objective}</p>
              )}
              {hud.progress != null && hud.progress !== undefined && (
                <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10 sm:w-56">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-400"
                    style={{ width: `${Math.round(Math.min(1, Math.max(0, hud.progress)) * 100)}%` }}
                  />
                </div>
              )}
            </div>

            {actions.length > 0 && !isTouch && (
              <div className="pointer-events-auto w-44 shrink-0">
                <ActionsPanel actions={actions} onAction={runAction} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Touch controls */}
      {showTouch && engineRef.current && (
        <TouchControls
          input={engineRef.current.input}
          actionLabel={definition.slug === 'football' ? 'Shoot' : 'Action'}
          boostLabel={definition.slug === 'football' ? 'Curve' : 'Boost'}
        />
      )}

      {/* Notices */}
      {notice && (
        <div className="absolute inset-x-3 top-20 z-40 mx-auto max-w-md rounded-xl border border-amber-300/40 bg-black/85 px-4 py-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-amber-200 backdrop-blur-md">
          {notice}
        </div>
      )}

      {/* Help overlay */}
      {showHelp && phase !== 'loading' && phase !== 'error' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-white/12 bg-[#070a12]/95 p-5 shadow-[0_40px_90px_-30px_#000]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">{definition.title}</h2>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300/80">Powered by KimsGeeked Engine</p>
              </div>
              <button type="button" onClick={() => setShowHelp(false)} aria-label="Close controls" className="rounded-lg p-1.5 text-neutral-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Keyboard', items: definition.controls.desktop },
                { label: 'Touch', items: definition.controls.mobile },
                { label: 'Gamepad', items: definition.controls.gamepad },
              ].map((group) => (
                <div key={group.label}>
                  <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-500">{group.label}</div>
                  <ul className="mt-1 space-y-1 text-xs text-neutral-300">
                    {group.items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="text-cyan-400">·</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-neutral-500">
              Press <kbd className="rounded bg-white/10 px-1">Esc</kbd> to pause, <kbd className="rounded bg-white/10 px-1">M</kbd> to mute and{' '}
              <kbd className="rounded bg-white/10 px-1">F</kbd> for fullscreen.
            </p>
            <button type="button" onClick={() => setShowHelp(false)} className="btn-gloss mt-4 w-full py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white">
              Back to the game
            </button>
          </div>
        </div>
      )}

      {/* Pause menu */}
      {phase === 'paused' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#04060c]/85 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#070a12]/95 p-5 shadow-[0_40px_90px_-30px_#000]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/40 bg-cyan-500/10">
                <Pause className="h-4 w-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-white">Paused</h2>
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300/80">Powered by KimsGeeked Engine</p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button type="button" onClick={resume} className="btn-gloss flex w-full items-center justify-center gap-2 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                <Play className="h-4 w-4 fill-current" /> Resume
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={restart} className="btn-glass flex items-center justify-center gap-2 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                  <RotateCcw className="h-3.5 w-3.5" /> Restart
                </button>
                <button type="button" onClick={onExit} className="flex items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-rose-200 transition hover:bg-rose-500/20">
                  <ChevronLeft className="h-3.5 w-3.5" /> Exit game
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
              <div>
                <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Graphics quality</div>
                <QualityPicker value={quality} onChange={setQualityLevel} />
                <p className="mt-1 text-[10px] text-neutral-500">{QUALITY_PRESETS[quality].label}</p>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  <span>Audio</span>
                  <button type="button" onClick={toggleMute} className="flex items-center gap-1 text-cyan-300">
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {muted ? 'Muted' : 'On'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volume * 100)}
                  onChange={(event) => changeVolume(Number(event.target.value) / 100)}
                  aria-label="Game volume"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-cyan-400"
                />
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Controls</div>
                <ul className="space-y-1 text-[11px] leading-relaxed text-neutral-400">
                  {definition.controls.desktop.slice(0, 4).map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-cyan-400">·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {actions.length > 0 && (
                <div className="hidden sm:block">
                  <div className="mb-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Game options</div>
                  <ActionsPanel actions={actions} onAction={runAction} />
                </div>
              )}

              <p className="border-t border-white/10 pt-3 text-[10px] leading-relaxed text-neutral-500">
                Best {definition.bestLabel.toLowerCase()}: <span className="text-amber-300">{definition.readBest()}</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Results / credits */}
      {phase === 'results' && result && (
        <div className="absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#04060c]/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#070a12]/95 p-6 shadow-[0_40px_90px_-30px_#000]">
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.24em] text-cyan-300/80">
              <Trophy className="h-3.5 w-3.5" /> Run complete
            </div>
            <h2 className="mt-2 font-display text-2xl font-black text-white">{result.scoreLabel}</h2>
            <div className="tabular mt-1 font-display text-4xl font-black text-gradient-neon">{result.score}</div>
            {result.bestLabel && <p className="mt-1 text-xs text-amber-300/90">{result.bestLabel}</p>}

            {result.detail && result.detail.length > 0 && (
              <ul className="mt-4 space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-neutral-400">
                {result.detail.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-cyan-400">·</span>
                    {item}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={restart} className="btn-gloss flex items-center justify-center gap-2 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                <RotateCcw className="h-4 w-4" /> Play again
              </button>
              <button type="button" onClick={onExit} className="btn-glass flex items-center justify-center gap-2 py-3 font-mono text-[10px] uppercase tracking-[0.14em]">
                <Gauge className="h-4 w-4" /> Games hub
              </button>
            </div>
            <button type="button" onClick={onHome} className="mt-2 w-full rounded-xl border border-white/10 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 transition hover:text-white">
              Back to Kims Geeked homepage
            </button>

            <div className="mt-5 border-t border-white/10 pt-4 text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-cyan-300/80">Powered by KimsGeeked Engine</p>
              <p className="mt-1.5 text-[10px] leading-relaxed text-neutral-500">
                KimsGeeked Engine · Three.js rendering · procedural assets · built by Simon Kimutai Ronoh Yegon
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
