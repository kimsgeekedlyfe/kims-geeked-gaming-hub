import * as THREE from 'three';
import type { GameAction, GameContext, GameModule, HudState } from '../../engine/types';
import {
  addDirectionalLight,
  addHemiLight,
  canvasTexture,
  createSky,
  createStars,
  pitchTexture,
} from '../../engine/prefabs';
import { formatClock, storage } from '../../engine/storage';

const GOAL_LINE_Z = -11;
const GOAL_HALF_WIDTH = 3.66;
const CROSSBAR = 2.44;
const SHOTS = 5;
const TIME_LIMIT = 90;

function buildKicker(accent: string): {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
} {
  const group = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6, metalness: 0.1 });
  const shorts = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });
  const skin = new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: 0.8 });
  const boot = new THREE.MeshStandardMaterial({ color: '#0b0b0f', roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.28), kit);
  torso.position.y = 1.18;
  group.add(torso);
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.26), shorts);
  hips.position.y = 0.82;
  group.add(hips);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skin);
  head.position.y = 1.66;
  group.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111014', roughness: 1 }));
  hair.position.y = 1.69;
  group.add(hair);

  const makeLimb = (
    width: number,
    length: number,
    material: THREE.Material,
    position: [number, number, number],
    pivotY: number,
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(position[0], pivotY, position[2]);
    const limb = new THREE.Mesh(new THREE.BoxGeometry(width, length, width), material);
    limb.position.y = -length / 2;
    pivot.add(limb);
    group.add(pivot);
    return pivot;
  };

  const leftLeg = makeLimb(0.17, 0.8, shorts, [-0.13, 0, 0], 0.84);
  const rightLeg = makeLimb(0.17, 0.8, shorts, [0.13, 0, 0], 0.84);
  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.34), boot);
  leftBoot.position.set(-0.13, 0.06, -0.06);
  group.add(leftBoot);
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.34), boot);
  rightBoot.position.set(0.13, 0.06, -0.06);
  group.add(rightBoot);

  const leftArm = makeLimb(0.13, 0.62, skin, [-0.3, 0, 0], 1.42);
  const rightArm = makeLimb(0.13, 0.62, skin, [0.3, 0, 0], 1.42);

  group.rotation.y = Math.PI;
  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function buildKeeper(): {
  group: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
} {
  const group = new THREE.Group();
  const kit = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 });
  const gloves = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: new THREE.Color('#f8fafc'),
    emissiveIntensity: 0.25,
  });
  const skin = new THREE.MeshStandardMaterial({ color: '#c98b62', roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.3), kit);
  torso.position.y = 1.2;
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skin);
  head.position.y = 1.72;
  group.add(head);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.8, 0.26), new THREE.MeshStandardMaterial({ color: '#111827' }));
  legs.position.y = 0.5;
  group.add(legs);

  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 1.5, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), kit);
    arm.position.y = -0.31;
    pivot.add(arm);
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.14), gloves);
    glove.position.y = -0.66;
    pivot.add(glove);
    group.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  leftArm.rotation.z = 1.1;
  rightArm.rotation.z = -1.1;
  group.rotation.y = 0;
  return { group, leftArm, rightArm };
}

