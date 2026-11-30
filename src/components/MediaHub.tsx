import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clapperboard,
  Film,
  Heart,
  ImagePlus,
  Instagram,
  Link2,
  Loader2,
  Lock,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import type { MediaItem, MediaKind } from '../types';
import { extractYouTubeId, youTubeEmbed, youTubeThumbnail } from '../lib/youtube';
import { Reveal } from './Reveal';
import { TiltCard } from './TiltCard';
import simonAvatar from '../assets/images/simon_yegon_avatar_1786527054027.jpg';

type HubTab = 'videos' | 'shorts' | 'manage';

interface Props {
  initialTab?: HubTab;
  isCreatorLoggedIn?: boolean;
  onOpenAuth?: () => void;
}

const PROFILE = {
  name: 'Simon Kimutai Ronoh Yegon',
  handle: '@kimsgeekedlyfe',
  tagline: 'Creator of KIMS GEEKED GAMING HUB · Nairobi, Kenya 🇰🇪',
  subscribers: [
    { label: 'YouTube', value: '24.8K', icon: Youtube },
    { label: 'TikTok', value: '18.2K', icon: Film },
    { label: 'Instagram', value: '12.6K', icon: Instagram },
  ],
  socials: [
    { label: '@simply_.kim_', href: 'https://instagram.com/simply_.kim_', icon: Instagram },
    { label: '@_.kimsgeekedlyfe', href: 'https://instagram.com/_.kimsgeekedlyfe', icon: Instagram },
  ],
};

const thumbOf = (item: MediaItem): string => {
  if (item.thumbnail && item.thumbnail !== '#') return item.thumbnail;
  const id = extractYouTubeId(item.youtubeId);
  return id ? youTubeThumbnail(id) : '';
};

const readDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });

/** Grab a poster frame from a local video so uploads still get a thumbnail. */
const captureFrame = (file: File): Promise<string | null> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;

    const cleanup = () => URL.revokeObjectURL(url);
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.6, (video.duration || 1) / 3);
    };
    video.onseeked = () => {
      try {
        const width = Math.min(720, video.videoWidth || 720);
        const height = Math.round(width * ((video.videoHeight || 1280) / (video.videoWidth || 720)));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(video, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        resolve(null);
      } finally {
        cleanup();
      }
    };
    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });

/* ── Video player overlay ────────────────────────────────── */

