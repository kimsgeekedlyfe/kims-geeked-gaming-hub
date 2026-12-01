import * as THREE from 'three';
import { InputManager } from './input';
import { AudioManager } from './audio';
import { QUALITY_PRESETS, isMobileDevice } from './quality';
import type {
  GameAction,
  GameContext,
  GameModule,
  GameResult,
  HudState,
  QualityLevel,
  QualityPreset,
} from './types';
import { disposeObject3D } from './prefabs';

export interface EngineCallbacks {
  onHud(state: HudState): void;
  onResult(result: GameResult): void;
  onActions(actions: GameAction[]): void;
  onProgress(value: number, label?: string): void;
  onAutoPause(): void;
  onFps?(fps: number, ms: number): void;
  onPerfWarning?(): void;
}

/**
 * KimsGeeked Engine — the shared runtime for every 3D game on the hub.
 *
 * This is a game framework on top of Three.js (MIT). It owns the renderer,
 * scene, clock, input, audio, quality presets, lifecycle and disposal so each
 * game only contains its own content and rules.
 */
export class KimsGeekedEngine {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly input: InputManager;
  readonly audio = new AudioManager();
  readonly context: GameContext;

  preset: QualityPreset;
  private game: GameModule | null = null;
  private callbacks: EngineCallbacks;
  private canvas: HTMLCanvasElement;
  private raf = 0;
  private running = false;
  private lastTime = 0;
  private frameCount = 0;
  private frameMs = 0;
  private fpsWindowStart = 0;
  private slowSeconds = 0;
  private perfWarned = false;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private envTexture: THREE.Texture | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private autoPausing = false;