export default function createFootballGame(ctx: GameContext): GameModule {
  const { scene, camera, input, audio } = ctx;
  const quality = ctx.quality;

  scene.background = new THREE.Color('#04060d');
  scene.fog = new THREE.Fog('#050914', 50, 150);
  ctx.engine.renderer.toneMappingExposure = 1.1;

  createSky(scene, { top: '#02030a', bottom: '#0b1a2b', sun: false });
  if (quality.level !== 'low') scene.add(createStars(280, 220));

  addHemiLight(scene, '#93c5fd', '#071018', 0.45);
  addDirectionalLight(scene, { color: '#dbeafe', intensity: 1.35, position: [18, 30, 12] });

  /* ── Pitch ── */
  const pitchMap = pitchTexture(quality.level === 'low' ? 6 : 10);
  pitchMap.anisotropy = quality.anisotropy;
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(68, 52),
    new THREE.MeshStandardMaterial({ map: pitchMap, roughness: 0.95, metalness: 0 }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.z = -8;
  scene.add(pitch);

  const lineMaterial = new THREE.MeshBasicMaterial({ color: '#e5f3ff', transparent: true, opacity: 0.85 });
  const addLine = (width: number, depth: number, x: number, z: number) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), lineMaterial);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.02, z);
    scene.add(line);
  };
  // Goal line, penalty box, six-yard box
  addLine(52, 0.12, 0, GOAL_LINE_Z);
  for (const z of [GOAL_LINE_Z + 16.5]) {
    addLine(40, 0.12, 0, z);
  }
  addLine(0.12, 16.5, -20, GOAL_LINE_Z + 8.25);
  addLine(0.12, 16.5, 20, GOAL_LINE_Z + 8.25);
  addLine(0.12, 5.5, -9.16, GOAL_LINE_Z + 2.75);
  addLine(0.12, 5.5, 9.16, GOAL_LINE_Z + 2.75);
  addLine(18.32, 0.12, 0, GOAL_LINE_Z + 5.5);
  addLine(68, 0.12, 0, 10);

  // Penalty spot
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), lineMaterial);
  spot.rotation.x = -Math.PI / 2;
  spot.position.set(0, 0.03, 0);
  scene.add(spot);

  /* ── Goal ── */
  const goal = new THREE.Group();
  const postMaterial = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: new THREE.Color('#e2e8f0'),
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.2,
  });
  const postGeometry = new THREE.CylinderGeometry(0.075, 0.075, CROSSBAR, 10);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeometry, postMaterial);
    post.position.set(side * GOAL_HALF_WIDTH, CROSSBAR / 2, GOAL_LINE_Z);
    goal.add(post);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, GOAL_HALF_WIDTH * 2, 10), postMaterial);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, CROSSBAR, GOAL_LINE_Z);
  goal.add(bar);

  // Net (line grid, very cheap)
  const netPositions: number[] = [];
  const netDepth = 1.7;
  for (let i = 0; i <= 14; i += 1) {
    const x = -GOAL_HALF_WIDTH + (i / 14) * GOAL_HALF_WIDTH * 2;
    netPositions.push(x, 0, GOAL_LINE_Z, x, CROSSBAR, GOAL_LINE_Z);
    netPositions.push(x, 0, GOAL_LINE_Z, x * 0.94, 0.4, GOAL_LINE_Z - netDepth);
    netPositions.push(x, CROSSBAR, GOAL_LINE_Z, x * 0.94, CROSSBAR * 0.86, GOAL_LINE_Z - netDepth);
  }
  for (let i = 0; i <= 6; i += 1) {
    const y = (i / 6) * CROSSBAR;
    netPositions.push(-GOAL_HALF_WIDTH, y, GOAL_LINE_Z, GOAL_HALF_WIDTH, y, GOAL_LINE_Z);
    netPositions.push(-GOAL_HALF_WIDTH * 0.94, y * 0.9, GOAL_LINE_Z - netDepth, GOAL_HALF_WIDTH * 0.94, y * 0.9, GOAL_LINE_Z - netDepth);
  }
  const netGeometry = new THREE.BufferGeometry();
  netGeometry.setAttribute('position', new THREE.Float32BufferAttribute(netPositions, 3));
  const net = new THREE.LineSegments(
    netGeometry,
    new THREE.LineBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.55 }),
  );
  scene.add(net);

  /* ── Stands + crowd ── */
  const standMaterial = new THREE.MeshStandardMaterial({ color: '#0a0f18', roughness: 0.9, metalness: 0.1 });
  const addStand = (width: number, depth: number, x: number, z: number, height: number) => {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), standMaterial);
    stand.position.set(x, height / 2, z);
    scene.add(stand);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(width + 2, 0.3, depth + 2),
      new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.5, roughness: 0.4 }),
    );
    roof.position.set(x, height + 4, z);
    scene.add(roof);
    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.12, 0.14),
      new THREE.MeshBasicMaterial({ color: '#22d3ee' }),
    );
    lightStrip.position.set(x, height + 3.85, z + depth / 2 + 0.6);
    scene.add(lightStrip);
  };
  addStand(70, 8, 0, -34, 5);
  addStand(70, 8, 0, 20, 4);
  addStand(8, 50, -34, -6, 4.5);
  addStand(8, 50, 34, -6, 4.5);

  const crowdCount = Math.round((quality.level === 'low' ? 500 : quality.level === 'medium' ? 900 : 1400));
  const crowd = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.28, 0.42, 0.24),
    new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 }),
    crowdCount,
  );
  const dummy = new THREE.Object3D();
  const crowdColors = ['#22d3ee', '#a855f7', '#f43f5e', '#f59e0b', '#e2e8f0', '#38bdf8'];
  const color = new THREE.Color();
  for (let i = 0; i < crowdCount; i += 1) {
    const region = i % 4;
    let x = 0;
    let z = 0;
    if (region === 0) {
      x = -31 + Math.random() * 62;
      z = -33 + Math.random() * 5;
    } else if (region === 1) {
      x = -31 + Math.random() * 62;
      z = 17 + Math.random() * 5;
    } else if (region === 2) {
      x = -35 + Math.random() * 5;
      z = -14 + Math.random() * 30;
    } else {
      x = 30 + Math.random() * 5;
      z = -14 + Math.random() * 30;
    }
    dummy.position.set(x, 4.6 + Math.random() * 1.6, z);
    dummy.rotation.set(0, Math.atan2(-x, -z), 0);
    dummy.scale.setScalar(0.85 + Math.random() * 0.4);
    dummy.updateMatrix();
    crowd.setMatrixAt(i, dummy.matrix);
    crowd.setColorAt(i, color.set(crowdColors[Math.floor(Math.random() * crowdColors.length)]));
  }
  crowd.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  scene.add(crowd);

  // Floodlights
  const floodlightMaterial = new THREE.MeshBasicMaterial({ color: '#e0f2fe' });
  const poleMaterial = new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.5, roughness: 0.5 });
  [
    [-30, -22],
    [30, -22],
    [-30, 10],
    [30, 10],
  ].forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 16, 8), poleMaterial);
    pole.position.set(x, 8, z);
    scene.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 0.5), floodlightMaterial);
    panel.position.set(x, 16.4, z);
    panel.lookAt(0, 0, -11);
    scene.add(panel);
  });

  /* ── Ball ── */
  const ballTexture = canvasTexture(
    'football',
    (ctx2, size) => {
      ctx2.fillStyle = '#f8fafc';
      ctx2.fillRect(0, 0, size, size);
      ctx2.fillStyle = '#0b1220';
      for (let i = 0; i < 12; i += 1) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        ctx2.beginPath();
        ctx2.arc(x, y, size * 0.055, 0, Math.PI * 2);
        ctx2.fill();
      }
    },
    256,
  );
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 22, 16),
    new THREE.MeshStandardMaterial({ map: ballTexture, roughness: 0.45, metalness: 0.05 }),
  );
  ball.position.set(0, 0.34, 0);
  scene.add(ball);

  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 20),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.035;
  scene.add(ballShadow);

  const kicker = buildKicker('#22d3ee');
  kicker.group.position.set(0, 0, 2.1);
  scene.add(kicker.group);

  const keeper = buildKeeper();
  keeper.group.position.set(0, 0, GOAL_LINE_Z + 0.5);
  scene.add(keeper.group);

  const aimRing = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
  );
  aimRing.position.set(0, 1.2, GOAL_LINE_Z + 0.06);
  scene.add(aimRing);

  const aimCross = new THREE.Mesh(
    new THREE.PlaneGeometry(0.05, 0.5),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.7 }),
  );
  aimCross.position.copy(aimRing.position);
  scene.add(aimCross);

  // Goal flash
  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(GOAL_HALF_WIDTH * 2.4, CROSSBAR * 1.4),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  flash.position.set(0, CROSSBAR / 2, GOAL_LINE_Z - 0.2);
  scene.add(flash);

  /* ── State ── */
  const state = {
    phase: 'aim' as 'aim' | 'charging' | 'flight' | 'feedback' | 'finished',
    aimX: 0,
    aimY: 1.2,
    charge: 0,
    charging: false,
    shotsTaken: 0,
    goals: 0,
    saves: 0,
    timeLeft: TIME_LIMIT,
    flightTime: 0,
    ballVelocity: new THREE.Vector3(),
    ballSpin: 0,
    feedback: '' as '' | 'goal' | 'save' | 'miss',
    feedbackText: '',
    feedbackTimer: 0,
    keeperDive: 0,
    keeperDiveTarget: 0,
    keeperBaseY: 0,
    difficulty: (storage.get<'rookie' | 'pro'>('football:difficulty', 'rookie') ?? 'rookie'),
    best: storage.best('football'),
    kickLeg: 0,
    shotMag: 0,
  };

  function resetShot() {
    state.phase = 'aim';
    state.aimX = 0;
    state.aimY = 1.2;
    state.charge = 0;
    state.charging = false;
    state.ballVelocity.set(0, 0, 0);
    state.ballSpin = 0;
    state.flightTime = 0;
    state.feedback = '';
    state.feedbackText = '';
    state.keeperDive = 0;
    state.keeperDiveTarget = 0;
    ball.position.set(0, 0.34, 0);
    ball.rotation.set(0, 0, 0);
    keeper.group.position.x = 0;
    keeper.group.rotation.z = 0;
    keeper.leftArm.rotation.z = 1.1;
    keeper.rightArm.rotation.z = -1.1;
    kicker.group.position.set(0, 0, 2.1);
    kicker.leftLeg.rotation.x = 0;
    kicker.rightLeg.rotation.x = 0;
    flash.material.opacity = 0;
  }

  function endChallenge() {
    state.phase = 'finished';
    audio.sfx('whistle');
    const newBest = storage.setBest('football', state.goals);
    if (newBest) state.best = state.goals;
    ctx.ui.result({
      score: state.goals,
      scoreLabel: 'Goals scored',
      bestLabel: `Personal best ${state.best} / ${SHOTS}`,
      detail: [
        `${state.shotsTaken} shots taken · ${state.goals} goals · ${state.saves} saved`,
        `Difficulty: ${state.difficulty === 'pro' ? 'Pro keeper' : 'Rookie keeper'}`,
        `Time remaining: ${formatClock(state.timeLeft)}`,
      ],
    });
  }

  function takeShot() {
    state.phase = 'flight';
    state.shotsTaken += 1;
    state.flightTime = 0;
    const power = 0.35 + state.charge * 0.65;
    state.shotMag = power;
    const horizontalSpeed = 16 + power * 16;
    const distance = Math.abs(GOAL_LINE_Z - ball.position.z);
    const timeToGoal = distance / horizontalSpeed;
    const gravity = 16;
    const targetY = Math.max(0.3, state.aimY);
    const vy = (targetY - ball.position.y + 0.5 * gravity * timeToGoal * timeToGoal) / timeToGoal;
    state.ballVelocity.set(state.aimX * 1.02, vy, -horizontalSpeed);
    state.ballSpin = state.aimX * 0.9;

    // Keeper decision
    const guessChance = state.difficulty === 'pro' ? 0.55 : 0.32;
    const guessesRight = Math.random() < guessChance;
    const targetX = guessesRight
      ? state.aimX + (Math.random() - 0.5) * 0.5
      : (state.aimX > 0 ? -1 : 1) * (2.2 + Math.random() * 1.2);
    state.keeperDiveTarget = THREE.MathUtils.clamp(targetX, -GOAL_HALF_WIDTH + 0.3, GOAL_HALF_WIDTH - 0.3);

    state.kickLeg = 1;
    audio.sfx('kick');
    ctx.ui.hud({
      banner: { text: 'SHOT!', tone: 'info' },
      stats: [],
    });
  }

  function resolveOutcome(outcome: 'goal' | 'save' | 'miss') {
    if (state.phase === 'feedback') return;
    state.phase = 'feedback';
    state.feedback = outcome;
    state.feedbackTimer = outcome === 'goal' ? 2 : 1.6;
    if (outcome === 'goal') {
      state.goals += 1;
      state.feedbackText = 'GOAL!';
      audio.sfx('goal');
      flash.material.opacity = 0.6;
      storage.addStat('football', 'goals');
    } else if (outcome === 'save') {
      state.saves += 1;
      state.feedbackText = 'SAVED!';
      audio.sfx('fail');
    } else {
      state.feedbackText = 'MISS';
      audio.sfx('fail');
    }
  }

  const actions = (): GameAction[] => [
    { id: 'difficulty', label: 'Keeper', value: state.difficulty === 'pro' ? 'Pro' : 'Rookie', options: ['Rookie', 'Pro'] },
    { id: 'reset', label: 'Restart challenge', value: 'Restart' },
  ];

  return {
    init() {
      resetShot();
      ctx.ui.progress(0.5, 'Painting the pitch');
      ctx.ui.setActions(actions());
    },

    start() {
      audio.resume();
      audio.sfx('whistle');
      state.timeLeft = TIME_LIMIT;
      state.shotsTaken = 0;
      state.goals = 0;
      state.saves = 0;
      resetShot();
      ctx.ui.setActions(actions());
    },

    onRestart() {
      state.timeLeft = TIME_LIMIT;
      state.shotsTaken = 0;
      state.goals = 0;
      state.saves = 0;
      resetShot();
      ctx.ui.setActions(actions());
      audio.sfx('whistle');
    },

    update(dt: number) {
      const active = state.phase === 'aim' || state.phase === 'charging' || state.phase === 'flight';
      if (active) state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (input.consume('camera')) {
        state.difficulty = state.difficulty === 'pro' ? 'rookie' : 'pro';
        storage.set('football:difficulty', state.difficulty);
        ctx.ui.setActions(actions());
        audio.sfx('ui');
      }

      // Aiming + charging
      if (state.phase === 'aim' || state.phase === 'charging') {
        const aimSpeed = 4.4;
        state.aimX = THREE.MathUtils.clamp(
          state.aimX + input.steer() * aimSpeed * dt,
          -GOAL_HALF_WIDTH + 0.35,
          GOAL_HALF_WIDTH - 0.35,
        );
        state.aimY = THREE.MathUtils.clamp(state.aimY + input.moveY() * 2.2 * dt, 0.35, CROSSBAR - 0.2);
        kicker.group.position.x += (state.aimX * 0.18 - kicker.group.position.x) * Math.min(1, dt * 6);

        if (input.isDown('action')) {
          if (state.phase === 'aim') {
            state.phase = 'charging';
            state.charging = true;
            state.charge = 0.05;
            audio.sfx('ui');
          }
          state.charge = Math.min(1, state.charge + dt * 0.85);
        } else if (state.phase === 'charging') {
          state.charging = false;
          takeShot();
        }
        aimRing.position.set(state.aimX, state.aimY, GOAL_LINE_Z + 0.06);
        aimCross.position.set(state.aimX, state.aimY, GOAL_LINE_Z + 0.05);
        const aimColor = state.aimX > 0 ? '#a855f7' : '#22d3ee';
        (aimRing.material as THREE.MeshBasicMaterial).color.set(aimColor);
        (aimCross.material as THREE.MeshBasicMaterial).color.set(aimColor);
      }

      // Ball physics
      if (state.phase === 'flight' || state.phase === 'feedback') {
        const velocity = state.ballVelocity;
        if (state.phase === 'flight') {
          velocity.y -= 16 * dt;
          velocity.x += state.ballSpin * dt;
          ball.position.x += velocity.x * dt;
          ball.position.y += velocity.y * dt;
          ball.position.z += velocity.z * dt;
          state.flightTime += dt;

          ball.rotation.x += (-velocity.z * dt) / 0.34;
          ball.rotation.y += (velocity.x * dt) / 0.34;

          // Keeper dive animation
          state.keeperDive += (state.keeperDiveTarget - state.keeperDive) * Math.min(1, dt * 7);
          keeper.group.position.x += (state.keeperDive - keeper.group.position.x) * Math.min(1, dt * 9);
          const diveAmount = Math.min(1, Math.abs(state.keeperDive - 0) / 2.4);
          keeper.group.rotation.z +=
            (-Math.sign(state.keeperDive) * diveAmount * 1.15 - keeper.group.rotation.z) * Math.min(1, dt * 8);
          keeper.group.position.y = Math.sin(diveAmount * Math.PI) * 0.35;
          keeper.leftArm.rotation.z = 1.1 - diveAmount * 0.5;
          keeper.rightArm.rotation.z = -1.1 + diveAmount * 0.5;

          // Save check (keeper catch radius)
          const keeperHandY = 1.35 + Math.sin(diveAmount * Math.PI) * 0.3;
          const keeperX = keeper.group.position.x + Math.sign(state.keeperDive) * diveAmount * 1.05;
          const dx = ball.position.x - keeperX;
          const dy = ball.position.y - keeperHandY;
          const dz = ball.position.z - (GOAL_LINE_Z + 0.5);
          if (Math.hypot(dx, dy * 0.85, dz) < 0.95 && ball.position.z > GOAL_LINE_Z - 0.4) {
            resolveOutcome('save');
            state.ballVelocity.set(-velocity.x * 0.4, Math.abs(velocity.y) * 0.4 + 2, 5);
          }

          // Goal / miss detection at the line
          if (state.phase === 'flight' && ball.position.z <= GOAL_LINE_Z + 0.12) {
            const withinX = Math.abs(ball.position.x) < GOAL_HALF_WIDTH - 0.05;
            const withinY = ball.position.y < CROSSBAR - 0.05 && ball.position.y > 0;
            const nearPost =
              Math.abs(Math.abs(ball.position.x) - GOAL_HALF_WIDTH) < 0.16 && ball.position.y < CROSSBAR;
            if (nearPost && withinY) {
              state.ballVelocity.set(ball.position.x > 0 ? 6 : -6, 3, 4);
              resolveOutcome('miss');
            } else if (withinX && withinY) {
              resolveOutcome('goal');
            } else {
              resolveOutcome('miss');
            }
          }

          // Net catch
          if (ball.position.z < GOAL_LINE_Z - 1.6) {
            state.ballVelocity.multiplyScalar(0.3);
            state.ballVelocity.z = 0;
          }
          if (ball.position.y < 0.34) {
            ball.position.y = 0.34;
            state.ballVelocity.y = Math.abs(state.ballVelocity.y) * 0.35;
            state.ballVelocity.x *= 0.8;
            state.ballVelocity.z *= 0.8;
          }
        } else {
          // soft settle during feedback
          state.ballVelocity.multiplyScalar(Math.exp(-4 * dt));
          ball.position.x += state.ballVelocity.x * dt;
          ball.position.z += state.ballVelocity.z * dt;
          if (ball.position.y > 0.34) {
            state.ballVelocity.y -= 16 * dt;
            ball.position.y = Math.max(0.34, ball.position.y + state.ballVelocity.y * dt);
          }
        }
        ballShadow.position.set(ball.position.x, 0.035, ball.position.z);
        ballShadow.scale.setScalar(THREE.MathUtils.clamp(1 - ball.position.y * 0.12, 0.4, 1));
      } else {
        ballShadow.position.set(ball.position.x, 0.035, ball.position.z);
      }

      // Kicker run-up + kick animation
      if (state.phase === 'flight' || state.phase === 'feedback') {
        kicker.group.position.z += (1.32 - kicker.group.position.z) * Math.min(1, dt * 6);
        state.kickLeg = Math.max(0, state.kickLeg - dt * 2.6);
        const swing = Math.sin((1 - state.kickLeg) * Math.PI) * 1.2;
        kicker.rightLeg.rotation.x = -swing;
        kicker.leftArm.rotation.x = swing * 0.6;
        kicker.rightArm.rotation.x = -swing * 0.4;
      } else {
        kicker.rightLeg.rotation.x += (0 - kicker.rightLeg.rotation.x) * Math.min(1, dt * 8);
        kicker.leftArm.rotation.x += (0 - kicker.leftArm.rotation.x) * Math.min(1, dt * 8);
        kicker.rightArm.rotation.x += (0 - kicker.rightArm.rotation.x) * Math.min(1, dt * 8);
        kicker.leftLeg.rotation.x = Math.sin(performance.now() * 0.003) * 0.05;
      }

      // Feedback countdown + next shot
      if (state.phase === 'feedback') {
        state.feedbackTimer -= dt;
        flash.material.opacity = Math.max(0, flash.material.opacity - dt * 1.6);
        for (const arm of [keeper.leftArm, keeper.rightArm]) {
          arm.rotation.z *= 1 - Math.min(0.5, dt);
        }
        if (state.feedbackTimer <= 0) {
          if (state.shotsTaken >= SHOTS || state.timeLeft <= 0) endChallenge();
          else resetShot();
        }
      }

      if (state.timeLeft <= 0 && state.phase === 'aim') endChallenge();
      if (quality.level !== 'low') {
        crowd.rotation.y = Math.sin(performance.now() * 0.0004) * 0.002;
      }

      // Camera: gentle push-in while aiming, tighter during flight
      const targetZ = state.phase === 'flight' ? 7.4 : 8.6;
      camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 1.6);
      camera.position.x += (state.aimX * 0.22 - camera.position.x) * Math.min(1, dt * 2);
      camera.position.y += (3.9 - camera.position.y) * Math.min(1, dt * 2);
      camera.lookAt(0, 1.35, -8.5);

      ctx.ui.hud(this.getHud?.() ?? {});
    },

    onAction(id: string, value?: string) {
      if (id === 'difficulty') {
        state.difficulty = value === 'Pro' ? 'pro' : 'rookie';
        storage.set('football:difficulty', state.difficulty);
        ctx.ui.setActions(actions());
        audio.sfx('ui');
      } else if (id === 'reset') {
        this.onRestart?.();
      }
    },

    onPause() {
      if (state.phase === 'charging') {
        state.phase = 'aim';
        state.charging = false;
      }
    },

    onResume() {
      /* time continues from where it paused */
    },

    onQualityChange() {},

    getActions: actions,

    getHud(): HudState {
      const banner =
        state.phase === 'feedback'
          ? {
              text: state.feedbackText,
              tone: state.feedback === 'goal' ? ('good' as const) : ('warn' as const),
            }
          : state.phase === 'charging'
            ? { text: `CHARGING ${Math.round(state.charge * 100)}%`, tone: 'warn' as const }
            : { text: 'Aim · hold to charge · release to shoot', tone: 'info' as const };

      return {
        stats: [
          { label: 'Shots', value: `${Math.min(state.shotsTaken, SHOTS)} / ${SHOTS}`, tone: 'cyan' },
          { label: 'Goals', value: String(state.goals), tone: 'emerald' },
          { label: 'Saved', value: String(state.saves), tone: 'rose' },
          { label: 'Time', value: formatClock(state.timeLeft), tone: 'amber' },
          { label: 'Power', value: `${Math.round(state.charge * 100)}%`, tone: 'purple' },
        ],
        objective: `Penalty challenge · beat the ${state.difficulty === 'pro' ? 'Pro' : 'Rookie'} keeper · best ${state.best}/${SHOTS}`,
        banner,
        progress: state.shotsTaken / SHOTS,
      };
    },

    dispose() {
      audio.sfx('ui');
    },
  };
}
