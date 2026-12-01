import * as THREE from 'three';
import type { GameAction, GameContext, GameModule, HudState } from '../../engine/types';
import { createCar, createSky, addHemiLight, createStars } from '../../engine/prefabs';
import { storage } from '../../engine/storage';

const PAINTS: Array<{ name: string; hex: string }> = [
  { name: 'Geeked Cyan', hex: '#22d3ee' },
  { name: 'Midnight Purple', hex: '#7c3aed' },
  { name: 'Solar Amber', hex: '#f59e0b' },
  { name: 'Rosso Neon', hex: '#ef4444' },
  { name: 'Glacier White', hex: '#e2e8f0' },
  { name: 'Carbon Black', hex: '#1f2530' },
  { name: 'Acid Lime', hex: '#a3e635' },
];

const VIEWS = ['Hero', 'Front', 'Side', 'Rear', 'Interior'] as const;
type ViewName = (typeof VIEWS)[number];

const VIEW_TARGETS: Record<ViewName, { theta: number; phi: number; radius: number; interior?: boolean }> = {
  Hero: { theta: 0.72, phi: 1.16, radius: 7.2 },
  Front: { theta: 0.0, phi: 1.28, radius: 6.2 },
  Side: { theta: Math.PI / 2, phi: 1.32, radius: 6.8 },
  Rear: { theta: Math.PI, phi: 1.22, radius: 6.6 },
  Interior: { theta: Math.PI, phi: 1.45, radius: 2.2, interior: true },
};

