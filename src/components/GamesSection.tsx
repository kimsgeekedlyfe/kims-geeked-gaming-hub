import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Download,
  Flame,
  Gamepad2,
  Monitor,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import type { Game, GameCategory, GamePlatform } from '../types';
import { GAME_CATEGORIES, GAME_PLATFORMS, gameCatalog } from '../data/gameCatalog';
import { Reveal } from './Reveal';
import { TiltCard } from './TiltCard';
import { extractYouTubeId, youTubeEmbed } from '../lib/youtube';

type SortKey = 'popular' | 'rating' | 'newest' | 'az';

interface Props {
  games: Game[];
  loading?: boolean;
  onSelectGame: (game: Game) => void;
  onPlayDirect?: (game: Game) => void;
}

/* ── Helpers ─────────────────────────────────────────────── */

const categoryFromGenre = (game: Game): GameCategory[] => {
  const genre = `${game.genre} ${game.title}`.toLowerCase();
  if (genre.includes('rac') || genre.includes('speed')) return ['Racing'];
  if (genre.includes('foot') || genre.includes('soccer')) return ['Football'];
  if (genre.includes('open')) return ['Open World'];
  if (genre.includes('advent') || genre.includes('puzzle')) return ['Adventure'];
  if (game.playableType) return ['Action', 'Mobile'];
  return ['Action'];
};

const normalizeStudioGame = (game: Game): Game => {
  const categories = game.categories?.length ? game.categories : categoryFromGenre(game);
  const platforms: GamePlatform[] = game.platforms?.length
    ? game.platforms
    : game.playableType
      ? ['Browser', 'PC', 'Mobile']
      : ['PC'];

  return {
    ...game,
    categories,
    platforms,
    tags: game.tags?.length ? game.tags : categories,
    popularity: game.popularity ?? Math.round((game.rating ?? 4.5) * 19),
    featured: game.featured ?? game.devStatus === 'RELEASED',
    downloads: game.downloads ?? `${Math.max(1, Math.round((game.rating ?? 4) * 2))}K`,
    isStudioOriginal: true,
  };
};

const platformIcon = (platform: GamePlatform) => {
  if (platform === 'Mobile') return Smartphone;
  if (platform === 'Console') return Gamepad2;
  if (platform === 'Browser') return Sparkles;
  return Monitor;
};

const sortGames = (list: Game[], sort: SortKey): Game[] => {
  const copy = [...list];
  switch (sort) {
    case 'rating':
      return copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case 'newest':
      return copy.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    case 'az':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return copy.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  }
};

/* ── Skeleton ────────────────────────────────────────────── */

const GameCardSkeleton: React.FC = () => (
  <div className="glass-card overflow-hidden rounded-2xl">
    <div className="skeleton aspect-[16/10] w-full" />
    <div className="space-y-3 p-5">
      <div className="skeleton h-2.5 w-24 rounded-full" />
      <div className="skeleton h-4 w-3/4 rounded-full" />
      <div className="skeleton h-2.5 w-full rounded-full" />
      <div className="skeleton h-2.5 w-2/3 rounded-full" />
      <div className="flex gap-2 pt-2">
        <div className="skeleton h-8 flex-1 rounded-lg" />
        <div className="skeleton h-8 flex-1 rounded-lg" />
      </div>
    </div>
  </div>
);

/* ── Card ────────────────────────────────────────────────── */

