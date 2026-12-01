import * as THREE from 'three';
import type { GameAction, GameContext, GameModule, HudState } from '../../engine/types';
import {
  addDirectionalLight,
  addHemiLight,
  asphaltTexture,
  canvasTexture,
  createCar,
  createSky,
  createStars,
  createTrafficCar,
} from '../../engine/prefabs';
import { formatTime, storage } from '../../engine/storage';

const TRACK_POINTS: Array<[number, number]> = [
  [0, -95],
  [58, -88],
  [96, -52],
  [104, 0],
  [86, 42],
  [48, 60],
  [30, 92],
  [-14, 102],
  [-58, 92],
  [-92, 60],
  [-104, 12],
  [-92, -38],
  [-56, -78],
];

const HALF_WIDTH = 8.2;
const TOTAL_LAPS = 3;
const CHECKPOINTS = [0.25, 0.5, 0.75];

function trackCurve(): THREE.CatmullRomCurve3 {
  const points = TRACK_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.5);
  curve.arcLengthDivisions = 600;
  return curve;
}

function makeLabelTexture(text: string, accent: string): THREE.Texture {
  const texture = canvasTexture(`label-${text}-${accent}`, (ctx, size) => {
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, size - 12, size - 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, size / 2, size / 2);
  }, 256);
  return texture;
}

