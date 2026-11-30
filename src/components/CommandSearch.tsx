import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CornerDownLeft, Search, Star, X } from 'lucide-react';
import type { Game } from '../types';
import { gameCatalog } from '../data/gameCatalog';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelectGame: (game: Game) => void;
  extraGames?: Game[];
}

/** ⌘K / Ctrl+K launcher-style search across the whole library. */
export const CommandSearch: React.FC<Props> = ({ open, onClose, onSelectGame, extraGames = [] }) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const library = useMemo(() => [...extraGames, ...gameCatalog], [extraGames]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pool = needle
      ? library.filter((game) =>
          `${game.title} ${game.genre} ${(game.categories ?? []).join(' ')} ${game.developer}`
            .toLowerCase()
            .includes(needle)
        )
      : library.slice(0, 6);

    return pool.slice(0, 7);
  }, [library, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCursor((value) => Math.min(value + 1, Math.max(results.length - 1, 0)));
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor((value) => Math.max(value - 1, 0));
      }
      if (event.key === 'Enter' && results[cursor]) {
        event.preventDefault();
        onSelectGame(results[cursor]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, cursor, onSelectGame, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/80 px-4 pt-[12vh] backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Search the game library"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-deep neon-edge w-full max-w-2xl overflow-hidden rounded-2xl shadow-[0_50px_120px_-40px_#000]">
        <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-cyan-300" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(0);
            }}
            placeholder="Search games, genres, platforms…"
            aria-label="Search query"
            className="w-full bg-transparent font-mono text-sm text-white placeholder:text-neutral-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-neutral-500 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="font-mono text-xs text-neutral-400">No results for “{query}”</p>
              <p className="mt-1 text-[11px] text-neutral-600">Try a genre like “racing” or “open world”.</p>
            </div>
          ) : (
            results.map((game, index) => (
              <button
                key={game.id}
                onMouseEnter={() => setCursor(index)}
                onClick={() => {
                  onSelectGame(game);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                  cursor === index ? 'bg-cyan-500/12' : 'hover:bg-white/[0.04]'
                }`}
              >
                <img
                  src={game.coverImage}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-11 w-16 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-semibold text-white">
                    {game.title}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-500">
                    {game.genre} · {(game.platforms ?? []).join(' / ')}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-amber-300">
                  <Star className="h-3 w-3 fill-current" />
                  {(game.rating ?? 0).toFixed(1)}
                </span>
                {cursor === index ? (
                  <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-neutral-600" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/8 px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">
          <span className="flex items-center gap-3">
            <span>↑ ↓ navigate</span>
            <span>↵ open</span>
            <span>esc close</span>
          </span>
          <span className="text-cyan-300/70">{library.length} titles</span>
        </div>
      </div>
    </div>
  );
};
