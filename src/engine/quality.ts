import type { QualityLevel, QualityPreset } from './types';
import { storage } from './storage';

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  low: {
    level: 'low',
    label: 'Low · integrated graphics',
    antialias: false,
    pixelRatio: 1,
    shadows: false,
    shadowMapSize: 512,
    maxDynamicLights: 2,
    particles: 60,
    scenery: 0.5,
    anisotropy: 1,
  },
  medium: {
    level: 'medium',
    label: 'Medium · balanced',
    antialias: true,
    pixelRatio: 1.25,
    shadows: false,
    shadowMapSize: 1024,
    maxDynamicLights: 4,
    particles: 140,
    scenery: 0.8,
    anisotropy: 4,
  },
  high: {
    level: 'high',
    label: 'High · dedicated GPU',
    antialias: true,
    pixelRatio: 1.75,
    shadows: true,
    shadowMapSize: 1024,
    maxDynamicLights: 6,
    particles: 260,
    scenery: 1,
    anisotropy: 8,
  },
};

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  return /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua) || Boolean(coarse && window.innerWidth < 900);
}

/**
 * Picks the safest preset for the hardware. Weak or unknown hardware defaults to
 * Low so the first frame never stutters on Intel UHD / entry Android phones.
 */
export function suggestQuality(): QualityLevel {
  if (typeof navigator === 'undefined') return 'low';
  const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
  const cores = nav.hardwareConcurrency ?? 2;
  const memory = nav.deviceMemory ?? 4;
  const mobile = isMobileDevice();

  if (mobile) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  if (cores <= 4 || memory <= 4) return 'low';
  if (cores >= 8 && memory >= 8) return 'high';
  return 'medium';
}

export function loadQualityPreference(): QualityLevel {
  const stored = storage.get<QualityLevel | null>('quality', null);
  if (stored === 'low' || stored === 'medium' || stored === 'high') return stored;
  return suggestQuality();
}

export function saveQualityPreference(level: QualityLevel): void {
  storage.set('quality', level);
}

export function webglSupport(): { ok: boolean; reason?: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return { ok: false, reason: 'WebGL is not available in this browser.' };
    return { ok: true };
  } catch {
    return { ok: false, reason: 'This browser blocked WebGL.' };
  }
}
