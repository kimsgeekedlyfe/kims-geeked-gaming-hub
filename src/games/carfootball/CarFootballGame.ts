import * as THREE from 'three';
import type { GameContext, GameModule, HudState } from '../../engine/types';
import {
  addDirectionalLight,
  addHemiLight,
  canvasTexture,
  createCar,
  createSky,
  createStars,
} from '../../engine/prefabs';
import { formatClock, storage } from '../../engine/storage';

const ARENA_X = 34;
const ARENA_Z = 24;
const GOAL_HALF_WIDTH = 7;
const GOAL_HEIGHT = 4.8;
const BALL_RADIUS = 1.45;
const MATCH_TIME = 120;

export default function createCarFootballGame(ctx: GameContext): GameModule {
  const { scene, camera, input, audio } = ctx;
  const quality = ctx.quality;

  scene.background = new THREE.Color('#04060c');
  scene.fog = new THREE.Fog('#04060c', 60, 180);
  ctx.engine.renderer.toneMappingExposure = 1.1;

  createSky(scene, { top: '#02030a', bottom: '#11182b', sun: false });
  if (quality.level !== 'low') scene.add(createStars(260, 240));

  addHemiLight(scene, '#818cf8', '#070a12', 0.5);
  addDirectionalLight(scene, { color: '#e0e7ff', intensity: 1.25, position: [20, 40, 20] });
  const goalLight = new THREE.PointLight('#22d3ee', 40, 40);
  goalLight.position.set(0, 6, -ARENA_Z);
  scene.add(goalLight);
  const goalLight2 = new THREE.PointLight('#f43f5e', 40, 40);
  goalLight2.position.set(0, 6, ARENA_Z);
  scene.add(goalLight2);

  /* ── Arena floor ── */
  const floorTexture = canvasTexture(
    'arena-floor',
    (ctx2, size) => {
      ctx2.fillStyle = '#0b1220';
      ctx2.fillRect(0, 0, size, size);
      ctx2.strokeStyle = 'rgba(34,211,238,0.35)';
      ctx2.lineWidth = 2;
      const step = size / 8;
      for (let i = 0; i <= 8; i += 1) {
        ctx2.beginPath();
        ctx2.moveTo(i * step, 0);
        ctx2.lineTo(i * step, size);
        ctx2.stroke();
        ctx2.beginPath();
        ctx2.moveTo(0, i * step);
        ctx2.lineTo(size, i * step);
        ctx2.stroke();
      }
      ctx2.strokeStyle = 'rgba(168,85,247,0.75)';
      ctx2.lineWidth = 6;
      ctx2.beginPath();
      ctx2.arc(size / 2, size / 2, size * 0.16, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.strokeStyle = 'rgba(34,211,238,0.5)';
      ctx2.beginPath();
      ctx2.moveTo(size / 2, 0);
      ctx2.lineTo(size / 2, size);
      ctx2.stroke();
    },
    512,
  );
  floorTexture.repeat.set(3, 2);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_X * 2, ARENA_Z * 2),
    new THREE.MeshStandardMaterial({ map: floorTexture, roughness: 0.55, metalness: 0.35 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const surround = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: '#05070d', roughness: 1 }),
  );
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = -0.05;
  scene.add(surround);

  /* ── Walls with goal gaps ── */
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#0a1320',
    metalness: 0.6,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const railMaterial = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const railMaterialB = new THREE.MeshBasicMaterial({ color: '#a855f7' });

  const addWall = (width: number, x: number, z: number, rotation: number, rail: THREE.Material) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width, 3.4, 0.7), wallMaterial);
    wall.position.set(x, 1.7, z);
    wall.rotation.y = rotation;
    scene.add(wall);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, 0.82), rail);
    strip.position.set(x, 3.45, z);
    strip.rotation.y = rotation;
    scene.add(strip);
  };

  // End walls split around the goals
  const endSegmentWidth = ARENA_X - GOAL_HALF_WIDTH;
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      addWall(
        endSegmentWidth,
        side * (GOAL_HALF_WIDTH + endSegmentWidth / 2),
        end * ARENA_Z,
        0,
        end === -1 ? railMaterial : railMaterialB,
      );
    }
  }
  for (const side of [-1, 1]) {
    addWall(ARENA_Z * 2, side * ARENA_X, 0, Math.PI / 2, railMaterialB);
  }

  /* ── Goals ── */
  const goalFrameMaterial = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: new THREE.Color('#22d3ee'),
    emissiveIntensity: 0.6,
    metalness: 0.6,
    roughness: 0.3,
  });
  const goalFrameMaterialB = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: new THREE.Color('#f43f5e'),
    emissiveIntensity: 0.6,
    metalness: 0.6,
    roughness: 0.3,
  });

  for (const end of [-1, 1]) {
    const group = new THREE.Group();
    const material = end === -1 ? goalFrameMaterial : goalFrameMaterialB;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, GOAL_HEIGHT, 10), material);
      post.position.set(side * GOAL_HALF_WIDTH, GOAL_HEIGHT / 2, 0);
      group.add(post);
    }
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, GOAL_HALF_WIDTH * 2, 10),
      material,
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.y = GOAL_HEIGHT;
    group.add(bar);

    // Simple net
    const netPositions: number[] = [];
    for (let i = 0; i <= 8; i += 1) {
      const x = -GOAL_HALF_WIDTH + (i / 8) * GOAL_HALF_WIDTH * 2;
      netPositions.push(x, 0, 0, x, GOAL_HEIGHT, 0);
    }
    for (let i = 0; i <= 5; i += 1) {
      const y = (i / 5) * GOAL_HEIGHT;
      netPositions.push(-GOAL_HALF_WIDTH, y, 0, GOAL_HALF_WIDTH, y, 0);
    }
    const netGeometry = new THREE.BufferGeometry();
    netGeometry.setAttribute('position', new THREE.Float32BufferAttribute(netPositions, 3));
    const net = new THREE.LineSegments(
      netGeometry,
      new THREE.LineBasicMaterial({
        color: end === -1 ? '#67e8f9' : '#fda4af',
        transparent: true,
        opacity: 0.6,
      }),
    );
    group.add(net);
    group.position.set(0, 0, end * ARENA_Z);
    scene.add(group);
  }

  // Corner pylons
  const pylonMaterial = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  for (const x of [-ARENA_X, ARENA_X]) {
    for (const z of [-ARENA_Z, ARENA_Z]) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.4, 8), pylonMaterial);
      pylon.position.set(x, 1.7, z);
      scene.add(pylon);
    }
  }

  /* ── Ball ── */
  const ballTexture = canvasTexture(
    'arena-ball',
    (ctx2, size) => {
      const gradient = ctx2.createLinearGradient(0, 0, size, size);
      gradient.addColorStop(0, '#f8fafc');
      gradient.addColorStop(0.5, '#e2e8f0');
      gradient.addColorStop(1, '#94a3b8');
      ctx2.fillStyle = gradient;
      ctx2.fillRect(0, 0, size, size);
      ctx2.fillStyle = '#0ea5e9';
      ctx2.fillRect(0, size * 0.42, size, size * 0.16);
      ctx2.fillStyle = '#a855f7';
      ctx2.fillRect(size * 0.42, 0, size * 0.16, size);
    },
    256,
  );
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(BALL_RADIUS, 26, 20),
    new THREE.MeshStandardMaterial({
      map: ballTexture,
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.35,
    }),
  );
  ball.position.set(0, BALL_RADIUS, 0);
  scene.add(ball);

  const ballRing = new THREE.Mesh(
    new THREE.TorusGeometry(BALL_RADIUS + 0.18, 0.03, 6, 36),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.65 }),
  );
  ballRing.rotation.x = Math.PI / 2;
  ballRing.position.copy(ball.position);
  scene.add(ballRing);

  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(BALL_RADIUS, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.4, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  scene.add(ballShadow);

  /* ── Cars ── */
  const player = createCar({ color: '#22d3ee', accent: '#a855f7', underglow: true });
  scene.add(player.group);
  const ai = createCar({ color: '#f43f5e', accent: '#f59e0b', underglow: true });
  scene.add(ai.group);

  const boostFlameMaterial = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameGeometry = new THREE.ConeGeometry(0.18, 1.1, 8);
  const playerFlames: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const flame = new THREE.Mesh(flameGeometry, boostFlameMaterial);
    flame.position.set(side * 0.42, 0.42, -2.4);
    flame.rotation.x = Math.PI / 2;
    flame.visible = false;
    player.group.add(flame);
    playerFlames.push(flame);
  }

  /* ── State ── */
  const playerState = {
    x: 0,
    z: 9,
    vx: 0,
    vz: 0,
    heading: Math.PI,
    speed: 0,
    steer: 0,
    boost: 100,
    boosting: false,
  };
  const aiState = {
    x: 0,
    z: -9,
    vx: 0,
    vz: 0,
    heading: 0,
    speed: 0,
    steer: 0,
    boost: 100,
    boosting: false,
  };
  const ballState = { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0 };
  const state = {
    playerScore: 0,
    aiScore: 0,
    timeLeft: MATCH_TIME,
    phase: 'countdown' as 'countdown' | 'playing' | 'goal' | 'finished',
    countdown: 3.5,
    lastCount: 4,
    goalTimer: 0,
    goalScoredBy: '' as '' | 'player' | 'ai',
    best: storage.best('carfootball'),
    collisionCooldown: 0,
    cameraMode: 'chase' as 'chase' | 'hood',
  };

  const camPos = new THREE.Vector3(0, 6, 20);
  const camTarget = new THREE.Vector3(0, 1.4, 0);
  const forward = new THREE.Vector3();
  let cameraReady = false;

  function resetPositions() {
    playerState.x = 0;
    playerState.z = 9;
    playerState.vx = 0;
    playerState.vz = 0;
    playerState.heading = Math.PI;
    playerState.speed = 0;
    playerState.steer = 0;
    playerState.boost = 100;
    aiState.x = 0;
    aiState.z = -9;
    aiState.vx = 0;
    aiState.vz = 0;
    aiState.heading = 0;
    aiState.speed = 0;
    aiState.boost = 100;
    ballState.x = 0;
    ballState.y = BALL_RADIUS;
    ballState.z = 0;
    ballState.vx = 0;
    ballState.vy = 0;
    ballState.vz = 0;
    player.group.position.set(playerState.x, 0, playerState.z);
    player.group.rotation.set(0, playerState.heading, 0);
    ai.group.position.set(aiState.x, 0, aiState.z);
    ai.group.rotation.set(0, aiState.heading, 0);
    ball.position.set(0, BALL_RADIUS, 0);
    cameraReady = false;
  }

  function resetMatch() {
    state.playerScore = 0;
    state.aiScore = 0;
    state.timeLeft = MATCH_TIME;
    state.phase = 'countdown';
    state.countdown = 3.5;
    state.lastCount = 4;
    state.goalTimer = 0;
    state.goalScoredBy = '';
    resetPositions();
  }

  function finishMatch() {
    state.phase = 'finished';
    audio.sfx('whistle');
    const newBest = storage.setBest('carfootball', state.playerScore);
    if (newBest) state.best = state.playerScore;
    const outcome =
      state.playerScore > state.aiScore
        ? 'Victory'
        : state.playerScore < state.aiScore
          ? 'Defeat'
          : 'Draw';
    ctx.ui.result({
      score: state.playerScore,
      scoreLabel: 'Goals scored',
      bestLabel: `Personal best ${state.best} goals`,
      detail: [
        `${outcome} · You ${state.playerScore} — ${state.aiScore} AI`,
        'Boost recharges when you stop burning it',
        `Quality: ${quality.label}`,
      ],
    });
  }

  function scoreGoal(side: 'player' | 'ai') {
    if (state.phase === 'goal' || state.phase === 'finished') return;
    if (side === 'player') state.playerScore += 1;
    else state.aiScore += 1;
    state.phase = 'goal';
    state.goalTimer = 2;
    state.goalScoredBy = side;
    audio.sfx('goal');
    ballState.vx *= 0.2;
    ballState.vz *= 0.2;
  }

  function driveCar(
    carState: typeof playerState,
    throttle: number,
    brake: number,
    steerInput: number,
    boosting: boolean,
    dt: number,
    maxSpeed: number,
  ) {
    const steerLimit = 1 - Math.min(0.55, Math.abs(carState.speed) / 60);
    carState.steer += (steerInput - carState.steer) * Math.min(1, dt * 10);
    carState.heading += carState.steer * 2.1 * steerLimit * dt * Math.min(1, Math.abs(carState.speed) / 3);
    const fx = Math.sin(carState.heading);
    const fz = Math.cos(carState.heading);
    const forwardSpeed = carState.vx * fx + carState.vz * fz;
    const lateralSpeed = carState.vx * fz - carState.vz * fx;

    let accel = 0;
    if (throttle > 0) accel += 22 * throttle;
    if (brake > 0) accel -= forwardSpeed > 1 ? 30 * brake : 12 * brake;
    if (boosting) accel += 20;

    const targetSpeed = THREE.MathUtils.clamp(forwardSpeed + accel * dt, -14, maxSpeed);
    const lateralAfter = lateralSpeed * Math.exp(-7 * dt);
    const drag = Math.exp(-0.4 * dt);
    carState.vx = fx * targetSpeed * drag + fz * lateralAfter;
    carState.vz = fz * targetSpeed * drag - fx * lateralAfter;
    carState.speed = forwardSpeed;
    carState.x += carState.vx * dt;
    carState.z += carState.vz * dt;

    // Arena walls
    const limitX = ARENA_X - 1.4;
    const limitZ = ARENA_Z - 1.4;
    if (Math.abs(carState.x) > limitX) {
      carState.x = Math.sign(carState.x) * limitX;
      carState.vx *= -0.25;
    }
    if (Math.abs(carState.z) > limitZ) {
      const inGoalMouth = Math.abs(carState.x) < GOAL_HALF_WIDTH - 1;
      if (!inGoalMouth) {
        carState.z = Math.sign(carState.z) * limitZ;
        carState.vz *= -0.25;
      } else {
        carState.z = THREE.MathUtils.clamp(carState.z, -limitZ - 3.4, limitZ + 3.4);
      }
    }
  }

  function ballImpulse(fromX: number, fromZ: number, vx: number, vz: number) {
    const dx = ballState.x - fromX;
    const dz = ballState.z - fromZ;
    const distance = Math.hypot(dx, dz) || 0.001;
    const nx = dx / distance;
    const nz = dz / distance;
    const approach = vx * nx + vz * nz;
    const power = Math.max(6, approach * 1.35 + 9);
    ballState.vx = nx * power + vx * 0.35;
    ballState.vz = nz * power + vz * 0.35;
    ballState.vy = Math.max(ballState.vy, Math.min(7, 1.5 + power * 0.12));
    audio.sfx('kick');
  }

  return {
    init() {
      resetMatch();
      ctx.ui.progress(0.6, 'Building the arena');
      ctx.ui.setActions([]);
    },

    start() {
      audio.resume();
      audio.startEngine();
      resetMatch();
      ctx.ui.progress(1, 'Ready');
      ctx.ui.setActions([]);
    },

    onRestart() {
      resetMatch();
      audio.startEngine();
    },

    onAction() {},

    update(dt: number) {
      if (input.consume('restart')) {
        resetMatch();
        return;
      }
      if (input.consume('camera')) {
        state.cameraMode = state.cameraMode === 'chase' ? 'hood' : 'chase';
        cameraReady = false;
      }

      if (state.phase === 'countdown') {
        state.countdown -= dt;
        const count = Math.ceil(state.countdown);
        if (count < state.lastCount && count > 0) {
          state.lastCount = count;
          audio.sfx('countdown');
        }
        if (state.countdown <= 0) {
          state.phase = 'playing';
          audio.sfx('go');
        }
      }

      if (state.phase === 'playing') {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        if (state.timeLeft <= 0) finishMatch();
      }

      const active = state.phase === 'playing';
      const throttle = active ? input.throttle() : 0;
      const brake = active ? input.brake() : 1;
      const steerInput = active ? input.steer() : 0;
      const wantsBoost = active && input.isDown('boost');

      playerState.boosting = wantsBoost && playerState.boost > 2;
      if (playerState.boosting) playerState.boost = Math.max(0, playerState.boost - 34 * dt);
      else playerState.boost = Math.min(100, playerState.boost + 13 * dt);

      driveCar(
        playerState,
        throttle,
        brake,
        steerInput,
        playerState.boosting,
        dt,
        playerState.boosting ? 44 : 31,
      );

      // AI: approach from behind the ball relative to its target goal (+Z)
      if (active) {
        const goalZ = ARENA_Z;
        const toGoalX = 0 - ballState.x;
        const toGoalZ = goalZ - ballState.z;
        const toGoalLength = Math.hypot(toGoalX, toGoalZ) || 1;
        const targetX = ballState.x - (toGoalX / toGoalLength) * 3.2;
        const targetZ = ballState.z - (toGoalZ / toGoalLength) * 3.2;
        const dx = targetX - aiState.x;
        const dz = targetZ - aiState.z;
        const desiredHeading = Math.atan2(dx, dz);
        let delta = desiredHeading - aiState.heading;
        delta = ((delta + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const steer = THREE.MathUtils.clamp(delta * 1.6, -1, 1);
        const distance = Math.hypot(dx, dz);
        aiState.boosting = false;
        driveCar(aiState, distance > 2 ? 1 : 0.35, 0, steer, false, dt, 30);
        aiState.boost = Math.min(100, aiState.boost + 8 * dt);
      }

      // Car to car collision
      const carDx = playerState.x - aiState.x;
      const carDz = playerState.z - aiState.z;
      const carGap = Math.hypot(carDx, carDz);
      if (carGap < 3.1 && carGap > 0.001) {
        const push = (3.1 - carGap) * 0.5;
        playerState.x += (carDx / carGap) * push;
        playerState.z += (carDz / carGap) * push;
        aiState.x -= (carDx / carGap) * push;
        aiState.z -= (carDz / carGap) * push;
        playerState.vx *= 0.82;
        playerState.vz *= 0.82;
        aiState.vx *= 0.82;
        aiState.vz *= 0.82;
        if (state.collisionCooldown <= 0) {
          audio.sfx('collision');
          state.collisionCooldown = 0.5;
        }
      }
      state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);

      // Ball physics
      const ballSpeedBefore = Math.hypot(ballState.vx, ballState.vz);
      ballState.vy -= 22 * dt;
      ballState.x += ballState.vx * dt;
      ballState.y += ballState.vy * dt;
      ballState.z += ballState.vz * dt;

      if (ballState.y < BALL_RADIUS) {
        ballState.y = BALL_RADIUS;
        if (ballState.vy < -1) {
          ballState.vy = -ballState.vy * 0.52;
          audio.sfx('kick');
        } else {
          ballState.vy = 0;
        }
        const friction = Math.exp(-1.1 * dt);
        ballState.vx *= friction;
        ballState.vz *= friction;
      } else {
        const airDrag = Math.exp(-0.12 * dt);
        ballState.vx *= airDrag;
        ballState.vz *= airDrag;
      }

      // Cars push the ball
      const playerDx = ballState.x - playerState.x;
      const playerDz = ballState.z - playerState.z;
      const playerGap = Math.hypot(playerDx, playerDz);
      if (playerGap < BALL_RADIUS + 1.55 && Math.abs(ballState.y - 0.8) < 1.8) {
        const nx = playerDx / (playerGap || 1);
        const nz = playerDz / (playerGap || 1);
        ballState.x = playerState.x + nx * (BALL_RADIUS + 1.55);
        ballState.z = playerState.z + nz * (BALL_RADIUS + 1.55);
        const relative = (playerState.vx - ballState.vx) * nx + (playerState.vz - ballState.vz) * nz;
        if (relative > 0.4) ballImpulse(playerState.x, playerState.z, playerState.vx, playerState.vz);
      }
      const aiDx = ballState.x - aiState.x;
      const aiDz = ballState.z - aiState.z;
      const aiGap = Math.hypot(aiDx, aiDz);
      if (aiGap < BALL_RADIUS + 1.55) {
        const nx = aiDx / (aiGap || 1);
        const nz = aiDz / (aiGap || 1);
        ballState.x = aiState.x + nx * (BALL_RADIUS + 1.55);
        ballState.z = aiState.z + nz * (BALL_RADIUS + 1.55);
        const relative = (aiState.vx - ballState.vx) * nx + (aiState.vz - ballState.vz) * nz;
        if (relative > 0.4) ballImpulse(aiState.x, aiState.z, aiState.vx, aiState.vz);
      }

      // Walls / goals
      const goalMouth = Math.abs(ballState.x) < GOAL_HALF_WIDTH - BALL_RADIUS * 0.2;
      if (Math.abs(ballState.x) > ARENA_X - BALL_RADIUS) {
        ballState.x = Math.sign(ballState.x) * (ARENA_X - BALL_RADIUS);
        ballState.vx *= -0.72;
        if (ballSpeedBefore > 8) audio.sfx('collision');
      }
      if (Math.abs(ballState.z) > ARENA_Z - BALL_RADIUS) {
        if (!goalMouth || state.phase === 'goal') {
          ballState.z = Math.sign(ballState.z) * (ARENA_Z - BALL_RADIUS);
          ballState.vz *= -0.72;
        } else {
          ballState.z = THREE.MathUtils.clamp(ballState.z, -ARENA_Z - 3.6, ARENA_Z + 3.6);
        }
      }

      if (active && ballState.z < -ARENA_Z + 0.6 && goalMouth && ballState.y < GOAL_HEIGHT) {
        scoreGoal('player');
      }
      if (active && ballState.z > ARENA_Z - 0.6 && goalMouth && ballState.y < GOAL_HEIGHT) {
        scoreGoal('ai');
      }

      if (state.phase === 'goal') {
        state.goalTimer -= dt;
        if (state.goalTimer <= 0) {
          if (state.timeLeft <= 0) finishMatch();
          else {
            resetPositions();
            state.phase = 'playing';
            state.goalScoredBy = '';
          }
        }
      }
      if (state.timeLeft <= 0 && state.phase === 'playing') finishMatch();

      // Visuals
      player.group.position.set(playerState.x, 0, playerState.z);
      player.group.rotation.y = playerState.heading;
      ai.group.position.set(aiState.x, 0, aiState.z);
      ai.group.rotation.y = aiState.heading;
      player.group.rotation.z = THREE.MathUtils.lerp(player.group.rotation.z, -playerState.steer * 0.05, dt * 6);
      ai.group.rotation.z = THREE.MathUtils.lerp(ai.group.rotation.z, -aiState.steer * 0.05, dt * 6);
      player.wheels.forEach((wheel) => {
        wheel.rotation.x += (playerState.speed * dt) / 0.37;
      });
      ai.wheels.forEach((wheel) => {
        wheel.rotation.x += (aiState.speed * dt) / 0.37;
      });
      playerFlames.forEach((flame) => {
        flame.visible = playerState.boosting;
        flame.scale.y = 1 + Math.random() * 0.4;
      });

      ball.position.set(ballState.x, ballState.y, ballState.z);
      ball.rotation.x += (ballState.vz * dt) / BALL_RADIUS;
      ball.rotation.z -= (ballState.vx * dt) / BALL_RADIUS;
      ballRing.position.copy(ball.position);
      ballRing.rotation.z += dt * 1.2;
      ballShadow.position.set(ballState.x, 0.03, ballState.z);
      ballShadow.scale.setScalar(THREE.MathUtils.clamp(1 - (ballState.y - BALL_RADIUS) * 0.09, 0.35, 1));

      audio.setEngine(Math.min(1, Math.abs(playerState.speed) / 40), throttle);

      // Chase camera behind the player, looking into the arena
      forward.set(Math.sin(playerState.heading), 0, Math.cos(playerState.heading));
      if (state.cameraMode === 'hood') {
        const hood = new THREE.Vector3(
          playerState.x - forward.x * 0.25,
          1.4,
          playerState.z - forward.z * 0.25,
        );
        camPos.lerp(hood, Math.min(1, dt * 12));
        camTarget.set(playerState.x + forward.x * 16, 1.2, playerState.z + forward.z * 16);
      } else {
        const desired = new THREE.Vector3(
          playerState.x - forward.x * 10,
          5.4,
          playerState.z - forward.z * 10,
        );
        desired.x = THREE.MathUtils.clamp(desired.x, -ARENA_X + 2, ARENA_X - 2);
        desired.z = THREE.MathUtils.clamp(desired.z, -ARENA_Z - 8, ARENA_Z + 8);
        if (!cameraReady) {
          camPos.copy(desired);
          cameraReady = true;
        }
        camPos.lerp(desired, Math.min(1, dt * 3.4));
        camTarget.set(
          (playerState.x + ballState.x) / 2,
          1.6,
          (playerState.z + ballState.z) / 2,
        );
      }
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      ctx.ui.hud(this.getHud?.() ?? {});
    },

    onPause() {
      audio.setEngine(0, 0);
    },

    onResume() {
      audio.startEngine();
    },

    onQualityChange() {},

    getHud(): HudState {
      const banner =
        state.phase === 'countdown'
          ? {
              text: state.countdown > 3 ? 'KICK OFF' : String(Math.ceil(state.countdown)),
              tone: 'warn' as const,
            }
          : state.phase === 'goal'
            ? {
                text: state.goalScoredBy === 'player' ? 'GOAL — YOU SCORE!' : 'AI SCORES',
                tone: state.goalScoredBy === 'player' ? ('good' as const) : ('warn' as const),
              }
            : state.phase === 'finished'
              ? { text: 'FULL TIME', tone: 'info' as const }
              : null;

      return {
        stats: [
          { label: 'You', value: String(state.playerScore), tone: 'cyan' },
          { label: 'AI', value: String(state.aiScore), tone: 'rose' },
          { label: 'Time', value: formatClock(state.timeLeft), tone: 'amber' },
          { label: 'Boost', value: `${Math.round(playerState.boost)}%`, tone: 'purple' },
          { label: 'Best', value: String(state.best), tone: 'emerald' },
        ],
        objective: 'Push the neon ball into the red goal · hold boost for a power hit',
        banner,
        progress: state.playerScore + state.aiScore > 0
          ? state.playerScore / (state.playerScore + state.aiScore)
          : 0,
      };
    },

    dispose() {
      audio.stopEngine();
    },
  };
}
