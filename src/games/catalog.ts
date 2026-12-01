import type { GameDefinition } from '../engine/types';
import { formatTime, storage } from '../engine/storage';

/**
 * KimsGeeked Engine game catalogue.
 * Each entry lazy-loads its own chunk, so the homepage never downloads 3D code.
 * `readBest` is a live read of localStorage, shown on cards and briefing screens.
 */
export const GAME_DEFINITIONS: GameDefinition[] = [
  {
    id: 'supercar-showroom',
    slug: 'supercar-showroom',
    title: 'KimsGeeked Supercar Showroom',
    engineLabel: 'Powered by KimsGeeked Engine',
    genre: 'Interactive 3D showroom',
    tagline: 'Orbit a neon-lit concept supercar, swap paints, open the doors and shoot in photo mode.',
    description:
      'A playable showroom built on the KimsGeeked Engine. Drag to orbit, scroll to zoom, choose from seven paint finishes, toggle headlights, swing the doors open and frame a photo-mode shot under studio lighting.',
    status: 'playable',
    statusLabel: 'Playable now',
    accent: '#22d3ee',
    accentTo: '#a855f7',
    icon: 'car',
    highlight: 'Instant play · no download',
    bestLabel: 'Studio profile',
    readBest: () => {
      const paint = storage.get<string>('showroom:paint', '#22d3ee');
      return `Paint ${paint.replace('#', '#').toUpperCase()}`;
    },
    touch: 'drag',
    controls: {
      desktop: ['Drag to orbit the car', 'Scroll to zoom in / out', 'Paint, camera, doors, lights in the side panel', 'Esc to pause'],
      mobile: ['One-finger drag to orbit', 'Two quick taps on the panel to change paint', 'Pinch-free zoom presets via the Camera panel', 'Pause button for quality and audio'],
      gamepad: ['Left stick orbits the camera', 'A applies the highlighted option'],
    },
    features: [
      'PMREM studio reflections and seven paint finishes',
      'Door, headlight and camera-preset animations',
      'Cinematic photo mode that hides the HUD',
      'Orbit + zoom on mouse, touch and gamepad',
      'Animated showroom ring, dust motes and light bars',
    ],
    notes: 'Original concept vehicle built from engine primitives — no manufacturer logos or licensed models.',
    load: () => import('./showroom/ShowroomGame'),
  },
  {
    id: 'racing',
    slug: 'racing',
    title: 'KimsGeeked Racing',
    engineLabel: 'Powered by KimsGeeked Engine',
    genre: 'Arcade circuit racing',
    tagline: 'A neon night circuit with drift physics, three cameras, lap timing and one AI rival.',
    description:
      'A complete three-lap race around a purpose-built neon circuit. Throttle, brake, reverse, steer and handbrake-drift your way past checkpoints while an AI opponent fights for the racing line. Best lap and best race times are saved locally.',
    status: 'playable',
    statusLabel: 'Playable now',
    accent: '#38bdf8',
    accentTo: '#7c3aed',
    icon: 'trophy',
    highlight: '3 laps · 1 AI rival',
    bestLabel: 'Best race',
    readBest: () => {
      const best = storage.bestTime('racing');
      return best ? formatTime(best) : 'No time set';
    },
    touch: 'drive',
    controls: {
      desktop: ['W / ↑ accelerate · S / ↓ brake + reverse', 'A D / ← → steer', 'Shift boost · Space handbrake drift', 'C camera · R restart · Esc pause'],
      mobile: ['Left stick steers', 'GAS / BRAKE pedals on the right', 'BOOST button for the extra push', 'Pause for quality, audio and exit'],
      gamepad: ['Left stick steers', 'RT throttle · LT brake', 'B / A boost and handbrake', 'Y switch camera'],
    },
    features: [
      'Arcade drift handling with traction and handbrake',
      'Chase, hood and cockpit cameras',
      'Lap counter, race timer, checkpoints and countdown',
      'Best lap and best race saved to this browser',
      'AI rival with curvature-aware racing line',
      'Procedural barriers, scenery and lighting',
    ],
    load: () => import('./racing/RacingGame'),
  },
  {
    id: 'football',
    slug: 'football',
    title: 'KimsGeeked Football',
    engineLabel: 'Powered by KimsGeeked Engine',
    genre: 'Penalty shooting challenge',
    tagline: 'Five penalties, a diving keeper, charged power shots and a floodlit stadium.',
    description:
      'A focused football challenge: aim inside the goal, charge your power and beat the keeper from the spot. Rookie and Pro keepers read your placement differently. Five shots or 90 seconds — score as many as you can. Team-vs-team match AI is not part of this build.',
    status: 'playable',
    statusLabel: 'Playable · shooting challenge',
    accent: '#34d399',
    accentTo: '#0ea5e9',
    icon: 'football',
    highlight: '5 penalties · keeper AI',
    bestLabel: 'Best goals',
    readBest: () => `${storage.best('football')} / 5`,
    touch: 'drive',
    controls: {
      desktop: ['A D / ← → aim across the goal', 'W S / ↑ ↓ aim higher or lower', 'Hold Space to charge, release to shoot', 'C switch keeper difficulty · Esc pause'],
      mobile: ['Left stick aims the reticle', 'Hold SHOOT to charge, release to strike', 'GAS / BRAKE fine-tune the aim height', 'Pause for quality and audio'],
      gamepad: ['Left stick aims', 'A hold to charge, release to shoot', 'Y switches keeper difficulty'],
    },
    features: [
      'Ballistic shot physics with spin and power control',
      'Diving goalkeeper with Rookie and Pro reads',
      'Goal-line, post and crossbar detection',
      'Five-shot challenge with a 90 second clock',
      'Crowd, floodlights, netting and stadium audio hooks',
      'Personal best kept between visits',
    ],
    notes: 'Reduced scope by design: penalty and shooting challenge first. Full 11-v-11 team AI is not claimed as finished.',
    load: () => import('./football/FootballGame'),
  },
  {
    id: 'openworld-drive',
    slug: 'openworld-drive',
    title: 'KimsGeeked Open-World Drive',
    engineLabel: 'Powered by KimsGeeked Engine',
    genre: 'Compact open-world driving',
    tagline: 'A neon city block, day and evening presets, a courier time trial and hidden data orbs.',
    description:
      'Explore a compact, built-for-integrated-graphics city. Follow the compass through six checkpoints before the clock runs out, collect six data orbs on the way and switch between evening neon and clear daylight. Traffic, buildings and parkland are instanced for low-end hardware.',
    status: 'playable',
    statusLabel: 'Playable now',
    accent: '#a855f7',
    accentTo: '#ec4899',
    icon: 'map',
    highlight: '6 checkpoints · day / night',
    bestLabel: 'Best run',
    readBest: () => {
      const best = storage.bestTime('openworld');
      return best ? formatTime(best) : 'No run yet';
    },
    touch: 'drive',
    controls: {
      desktop: ['W / ↑ drive · S / ↓ brake + reverse', 'A D / ← → steer', 'Space handbrake drift', 'C camera · R restart · Esc pause'],
      mobile: ['Left stick steers', 'GAS / BRAKE pedals', 'BOOST is not required — use the drift handbrake', 'Pause for time of day and quality'],
      gamepad: ['Left stick steers', 'RT throttle · LT brake', 'X handbrake · Y camera'],
    },
    features: [
      'Compact city with instanced buildings, 4 window themes',
      'Day and evening lighting presets',
      'Courier time trial with six sequential checkpoints',
      'Compass + distance indicator to the next target',
      'Six collectible data orbs',
      'Ambient traffic and park with fountain',
      'Collision handling against buildings and traffic',
    ],
    notes: 'Deliberately compact map — asset reuse keeps it inside integrated-GPU budgets.',
    load: () => import('./openworld/OpenWorldGame'),
  },
  {
    id: 'car-football',
    slug: 'car-football',
    title: 'KimsGeeked Car Football',
    engineLabel: 'Powered by KimsGeeked Engine',
    genre: 'Arcade car-and-ball arena',
    tagline: 'Two cars, one huge neon ball, two goals and a boost bar. Original arena, original rules.',
    description:
      'An original arcade sport: drive, drift and boost your car into a giant ball to score. A rival AI attacks the opposite goal, the clock runs for two minutes and the boost bar rewards timing over brute force.',
    status: 'playable',
    statusLabel: 'Playable now',
    accent: '#f43f5e',
    accentTo: '#f59e0b',
    icon: 'ball',
    highlight: '2-minute match · AI rival',
    bestLabel: 'Best match',
    readBest: () => `${storage.best('carfootball')} goals`,
    touch: 'drive',
    controls: {
      desktop: ['W / ↑ drive · S / ↓ brake + reverse', 'A D / ← → steer', 'Shift boost · C camera · R restart', 'Esc pause and exit'],
      mobile: ['Left stick steers', 'GAS / BRAKE pedals', 'BOOST pads your hits', 'Pause for quality and audio'],
      gamepad: ['Left stick steers', 'RT throttle · LT brake', 'B boost · Y camera'],
    },
    features: [
      'Large-ball physics with bounce, lift and friction',
      'Boost meter that drains and recharges',
      'Goal detection, scoreboard and 2-minute match clock',
      'AI opponent with ball-chasing positioning',
      'Original neon arena — no third-party sport branding',
      'Instant reset after every goal',
    ],
    load: () => import('./carfootball/CarFootballGame'),
  },
];

export function findGameDefinition(slug: string | undefined): GameDefinition | undefined {
  if (!slug) return undefined;
  return GAME_DEFINITIONS.find((game) => game.slug === slug || game.id === slug);
}

export const ENGINE_FEATURES = [
  'Shared renderer, scene lifecycle and disposal',
  'Keyboard, mouse, touch and standard gamepad input',
  'Procedural audio with mute and volume persistence',
  'Low / Medium / High presets, Low auto-selected on weak hardware',
  'Lazy-loaded game chunks and asset caching',
  'Pause, resume, auto-pause on tab blur and safe exit',
  'Local best scores, times and progress',
  'Fullscreen, accessible menus and mobile touch pads',
  'Performance monitor with an automatic safety downgrade',
];