  constructor(canvas: HTMLCanvasElement, quality: QualityLevel, callbacks: EngineCallbacks, debug = false) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.preset = QUALITY_PRESETS[quality];

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.preset.antialias,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.pixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = this.preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 900);
    this.camera.position.set(0, 3, 8);
    this.scene.background = new THREE.Color('#05070c');
    this.scene.fog = new THREE.Fog('#05070c', 50, 180);

    this.input = new InputManager(canvas.parentElement ?? canvas);

    this.context = {
      engine: this,
      scene: this.scene,
      camera: this.camera,
      renderer: this.renderer,
      input: this.input,
      audio: this.audio,
      quality: this.preset,
      isMobile: isMobileDevice(),
      debug,
      ui: {
        hud: (state) => this.callbacks.onHud(state),
        result: (result) => this.callbacks.onResult(result),
        setActions: (actions) => this.callbacks.onActions(actions),
        progress: (value, label) => this.callbacks.onProgress(value, label),
      },
    };

    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas.parentElement ?? canvas);
    }
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('blur', this.onWindowBlur);
  }

  /** Lazily builds a PMREM environment map for metallic paint / glass reflections. */
  environmentMap(): THREE.Texture | null {
    if (this.envTexture) return this.envTexture;
    try {
      const envScene = new THREE.Scene();
      const geo = new THREE.PlaneGeometry(10, 10);
      const colors = ['#0b1a2a', '#2a0b3a', '#dbeafe', '#7c3aed', '#22d3ee', '#111827'];
      colors.forEach((color, index) => {
        const mat = new THREE.MeshBasicMaterial({ color });
        const mesh = new THREE.Mesh(geo, mat);
        const angle = (index / colors.length) * Math.PI * 2;
        mesh.position.set(Math.cos(angle) * 7, index % 2 ? 4 : -2, Math.sin(angle) * 7);
        mesh.lookAt(0, 0, 0);
        mesh.scale.setScalar(index % 2 ? 4 : 2.4);
        envScene.add(mesh);
      });
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        new THREE.MeshBasicMaterial({ color: '#080b12' }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -5;
      envScene.add(floor);

      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.pmrem.compileEquirectangularShader();
      const target = this.pmrem.fromScene(envScene);
      this.envTexture = target.texture;
      this.scene.environment = this.envTexture;
      envScene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      return this.envTexture;
    } catch {
      return null;
    }
  }

  attach(game: GameModule): void {
    this.game = game;
  }

  start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.lastTime = performance.now();
    this.fpsWindowStart = this.lastTime;
    this.frameCount = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  pause(): void {
    if (!this.running) return;
    this.stop();
    this.game?.onPause?.();
    this.audio.stopEngine();
    this.audio.suspend();
    this.input.clearFrame();
  }

  resume(): void {
    if (this.disposed) return;
    this.audio.resumeContext();
    this.game?.onResume?.();
    this.start();
  }

  renderOnce(): void {
    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      /* renderer unavailable */
    }
  }

  resize = (): void => {
    if (this.disposed) return;
    const parent = this.canvas.parentElement;
    const width = Math.max(1, parent?.clientWidth ?? this.canvas.clientWidth ?? 1);
    const height = Math.max(1, parent?.clientHeight ?? this.canvas.clientHeight ?? 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.pixelRatio));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.game?.onResize?.(width, height);
  };

  setQuality(level: QualityLevel): void {
    this.preset = QUALITY_PRESETS[level];
    this.context.quality = this.preset;
    this.renderer.shadowMap.enabled = this.preset.shadows;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.pixelRatio));
    const parent = this.canvas.parentElement;
    this.renderer.setSize(
      Math.max(1, parent?.clientWidth ?? 1),
      Math.max(1, parent?.clientHeight ?? 1),
      false,
    );
    this.game?.onQualityChange?.(this.preset);
    this.renderOnce();
  }

  private onVisibility = (): void => {
    if (document.visibilityState === 'hidden') {
      if (this.running && !this.autoPausing) {
        this.autoPausing = true;
        this.callbacks.onAutoPause();
      }
    }
  };

  private onWindowBlur = (): void => {
    if (this.running && !this.autoPausing) {
      this.autoPausing = true;
      this.callbacks.onAutoPause();
    }
  };

  /** Called by the shell once it has moved to the paused state. */
  confirmAutoPaused(): void {
    this.autoPausing = false;
  }

  clearAutoPause(): void {
    this.autoPausing = false;
  }

  private tick = (): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const now = performance.now();
    const delta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(delta, 0.0001), 1 / 20);

    try {
      this.input.poll();
      this.game?.update(dt);
      this.renderer.render(this.scene, this.camera);
    } catch (error) {
      this.stop();
      this.callbacks.onResult({
        score: 0,
        scoreLabel: 'Runtime error',
        detail: [error instanceof Error ? error.message : 'Unknown render error'],
      });
      return;
    }

    this.frameCount += 1;
    this.frameMs += delta * 1000;
    if (now - this.fpsWindowStart >= 1000) {
      const fps = Math.round((this.frameCount * 1000) / (now - this.fpsWindowStart));
      const ms = this.frameMs / Math.max(1, this.frameCount);
      this.callbacks.onFps?.(fps, ms);
      if (fps < 26 && this.preset.level !== 'low') this.slowSeconds += 1;
      else this.slowSeconds = Math.max(0, this.slowSeconds - 1);
      if (this.slowSeconds >= 5 && !this.perfWarned) {
        this.perfWarned = true;
        this.callbacks.onPerfWarning?.();
      }
      this.frameCount = 0;
      this.frameMs = 0;
      this.fpsWindowStart = now;
    }
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.resize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    try {
      this.game?.dispose();
    } catch {
      /* a broken game must never block cleanup */
    }
    this.game = null;
    this.input.dispose();
    this.audio.dispose();
    disposeObject3D(this.scene);
    this.scene.clear();
    this.envTexture?.dispose();
    this.pmrem?.dispose();
    try {
      this.renderer.dispose();
      this.renderer.shadowMap.enabled = false;
    } catch {
      /* renderer already gone */
    }
  }
}