const MediaPlayer: React.FC<{ item: MediaItem; onClose: () => void }> = ({ item, onClose }) => {
  const ytId = extractYouTubeId(item.youtubeId);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-3 backdrop-blur-xl sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
    >
      <div
        className={`glass-card relative w-full overflow-hidden rounded-3xl ${
          item.kind === 'short' ? 'max-w-sm' : 'max-w-5xl'
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`relative bg-black ${item.kind === 'short' ? 'mx-auto aspect-[9/16] max-h-[74vh]' : 'aspect-video'}`}>
          {ytId ? (
            <iframe
              src={youTubeEmbed(ytId, true)}
              title={item.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : item.mediaUrl ? (
            <video src={item.mediaUrl} controls autoPlay playsInline className="h-full w-full bg-black object-contain" />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
              Video unavailable
            </div>
          )}
        </div>

        <div className="flex items-start justify-between gap-4 border-t border-white/10 p-4 sm:p-5">
          <div className="min-w-0">
            <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-cyan-300">
              {item.kind === 'short' ? 'Short' : 'Video'} · {item.category}
            </div>
            <h3 className="mt-1 truncate font-display text-lg font-bold text-white">{item.title}</h3>
            <p className="mt-1 line-clamp-2 text-xs text-neutral-400">{item.description}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close player"
            className="btn-glass shrink-0 rounded-xl p-2.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Video card ──────────────────────────────────────────── */

const VideoCard: React.FC<{ item: MediaItem; onPlay: (item: MediaItem) => void }> = ({ item, onPlay }) => (
  <TiltCard maxTilt={6} hoverScale={1.012} className="h-full">
    <article className="game-card group flex h-full flex-col">
      <button onClick={() => onPlay(item)} className="thumb-cinema relative block aspect-video w-full text-left">
        {thumbOf(item) ? (
          <img
            src={thumbOf(item)}
            alt={`${item.title} thumbnail`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-950 to-purple-950">
            <Film className="h-8 w-8 text-cyan-300/70" />
          </div>
        )}
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white opacity-0 shadow-[0_0_40px_rgba(34,211,238,0.55)] backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:opacity-100">
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </span>
        </div>
        {item.duration && (
          <span className="absolute bottom-3 right-3 z-10 rounded-md border border-white/15 bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white backdrop-blur">
            {item.duration}
          </span>
        )}
        {item.featured && (
          <span className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full border border-amber-300/40 bg-black/70 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-amber-300 backdrop-blur">
            <Star className="h-3 w-3 fill-current" /> Featured
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300/90">{item.category}</div>
        <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold leading-snug text-white transition group-hover:text-cyan-200">
          {item.title}
        </h3>
        <div className="mt-auto flex items-center justify-between pt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-500">
          <span className="flex items-center gap-1">
            <Play className="h-3 w-3" /> {item.views || '0'} views
          </span>
          <span>{new Date(item.createdAt).toLocaleDateString()}</span>
        </div>
      </div>
    </article>
  </TiltCard>
);

/* ── Creator profile ─────────────────────────────────────── */

const CreatorProfile: React.FC<{ featured?: MediaItem; onPlay: (item: MediaItem) => void }> = ({
  featured,
  onPlay,
}) => (
  <div className="glass-card sheen overflow-hidden rounded-3xl">
    <div className="relative h-28 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(120deg,#0e7490,#6d28d9_55%,#be185d)] opacity-60" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_20%_-20%,rgba(255,255,255,0.35),transparent_55%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07070a] via-transparent to-transparent" />
    </div>

    <div className="-mt-12 px-5 pb-5">
      <div className="flex items-end gap-3">
        <span className="rounded-2xl bg-gradient-to-br from-cyan-300 to-purple-500 p-[2px] shadow-[0_0_30px_rgba(34,211,238,0.6)]">
          <img
            src={simonAvatar}
            alt={PROFILE.name}
            className="h-20 w-20 rounded-[14px] object-cover"
            loading="lazy"
          />
        </span>
        <div className="pb-1">
          <h3 className="font-display text-base font-black leading-tight text-white">{PROFILE.name}</h3>
          <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-300/80">{PROFILE.handle}</div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-neutral-400">{PROFILE.tagline}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {PROFILE.subscribers.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2 text-center">
            <Icon className="mx-auto h-3.5 w-3.5 text-cyan-300" />
            <div className="tabular mt-1 font-display text-sm font-bold text-white">{value}</div>
            <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-neutral-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {PROFILE.socials.map(({ label, href, icon: Icon }) => (
          <a
            key={href}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[9px] text-neutral-300 transition hover:border-pink-400/40 hover:text-pink-200"
          >
            <Icon className="h-3 w-3" /> {label}
          </a>
        ))}
      </div>

      {featured && (
        <button
          onClick={() => onPlay(featured)}
          className="group mt-4 block w-full overflow-hidden rounded-xl border border-white/10 text-left"
        >
          <div className="relative aspect-video">
            <img
              src={thumbOf(featured)}
              alt={featured.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <span className="absolute left-2 top-2 rounded bg-cyan-500/90 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-black">
              Featured
            </span>
            <div className="absolute inset-x-2 bottom-2">
              <div className="truncate font-display text-xs font-bold text-white">{featured.title}</div>
              <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-cyan-200/80">
                {featured.views} views
              </div>
            </div>
          </div>
        </button>
      )}
    </div>
  </div>
);

/* ── Management studio ───────────────────────────────────── */

const MediaManager: React.FC<{
  items: MediaItem[];
  isCreatorLoggedIn: boolean;
  onOpenAuth?: () => void;
  onRefresh: () => Promise<void>;
}> = ({ items, isCreatorLoggedIn, onOpenAuth, onRefresh }) => {
  const [kind, setKind] = useState<MediaKind>('video');
  const [source, setSource] = useState<'youtube' | 'upload'>('youtube');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Game Trailers');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [duration, setDuration] = useState('');
  const [featured, setFeatured] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const token = () => localStorage.getItem('geeked_creator_token') || '';
  const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });

  const uploadFile = async (blob: File | Blob, filename: string) => {
    const dataUrl = await readDataUrl(blob as File);
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ filename, dataUrl }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
    return data.url as string;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    if (!title.trim()) {
      setMessage({ tone: 'error', text: 'Give the video a title first.' });
      return;
    }

    setBusy(true);
    try {
      let youtubeId = '';
      let mediaUrl = '';
      let thumbnail = '';

      if (source === 'youtube') {
        const id = extractYouTubeId(youtubeUrl);
        if (!id) throw new Error('That YouTube link or ID could not be read.');
        youtubeId = id;
        thumbnail = youTubeThumbnail(id);
      } else {
        if (!file) throw new Error('Choose a video file to upload.');
        if (file.size > 10 * 1024 * 1024) throw new Error('Keep uploads under 10MB, or use YouTube for larger videos.');
        mediaUrl = await uploadFile(file, file.name);
        const frame = await captureFrame(file);
        const posterSource = thumbFile ? await readDataUrl(thumbFile) : frame;
        if (posterSource) {
          const posterBlob = await (await fetch(posterSource)).blob();
          thumbnail = await uploadFile(posterBlob, 'poster.jpg');
        }
      }

      const res = await fetch('/api/media', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          kind,
          title: title.trim(),
          description: description.trim(),
          category: category.trim() || 'Videos',
          source,
          youtubeId,
          mediaUrl,
          thumbnail,
          duration: duration.trim(),
          featured,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save that video.');

      setMessage({ tone: 'ok', text: 'Published to the Geeked Media Hub.' });
      setTitle('');
      setDescription('');
      setYoutubeUrl('');
      setDuration('');
      setFeatured(false);
      setFile(null);
      setThumbFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onRefresh();
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/media/${id}`, { method: 'DELETE', headers: authHeaders() });
    if (res.ok) await onRefresh();
  };

  if (!isCreatorLoggedIn) {
    return (
      <div className="glass-card mx-auto max-w-lg rounded-3xl p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/10">
          <Lock className="h-6 w-6 text-purple-300" />
        </div>
        <h3 className="mt-4 font-display text-xl font-bold text-white">Creator access required</h3>
        <p className="mt-2 text-sm text-neutral-400">
          Sign in with the creator passcode to add videos, shorts and YouTube embeds to the Geeked Media Hub.
        </p>
        {onOpenAuth && (
          <button onClick={onOpenAuth} className="btn-gloss mt-6 px-6 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
            Open creator login
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={submit} className="glass-card rounded-3xl p-5 lg:col-span-7 sm:p-6">
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-cyan-300" />
          <h3 className="font-display text-lg font-bold text-white">Publish new content</h3>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {(['video', 'short'] as MediaKind[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              className={`chip flex items-center justify-center gap-2 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                kind === option ? 'chip-active' : ''
              }`}
            >
              {option === 'video' ? <Film className="h-3.5 w-3.5" /> : <Clapperboard className="h-3.5 w-3.5" />}
              {option === 'video' ? 'Long-form video' : 'Short'}
            </button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Nairobi Cyberpunk 2088 — Gameplay reveal"
            className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 font-mono text-xs text-white placeholder:text-neutral-600 focus:border-cyan-400/60 focus:outline-none"
          />
        </label>

        <label className="mt-3 block">
          <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="What is this video about?"
            className="w-full resize-none rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white placeholder:text-neutral-600 focus:border-cyan-400/60 focus:outline-none"
          />
        </label>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Category</span>
            <input
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              list="media-categories"
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 font-mono text-[11px] text-white focus:border-cyan-400/60 focus:outline-none"
            />
            <datalist id="media-categories">
              {Array.from(new Set(items.map((item) => item.category))).map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">Duration</span>
            <input
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              placeholder="3:42"
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5 font-mono text-[11px] text-white placeholder:text-neutral-600 focus:border-cyan-400/60 focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSource('youtube')}
            className={`chip flex items-center justify-center gap-2 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
              source === 'youtube' ? 'chip-active' : ''
            }`}
          >
            <Link2 className="h-3.5 w-3.5" /> YouTube embed
          </button>
          <button
            type="button"
            onClick={() => setSource('upload')}
            className={`chip flex items-center justify-center gap-2 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
              source === 'upload' ? 'chip-active' : ''
            }`}
          >
            <Upload className="h-3.5 w-3.5" /> Local upload
          </button>
        </div>

        {source === 'youtube' ? (
          <label className="mt-3 block">
            <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
              YouTube link or video ID
            </span>
            <input
              value={youtubeUrl}
              onChange={(event) => setYoutubeUrl(event.target.value)}
              placeholder="https://youtube.com/watch?v=…"
              className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 font-mono text-[11px] text-white placeholder:text-neutral-600 focus:border-cyan-400/60 focus:outline-none"
            />
          </label>
        ) : (
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                Video file (max 10MB)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 font-mono text-[11px] text-neutral-300 file:mr-3 file:rounded-md file:border-0 file:bg-cyan-500/20 file:px-3 file:py-1.5 file:font-mono file:text-[10px] file:uppercase file:tracking-[0.12em] file:text-cyan-200"
              />
            </label>
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
                <ImagePlus className="h-3 w-3" /> Optional poster image
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setThumbFile(event.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 font-mono text-[11px] text-neutral-300 file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:font-mono file:text-[10px] file:uppercase file:tracking-[0.12em] file:text-white"
              />
            </label>
            <p className="font-mono text-[9px] leading-relaxed text-neutral-500">
              Local files are stored on the server. On Vercel use a YouTube link so the video survives deployments.
            </p>
          </div>
        )}

        <label className="mt-4 flex cursor-pointer items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400">
          <input
            type="checkbox"
            checked={featured}
            onChange={(event) => setFeatured(event.target.checked)}
            className="h-4 w-4 accent-cyan-400"
          />
          Feature this on the hub
        </label>

        {message && (
          <div
            className={`mt-4 rounded-xl border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] ${
              message.tone === 'ok'
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                : 'border-red-400/40 bg-red-500/10 text-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="btn-gloss mt-5 flex w-full items-center justify-center gap-2 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          {busy ? 'Publishing…' : 'Publish to Media Hub'}
        </button>
      </form>

      <div className="glass-card rounded-3xl p-5 lg:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white">Library ({items.length})</h3>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">Live</span>
        </div>
        <div className="no-scrollbar mt-4 max-h-[560px] space-y-2 overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2 transition hover:border-cyan-400/30"
            >
              <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10">
                {thumbOf(item) ? (
                  <img src={thumbOf(item)} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="h-full w-full bg-white/5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-[11px] font-bold text-white">{item.title}</div>
                <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-neutral-500">
                  {item.kind} · {item.category}
                </div>
              </div>
              <button
                onClick={() => remove(item.id)}
                aria-label={`Delete ${item.title}`}
                className="rounded-lg p-2 text-neutral-500 transition hover:bg-red-500/10 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {items.length === 0 && (
            <p className="py-8 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              No media yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Main hub ────────────────────────────────────────────── */

export const MediaHub: React.FC<Props> = ({ initialTab = 'videos', isCreatorLoggedIn = false, onOpenAuth }) => {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [active, setActive] = useState<MediaItem | null>(null);

  useEffect(() => setTab(initialTab), [initialTab]);

  const load = useCallback(async () => {
    try {
      const token = localStorage.getItem('geeked_creator_token');
      const res = await fetch('/api/media', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (Array.isArray(data)) setItems(data);
    } catch (err) {
      console.error('Media load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, isCreatorLoggedIn]);

  const videos = useMemo(() => items.filter((item) => item.kind === 'video'), [items]);
  const shorts = useMemo(() => items.filter((item) => item.kind === 'short'), [items]);
  const featured = useMemo(
    () => items.find((item) => item.featured && item.kind === 'video') || videos[0],
    [items, videos]
  );
  const featuredShort = useMemo(
    () => items.find((item) => item.featured && item.kind === 'short') || shorts[0],
    [items, shorts]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(videos.map((item) => item.category)))],
    [videos]
  );

  const needle = query.trim().toLowerCase();
  const matches = (item: MediaItem) =>
    !needle ||
    [item.title, item.description, item.category].join(' ').toLowerCase().includes(needle);

  const filteredVideos = videos.filter(
    (item) => matches(item) && (category === 'All' || item.category === category)
  );
  const filteredShorts = shorts.filter(matches);

  const tabs: { id: HubTab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: 'videos', label: 'Videos', icon: Film, count: videos.length },
    { id: 'shorts', label: 'Shorts', icon: Clapperboard, count: shorts.length },
    { id: 'manage', label: 'Studio', icon: Plus },
  ];

  return (
    <section id="media-hub" className="relative px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-80 w-[46rem] -translate-x-1/2 rounded-full bg-purple-600/12 blur-[140px]" />
        <div className="absolute left-0 top-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        {/* Header */}
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2 text-cyan-300">
              <Clapperboard className="h-3.5 w-3.5" />
              Geeked Media Hub
            </div>
            <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              <span className="text-gloss">Every frame of the</span>{' '}
              <span className="text-gradient-neon">Geeked universe</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-400">
              Trailers, devlogs and vertical shorts from the studio floor — all in one cinematic hub.
            </p>
          </div>

          <div className="relative w-full md:max-w-xs">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search videos, shorts, topics…"
              aria-label="Search Geeked Media Hub"
              className="w-full rounded-xl border border-white/10 bg-black/50 py-3 pl-11 pr-9 font-mono text-xs text-white placeholder:text-neutral-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/25"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </Reveal>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`chip flex items-center gap-2 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                tab === id ? 'chip-active' : ''
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {typeof count === 'number' && <span className="text-[9px] opacity-70">{count}</span>}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            {tab === 'videos' && (
              <>
                {featured && !needle && (
                  <Reveal>
                    <TiltCard maxTilt={4} hoverScale={1.005}>
                      <button
                        onClick={() => setActive(featured)}
                        className="game-card group block w-full overflow-hidden rounded-3xl text-left"
                      >
                        <div className="thumb-cinema relative aspect-[16/8]">
                          <img
                            src={thumbOf(featured)}
                            alt={featured.title}
                            className="h-full w-full object-cover transition-transform duration-[900ms] group-hover:scale-105"
                          />
                          <div className="absolute inset-0 z-10 flex flex-col justify-end p-5 sm:p-7">
                            <span className="mb-2 w-fit rounded-full border border-amber-300/40 bg-black/60 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-amber-300 backdrop-blur">
                              Featured film
                            </span>
                            <h2 className="font-display text-xl font-black leading-tight text-white sm:text-3xl">
                              {featured.title}
                            </h2>
                            <p className="mt-1 line-clamp-1 max-w-xl text-xs text-neutral-300 sm:text-sm">
                              {featured.description}
                            </p>
                            <div className="mt-3 flex items-center gap-3">
                              <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-black">
                                <Play className="h-3.5 w-3.5 fill-current" /> Play now
                              </span>
                              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                {featured.views} views · {featured.duration}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    </TiltCard>
                  </Reveal>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {categories.map((item) => (
                    <button
                      key={item}
                      onClick={() => setCategory(item)}
                      aria-pressed={category === item}
                      className={`chip px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] ${
                        category === item ? 'chip-active' : ''
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={index} className="glass-card overflow-hidden rounded-2xl">
                        <div className="skeleton aspect-video w-full" />
                        <div className="space-y-2 p-4">
                          <div className="skeleton h-3 w-3/4 rounded-full" />
                          <div className="skeleton h-2 w-1/2 rounded-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredVideos.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {filteredVideos.map((item, index) => (
                      <Reveal key={item.id} delay={Math.min(index, 6) * 60}>
                        <VideoCard item={item} onPlay={setActive} />
                      </Reveal>
                    ))}
                  </div>
                ) : (
                  <div className="glass-card flex flex-col items-center gap-3 rounded-2xl p-12 text-center">
                    <Search className="h-6 w-6 text-cyan-300" />
                    <h3 className="font-display text-lg font-bold text-white">No videos match that search</h3>
                    <p className="text-sm text-neutral-400">Try another topic or clear the filters.</p>
                  </div>
                )}
              </>
            )}

            {tab === 'shorts' && (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
                    <Clapperboard className="h-3.5 w-3.5" /> Swipe the feed
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-500">
                    {filteredShorts.length} shorts
                  </span>
                </div>

                {filteredShorts.length > 0 ? (
                  <div className="relative mx-auto no-scrollbar h-[72vh] w-full max-w-[400px] snap-y snap-mandatory overflow-y-auto rounded-3xl">
                    {filteredShorts.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setActive(item)}
                        className="group relative mb-4 block aspect-[9/16] w-full snap-start overflow-hidden rounded-3xl border border-white/10 text-left shadow-[0_30px_80px_-40px_#000]"
                      >
                        <img
                          src={thumbOf(item)}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/30" />
                        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-cyan-200 backdrop-blur">
                          <Sparkles className="h-3 w-3" /> Short
                        </div>
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-cyan-300/90">
                            {item.category}
                          </div>
                          <h3 className="mt-1 font-display text-lg font-black leading-snug text-white">{item.title}</h3>
                          <p className="mt-1 line-clamp-2 text-xs text-neutral-300">{item.description}</p>
                          <div className="mt-3 flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                            <span className="flex items-center gap-1">
                              <Heart className="h-3 w-3" /> {item.views}
                            </span>
                            <span>{item.duration}</span>
                            <span className="ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur">
                              <Play className="ml-0.5 h-4 w-4 fill-current text-white" />
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl p-12 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-400">
                    No shorts match that search
                  </div>
                )}
              </>
            )}

            {tab === 'manage' && (
              <MediaManager
                items={items}
                isCreatorLoggedIn={isCreatorLoggedIn}
                onOpenAuth={onOpenAuth}
                onRefresh={load}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5 lg:col-span-4">
            <CreatorProfile featured={featured} onPlay={setActive} />

            <div className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
                <Star className="h-3.5 w-3.5" /> Most watched short
              </div>
              {featuredShort ? (
                <button onClick={() => setActive(featuredShort)} className="group mt-3 block w-full text-left">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10">
                    <img
                      src={thumbOf(featuredShort)}
                      alt={featuredShort.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                    <span className="absolute bottom-2 left-2 font-mono text-[9px] uppercase tracking-[0.14em] text-cyan-200">
                      {featuredShort.views} views
                    </span>
                  </div>
                  <div className="mt-2 font-display text-xs font-bold text-white group-hover:text-cyan-200">
                    {featuredShort.title}
                  </div>
                </button>
              ) : (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">No shorts yet</p>
              )}
            </div>

            <div className="glass-card rounded-3xl p-5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300">
                <Users className="h-3.5 w-3.5" /> Join the community
              </div>
              <p className="mt-3 text-xs leading-relaxed text-neutral-400">
                Follow the studio for alpha drops, devlogs and community game nights.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {PROFILE.socials.map(({ label, href, icon: Icon }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-glass flex items-center gap-2 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em]"
                  >
                    <Icon className="h-3.5 w-3.5 text-pink-300" /> {label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {active && <MediaPlayer item={active} onClose={() => setActive(null)} />}
    </section>
  );
};