export default function createShowroomGame(ctx: GameContext): GameModule {
  const { scene, camera, input, audio } = ctx;
  const quality = ctx.quality;
  const savedPaint = storage.get<string>('showroom:paint', PAINTS[0].hex);
  let paintIndex = Math.max(0, PAINTS.findIndex((paint) => paint.hex === savedPaint));
  let view: ViewName = 'Hero';
  let doorsOpen = false;
  let headlightsOn = true;
  let photoMode = false;
  let idleTime = 0;

  scene.background = new THREE.Color('#05060b');
  scene.fog = new THREE.Fog('#05060b', 18, 52);
  ctx.engine.renderer.toneMappingExposure = 1.15;
  ctx.engine.environmentMap();

  const sky = createSky(scene, { top: '#05060b', bottom: '#0b1220', sun: false });
  if (quality.level !== 'low') scene.add(createStars(quality.particles * 2, 200));

  /* ── Showroom architecture ── */
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshStandardMaterial({ color: '#0a0d14', metalness: 0.85, roughness: 0.28 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(5.4, 5.6, 0.26, 64),
    new THREE.MeshStandardMaterial({ color: '#0d1119', metalness: 0.92, roughness: 0.18 }),
  );
  platform.position.y = 0.13;
  scene.add(platform);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: '#0b1220',
    emissive: new THREE.Color('#22d3ee'),
    emissiveIntensity: 2.4,
    metalness: 0.6,
    roughness: 0.3,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.045, 8, 96), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.27;
  scene.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.02, 6, 72),
    new THREE.MeshStandardMaterial({
      color: '#120b1c',
      emissive: new THREE.Color('#a855f7'),
      emissiveIntensity: 1.8,
    }),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.28;
  scene.add(innerRing);

  // Backdrop wall
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 20, 16, 40, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#06080e',
      metalness: 0.4,
      roughness: 0.65,
      side: THREE.BackSide,
    }),
  );
  wall.position.y = 7;
  scene.add(wall);

  const stripMaterial = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const purpleStripMaterial = new THREE.MeshBasicMaterial({ color: '#a855f7' });
  const stripCount = quality.level === 'low' ? 8 : 16;
  for (let i = 0; i < stripCount; i += 1) {
    const angle = (i / stripCount) * Math.PI * 2;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 9, 0.1),
      i % 2 === 0 ? stripMaterial : purpleStripMaterial,
    );
    strip.position.set(Math.cos(angle) * 19.2, 6, Math.sin(angle) * 19.2);
    strip.lookAt(0, 6, 0);
    scene.add(strip);
  }

  // Ceiling light bars
  const ceiling = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.08, 0.3),
      new THREE.MeshBasicMaterial({ color: i % 2 ? '#a5f3fc' : '#e9d5ff' }),
    );
    bar.position.set(0, 7.4, -3 + i * 2);
    ceiling.add(bar);
  }
  scene.add(ceiling);

  /* ── Lighting ── */
  addHemiLight(scene, '#7dd3fc', '#0a0a12', 0.55);
  const keyLight = new THREE.SpotLight('#dbeafe', 90, 30, 0.55, 0.5, 1.4);
  keyLight.position.set(3.5, 9, 5);
  keyLight.target.position.set(0, 0.8, 0);
  scene.add(keyLight, keyLight.target);

  const rimLight = new THREE.SpotLight('#a855f7', 70, 30, 0.6, 0.6, 1.6);
  rimLight.position.set(-6, 6, -6);
  rimLight.target.position.set(0, 0.9, 0);
  scene.add(rimLight, rimLight.target);

  if (quality.level !== 'low') {
    const fill = new THREE.SpotLight('#22d3ee', 45, 26, 0.7, 0.7, 1.6);
    fill.position.set(-5, 5, 5);
    fill.target.position.set(0, 0.6, 0);
    scene.add(fill, fill.target);
    if (quality.maxDynamicLights >= 4) {
      const back = new THREE.SpotLight('#f8fafc', 40, 24, 0.55, 0.7, 1.5);
      back.position.set(4, 5, -6);
      back.target.position.set(0, 0.7, 0);
      scene.add(back, back.target);
    }
  }

  /* ── The car ── */
  const car = createCar({
    color: PAINTS[paintIndex].hex,
    accent: '#22d3ee',
    spoiler: true,
    underglow: true,
  });
  car.group.position.y = 0.26;
  scene.add(car.group);
  car.setHeadlights(headlightsOn);

  // Reflection catcher under the car
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 6.4),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.275;
  scene.add(glow);

  // Dust motes
  const moteCount = Math.round(quality.particles);
  const moteGeometry = new THREE.BufferGeometry();
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i += 1) {
    motePositions[i * 3] = (Math.random() - 0.5) * 24;
    motePositions[i * 3 + 1] = Math.random() * 7;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 24;
  }
  moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeometry,
    new THREE.PointsMaterial({
      color: '#bae6fd',
      size: 0.045,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(motes);

  /* ── Camera rig ── */
  const target = new THREE.Vector3(0, 0.95, 0);
  let theta = VIEW_TARGETS.Hero.theta;
  let phi = VIEW_TARGETS.Hero.phi;
  let radius = VIEW_TARGETS.Hero.radius;
  const desired = { theta, phi, radius };
  const current = new THREE.Vector3();

  function applyView(next: ViewName, announce = true) {
    view = next;
    const config = VIEW_TARGETS[next];
    desired.theta = config.theta;
    desired.phi = config.phi;
    desired.radius = config.radius;
    idleTime = 0;
    if (announce) audio.sfx('ui');
  }

  function setPaint(index: number) {
    paintIndex = (index + PAINTS.length) % PAINTS.length;
    car.setPaint(PAINTS[paintIndex].hex);
    storage.set('showroom:paint', PAINTS[paintIndex].hex);
    audio.sfx('select');
  }

  function toggleDoors() {
    doorsOpen = !doorsOpen;
    audio.sfx('select');
  }

  function toggleHeadlights() {
    headlightsOn = !headlightsOn;
    car.setHeadlights(headlightsOn);
    audio.sfx('ui');
  }

  function togglePhoto() {
    photoMode = !photoMode;
    audio.sfx('ui');
  }

  applyView('Hero', false);

  const actions = (): GameAction[] => [
    {
      id: 'paint',
      label: 'Paint',
      value: PAINTS[paintIndex].name,
      options: PAINTS.map((paint) => paint.name),
    },
    {
      id: 'view',
      label: 'Camera',
      value: view,
      options: [...VIEWS],
    },
    {
      id: 'headlights',
      label: 'Headlights',
      value: headlightsOn ? 'On' : 'Off',
      options: ['On', 'Off'],
    },
    {
      id: 'doors',
      label: 'Doors',
      value: doorsOpen ? 'Open' : 'Closed',
      options: ['Open', 'Closed'],
    },
    {
      id: 'photo',
      label: 'Photo mode',
      value: photoMode ? 'On' : 'Off',
      options: ['On', 'Off'],
    },
  ];

  return {
    init() {
      ctx.ui.progress(0.4, 'Preparing studio lighting');
      ctx.ui.setActions(actions());
      ctx.ui.progress(0.8, 'Polishing paint');
    },

    start() {
      audio.resume();
      ctx.ui.setActions(actions());
      ctx.ui.progress(1, 'Ready');
      ctx.ui.hud({
        objective: 'Drag to orbit · scroll to zoom · pick a paint and frame your shot',
      });
    },

    update(dt: number) {
      const drag = input.takeDrag();
      const wheel = input.takeWheel();
      if (drag.x || drag.y) {
        idleTime = 0;
        desired.theta -= drag.x * 0.006;
        desired.phi = THREE.MathUtils.clamp(desired.phi - drag.y * 0.004, 0.18, 1.48);
        theta = desired.theta;
        phi = desired.phi;
      }
      if (wheel) {
        idleTime = 0;
        desired.radius = THREE.MathUtils.clamp(desired.radius + wheel * 0.006, 2.4, 15);
      }

      if (view === 'Interior') {
        current.set(0, 1.16, 0.1);
        desired.theta = VIEW_TARGETS.Interior.theta;
        target.lerp(new THREE.Vector3(0, 1.02, 4), Math.min(1, dt * 4));
      } else {
        target.lerp(new THREE.Vector3(0, 0.95, 0), Math.min(1, dt * 3));
      }

      idleTime += dt;
      if (idleTime > 5 && view !== 'Interior' && !photoMode) {
        desired.theta += dt * 0.16;
      }

      theta += (desired.theta - theta) * Math.min(1, dt * 5);
      phi += (desired.phi - phi) * Math.min(1, dt * 5);
      radius += (desired.radius - radius) * Math.min(1, dt * 5);

      if (view === 'Interior') {
        camera.position.lerp(current, Math.min(1, dt * 6));
      } else {
        const sinPhi = Math.sin(phi);
        camera.position.lerp(
          new THREE.Vector3(
            target.x + radius * sinPhi * Math.sin(theta),
            target.y + radius * Math.cos(phi),
            target.z + radius * sinPhi * Math.cos(theta),
          ),
          Math.min(1, dt * 8),
        );
      }
      camera.lookAt(target);

      // Door animation
      const doorTarget = doorsOpen ? 1.05 : 0;
      car.doorLeft.rotation.y += (doorTarget - car.doorLeft.rotation.y) * Math.min(1, dt * 5);
      car.doorRight.rotation.y += (-doorTarget - car.doorRight.rotation.y) * Math.min(1, dt * 5);

      ringMaterial.emissiveIntensity = 2 + Math.sin(performance.now() * 0.002) * 0.5;
      motes.rotation.y += dt * 0.02;
      ceiling.rotation.y = Math.sin(performance.now() * 0.0002) * 0.02;
      if (car.underglow) {
        (car.underglow.material as THREE.MeshBasicMaterial).opacity =
          0.24 + Math.sin(performance.now() * 0.0025) * 0.08;
      }
      if (glow) {
        (glow.material as THREE.MeshBasicMaterial).color.set(PAINTS[paintIndex].hex);
      }
    },

    onAction(id: string, value?: string) {
      if (id === 'paint') {
        const index = PAINTS.findIndex((paint) => paint.name === value);
        setPaint(index >= 0 ? index : paintIndex + 1);
      } else if (id === 'view') {
        if (value && (VIEWS as readonly string[]).includes(value)) applyView(value as ViewName);
        else applyView(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]);
      } else if (id === 'headlights') {
        toggleHeadlights();
      } else if (id === 'doors') {
        toggleDoors();
      } else if (id === 'photo') {
        togglePhoto();
      }
      ctx.ui.setActions(actions());
    },

    onPause() {
      car.setHeadlights(headlightsOn);
    },

    onResume() {
      /* lights persist */
    },

    onQualityChange() {
      /* texture / particle density stays as built; presets raise pixel ratio */
    },

    onResize() {
      /* camera aspect handled by the engine */
    },

    getActions: actions,

    getHud(): HudState {
      return {
        cinematic: photoMode,
        stats: [
          { label: 'Vehicle', value: 'GT-X Concept', tone: 'cyan' },
          { label: 'Power', value: '780 hp', tone: 'purple' },
          { label: '0–100', value: '2.9 s', tone: 'amber' },
          { label: 'Top speed', value: '340 km/h', tone: 'emerald' },
        ],
        objective: `${PAINTS[paintIndex].name} · ${view} view · ${
          doorsOpen ? 'doors open' : 'doors closed'
        }`,
        banner: photoMode
          ? { text: 'Photo mode — HUD hidden, orbit freely', tone: 'info' }
          : null,
      };
    },

    dispose() {
      void sky;
      storage.set('showroom:view', view);
    },
  };
}