const GameCard: React.FC<{
  game: Game;
  onSelect: (game: Game) => void;
  onPlay?: (game: Game) => void;
}> = ({ game, onSelect, onPlay }) => {
  const categories = game.categories ?? [];
  const platforms = game.platforms ?? [];
  const canDownload = game.playMode === 'download_link' && !!game.downloadUrl && game.downloadUrl !== '#';
  const canPlay = game.playMode === 'playable_embed' && !!onPlay;
  const trailerId = extractYouTubeId(game.trailerUrl);
  const [previewing, setPreviewing] = useState(false);
  const previewTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (previewTimer.current) window.clearTimeout(previewTimer.current);
    };
  }, []);

  const startPreview = () => {
    if (!trailerId) return;
    if (previewTimer.current) window.clearTimeout(previewTimer.current);
    previewTimer.current = window.setTimeout(() => setPreviewing(true), 900);
  };

  const stopPreview = () => {
    if (previewTimer.current) window.clearTimeout(previewTimer.current);
    setPreviewing(false);
  };

  return (
    <article
      className="game-card group relative flex h-full flex-col"
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
    >
      {/* Cover */}
      <div className="thumb-cinema relative aspect-[16/10] overflow-hidden">
        <img
          src={game.coverImage}
          alt={`${game.title} cover art`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
        />

        {previewing && trailerId && (
          <iframe
            src={`${youTubeEmbed(trailerId, true)}&mute=1`}
            title={`${game.title} trailer preview`}
            className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex={-1}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b12] via-[#070b12]/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 via-transparent to-purple-600/0 opacity-0 transition-opacity duration-500 group-hover:from-cyan-500/15 group-hover:to-purple-600/20 group-hover:opacity-100" />

        {/* Badges */}
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
          {game.featured && (
            <span className="flex items-center gap-1 rounded-full border border-amber-300/40 bg-black/65 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-amber-300 backdrop-blur-md">
              <Flame className="h-3 w-3" />
              Featured
            </span>
          )}
          {game.isStudioOriginal && (
            <span className="rounded-full border border-purple-400/40 bg-purple-950/70 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-purple-200 backdrop-blur-md">
              Studio original
            </span>
          )}
          {trailerId && (
            <span className="flex items-center gap-1 rounded-full border border-cyan-400/40 bg-black/65 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-200 backdrop-blur-md">
              <Play className="h-2.5 w-2.5 fill-current" />
              Trailer
            </span>
          )}
        </div>

        <span className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full border border-amber-300/30 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-300 backdrop-blur-md">
          <Star className="h-3 w-3 fill-current" />
          {(game.rating ?? 0).toFixed(1)}
        </span>

        {/* Hover actions */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex translate-y-3 items-center gap-2 p-3 opacity-0 transition-all duration-400 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            onClick={() => onSelect(game)}
            className="btn-glass flex flex-1 items-center justify-center gap-1.5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
          >
            View game
            <ArrowRight className="h-3 w-3" />
          </button>
          {canPlay && (
            <button
              onClick={() => onPlay?.(game)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300/50 bg-emerald-500/25 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_24px_-10px_rgba(16,185,129,0.9)] backdrop-blur-md transition hover:bg-emerald-500/35"
            >
              <Play className="h-3 w-3 fill-current" />
              Play
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/90">
          <Tag className="h-3 w-3" />
          <span className="truncate">{game.genre}</span>
        </div>

        <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-white transition-colors group-hover:text-cyan-200 sm:text-lg">
          {game.title}
        </h3>

        <p className="clamp-2 mt-2 text-xs leading-relaxed text-neutral-400">{game.shortDescription}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {categories.slice(0, 3).map((category) => (
            <span
              key={category}
              className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-neutral-300"
            >
              {category}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-500">
          <div className="flex items-center gap-2">
            {platforms.map((platform) => {
              const Icon = platformIcon(platform);
              return (
                <span key={platform} className="flex items-center gap-1" title={platform}>
                  <Icon className="h-3 w-3" />
                  <span className="sr-only">{platform}</span>
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            {typeof game.popularity === 'number' && game.popularity >= 85 && (
              <span className="flex items-center gap-1 text-pink-300">
                <TrendingUp className="h-3 w-3" />
                Hype
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {game.releaseDate}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => onSelect(game)}
            className="btn-glass flex flex-1 items-center justify-center gap-1.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
          >
            Details
          </button>

          {canDownload ? (
            <a
              href={game.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-600 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_10px_26px_-12px_rgba(16,185,129,0.9)] transition hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          ) : canPlay ? (
            <button
              onClick={() => onPlay?.(game)}
              className="btn-gloss flex flex-1 items-center justify-center gap-1.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white [background:linear-gradient(180deg,#c084fc_0%,#a855f7_45%,#db2777_100%)]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </button>
          ) : (
            <span className="flex flex-1 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/10 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-purple-300">
              Coming soon
            </span>
          )}
        </div>
      </div>
    </article>
  );
};

/* ── Section ─────────────────────────────────────────────── */

export const GamesSection: React.FC<Props> = ({ games, loading = false, onSelectGame, onPlayDirect }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GameCategory>('All');
  const [platform, setPlatform] = useState<'All' | GamePlatform>('All');
  const [minRating, setMinRating] = useState(0);
  const [trendingOnly, setTrendingOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('popular');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const allGames = useMemo(
    () => [...games.map(normalizeStudioGame), ...gameCatalog],
    [games]
  );

  const hasFilters =
    query.trim().length > 0 || category !== 'All' || platform !== 'All' || minRating > 0 || trendingOnly;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    const result = allGames.filter((game) => {
      const haystack = [
        game.title,
        game.genre,
        game.shortDescription,
        game.developer,
        ...(game.tags ?? []),
        ...(game.categories ?? []),
      ]
        .join(' ')
        .toLowerCase();

      if (needle && !haystack.includes(needle)) return false;
      if (category !== 'All' && !(game.categories ?? []).includes(category)) return false;
      if (platform !== 'All' && !(game.platforms ?? []).includes(platform)) return false;
      if (minRating > 0 && (game.rating ?? 0) < minRating) return false;
      if (trendingOnly && (game.popularity ?? 0) < 85) return false;
      return true;
    });

    return sortGames(result, sort);
  }, [allGames, query, category, platform, minRating, trendingOnly, sort]);

  const featured = useMemo(
    () => sortGames(allGames.filter((game) => game.featured), 'popular').slice(0, 3),
    [allGames]
  );

  const avgRating = allGames.length
    ? allGames.reduce((sum, game) => sum + (game.rating ?? 0), 0) / allGames.length
    : 0;

  const reset = () => {
    setQuery('');
    setCategory('All');
    setPlatform('All');
    setMinRating(0);
    setTrendingOnly(false);
    setSort('popular');
  };

  return (
    <section id="games" className="relative px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-purple-600/10 blur-[130px]" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        {/* Header */}
        <Reveal className="flex flex-col gap-6 border-b border-white/8 pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2 text-cyan-300">
              <Gamepad2 className="h-3.5 w-3.5" />
              Game library
            </div>
            <h2 className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Find your next <span className="text-gradient-neon">world</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-400">
              Studio originals and a curated download library — filter by genre, platform, rating or hype.
            </p>
          </div>

          <div className="flex items-center gap-5 font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
            <div>
              <div className="tabular font-display text-xl font-bold text-white">{allGames.length}</div>
              <div>titles</div>
            </div>
            <span className="h-8 w-px bg-white/10" />
            <div>
              <div className="tabular flex items-center gap-1 font-display text-xl font-bold text-amber-300">
                {avgRating.toFixed(1)}
                <Star className="h-3.5 w-3.5 fill-current" />
              </div>
              <div>avg rating</div>
            </div>
          </div>
        </Reveal>

        {/* Search + filter bar */}
        <Reveal className="mt-7" delay={80}>
          <div className="glass-card rounded-2xl p-3 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search titles, genres, tags…"
                  aria-label="Search games"
                  className="w-full rounded-xl border border-white/10 bg-black/40 py-3 pl-11 pr-10 font-mono text-xs text-white placeholder:text-neutral-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/30"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setTrendingOnly((value) => !value)}
                  aria-pressed={trendingOnly}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-3 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                    trendingOnly
                      ? 'border-pink-400/50 bg-pink-500/15 text-pink-200'
                      : 'border-white/10 bg-black/30 text-neutral-400 hover:text-white'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  Trending
                </button>

                <button
                  onClick={() => setFiltersOpen((value) => !value)}
                  aria-expanded={filtersOpen}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 px-3 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-300 transition hover:border-cyan-400/40 hover:text-white lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                </button>
              </div>
            </div>

            {/* Category pills */}
            <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setCategory('All')}
                aria-pressed={category === 'All'}
                className={`chip shrink-0 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
                  category === 'All' ? 'chip-active' : ''
                }`}
              >
                All games
              </button>
              {GAME_CATEGORIES.map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={`chip shrink-0 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
                    category === item ? 'chip-active' : ''
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            {/* Advanced filters */}
            <div className={`${filtersOpen ? 'grid' : 'hidden'} mt-3 gap-3 sm:grid-cols-3 lg:grid`}>
              <label className="block">
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  Platform
                </span>
                <div className="relative">
                  <select
                    value={platform}
                    onChange={(event) => setPlatform(event.target.value as 'All' | GamePlatform)}
                    className="w-full appearance-none rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-[11px] text-white focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value="All">All platforms</option>
                    {GAME_PLATFORMS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                </div>
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  Minimum rating
                </span>
                <div className="relative">
                  <select
                    value={minRating}
                    onChange={(event) => setMinRating(Number(event.target.value))}
                    className="w-full appearance-none rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-[11px] text-white focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value={0}>Any rating</option>
                    <option value={4}>4.0+</option>
                    <option value={4.5}>4.5+</option>
                    <option value={4.8}>4.8+</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                </div>
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                  Sort by
                </span>
                <div className="relative">
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SortKey)}
                    className="w-full appearance-none rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-[11px] text-white focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value="popular">Most popular</option>
                    <option value="rating">Top rated</option>
                    <option value="newest">Newest</option>
                    <option value="az">A – Z</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
                </div>
              </label>
            </div>
          </div>
        </Reveal>

        {/* Featured drops */}
        {!hasFilters && featured.length > 0 && (
          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                Featured drops
              </div>
              <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                Curated by the studio
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {featured.map((game, index) => (
                <Reveal key={game.id} delay={index * 90} variant="up">
                  <TiltCard maxTilt={8} hoverScale={1.02}>
                  <button
                    onClick={() => onSelectGame(game)}
                    className="game-card group relative block w-full overflow-hidden rounded-2xl text-left transition hover:border-amber-300/40"
                  >
                    <img
                      src={game.coverImage}
                      alt={`${game.title} featured art`}
                      loading="lazy"
                      decoding="async"
                      className="h-32 w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-36"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#04060a] via-[#04060a]/40 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-white">{game.title}</div>
                        <div className="truncate font-mono text-[9px] uppercase tracking-[0.16em] text-cyan-300/80">
                          {game.genre}
                        </div>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-black/60 px-2 py-1 font-mono text-[10px] text-amber-300 backdrop-blur">
                        <Star className="h-3 w-3 fill-current" />
                        {(game.rating ?? 0).toFixed(1)}
                      </span>
                    </div>
                  </button>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        )}

        {/* Results meta */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500">
            Showing <span className="text-white">{filtered.length}</span> of {allGames.length} titles
          </p>
          {hasFilters && (
            <button
              onClick={reset}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400 transition hover:border-cyan-400/40 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filters
            </button>
          )}
        </div>

        {/* Grid */}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, index) => <GameCardSkeleton key={index} />)
            : filtered.map((game, index) => (
                <Reveal key={game.id} delay={Math.min(index, 6) * 60} variant="up" className="h-full">
                  <TiltCard maxTilt={7} hoverScale={1.012}>
                    <GameCard game={game} onSelect={onSelectGame} onPlay={onPlayDirect} />
                  </TiltCard>
                </Reveal>
              ))}
        </div>

        {!loading && filtered.length === 0 && (
          <div className="glass-card mt-4 flex flex-col items-center gap-4 rounded-2xl p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10">
              <Search className="h-6 w-6 text-cyan-300" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">No games match that search</h3>
              <p className="mt-1 text-sm text-neutral-400">
                Try a different genre, raise the platform filter, or reset everything.
              </p>
            </div>
            <button
              onClick={reset}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
