import * as THREE from 'three';
import type { GameAction, GameContext, GameModule, HudState } from '../../engine/types';
import {
  addDirectionalLight,
  addHemiLight,
  asphaltTexture,
  buildingTextures,
  canvasTexture,
  createCar,
  createSky,
  createStars,
  createTrafficCar,
} from '../../engine/prefabs';
import { formatClock, formatTime, storage } from '../../engine/storage';

const ROAD_CENTERS = [-60, 0, 60];
const ROAD_HALF = 8;
const WORLD_LIMIT = 112;
const MISSION_TIME = 150;
const ORB_COUNT = 6;

const CHECKPOINTS: Array<[number, number]> = [
  [-60, -60],
  [0, -60],
  [60, 0],
  [0, 60],
  [-60, 0],
  [0, 0],
];

const ORB_SPOTS: Array<[number, number]> = [
  [-34, -34],
  [34, -34],
  [34, 34],
  [-34, 34],
  [90, 0],
  [0, 90],
];

const EVENING = {
  top: '#04060f',
  bottom: '#141a30',
  fog: '#050810',
  fogNear: 55,
  fogFar: 250,
  sun: 0.55,
  sunColor: '#93c5fd',
  hemi: 0.35,
  windows: 1.15,
  lamp: '#bae6fd',
  exposure: 1.05,
};

const DAY = {
  top: '#4f8fd6',
  bottom: '#d8ecff',
  fog: '#c9def5',
  fogNear: 90,
  fogFar: 330,
  sun: 2.1,
  sunColor: '#fff6e2',
  hemi: 1.0,
  windows: 0.12,
  lamp: '#64748b',
  exposure: 0.95,
};

interface BuildingCollider {
  x: number;
  z: number;
  hx: number;
  hz: number;
}