export default function createRacingGame(ctx: GameContext): GameModule {
  const { scene, camera, input, audio } = ctx;
  const quality = ctx.quality;

  scene.background = new THREE.Color('#04060c');
  scene.fog = new THREE.Fog('#04060c', 90, 320);

  const sky = createSky(scene, { top: '#03040a', bottom: '#0d1730', sun: false });
  if (quality.level !== 'low') scene.add(createStars(300, 260));

  addHemiLight(scene, '#60a5fa', '#070a12', 0.55);
  addDirectionalLight(scene, { color: '#93c5fd', intensity: 1.1, position: [60, 90, 40] });

  /* ── Track ── */
  const curve = trackCurve();
  const SEGMENTS = quality.level === 'low' ? 320 : 480;
  const samples: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const basePoints = curve.getSpacedPoints(SEGMENTS);

  for (let i = 0; i < SEGMENTS; i += 1) {
    samples.push(basePoints[i].clone().setY(0));
  }
  for (let i = 0; i < SEGMENTS; i += 1) {
    const next = samples[(i + 1) % SEGMENTS];
    const current = samples[i];
    const tangent = new THREE.Vector3().subVectors(next, current).setY(0).normalize();
    tangents.push(tangent);
    normals.push(new THREE.Vector3(-tangent.z, 0, tangent.x));
  }
  const trackLength = curve.getLength();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: '#0a1018', roughness: 0.95, metalness: 0.05 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  scene.add(ground);

  const roadPositions: number[] = [];
  const roadUvs: number[] = [];
  const roadIndices: number[] = [];
  const edgePositions: number[] = [];
  const linePositions: number[] = [];

  const pushRibbon = (
    array: number[],
    offsetA: number,
    offsetB: number,
    y: number,
    vScale: number,
    uvArray?: number[],
  ) => {
    const baseIndex = array.length / 3;
    for (let i = 0; i <= SEGMENTS; i += 1) {
      const index = i % SEGMENTS;
      const point = samples[index];
      const normal = normals[index];
      array.push(
        point.x + normal.x * offsetA,
        y,
        point.z + normal.z * offsetA,
        point.x + normal.x * offsetB,
        y,
        point.z + normal.z * offsetB,
      );
      if (uvArray) uvArray.push(0, (i / SEGMENTS) * vScale, 1, (i / SEGMENTS) * vScale);
    }
    for (let i = 0; i < SEGMENTS; i += 1) {
      const a = baseIndex + i * 2;
      roadIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    return baseIndex;
  };

  pushRibbon(roadPositions, -HALF_WIDTH, HALF_WIDTH, 0.02, 46, roadUvs);
  const roadGeometry = new THREE.BufferGeometry();
  roadGeometry.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeometry.setIndex(roadIndices);
  roadGeometry.computeVertexNormals();
  const asphalt = asphaltTexture(1, 1);
  asphalt.anisotropy = quality.anisotropy;
  const road = new THREE.Mesh(
    roadGeometry,
    new THREE.MeshStandardMaterial({ map: asphalt, metalness: 0.1, roughness: 0.85 }),
  );
  road.receiveShadow = false;
  scene.add(road);

  // Curbs and edge lines
  const curbIndicesBase = roadIndices.length / 3;
  pushRibbon(edgePositions, -HALF_WIDTH - 1.1, -HALF_WIDTH, 0.06, 1);
  pushRibbon(edgePositions, HALF_WIDTH, HALF_WIDTH + 1.1, 0.06, 1);
  const curbGeometry = new THREE.BufferGeometry();
  curbGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  const curbIndex: number[] = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    for (let side = 0; side < 2; side += 1) {
      const base = side * (SEGMENTS + 1) * 2;
      const a = base + i * 2;
      curbIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  curbGeometry.setIndex(curbIndex);
  curbGeometry.computeVertexNormals();
  const curb = new THREE.Mesh(
    curbGeometry,
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: new THREE.Color('#22d3ee'),
      emissiveIntensity: 0.55,
      roughness: 0.6,
    }),
  );
  scene.add(curb);
  void curbIndicesBase;

  pushRibbon(linePositions, -HALF_WIDTH + 0.25, -HALF_WIDTH + 0.45, 0.05, 1);
  pushRibbon(linePositions, HALF_WIDTH - 0.45, HALF_WIDTH - 0.25, 0.05, 1);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const lineIndex: number[] = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    for (let side = 0; side < 2; side += 1) {
      const base = side * (SEGMENTS + 1) * 2;
      const a = base + i * 2;
      lineIndex.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  lineGeometry.setIndex(lineIndex);
  const edgeLine = new THREE.Mesh(lineGeometry, new THREE.MeshBasicMaterial({ color: '#e0f2fe' }));
  scene.add(edgeLine);

  // Dashed centre line
  const dashGeometry = new THREE.PlaneGeometry(0.28, 3);
  const dashMaterial = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
  const dashStep = Math.max(4, Math.floor(SEGMENTS / (quality.level === 'low' ? 90 : 150)));
  const dashCount = Math.floor(SEGMENTS / dashStep);
  const dashes = new THREE.InstancedMesh(dashGeometry, dashMaterial, dashCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dashCount; i += 1) {
    const index = i * dashStep;
    const point = samples[index];
    const tangent = tangents[index];
    dummy.position.set(point.x, 0.045, point.z);
    dummy.rotation.set(-Math.PI / 2, 0, Math.atan2(tangent.x, tangent.z));
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  dashes.instanceMatrix.needsUpdate = true;
  scene.add(dashes);

  /* ── Barriers ── */
  const barrierStep = 4;
  const barrierCount = Math.floor(SEGMENTS / barrierStep) * 2;
  const barrierMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.5, 0.95, 4.2),
    new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.4, roughness: 0.6 }),
    barrierCount,
  );
  const railMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 0.14, 4.2),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    barrierCount,
  );
  const railColors = [new THREE.Color('#22d3ee'), new THREE.Color('#a855f7')];
  let barrierIndex = 0;
  for (let i = 0; i < SEGMENTS; i += barrierStep) {
    for (let side = -1; side <= 1; side += 2) {
      const normal = normals[i];
      const point = samples[i];
      const tangent = tangents[i];
      const offset = (HALF_WIDTH + 2.6) * side;
      dummy.position.set(point.x + normal.x * offset, 0.48, point.z + normal.z * offset);
      dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
      dummy.updateMatrix();
      barrierMesh.setMatrixAt(barrierIndex, dummy.matrix);
      dummy.position.y = 1.02;
      dummy.updateMatrix();
      railMesh.setMatrixAt(barrierIndex, dummy.matrix);
      railMesh.setColorAt(barrierIndex, railColors[(i / barrierStep) % 2]);
      barrierIndex += 1;
    }
  }
  barrierMesh.instanceMatrix.needsUpdate = true;
  railMesh.instanceMatrix.needsUpdate = true;
  if (railMesh.instanceColor) railMesh.instanceColor.needsUpdate = true;
  scene.add(barrierMesh, railMesh);

  /* ── Scenery: trees and light poles ── */
  const treeCount = Math.round(120 * quality.scenery);
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: '#1b2430' }),
    treeCount,
  );
  const crownMesh = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.8, 4.4, 7),
    new THREE.MeshStandardMaterial({ color: '#0f2b2a', emissive: new THREE.Color('#083344'), emissiveIntensity: 0.5 }),
    treeCount,
  );
  for (let i = 0; i < treeCount; i += 1) {
    const index = Math.floor(Math.random() * SEGMENTS);
    const side = Math.random() < 0.5 ? -1 : 1;
    const offset = HALF_WIDTH + 8 + Math.random() * 34;
    const point = samples[index];
    const normal = normals[index];
    const x = point.x + normal.x * offset * side;
    const z = point.z + normal.z * offset * side;
    dummy.position.set(x, 1.1, z);
    dummy.rotation.set(0, Math.random() * Math.PI, 0);
    dummy.scale.setScalar(0.7 + Math.random() * 0.9);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3.5;
    dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);
  }
  trunkMesh.instanceMatrix.needsUpdate = true;
  crownMesh.instanceMatrix.needsUpdate = true;
  scene.add(trunkMesh, crownMesh);

  const poleCount = quality.level === 'low' ? 12 : 26;
  const poleMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.12, 0.18, 6, 6),
    new THREE.MeshStandardMaterial({ color: '#1f2937' }),
    poleCount,
  );
  const lampMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.4, 0.18, 0.5),
    new THREE.MeshBasicMaterial({ color: '#bae6fd' }),
    poleCount,
  );
  for (let i = 0; i < poleCount; i += 1) {
    const index = Math.floor((i / poleCount) * SEGMENTS);
    const side = i % 2 === 0 ? -1 : 1;
    const normal = normals[index];
    const point = samples[index];
    const offset = (HALF_WIDTH + 4.6) * side;
    dummy.position.set(point.x + normal.x * offset, 3, point.z + normal.z * offset);
    dummy.rotation.set(0, Math.atan2(tangents[index].x, tangents[index].z), 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 6;
    dummy.updateMatrix();
    lampMesh.setMatrixAt(i, dummy.matrix);
  }
  poleMesh.instanceMatrix.needsUpdate = true;
  lampMesh.instanceMatrix.needsUpdate = true;
  scene.add(poleMesh, lampMesh);

  /* ── Start / finish gantry and line ── */
  const startPoint = samples[0];
  const startTangent = tangents[0];
  const startNormal = normals[0];
  const startAngle = Math.atan2(startTangent.x, startTangent.z);

  const startLineTexture = canvasTexture(
    'checker',
    (ctx, size) => {
      const cells = 8;
      for (let y = 0; y < cells; y += 1) {
        for (let x = 0; x < cells; x += 1) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e2e8f0' : '#0b1220';
          ctx.fillRect((x * size) / cells, (y * size) / cells, size / cells, size / cells);
        }
      }
    },
    128,
  );
  startLineTexture.repeat.set(4, 1);
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_WIDTH * 2, 1.8),
    new THREE.MeshBasicMaterial({ map: startLineTexture }),
  );
  startLine.rotation.set(-Math.PI / 2, 0, -startAngle);
  startLine.position.set(startPoint.x, 0.06, startPoint.z);
  scene.add(startLine);

  const gantry = new THREE.Group();
  const pillarMaterial = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.7, roughness: 0.3 });
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7, 0.7), pillarMaterial);
    pillar.position.set(side * (HALF_WIDTH + 2.4), 3.5, 0);
    gantry.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(HALF_WIDTH * 2 + 6, 1.5, 0.8), pillarMaterial);
  beam.position.y = 6.6;
  gantry.add(beam);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.2),
    new THREE.MeshBasicMaterial({ map: makeLabelTexture('KIMSGEEKED RACING', '#22d3ee') }),
  );
  banner.position.set(0, 6.6, 0.45);
  gantry.add(banner);
  gantry.position.set(startPoint.x, 0, startPoint.z);
  gantry.rotation.y = startAngle;
  scene.add(gantry);

  // Checkpoint gates
  const gates: THREE.Mesh[] = CHECKPOINTS.map((threshold, gateIndex) => {
    const index = Math.floor(threshold * SEGMENTS);
    const point = samples[index];
    const tangent = tangents[index];
    const gate = new THREE.Mesh(
      new THREE.TorusGeometry(HALF_WIDTH + 1.2, 0.16, 6, 44),
      new THREE.MeshBasicMaterial({ color: gateIndex === 1 ? '#a855f7' : '#22d3ee', transparent: true, opacity: 0.7 }),
    );
    gate.position.set(point.x, HALF_WIDTH * 0.55, point.z);
    gate.rotation.y = Math.atan2(tangent.x, tangent.z);
    scene.add(gate);
    return gate;
  });

  /* ── Cars ── */
  const car = createCar({ color: '#22d3ee', accent: '#a855f7', underglow: true });
  scene.add(car.group);

  const aiCar = createTrafficCar('#f43f5e');
  scene.add(aiCar);

  const startIndex = Math.floor(SEGMENTS * 0.985);
  const startPos = samples[startIndex];

  const state = {
    x: startPos.x,
    z: startPos.z,
    vx: 0,
    vz: 0,
    heading: Math.atan2(tangents[startIndex].x, tangents[startIndex].z),
    steer: 0,
    speed: 0,
    lap: 1,
    progress: startIndex / SEGMENTS,
    lastProgress: startIndex / SEGMENTS,
    sampleIndex: startIndex,
    nextCheckpoint: 0,
    lapStart: 0,
    raceTime: 0,
    bestLap: storage.bestTime('racing-lap'),
    bestRace: storage.bestTime('racing'),
    phase: 'countdown' as 'countdown' | 'racing' | 'finished',
    countdown: 3.6,
    lastCount: 4,
    cameraMode: 'chase' as 'chase' | 'hood' | 'cockpit',
    aiU: 0.975,
    aiSpeed: 40,
    collisionCooldown: 0,
    drift: 0,
  };

  function placeStart() {
    state.x = startPos.x;
    state.z = startPos.z;
    state.vx = 0;
    state.vz = 0;
    state.speed = 0;
    state.heading = Math.atan2(tangents[startIndex].x, tangents[startIndex].z);
    state.lap = 1;
    state.progress = startIndex / SEGMENTS;
    state.lastProgress = state.progress;
    state.sampleIndex = startIndex;
    state.nextCheckpoint = 0;
    state.raceTime = 0;
    state.lapStart = 0;
    state.phase = 'countdown';
    state.countdown = 3.6;
    state.lastCount = 4;
    state.aiU = 0.96;
    state.aiSpeed = 38;
    state.collisionCooldown = 0;
    camPos.set(0, 0, 0);
    car.group.position.set(state.x, 0, state.z);
    car.group.rotation.y = state.heading;
  }

  /* ── Camera ── */
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  let cameraInitialised = false;

  const tempForward = new THREE.Vector3();
  const tempRight = new THREE.Vector3();
  const tempVec = new THREE.Vector3();

  function updateCamera(dt: number) {
    tempForward.set(Math.sin(state.heading), 0, Math.cos(state.heading));
    if (state.cameraMode === 'chase') {
      const distance = 8.4 + Math.min(2.4, Math.abs(state.speed) * 0.045);
      tempVec
        .copy(tempForward)
        .multiplyScalar(-distance)
        .add(new THREE.Vector3(state.x, 3.25, state.z));
      if (!cameraInitialised) {
        camPos.copy(tempVec);
        cameraInitialised = true;
      }
      camPos.lerp(tempVec, Math.min(1, dt * 4.2));
      camTarget.set(state.x + tempForward.x * 9, 1.2, state.z + tempForward.z * 9);
    } else if (state.cameraMode === 'hood') {
      tempVec.copy(tempForward).multiplyScalar(-0.25).add(new THREE.Vector3(state.x, 1.42, state.z));
      camPos.lerp(tempVec, Math.min(1, dt * 12));
      camTarget.set(state.x + tempForward.x * 18, 1.15, state.z + tempForward.z * 18);
    } else {
      const cockpitOffset = -0.05;
      tempVec
        .copy(tempForward)
        .multiplyScalar(cockpitOffset)
        .add(new THREE.Vector3(state.x, 1.08, state.z));
      camPos.lerp(tempVec, Math.min(1, dt * 14));
      camTarget.set(state.x + tempForward.x * 18, 1.0, state.z + tempForward.z * 18);
    }
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    const targetFov = state.cameraMode === 'chase' ? 58 + Math.min(9, state.speed * 0.16) : 68;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
    camera.updateProjectionMatrix();
  }

  /* ── Track helpers ── */
  function nearestOnTrack(x: number, z: number, hint: number): { index: number; lateral: number } {
    let bestIndex = hint;
    let bestDistance = Infinity;
    const window = quality.level === 'low' ? 26 : 34;
    for (let offset = -window; offset <= window; offset += 1) {
      const index = (hint + offset + SEGMENTS) % SEGMENTS;
      const point = samples[index];
      const dx = point.x - x;
      const dz = point.z - z;
      const distance = dx * dx + dz * dz;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }
    const point = samples[bestIndex];
    const normal = normals[bestIndex];
    const lateral = (x - point.x) * normal.x + (z - point.z) * normal.z;
    return { index: bestIndex, lateral };
  }

  function completeLap() {
    const lapTime = state.raceTime - state.lapStart;
    state.lapStart = state.raceTime;
    const lapRecord = lapTime < state.bestLap || state.bestLap === 0;
    if (lapRecord) {
      state.bestLap = lapTime;
      storage.setBestTime('racing-lap', lapTime);
    }
    if (state.lap >= TOTAL_LAPS) {
      state.phase = 'finished';
      const newRecord = storage.setBestTime('racing', state.raceTime);
      if (newRecord) state.bestRace = state.raceTime;
      audio.sfx('success');
      const best = state.bestRace > 0 ? state.bestRace : state.raceTime;
      ctx.ui.result({
        score: Math.round(state.raceTime * 100) / 100,
        scoreLabel: 'Race time (seconds)',
        bestLabel: `Best race ${formatTime(best)} · Best lap ${formatTime(state.bestLap)}`,
        detail: [
          `3 laps · ${TOTAL_LAPS} completed`,
          `Best lap: ${formatTime(state.bestLap)}`,
          `Top speed: ${Math.round(state.speed * 3.6)} km/h`,
          'Quality: ' + quality.label,
        ],
      });
    } else {
      state.lap += 1;
      audio.sfx('checkpoint');
    }
  }

  const actions = (): GameAction[] => [
    { id: 'camera', label: 'Camera', value: state.cameraMode, options: ['chase', 'hood', 'cockpit'] },
  ];

  return {
    init() {
      ctx.ui.progress(0.3, 'Laying asphalt');
      placeStart();
      ctx.ui.progress(0.7, 'Warming up the grid');
      ctx.ui.setActions(actions());
    },

    start() {
      audio.resume();
      audio.startEngine();
      car.setHeadlights(true);
      ctx.ui.progress(1, 'Ready');
      ctx.ui.setActions(actions());
      state.phase = 'countdown';
      state.countdown = 3.6;
      ctx.ui.hud({
        stats: [
          { label: 'Lap', value: `1 / ${TOTAL_LAPS}`, tone: 'cyan' },
          { label: 'Time', value: '0:00.00', tone: 'purple' },
          { label: 'Best', value: formatTime(state.bestRace), tone: 'amber' },
          { label: 'Speed', value: '0 km/h', tone: 'emerald' },
        ],
        banner: { text: '3', tone: 'warn' },
      });
    },

    onRestart() {
      placeStart();
      audio.stopEngine();
      audio.startEngine();
      ctx.ui.setActions(actions());
      state.phase = 'countdown';
      state.countdown = 3.6;
    },

    update(dt: number) {
      if (input.consume('restart') && state.phase !== 'finished') {
        audio.sfx('ui');
        this.onRestart?.();
        return;
      }
      if (input.consume('camera')) {
        state.cameraMode =
          state.cameraMode === 'chase' ? 'hood' : state.cameraMode === 'hood' ? 'cockpit' : 'chase';
        ctx.ui.setActions(actions());
        audio.sfx('ui');
      }

      const racing = state.phase === 'racing';
      const throttle = racing ? input.throttle() : 0;
      const brake = racing ? input.brake() : 1;
      const steerInput = racing ? input.steer() : 0;
      const handbrake = racing && input.isDown('handbrake');
      const boost = racing && input.isDown('boost') && state.speed > 4;

      if (state.phase === 'countdown') {
        state.countdown -= dt;
        const count = Math.ceil(state.countdown);
        if (count < state.lastCount && count > 0) {
          state.lastCount = count;
          audio.sfx('countdown');
        }
        if (state.countdown <= 0) {
          state.phase = 'racing';
          state.lapStart = 0;
          audio.sfx('go');
        }
      }

      if (racing) state.raceTime += dt;

      // Steering
      const speedKmh = state.speed * 3.6;
      const steerLimit = 1 - Math.min(0.62, Math.abs(state.speed) / 90);
      state.steer += (steerInput - state.steer) * Math.min(1, dt * 9);
      const turnRate = 1.85 * steerLimit;
      const direction = state.speed < -0.4 ? -1 : 1;
      state.heading += state.steer * turnRate * dt * Math.min(1, Math.abs(state.speed) / 6) * direction;

      tempForward.set(Math.sin(state.heading), 0, Math.cos(state.heading));
      tempRight.set(tempForward.z, 0, -tempForward.x);

      // Longitudinal speed
      const forwardSpeed = state.vx * tempForward.x + state.vz * tempForward.z;
      const lateralSpeed = state.vx * tempRight.x + state.vz * tempRight.z;

      let accel = 0;
      const maxSpeed = boost ? 66 : 50;
      if (throttle > 0) {
        accel += 24 * throttle * (forwardSpeed < maxSpeed ? 1 : 0);
      }
      if (brake > 0) {
        if (forwardSpeed > 0.6) accel -= 34 * brake;
        else accel -= 11 * brake;
      }
      if (handbrake) accel -= 10;
      if (boost) accel += 16;

      // Drag + rolling resistance
      const drag = 0.55 + (boost ? 0.05 : 0.05);
      const newForward = forwardSpeed + accel * dt;
      const limitedForward = THREE.MathUtils.clamp(newForward, -14, maxSpeed + 4);
      const dragFactor = Math.exp(-drag * dt);

      // Lateral grip (low grip on handbrake = controlled drift)
      const grip = handbrake ? 2.1 : 8.5 - Math.min(3.2, Math.abs(forwardSpeed) * 0.04);
      const latAfterGrip = lateralSpeed * Math.exp(-grip * dt);
      state.drift = Math.min(1, Math.abs(latAfterGrip) / 9);

      state.vx = tempForward.x * limitedForward * dragFactor + tempRight.x * latAfterGrip;
      state.vz = tempForward.z * limitedForward * dragFactor + tempRight.z * latAfterGrip;
      state.speed = forwardSpeed;

      state.x += state.vx * dt;
      state.z += state.vz * dt;

      // Track boundaries
      const nearest = nearestOnTrack(state.x, state.z, state.sampleIndex);
      state.sampleIndex = nearest.index;
      const limit = HALF_WIDTH - 1.15;
      if (Math.abs(nearest.lateral) > limit) {
        const normal = normals[nearest.index];
        const point = samples[nearest.index];
        const sign = Math.sign(nearest.lateral);
        state.x = point.x + normal.x * limit * sign;
        state.z = point.z + normal.z * limit * sign;
        const intoWall = state.vx * normal.x + state.vz * normal.z;
        if (Math.sign(intoWall) === sign) {
          state.vx -= normal.x * intoWall * 1.5;
          state.vz -= normal.z * intoWall * 1.5;
          state.speed *= 0.82;
          if (state.collisionCooldown <= 0 && Math.abs(intoWall) > 5) {
            audio.sfx('collision');
            state.collisionCooldown = 0.4;
          }
        }
      }
      state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);

      // Progress + checkpoints
      const progress = nearest.index / SEGMENTS;
      if (racing) {
        if (state.lastProgress > 0.82 && progress < 0.18) {
          if (state.nextCheckpoint >= CHECKPOINTS.length) completeLap();
          state.nextCheckpoint = 0;
        }
        if (
          state.nextCheckpoint < CHECKPOINTS.length &&
          Math.abs(progress - CHECKPOINTS[state.nextCheckpoint]) < 0.025
        ) {
          state.nextCheckpoint += 1;
          audio.sfx('checkpoint');
        }
        gates.forEach((gate, index) => {
          const passed = index < state.nextCheckpoint;
          (gate.material as THREE.MeshBasicMaterial).opacity = passed ? 0.16 : 0.75;
        });
      }
      state.lastProgress = progress;
      state.progress = progress;

      // AI opponent: follows the racing line with light rubber-banding
      const curveAhead = (state.aiU + 0.03) % 1;
      const aheadIndex = Math.floor(curveAhead * SEGMENTS) % SEGMENTS;
      const tangentNow = tangents[aheadIndex];
      const tangentAhead = tangents[(aheadIndex + 24) % SEGMENTS];
      const bend = 1 - Math.abs(tangentNow.dot(tangentAhead));
      const playerLead = progress - state.aiU;
      const aiTarget = THREE.MathUtils.clamp(38 - bend * 70 + (playerLead > 0.02 ? 7 : -3), 26, 48);
      state.aiSpeed += (aiTarget - state.aiSpeed) * Math.min(1, dt * 1.4);
      if (state.phase !== 'finished') {
        state.aiU = (state.aiU + (state.aiSpeed / trackLength) * dt) % 1;
      }
      const aiIndex = Math.floor(state.aiU * SEGMENTS) % SEGMENTS;
      const aiPoint = samples[aiIndex];
      const aiNormal = normals[aiIndex];
      const aiTangent = tangents[aiIndex];
      const aiLateral = -2.6;
      aiCar.position.set(
        aiPoint.x + aiNormal.x * aiLateral,
        0,
        aiPoint.z + aiNormal.z * aiLateral,
      );
      aiCar.rotation.y = Math.atan2(aiTangent.x, aiTangent.z);

      // Player / AI contact
      const dx = aiCar.position.x - state.x;
      const dz = aiCar.position.z - state.z;
      const gap = Math.hypot(dx, dz);
      if (gap < 3.1) {
        const push = (3.1 - gap) * 0.6;
        state.x -= (dx / (gap || 1)) * push;
        state.z -= (dz / (gap || 1)) * push;
        if (state.collisionCooldown <= 0) {
          audio.sfx('collision');
          state.collisionCooldown = 0.6;
        }
      }

      // Car visuals
      car.group.position.set(state.x, 0, state.z);
      car.group.rotation.y = state.heading;
      car.group.rotation.z = THREE.MathUtils.lerp(car.group.rotation.z, -state.steer * 0.045, dt * 6);
      const wheelSpin = (state.speed * dt) / 0.37;
      car.wheels.forEach((wheel) => {
        wheel.rotation.x += wheelSpin;
      });
      car.wheels[0].rotation.y = state.steer * 0.4;
      car.wheels[1].rotation.y = state.steer * 0.4;
      car.setBrake(brake > 0.1 && state.speed > 1);

      // Exhaust / drift particles are represented by brake glow and skid audio
      if (state.phase === 'racing') {
        audio.setEngine(Math.min(1, Math.abs(state.speed) / 55 + 0.1), throttle);
        audio.setTyres(state.drift > 0.35 || (handbrake && Math.abs(state.speed) > 8) ? 1 : 0);
      }

      updateCamera(dt);
      ctx.ui.hud(this.getHud?.() ?? {});
    },

    onAction(id: string, value?: string) {
      if (id === 'camera') {
        state.cameraMode =
          value === 'hood' || value === 'cockpit' || value === 'chase'
            ? value
            : state.cameraMode === 'chase'
              ? 'hood'
              : 'chase';
        cameraInitialised = false;
        ctx.ui.setActions(actions());
      }
    },

    onPause() {
      audio.setEngine(0, 0);
      audio.setTyres(0);
    },

    onResume() {
      audio.startEngine();
      audio.setEngine(Math.min(1, Math.abs(state.speed) / 55), 0.2);
    },

    onQualityChange() {
      /* detail is built at load time; pixel ratio and shadows update live */
    },

    getActions: actions,

    getHud(): HudState {
      const countdownBanner =
        state.phase === 'countdown'
          ? {
              text:
                state.countdown > 3
                  ? 'GET READY'
                  : state.countdown > 0
                    ? String(Math.ceil(state.countdown))
                    : 'GO!',
              tone: 'warn' as const,
            }
          : state.phase === 'finished'
            ? { text: 'RACE COMPLETE', tone: 'good' as const }
            : null;

      return {
        stats: [
          { label: 'Lap', value: `${Math.min(state.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, tone: 'cyan' },
          { label: 'Time', value: formatTime(state.raceTime), tone: 'purple' },
          { label: 'Best', value: formatTime(state.bestRace), tone: 'amber' },
          { label: 'Speed', value: `${Math.round(Math.abs(state.speed) * 3.6)} km/h`, tone: 'emerald' },
          { label: 'Position', value: state.aiU > state.progress ? '2 / 2' : '1 / 2', tone: 'rose' },
        ],
        objective: `Best lap ${formatTime(state.bestLap)} · hit all checkpoints, 3 laps to win`,
        banner: countdownBanner,
        progress: state.lap / TOTAL_LAPS,
      };
    },

    dispose() {
      audio.stopEngine();
      void sky;
    },
  };
}
