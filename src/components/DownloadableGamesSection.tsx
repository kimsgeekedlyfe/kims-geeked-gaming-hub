import React, { useState, useEffect, useCallback } from 'react';
import {
  Download, ExternalLink, Gamepad2, HardDrive, Film, Play,
  Search, X, Monitor, Cpu, FolderOpen, ArrowDownToLine,
  Sparkles, ChevronRight, MonitorPlay
} from 'lucide-react';

/* ── Types ─────────────────────────────────────────────────── */
interface DownloadableGame {
  folderName: string;
  title: string;
  coverImage: string;
  trailerKey: string;
  totalSize: number;
  fileCount: number;
  downloadPath: string;
  hasWebGL?: boolean;
  genre?: string;
}

interface TrailersMap {
  [key: string]: string | null;
}

/* ── Helpers ───────────────────────────────────────────────── */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/* Genre lookup for display badges */
const GENRE_MAP: Record<string, string> = {
  GTA5: 'Action / Open-World',
  'Grand Theft Auto V': 'Action / Open-World',
  'dl-gta5': 'Action / Open-World',
  'dl-fc5': 'Open-World FPS',
  'dl-fc4': 'Open-World FPS',
  'dl-fc3': 'Open-World FPS',
  'dl-fc6': 'Open-World FPS',
  'FarCry5': 'Open-World FPS',
  'FarCry4': 'Open-World FPS',
  'FarCry3': 'Open-World FPS',
  'FarCry6': 'Open-World FPS',
};

