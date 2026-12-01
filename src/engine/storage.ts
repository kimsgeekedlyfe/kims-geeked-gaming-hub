/** Namespaced, failure-tolerant browser storage used by every KimsGeeked Engine game. */
const PREFIX = 'kge:v1:';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* private mode / quota — games keep running without persistence */
  }
}

export const storage = {
  get: read,
  set: write,
  remove(key: string): void {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  },
  best(gameId: string): number {
    const value = read<number>(`best:${gameId}`, 0);
    return Number.isFinite(value) ? value : 0;
  },
  setBest(gameId: string, value: number): boolean {
    const current = read<number>(`best:${gameId}`, 0);
    if (!Number.isFinite(value) || value <= current) return false;
    write(`best:${gameId}`, value);
    return true;
  },
  bestTime(gameId: string): number {
    const value = read<number>(`bestTime:${gameId}`, 0);
    return Number.isFinite(value) && value > 0 ? value : 0;
  },
  setBestTime(gameId: string, seconds: number): boolean {
    const current = read<number>(`bestTime:${gameId}`, 0);
    if (!Number.isFinite(seconds) || seconds <= 0) return false;
    if (current > 0 && seconds >= current) return false;
    write(`bestTime:${gameId}`, Math.round(seconds * 100) / 100);
    return true;
  },
  stats(gameId: string): Record<string, number> {
    return read<Record<string, number>>(`stats:${gameId}`, {});
  },
  addStat(gameId: string, key: string, amount = 1): void {
    const stats = this.stats(gameId);
    stats[key] = (stats[key] ?? 0) + amount;
    write(`stats:${gameId}`, stats);
  },
};

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--.--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const hundredths = Math.floor((seconds % 1) * 100);
  return `${mins}:${secs.toString().padStart(2, '0')}.${hundredths.toString().padStart(2, '0')}`;
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00';
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
