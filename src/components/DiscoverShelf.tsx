import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Gamepad2,
  Inbox,
  LayoutGrid,
  Play,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import type { Game, MediaItem } from '../types';
import { gameCatalog } from '../data/gameCatalog';
import { extractYouTubeId, youTubeThumbnail } from '../lib/youtube';
import { Reveal } from './Reveal';
import { TiltCard } from './TiltCard';

interface Props {
  games: Game[];
  loading?: boolean;
  onSelectGame: (game: Game) => void;
  onPlayGame: (game: Game) => void;
  onNavigate: (tab: string) => void;
}

const HUB_SHORTCUTS = [
  { id: 'games', label: 'Game library', hint: 'Play & download', icon: Gamepad2 },
  { id: 'videos', label: 'Videos', hint: 'Trailers & devlogs', icon: Film },
  { id: 'shorts', label: 'Shorts', hint: 'Vertical feed', icon: Clapperboard },
  { id: 'media-hub', label: 'Media Hub', hint: 'Creator studio', icon: LayoutGrid },
  { id: 'requests', label: 'Requests', hint: 'Commission a build', icon: Inbox },
];

const thumbnailFor = (item: MediaItem): string => {
  if (item.thumbnail && item.thumbnail !== '#') return item.thumbnail;
  const id = extractYouTubeId(item.youtubeId);
  return id ? youTubeThumbnail(id) : '';
};

/**
 * "Discover" shelf — the homepage's second act.
 * Focal game hub (PS5-style), hub shortcuts (Xbox-style), media spotlight and a
 * horizontal discovery rail (Steam/Epic-style), all in an original layout.
 */