/* ── Trailer Modal ─────────────────────────────────────────── */
const TrailerModal: React.FC<{ url: string; title: string; onClose: () => void }> = ({
  url,
  title,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fadeIn"
    onClick={onClose}
  >
    <div
      className="relative w-full max-w-4xl"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute -top-12 right-0 p-2 text-neutral-400 hover:text-white transition-colors cursor-pointer z-10"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Video title */}
      <h3 className="text-sm font-mono text-cyan-400 mb-3 uppercase tracking-wider">
        ▶ {title} — Official Trailer
      </h3>

      {/* 16:9 embed */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-neutral-800 shadow-[0_0_60px_rgba(6,182,212,0.15)] bg-black">
        <iframe
          src={url}
          title={`${title} Trailer`}
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  </div>
);

/* ── Game Card ─────────────────────────────────────────────── */
const GameCard: React.FC<{
  game: DownloadableGame;
  trailerUrl: string | null;
  onPlayTrailer: (url: string, title: string) => void;
}> = ({ game, trailerUrl, onPlayTrailer }) => {
  const [imgError, setImgError] = useState(false);
  const genre = game.genre || GENRE_MAP[game.folderName] || 'Game';

  return (
    <div className="group relative flex flex-col rounded-2xl overflow-hidden bg-neutral-900/60 border border-neutral-800/80 hover:border-cyan-500/40 shadow-xl transition-all duration-400 hover:shadow-[0_8px_40px_rgba(6,182,212,0.12)] hover:-translate-y-1">
      {/* ── Cover Image with Hover Overlay ── */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-neutral-950">
        <img
          src={imgError ? '/images/games/GTA5.jpg' : game.coverImage}
          alt={game.title}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
        />

        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />

        {/* Genre badge — top left */}
        <div className="absolute top-3 left-3 z-10">
          <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-neutral-700/60 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
            {genre}
          </span>
        </div>

        {/* Size badge — top right */}
        <div className="absolute top-3 right-3 z-10">
          <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-neutral-700/60 text-[10px] font-mono text-neutral-300 flex items-center space-x-1">
            <HardDrive className="w-3 h-3 text-emerald-400" />
            <span>{formatBytes(game.totalSize)}</span>
          </span>
        </div>

        {/* ── Hover Action Overlay ── */}
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-all duration-300">
          {/* Play Trailer Button */}
          {trailerUrl && (
            <button
              onClick={() => onPlayTrailer(trailerUrl, game.title)}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-cyan-500/30 hover:border-cyan-400/50 hover:shadow-[0_0_25px_rgba(6,182,212,0.4)] transition-all duration-200 cursor-pointer scale-90 group-hover:scale-100"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Trailer</span>
            </button>
          )}

          {/* WebGL Play Button (if applicable) */}
          {game.hasWebGL && (
            <a
              href={game.downloadPath}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-500/20 backdrop-blur-md border border-purple-400/40 text-purple-200 font-mono text-xs font-bold uppercase tracking-wider hover:bg-purple-500/40 hover:shadow-[0_0_25px_rgba(168,85,247,0.4)] transition-all duration-200 cursor-pointer scale-90 group-hover:scale-100"
            >
              <MonitorPlay className="w-4 h-4" />
              <span>Play Now</span>
            </a>
          )}

          {/* Download Button */}
          <a
            href={game.downloadPath}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500/20 backdrop-blur-md border border-emerald-400/40 text-emerald-200 font-mono text-xs font-bold uppercase tracking-wider hover:bg-emerald-500/40 hover:shadow-[0_0_25px_rgba(16,185,129,0.4)] transition-all duration-200 cursor-pointer scale-90 group-hover:scale-100"
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {/* ── Card Body ── */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-base font-extrabold font-mono text-white group-hover:text-cyan-300 transition-colors leading-tight">
          {game.title}
        </h3>

        <div className="mt-2 flex items-center space-x-3 text-[11px] font-mono text-neutral-500">
          <span className="flex items-center space-x-1">
            <FolderOpen className="w-3 h-3" />
            <span>{game.fileCount} files</span>
          </span>
          <span>•</span>
          <span className="truncate">{game.folderName}</span>
        </div>

        {/* Bottom action row — visible on mobile, hidden on desktop (hover overlay handles it) */}
        <div className="mt-auto pt-4 flex items-center gap-2 lg:hidden">
          {trailerUrl && (
            <button
              onClick={() => onPlayTrailer(trailerUrl, game.title)}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 font-mono text-[11px] font-bold hover:bg-cyan-900/50 hover:text-cyan-300 hover:border-cyan-500/40 transition-all cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Trailer</span>
            </button>
          )}
          <a
            href={game.downloadPath}
            target="_blank"
            rel="noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 text-white font-mono text-[11px] font-bold uppercase hover:from-emerald-500 hover:to-cyan-500 shadow-md transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </a>
        </div>
      </div>
    </div>
  );
};

/* ── Main Section ──────────────────────────────────────────── */
export const DownloadableGamesSection: React.FC = () => {
  const [games, setGames] = useState<DownloadableGame[]>([]);
  const [trailers, setTrailers] = useState<TrailersMap>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTrailer, setActiveTrailer] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gamesRes, trailersRes] = await Promise.all([
          fetch('/api/downloadable-games'),
          fetch('/data/trailers.json'),
        ]);
        if (gamesRes.ok) setGames(await gamesRes.json());
        if (trailersRes.ok) setTrailers(await trailersRes.json());
      } catch (err) {
        console.error('Error fetching downloadable games:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredGames = games.filter((g) =>
    g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (GENRE_MAP[g.folderName] || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openTrailer = useCallback((url: string, title: string) => {
    setActiveTrailer({ url, title });
  }, []);

  /* Lock body scroll when trailer modal is open */
  useEffect(() => {
    if (activeTrailer) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [activeTrailer]);

  const totalSize = games.reduce((acc, g) => acc + g.totalSize, 0);

  /* ── Loading ── */
  if (loading) {
    return (
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-center space-x-3 text-neutral-500">
          <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-xs tracking-wider">Loading game library…</span>
        </div>
      </section>
    );
  }

  if (games.length === 0) return null;

  return (
    <>
      <section id="downloads" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* ── Section Header ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6 border-b border-neutral-800/80 pb-6">
          <div>
            <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.3em] text-emerald-400 mb-2 flex items-center space-x-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>DOWNLOAD LIBRARY</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-mono text-white tracking-tight">
              Game Downloads
            </h2>
            <p className="text-neutral-400 text-sm mt-2 font-sans max-w-lg">
              Grab your favorite titles directly — {games.length} games ready to download from KIMS GEEKED GAMING HUB
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {/* Stats */}
            <div className="flex items-center space-x-4 text-[11px] font-mono text-neutral-500">
              <span className="flex items-center space-x-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-neutral-300 font-bold">{games.length}</span>
                <span>titles</span>
              </span>
              <span className="w-px h-3 bg-neutral-800" />
              <span className="flex items-center space-x-1.5">
                <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-neutral-300 font-bold">{formatBytes(totalSize)}</span>
                <span>total</span>
              </span>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search games…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-neutral-900/80 border border-neutral-800 text-white text-[11px] font-mono placeholder-neutral-600 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition-all"
              />
            </div>
          </div>
        </div>

        {/* ── Games Grid ── */}
        {filteredGames.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredGames.map((game) => (
              <GameCard
                key={game.folderName}
                game={game}
                trailerUrl={game.trailerKey ? trailers[game.trailerKey] ?? null : null}
                onPlayTrailer={openTrailer}
              />
            ))}
          </div>
        ) : (
          <div className="bg-neutral-900/40 border border-neutral-800/60 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-3 my-8">
            <Search className="w-8 h-8 text-neutral-700 mx-auto" />
            <p className="text-neutral-500 font-mono text-sm">No games match "{searchQuery}"</p>
          </div>
        )}
      </section>

      {/* ── Trailer Modal ── */}
      {activeTrailer && (
        <TrailerModal
          url={activeTrailer.url}
          title={activeTrailer.title}
          onClose={() => setActiveTrailer(null)}
        />
      )}
    </>
  );
};
