import type * as THREE from 'three';
import type { KimsGeekedEngine } from './Engine';
import type { InputManager } from './input';
import type { AudioManager } from './audio';

export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualityPreset {
  level: QualityLevel;
  label: string;
  antialias: boolean;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  maxDynamicLights: number;
  particles: number;
  scenery: number;
  anisotropy: number;
}

export type StatTone = 'default' | 'cyan' | 'purple' | 'amber' | 'emerald' | 'rose';

export interface HudStat {
  label: string;
  value: string;
  tone?: StatTone;
}

export interface HudBanner {
  text: string;
  tone: 'info' | 'good' | 'warn';
}

export interface HudState {
  stats?: HudStat[];
  objective?: string;
  banner?: HudBanner | null;
  /** 0..1 objective progress; omit for no bar */
  progress?: number | null;
  /** compass heading in degrees (0 = north) for the directional indicator */
  compass?: number | null;
  /** distance label shown next to the compass */
  target?: string | null;
  /** photo / cinematic mode hides the HUD chrome */
  cinematic?: boolean;
}

export interface GameAction {
  id: string;
  label: string;
  value?: string;
  options?: string[];
  hint?: string;
}

export interface GameResult {
  score: number;
  scoreLabel: string;
  bestLabel?: string;
  detail?: string[];
}

export interface GameUi {
  hud(state: HudState): void;
  result(result: GameResult): void;
  setActions(actions: GameAction[]): void;
  progress(value: number, label?: string): void;
}

export interface GameContext {
  engine: KimsGeekedEngine;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  input: InputManager;
  audio: AudioManager;
  quality: QualityPreset;
  ui: GameUi;
  isMobile: boolean;
  debug: boolean;
}

/**
 * Every KimsGeeked Engine game implements this contract.
 * The engine owns the render loop, renderer, input, audio and disposal;
 * games only build content and react to frames.
 */
export interface GameModule {
  init(ctx: GameContext): void | Promise<void>;
  start(): void;
  update(dt: number): void;
  onPause?(): void;
  onResume?(): void;
  onQualityChange?(quality: QualityPreset): void;
  onAction?(id: string, value?: string): void;
  onRestart?(): void;
  onResize?(width: number, height: number): void;
  getHud?(): HudState;
  getActions?(): GameAction[];
  dispose(): void;
}

export interface GameDefinition {
  id: string;
  slug: string;
  title: string;
  engineLabel: string;
  genre: string;
  tagline: string;
  description: string;
  status: 'playable' | 'in-development' | 'coming-soon';
  statusLabel: string;
  accent: string;
  accentTo: string;
  icon: string;
  highlight?: string;
  bestLabel: string;
  readBest: () => string;
  /** which mobile control layer the shell renders */
  touch: 'drive' | 'drag' | 'none';
  controls: { desktop: string[]; mobile: string[]; gamepad: string[] };
  features: string[];
  notes?: string;
  load: () => Promise<{ default: (ctx: GameContext) => GameModule }>;
}