export default function createOpenWorldGame(ctx: GameContext): GameModule {
  const { scene, camera, input, audio } = ctx;
  const quality = ctx.quality;

  scene.background = new THREE.Color('#050810');
  scene.fog = new THREE.Fog(EVENING.fog, EVENING.fogNear, EVENING.fogFar);
  ctx.engine.renderer.toneMappingExposure = EVENING.exposure;

  const sky = createSky(scene, { top: EVENING.top, bottom: EVENING.bottom, sun: false });
  if (quality.level !== 'low') scene.add(createStars(240, 260));

  const hemi = addHemiLight(scene, '#93c5fd', '#050810', EVENING.hemi);
  const sun = addDirectionalLight(scene, {
    color: EVENING.sunColor,
    intensity: EVENING.sun,
    position: [70, 110, 40],
    shadows: false,
  });

  /* ── Ground + roads ── */
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshStandardMaterial({ color: '#0b1119', roughness: 0.95, metalness: 0.02 }),
  );
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.08;
  scene.add(base);

  const asphalt = asphaltTexture(1, 18);
  asphalt.anisotropy = quality.anisotropy;
  const roadMaterial = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.82, metalness: 0.12 });
  const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: '#1a2331', roughness: 0.8 });

  for (const z of ROAD_CENTERS) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(240, ROAD_HALF * 2), roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, z);
    scene.add(road);
    for (const side of [-1, 1]) {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(240, 0.16, 1.4), sidewalkMaterial);
      kerb.position.set(0, 0.06, z + side * (ROAD_HALF + 0.7));
      scene.add(kerb);
    }
  }
  for (const x of ROAD_CENTERS) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, 240), roadMaterial);
    road.rotation.x = -Math.PI / 2;
    road.position.set(x, 0.011, 0);
    scene.add(road);
    for (const side of [-1, 1]) {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 240), sidewalkMaterial);
      kerb.position.set(x + side * (ROAD_HALF + 0.7), 0.06, 0);
      scene.add(kerb);
    }
  }

  // Lane dashes
  const dashMaterial = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
  const dashGeometry = new THREE.BoxGeometry(0.22, 0.02, 2.6);
  const dashPositions: Array<{ x: number; z: number; rot: number }> = [];
  for (const z of ROAD_CENTERS) {
    for (let x = -114; x <= 114; x += 9) {
      if (ROAD_CENTERS.some((cx) => Math.abs(cx - x) < ROAD_HALF)) continue;
      dashPositions.push({ x, z, rot: 0 });
    }
  }
  for (const x of ROAD_CENTERS) {
    for (let z = -114; z <= 114; z += 9) {
      if (ROAD_CENTERS.some((cz) => Math.abs(cz - z) < ROAD_HALF)) continue;
      dashPositions.push({ x, z, rot: Math.PI / 2 });
    }
  }
  const dashes = new THREE.InstancedMesh(dashGeometry, dashMaterial, dashPositions.length);
  const dummy = new THREE.Object3D();
  dashPositions.forEach((dash, index) => {
    dummy.position.set(dash.x, 0.03, dash.z);
    dummy.rotation.set(0, dash.rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashes.setMatrixAt(index, dummy.matrix);
  });
  dashes.instanceMatrix.needsUpdate = true;
  scene.add(dashes);

  /* ── Buildings (instanced, low draw-call city) ── */
  const variants = [0, 1, 2, 3].map((variant) => {
    const { map, emissiveMap } = buildingTextures(variant);
    return new THREE.MeshStandardMaterial({
      map,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap,
      emissiveIntensity: EVENING.windows,
      roughness: 0.72,
      metalness: 0.18,
    });
  });

  const placements: Array<{ x: number; z: number; w: number; d: number; h: number; variant: number }> = [];
  const colliders: BuildingCollider[] = [];
  const parkBlocks = new Set(['30:-30', '-30:30']);

  for (const blockX of [-90, -30, 30, 90]) {
    for (const blockZ of [-90, -30, 30, 90]) {
      if (parkBlocks.has(`${blockX}:${blockZ}`)) continue;
      const count = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i += 1) {
        const w = 9 + Math.random() * 10;
        const d = 9 + Math.random() * 10;
        const x = blockX + (Math.random() - 0.5) * (36 - w);
        const z = blockZ + (Math.random() - 0.5) * (36 - d);
        // keep a clear sidewalk margin from every road
        const tooClose = ROAD_CENTERS.some(
          (rx) => Math.abs(x - rx) < ROAD_HALF + 4 + w / 2,
        ) || ROAD_CENTERS.some((rz) => Math.abs(z - rz) < ROAD_HALF + 4 + d / 2);
        if (tooClose) continue;
        const h = 8 + Math.random() * (i === 0 ? 34 : 18);
        placements.push({ x, z, w, d, h, variant: Math.floor(Math.random() * variants.length) });
        colliders.push({ x, z, hx: w / 2, hz: d / 2 });
      }
    }
  }

  variants.forEach((material, variant) => {
    const subset = placements.filter((building) => building.variant === variant);
    if (!subset.length) return;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, subset.length);
    subset.forEach((building, index) => {
      dummy.position.set(building.x, building.h / 2, building.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(building.w, building.h, building.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  });

  // Rooftop accent lights
  const roofMaterial = new THREE.MeshBasicMaterial({ color: '#a855f7' });
  const roofCount = Math.min(placements.length, 72);
  const roofs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofMaterial, roofCount);
  for (let i = 0; i < roofCount; i += 1) {
    const building = placements[i];
    dummy.position.set(building.x, building.h + 0.35, building.z);
    dummy.scale.set(building.w * 0.9, 0.18, 0.4);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
  }
  roofs.instanceMatrix.needsUpdate = true;
  scene.add(roofs);

  /* ── Park block ── */
  const grass = canvasTexture(
    'park-grass',
    (ctx2, size) => {
      ctx2.fillStyle = '#12351f';
      ctx2.fillRect(0, 0, size, size);
      for (let i = 0; i < 2400; i += 1) {
        ctx2.fillStyle = `rgba(${40 + Math.random() * 40},${100 + Math.random() * 70},${
          50 + Math.random() * 40
        },0.5)`;
        ctx2.fillRect(Math.random() * size, Math.random() * size, 2, 2);
      }
    },
    256,
  );
  grass.repeat.set(4, 4);
  const park = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }),
  );
  park.rotation.x = -Math.PI / 2;
  park.position.set(30, 0.02, -30);
  scene.add(park);

  const fountainBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.6, 0.7, 24),
    new THREE.MeshStandardMaterial({ color: '#1b2532', roughness: 0.7 }),
  );
  fountainBase.position.set(30, 0.35, -30);
  scene.add(fountainBase);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(3.8, 24),
    new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      metalness: 0.9,
      roughness: 0.08,
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.25,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(30, 0.72, -30);
  scene.add(water);

  // Trees
  const treeSpots: Array<[number, number]> = [
    [16, -22], [24, -16], [40, -22], [44, -36], [20, -40], [36, -44],
    [-30, 30], [-24, 36], [-38, 26], [-44, 38],
  ];
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.3, 2.4, 6),
    new THREE.MeshStandardMaterial({ color: '#243224' }),
    treeSpots.length,
  );
  const leaves = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.9, 4.6, 7),
    new THREE.MeshStandardMaterial({ color: '#14532d', emissive: new THREE.Color('#052e16'), emissiveIntensity: 0.4 }),
    treeSpots.length,
  );
  treeSpots.forEach(([x, z], index) => {
    dummy.position.set(x, 1.2, z);
    dummy.scale.setScalar(0.9 + Math.random() * 0.4);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.updateMatrix();
    trunk.setMatrixAt(index, dummy.matrix);
    dummy.position.y = 3.8;
    dummy.updateMatrix();
    leaves.setMatrixAt(index, dummy.matrix);
  });
  trunk.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;
  scene.add(trunk, leaves);

  /* ── Street lights ── */
  const lampSpots: Array<{ x: number; z: number; rot: number }> = [];
  for (const z of ROAD_CENTERS) {
    for (let x = -108; x <= 108; x += 24) {
      if (ROAD_CENTERS.some((cx) => Math.abs(cx - x) < ROAD_HALF + 2)) continue;
      lampSpots.push({ x, z: z + ROAD_HALF + 1.4, rot: 0 });
    }
  }
  for (const x of ROAD_CENTERS) {
    for (let z = -108; z <= 108; z += 24) {
      if (ROAD_CENTERS.some((cz) => Math.abs(cz - z) < ROAD_HALF + 2)) continue;
      lampSpots.push({ x: x + ROAD_HALF + 1.4, z, rot: Math.PI / 2 });
    }
  }
  const poleMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.16, 7, 6),
    new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.5, roughness: 0.5 }),
    lampSpots.length,
  );
  const lampMaterial = new THREE.MeshBasicMaterial({ color: EVENING.lamp });
  const lampMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.16, 0.4), lampMaterial, lampSpots.length);
  lampSpots.forEach((spot, index) => {
    dummy.position.set(spot.x, 3.5, spot.z);
    dummy.rotation.set(0, spot.rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleMesh.setMatrixAt(index, dummy.matrix);
    dummy.position.set(spot.x, 7.05, spot.z);
    dummy.updateMatrix();
    lampMesh.setMatrixAt(index, dummy.matrix);
  });
  poleMesh.instanceMatrix.needsUpdate = true;
  lampMesh.instanceMatrix.needsUpdate = true;
  scene.add(poleMesh, lampMesh);

  /* ── Player car ── */
  const car = createCar({ color: '#22d3ee', accent: '#a855f7', underglow: true });
  car.group.position.set(0, 0, 0);
  scene.add(car.group);
  car.setHeadlights(true);

  /* ── Mission markers ── */
  const checkpointGroup = new THREE.Group();
  const ringMeshes: THREE.Mesh[] = CHECKPOINTS.map(([x, z]) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.16, 6, 40),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 }),
    );
    ring.position.set(x, 4.2, z);
    ring.rotation.y = Math.PI / 2;
    checkpointGroup.add(ring);
    return ring;
  });
  scene.add(checkpointGroup);

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 16, 16, 1, true), beamMaterial);
  beam.position.set(CHECKPOINTS[0][0], 8, CHECKPOINTS[0][1]);
  scene.add(beam);

  const orbGroup = new THREE.Group();
  const orbs: THREE.Mesh[] = ORB_SPOTS.slice(0, ORB_COUNT).map(([x, z]) => {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.6,
        metalness: 0.4,
        roughness: 0.25,
      }),
    );
    orb.position.set(x, 1.6, z);
    orbGroup.add(orb);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.05, 6, 24),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.6 }),
    );
    halo.position.copy(orb.position);
    halo.rotation.x = Math.PI / 2;
    orbGroup.add(halo);
    return orb;
  });
  scene.add(orbGroup);

  /* ── Traffic ── */
  const traffic: Array<{
    mesh: THREE.Group;
    axis: 'x' | 'z';
    coord: number;
    dir: number;
    lane: number;
    speed: number;
  }> = [];
  const trafficColors = ['#f43f5e', '#a855f7', '#f59e0b', '#38bdf8', '#e2e8f0', '#84cc16'];
  const trafficCount = quality.level === 'low' ? 5 : 8;
  for (let i = 0; i < trafficCount; i += 1) {
    const axis = i % 2 === 0 ? 'x' : 'z';
    const coord = ROAD_CENTERS[i % ROAD_CENTERS.length];
    const lane = i % 2 === 0 ? -3.2 : 3.2;
    const mesh = createTrafficCar(trafficColors[i % trafficColors.length]);
    const start = -100 + Math.random() * 200;
    traffic.push({ mesh, axis, coord, dir: i % 4 < 2 ? 1 : -1, lane, speed: 9 + Math.random() * 6 });
    if (axis === 'x') mesh.position.set(start, 0, coord + lane);
    else mesh.position.set(coord + lane, 0, start);
    mesh.rotation.y = axis === 'x' ? (i % 4 < 2 ? Math.PI / 2 : -Math.PI / 2) : i % 4 < 2 ? 0 : Math.PI;
    scene.add(mesh);
  }

  /* ── State ── */
  const state = {
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    heading: 0,
    steer: 0,
    speed: 0,
    phase: 'countdown' as 'countdown' | 'running' | 'finished',
    countdown: 3.5,
    lastCount: 4,
    timeLeft: MISSION_TIME,
    elapsed: 0,
    checkpoint: 0,
    orbsCollected: 0,
    orbTaken: ORB_SPOTS.map(() => false),
    preset: 'evening' as 'evening' | 'day',
    cameraMode: 'chase' as 'chase' | 'hood',
    collisionCooldown: 0,
    bestTime: storage.bestTime('openworld'),
    drift: 0,
  };

  const camPos = new THREE.Vector3(0, 4, 12);
  const camTarget = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  let cameraReady = false;

  function applyPreset(preset: 'evening' | 'day') {
    state.preset = preset;
    const config = preset === 'day' ? DAY : EVENING;
    sky.setColors(config.top, config.bottom);
    sky.setSun(preset === 'day');
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set(config.fog);
      scene.fog.near = config.fogNear;
      scene.fog.far = config.fogFar;
    }
    scene.background = new THREE.Color(config.fog);
    hemi.intensity = config.hemi;
    sun.intensity = config.sun;
    sun.color.set(config.sunColor);
    variants.forEach((material) => {
      material.emissiveIntensity = config.windows;
    });
    lampMaterial.color.set(config.lamp);
    ctx.engine.renderer.toneMappingExposure = config.exposure;
    storage.set('openworld:preset', preset);
    audio.sfx('ui');
    ctx.ui.setActions(actions());
  }

  function resetMission() {
    state.x = 0;
    state.z = 0;
    state.vx = 0;
    state.vz = 0;
    state.heading = 0;
    state.speed = 0;
    state.phase = 'countdown';
    state.countdown = 3.5;
    state.lastCount = 4;
    state.timeLeft = MISSION_TIME;
    state.elapsed = 0;
    state.checkpoint = 0;
    state.orbsCollected = 0;
    state.orbTaken = ORB_SPOTS.map(() => false);
    orbs.forEach((orb, index) => {
      orb.visible = true;
      const halo = orbGroup.children[index * 2 + 1];
      if (halo) halo.visible = true;
    });
    ringMeshes.forEach((ring) => {
      ring.visible = true;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.85;
    });
    car.group.position.set(0, 0, 0);
    car.group.rotation.set(0, 0, 0);
    cameraReady = false;
    updateTarget();
  }

  function updateTarget() {
    const target =
      state.checkpoint < CHECKPOINTS.length
        ? CHECKPOINTS[state.checkpoint]
        : CHECKPOINTS[CHECKPOINTS.length - 1];
    beam.position.set(target[0], 8, target[1]);
    ringMeshes.forEach((ring, index) => {
      ring.visible = index === state.checkpoint;
    });
  }

  function finishMission(success: boolean) {
    if (state.phase === 'finished') return;
    state.phase = 'finished';
    if (success) {
      const newBest = storage.setBestTime('openworld', state.elapsed);
      if (newBest) state.bestTime = state.elapsed;
      audio.sfx('success');
      ctx.ui.result({
        score: Math.round(state.elapsed * 100) / 100,
        scoreLabel: 'Run time (seconds)',
        bestLabel: `Best run ${formatTime(state.bestTime || state.elapsed)}`,
        detail: [
          '6 checkpoints cleared',
          `${state.orbsCollected} / ${ORB_COUNT} data orbs collected`,
          `Time left: ${formatClock(state.timeLeft)}`,
          `Preset: ${state.preset}`,
        ],
      });
    } else {
      audio.sfx('fail');
      ctx.ui.result({
        score: state.checkpoint,
        scoreLabel: 'Checkpoints cleared',
        bestLabel: `Best run ${formatTime(state.bestTime)}`,
        detail: ['Time expired before the final checkpoint', 'Restart to try a faster line'],
      });
    }
  }

  const actions = (): GameAction[] => [
    { id: 'time', label: 'Time of day', value: state.preset === 'day' ? 'Day' : 'Evening', options: ['Evening', 'Day'] },
    { id: 'camera', label: 'Camera', value: state.cameraMode === 'chase' ? 'Chase' : 'Hood', options: ['Chase', 'Hood'] },
  ];

  return {
    init() {
      ctx.ui.progress(0.35, 'Zoning the city');
      applyPreset(storage.get<'evening' | 'day'>('openworld:preset', 'evening') ?? 'evening');
      ctx.ui.progress(0.75, 'Spawning traffic');
      resetMission();
      ctx.ui.setActions(actions());
    },

    start() {
      audio.resume();
      audio.startEngine();
      resetMission();
      ctx.ui.setActions(actions());
      ctx.ui.progress(1, 'Ready');
    },

    onRestart() {
      audio.sfx('ui');
      resetMission();
      audio.stopEngine();
      audio.startEngine();
    },

    update(dt: number) {
      if (input.consume('restart')) {
        this.onRestart?.();
        return;
      }
      if (input.consume('camera')) {
        state.cameraMode = state.cameraMode === 'chase' ? 'hood' : 'chase';
        cameraReady = false;
        ctx.ui.setActions(actions());
      }

      if (state.phase === 'countdown') {
        state.countdown -= dt;
        const count = Math.ceil(state.countdown);
        if (count < state.lastCount && count > 0) {
          state.lastCount = count;
          audio.sfx('countdown');
        }
        if (state.countdown <= 0) {
          state.phase = 'running';
          audio.sfx('go');
        }
      }

      const canDrive = state.phase === 'running';
      const throttle = canDrive ? input.throttle() : 0;
      const brake = canDrive ? input.brake() : 1;
      const steerInput = canDrive ? input.steer() : 0;
      const handbrake = canDrive && input.isDown('handbrake');

      if (canDrive) {
        state.elapsed += dt;
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        if (state.timeLeft <= 0) finishMission(false);
      }

      const steerLimit = 1 - Math.min(0.6, Math.abs(state.speed) / 60);
      state.steer += (steerInput - state.steer) * Math.min(1, dt * 9);
      state.heading += state.steer * 1.9 * steerLimit * dt * Math.min(1, Math.abs(state.speed) / 5);
      forward.set(Math.sin(state.heading), 0, Math.cos(state.heading));
      right.set(forward.z, 0, -forward.x);

      const forwardSpeed = state.vx * forward.x + state.vz * forward.z;
      const lateralSpeed = state.vx * right.x + state.vz * right.z;
      let accel = 0;
      if (throttle > 0) accel += 20 * throttle;
      if (brake > 0) accel -= forwardSpeed > 0.5 ? 30 * brake : 9 * brake;
      if (handbrake) accel -= 8;

      const newForward = THREE.MathUtils.clamp(forwardSpeed + accel * dt, -12, 44);
      const grip = handbrake ? 2.4 : 8;
      const lateralAfter = lateralSpeed * Math.exp(-grip * dt);
      state.drift = Math.min(1, Math.abs(lateralAfter) / 8);
      const drag = Math.exp(-0.45 * dt);
      state.vx = forward.x * newForward * drag + right.x * lateralAfter;
      state.vz = forward.z * newForward * drag + right.z * lateralAfter;
      state.speed = forwardSpeed;
      state.x += state.vx * dt;
      state.z += state.vz * dt;

      // Building collisions (circle vs axis-aligned box)
      for (const collider of colliders) {
        const dx = state.x - collider.x;
        const dz = state.z - collider.z;
        const overlapX = collider.hx + 1.5 - Math.abs(dx);
        const overlapZ = collider.hz + 1.5 - Math.abs(dz);
        if (overlapX > 0 && overlapZ > 0) {
          if (overlapX < overlapZ) {
            state.x += Math.sign(dx || 1) * overlapX;
            state.vx *= -0.18;
          } else {
            state.z += Math.sign(dz || 1) * overlapZ;
            state.vz *= -0.18;
          }
          if (state.collisionCooldown <= 0 && Math.abs(state.speed) > 5) {
            audio.sfx('collision');
            state.collisionCooldown = 0.5;
          }
          state.speed *= 0.7;
        }
      }
      state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);

      // World bounds
      if (Math.abs(state.x) > WORLD_LIMIT || Math.abs(state.z) > WORLD_LIMIT) {
        state.x = THREE.MathUtils.clamp(state.x, -WORLD_LIMIT, WORLD_LIMIT);
        state.z = THREE.MathUtils.clamp(state.z, -WORLD_LIMIT, WORLD_LIMIT);
        state.vx *= -0.2;
        state.vz *= -0.2;
      }

      // Traffic
      traffic.forEach((vehicle) => {
        const position = vehicle.mesh.position;
        if (vehicle.axis === 'x') {
          position.x += vehicle.speed * vehicle.dir * dt;
          if (position.x > 118) position.x = -118;
          if (position.x < -118) position.x = 118;
        } else {
          position.z += vehicle.speed * vehicle.dir * dt;
          if (position.z > 118) position.z = -118;
          if (position.z < -118) position.z = 118;
        }
        const tdx = position.x - state.x;
        const tdz = position.z - state.z;
        if (Math.hypot(tdx, tdz) < 3.2) {
          state.vx *= 0.35;
          state.vz *= 0.35;
          if (state.collisionCooldown <= 0) {
            audio.sfx('collision');
            state.collisionCooldown = 0.6;
          }
        }
      });

      // Checkpoint mission
      if (canDrive) {
        const target = CHECKPOINTS[state.checkpoint];
        if (target) {
          const distance = Math.hypot(state.x - target[0], state.z - target[1]);
          if (distance < 6) {
            state.checkpoint += 1;
            audio.sfx('checkpoint');
            if (state.checkpoint >= CHECKPOINTS.length) finishMission(true);
            else updateTarget();
          }
        }
        orbs.forEach((orb, index) => {
          if (state.orbTaken[index] || !orb.visible) return;
          if (Math.hypot(state.x - orb.position.x, state.z - orb.position.z) < 3) {
            state.orbTaken[index] = true;
            state.orbsCollected += 1;
            orb.visible = false;
            const halo = orbGroup.children[index * 2 + 1];
            if (halo) halo.visible = false;
            storage.addStat('openworld', 'orbs');
            audio.sfx('success');
          }
        });
      }

      // Car visuals
      car.group.position.set(state.x, 0, state.z);
      car.group.rotation.y = state.heading;
      car.group.rotation.z = THREE.MathUtils.lerp(car.group.rotation.z, -state.steer * 0.05, dt * 6);
      car.wheels.forEach((wheel) => {
        wheel.rotation.x += (state.speed * dt) / 0.37;
      });
      car.wheels[0].rotation.y = state.steer * 0.4;
      car.wheels[1].rotation.y = state.steer * 0.4;
      car.setBrake(brake > 0.1 && state.speed > 1);
      audio.setEngine(Math.min(1, Math.abs(state.speed) / 40), throttle);
      audio.setTyres(state.drift > 0.4 && Math.abs(state.speed) > 6 ? 1 : 0);

      // Camera
      forward.set(Math.sin(state.heading), 0, Math.cos(state.heading));
      if (state.cameraMode === 'hood') {
        const hood = new THREE.Vector3(
          state.x - forward.x * 0.3,
          1.35,
          state.z - forward.z * 0.3,
        );
        camPos.lerp(hood, Math.min(1, dt * 12));
        camTarget.set(state.x + forward.x * 18, 1.2, state.z + forward.z * 18);
      } else {
        const desired = new THREE.Vector3(
          state.x - forward.x * 9.5,
          4.2,
          state.z - forward.z * 9.5,
        );
        if (!cameraReady) {
          camPos.copy(desired);
          cameraReady = true;
        }
        camPos.lerp(desired, Math.min(1, dt * 4));
        camTarget.set(state.x + forward.x * 8, 1.3, state.z + forward.z * 8);
      }
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      // Ambient animation
      orbs.forEach((orb, index) => {
        if (!orb.visible) return;
        orb.rotation.y += dt * 1.4;
        orb.position.y = 1.6 + Math.sin(performance.now() * 0.002 + index) * 0.25;
      });
      ringMeshes.forEach((ring) => {
        if (ring.visible) ring.rotation.z += dt * 0.6;
      });
      beamMaterial.opacity = 0.16 + Math.sin(performance.now() * 0.002) * 0.07;
      if (water.material instanceof THREE.MeshStandardMaterial) {
        water.material.emissiveIntensity = 0.2 + Math.sin(performance.now() * 0.002) * 0.08;
      }

      ctx.ui.hud(this.getHud?.() ?? {});
    },

    onAction(id: string, value?: string) {
      if (id === 'time') {
        applyPreset(value === 'Day' ? 'day' : 'evening');
      } else if (id === 'camera') {
        state.cameraMode = value === 'Hood' ? 'hood' : 'chase';
        cameraReady = false;
        ctx.ui.setActions(actions());
        audio.sfx('ui');
      }
    },

    onPause() {
      audio.setEngine(0, 0);
      audio.setTyres(0);
    },

    onResume() {
      audio.startEngine();
    },

    onQualityChange() {},

    getActions: actions,

    getHud(): HudState {
      const target =
        state.checkpoint < CHECKPOINTS.length
          ? CHECKPOINTS[state.checkpoint]
          : CHECKPOINTS[CHECKPOINTS.length - 1];
      const dx = target[0] - state.x;
      const dz = target[1] - state.z;
      const bearing = Math.atan2(dx, dz);
      let relative = ((bearing - state.heading) * 180) / Math.PI;
      relative = ((relative + 540) % 360) - 180;

      const banner =
        state.phase === 'countdown'
          ? {
              text: state.countdown > 3 ? 'MISSION BRIEF' : String(Math.ceil(state.countdown)),
              tone: 'warn' as const,
            }
          : state.phase === 'finished'
            ? { text: 'RUN COMPLETE', tone: 'good' as const }
            : null;

      return {
        stats: [
          { label: 'Checkpoint', value: `${Math.min(state.checkpoint, CHECKPOINTS.length)} / ${CHECKPOINTS.length}`, tone: 'cyan' },
          { label: 'Orbs', value: `${state.orbsCollected} / ${ORB_COUNT}`, tone: 'amber' },
          { label: 'Time left', value: formatClock(state.timeLeft), tone: 'rose' },
          { label: 'Speed', value: `${Math.round(Math.abs(state.speed) * 3.6)} km/h`, tone: 'emerald' },
          { label: 'Best', value: state.bestTime ? formatTime(state.bestTime) : '—', tone: 'purple' },
        ],
        objective:
          'Courier time trial · follow the compass through 6 checkpoints · grab data orbs for bonus stats',
        banner,
        compass: relative,
        target: `${Math.round(Math.hypot(dx, dz))} m`,
        progress: state.checkpoint / CHECKPOINTS.length,
      };
    },

    dispose() {
      audio.stopEngine();
      storage.set('openworld:preset', state.preset);
    },
  };
}