export const DiscoverShelf: React.FC<Props> = ({
  games,
  loading = false,
  onSelectGame,
  onPlayGame,
  onNavigate,
}) => {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const railRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/media')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (alive && Array.isArray(data)) setMedia(data);
      })
      .catch(() => {
        /* shelf still works without media */
      });
    return () => {
      alive = false;
    };
  }, []);

  const library = useMemo(() => {
    const seen = new Set(games.map((game) => game.id));
    return [...games, ...gameCatalog.filter((game) => !seen.has(game.id))];
  }, [games]);

  const featured = useMemo(
    () =>
      library.find((game) => game.title.toLowerCase().includes('nairobi cyberpunk')) ||
      library.find((game) => game.featured) ||
      library[0],
    [library]
  );

  const railGames = library.slice(0, 12);
  const spotlight =
    media.find((item) => item.featured && item.kind === 'video') ||
    media.find((item) => item.kind === 'video') ||
    null;

  const scrollRail = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * Math.max(280, rail.clientWidth * 0.8), behavior: 'smooth' });
  };

  return (
    <section id="discover" className="relative px-4 pt-16 sm:px-6 lg:px-8 lg:pt-24">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-10 h-72 w-[46rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.07] blur-[130px]" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        {/* Section heading */}
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2 text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Discover
            </div>
            <h2 className="max-w-2xl font-display text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
              <span className="text-gloss">Curated for your</span>{' '}
              <span className="text-gradient-neon">next session</span>
            </h2>
          </div>
          <button
            onClick={() => onNavigate('games')}
            className="group flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-400 transition hover:text-cyan-200"
          >
            Browse everything
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </Reveal>

        {/* Hub shortcuts */}
        <Reveal className="mt-7" delay={60}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {HUB_SHORTCUTS.map(({ id, label, hint, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className="quick-tile group flex items-center gap-3 px-3.5 py-3 text-left"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition group-hover:border-cyan-400/40 group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[12px] font-semibold text-white">{label}</span>
                  <span className="block truncate font-mono text-[8px] uppercase tracking-[0.14em] text-neutral-500">
                    {hint}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Reveal>

        {/* Focal hub + spotlight column */}
        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <Reveal className="lg:col-span-8" delay={90}>
            {loading || !featured ? (
              <div className="glass-card h-full min-h-[26rem] overflow-hidden rounded-3xl">
                <div className="skeleton h-full min-h-[26rem] w-full" />
              </div>
            ) : (
              <TiltCard maxTilt={3} hoverScale={1.004} className="h-full">
                <article className="game-card feature-fade relative h-full min-h-[26rem] overflow-hidden rounded-3xl sm:min-h-[30rem]">
                  <img
                    src={featured.coverImage}
                    alt={`${featured.title} key art`}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/20 to-transparent" />

                  <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-8">
                    <div className="mb-auto flex items-center gap-2">
                      <span className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-200 backdrop-blur-md">
                        <Trophy className="h-3 w-3" /> Studio original
                      </span>
                      <span className="rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-300 backdrop-blur-md">
                        {featured.devStatus}
                      </span>
                    </div>

                    <div className="max-w-xl">
                      <div className="font-mono text-[9px] uppercase tracking-[0.28em] text-cyan-300/90">
                        {featured.genre}
                      </div>
                      <h3 className="mt-2 font-display text-3xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-4xl lg:text-[3.1rem]">
                        {featured.title}
                      </h3>
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-neutral-300">
                        {featured.fullDescription || featured.shortDescription}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        {featured.playMode === 'playable_embed' && (
                          <button
                            onClick={() => onPlayGame(featured)}
                            className="btn-gloss flex items-center gap-2 px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            Play now
                          </button>
                        )}
                        <button
                          onClick={() => onSelectGame(featured)}
                          className="btn-glass flex items-center gap-2 px-5 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
                        >
                          Game hub
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {(featured.rating ?? 0).toFixed(1)}
                        </span>
                      </div>

                      {/* Telemetry strip */}
                      <div className="meta-strip mt-6">
                        <span>
                          Release <b>{featured.releaseDate}</b>
                        </span>
                        <span>
                          Progress <b>{featured.progressPercent ?? 0}%</b>
                        </span>
                        <span>
                          Platform <b>{featured.platforms?.slice(0, 2).join(' · ') || 'PC · Web'}</b>
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              </TiltCard>
            )}
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            {/* Media spotlight */}
            <Reveal delay={130} className="h-full">
              <button
                onClick={() => onNavigate('videos')}
                className="game-card group relative flex h-full min-h-[13rem] w-full flex-col justify-end overflow-hidden rounded-3xl p-4 text-left"
              >
                {spotlight && thumbnailFor(spotlight) ? (
                  <>
                    <img
                      src={thumbnailFor(spotlight)}
                      alt={spotlight.title}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/45 to-transparent" />
                  </>
                ) : (
                  <div className="absolute inset-0 bg-[linear-gradient(135deg,#0b2a3d,#2a1050_65%,#3d0a25)]" />
                )}

                <div className="relative z-10">
                  <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-cyan-300">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-black/50 backdrop-blur">
                      <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                    </span>
                    Media spotlight
                  </div>
                  <h3 className="mt-2 line-clamp-2 font-display text-base font-bold leading-snug text-white">
                    {spotlight?.title ?? 'Geeked Media Hub'}
                  </h3>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                    {spotlight ? `${spotlight.views} views · ${spotlight.category}` : 'Trailers, devlogs & shorts'}
                  </p>
                </div>
              </button>
            </Reveal>

            {/* Community panel */}
            <Reveal delay={170} className="h-full">
              <div className="glass-card sheen flex h-full min-h-[11rem] flex-col justify-between overflow-hidden rounded-3xl p-5">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.2em] text-purple-300">
                    <Users className="h-3.5 w-3.5" /> Geeked community
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                    Pitch a mechanic, request a game or drop an idea. The best concepts ship in the hub.
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => onNavigate('idea')}
                    className="btn-glass flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em]"
                  >
                    Share an idea
                  </button>
                  <button
                    onClick={() => onNavigate('contact')}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-cyan-300 transition hover:border-cyan-400/40 hover:text-white"
                    aria-label="Contact the studio"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>

        {/* Discovery rail */}
        <Reveal className="mt-14" delay={60}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.28em] text-cyan-300">The shelf</div>
              <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Pick up where you left off
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="mr-2 hidden font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500 sm:inline">
                {railGames.length} titles
              </span>
              <button onClick={() => scrollRail(-1)} className="rail-arrow" aria-label="Scroll shelf left">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={() => scrollRail(1)} className="rail-arrow" aria-label="Scroll shelf right">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div ref={railRef} className="shelf-rail mt-4">
            {railGames.map((game) => (
              <button
                key={game.id}
                onClick={() => onSelectGame(game)}
                className="group w-[240px] text-left sm:w-[280px]"
              >
                <div className="game-card relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <img
                    src={game.coverImage}
                    alt={`${game.title} cover`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 z-10 p-3">
                    <div className="truncate font-display text-[13px] font-bold text-white">{game.title}</div>
                    <div className="truncate font-mono text-[8px] uppercase tracking-[0.16em] text-cyan-200/80">
                      {game.genre}
                    </div>
                  </div>
                  <span className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-amber-300 backdrop-blur">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    {(game.rating ?? 0).toFixed(1)}
                  </span>
                  <span className="absolute inset-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/50 backdrop-blur-md">
                      <ArrowRight className="h-4 w-4 text-white" />
                    </span>
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.16em] text-neutral-500">
                  <span className="truncate">{game.devStatus}</span>
                  <span className="truncate">{game.platforms?.slice(0, 2).join(' · ') || 'PC'}</span>
                </div>
              </button>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
