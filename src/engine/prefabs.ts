import * as THREE from 'three';

/* ─────────────────────────────────────────────────────────────
   Shared procedural content: cars, textures, sky, lights, cleanup.
   Everything here is generated at runtime — no external models.
   ───────────────────────────────────────────────────────────── */

export function disposeMaterial(material: THREE.Material | THREE.Material[]): void {
  const list = Array.isArray(material) ? material : [material];
  for (const item of list) {
    for (const value of Object.values(item as unknown as Record<string, unknown>)) {
      if (value instanceof THREE.Texture) value.dispose();
    }
    item.dispose();
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
      object.geometry?.dispose();
      if (object.material) disposeMaterial(object.material as THREE.Material | THREE.Material[]);
    }
  });
}

/* ── Canvas textures ───────────────────────────────────────── */

const textureCache = new Map<string, THREE.CanvasTexture>();

export function canvasTexture(
  key: string,
  draw: (context: CanvasRenderingContext2D, size: number) => void,
  size = 256,
): THREE.CanvasTexture {
  const cached = textureCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, texture);
  return texture;
}

export function asphaltTexture(repeatX = 1, repeatY = 20): THREE.Texture {
  const texture = canvasTexture(
    'asphalt',
    (ctx, size) => {
      ctx.fillStyle = '#15171d';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 9000; i += 1) {
        const shade = 24 + Math.random() * 40;
        ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 6},${Math.random() * 0.5})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 1.4, 1.4);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(0, (size / 6) * i);
        ctx.lineTo(size, (size / 6) * i);
        ctx.stroke();
      }
    },
    256,
  );
  const clone = texture.clone();
  clone.needsUpdate = true;
  clone.wrapS = THREE.RepeatWrapping;
  clone.wrapT = THREE.RepeatWrapping;
  clone.repeat.set(repeatX, repeatY);
  return clone;
}

export function pitchTexture(repeat = 14): THREE.Texture {
  const texture = canvasTexture(
    'pitch',
    (ctx, size) => {
      const bands = 8;
      for (let i = 0; i < bands; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#1c6b3a' : '#175c32';
        ctx.fillRect(0, (size / bands) * i, size, size / bands);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let i = 0; i < 2600; i += 1) {
        ctx.fillRect(Math.random() * size, Math.random() * size, 1.6, 1.6);
      }
    },
    256,
  );
  const clone = texture.clone();
  clone.needsUpdate = true;
  clone.repeat.set(repeat, repeat);
  return clone;
}

const WINDOW_THEMES: Array<{ base: string; light: string; glow: string }> = [
  { base: '#0d1018', light: '#1b2434', glow: '#38bdf8' },
  { base: '#100d18', light: '#221c31', glow: '#a855f7' },
  { base: '#0a1114', light: '#16242a', glow: '#22d3ee' },
  { base: '#141018', light: '#2a212f', glow: '#f472b6' },
];

/** Returns a facade texture (dark windows) and an emissive map with lit windows. */
export function buildingTextures(variant = 0): { map: THREE.Texture; emissiveMap: THREE.Texture } {
  const theme = WINDOW_THEMES[variant % WINDOW_THEMES.length];
  const key = `building-${variant}`;
  const map = canvasTexture(`${key}-base`, (ctx, size) => {
    ctx.fillStyle = theme.base;
    ctx.fillRect(0, 0, size, size);
    const cols = 7;
    const rows = 10;
    const cellW = size / cols;
    const cellH = size / rows;
    ctx.fillStyle = theme.light;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        ctx.fillRect(col * cellW + cellW * 0.2, row * cellH + cellH * 0.22, cellW * 0.6, cellH * 0.44);
      }
    }
  }, 256);

  const emissiveMap = canvasTexture(`${key}-glow`, (ctx, size) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);
    const cols = 7;
    const rows = 10;
    const cellW = size / cols;
    const cellH = size / rows;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (Math.random() < 0.42) {
          ctx.fillStyle = Math.random() < 0.2 ? '#fde68a' : theme.glow;
          ctx.globalAlpha = 0.55 + Math.random() * 0.45;
          ctx.fillRect(col * cellW + cellW * 0.22, row * cellH + cellH * 0.24, cellW * 0.56, cellH * 0.4);
        }
      }
    }
    ctx.globalAlpha = 1;
  }, 256);

  return { map, emissiveMap };
}

export function carbonTexture(): THREE.Texture {
  return canvasTexture('carbon', (ctx, size) => {
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = (x / step + y / step) % 2 === 0 ? '#151922' : '#0a0c11';
        ctx.fillRect(x, y, step, step);
      }
    }
  }, 128);
}

/* ── Sky ───────────────────────────────────────────────────── */

export interface SkyHandle {
  mesh: THREE.Mesh;
  setColors(top: string, bottom: string): void;
  setSun(visible: boolean): void;
}

export function createSky(
  scene: THREE.Scene,
  options: { top?: string; bottom?: string; radius?: number; sun?: boolean } = {},
): SkyHandle {
  const uniforms = {
    uTop: { value: new THREE.Color(options.top ?? '#050915') },
    uBottom: { value: new THREE.Color(options.bottom ?? '#131a2c') },
    uSun: { value: options.sun === false ? 0 : 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vPosition;
      void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uBottom;
      uniform float uSun;
      varying vec3 vPosition;
      void main() {
        float h = clamp(normalize(vPosition).y * 0.5 + 0.5, 0.0, 1.0);
        vec3 color = mix(uBottom, uTop, pow(h, 0.8));
        float sun = smoothstep(0.972, 1.0, dot(normalize(vPosition), normalize(vec3(0.42, 0.22, 0.88))));
        color += vec3(1.0, 0.72, 0.42) * sun * 0.8 * uSun;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(options.radius ?? 420, 24, 16), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    mesh,
    setColors(top, bottom) {
      uniforms.uTop.value.set(top);
      uniforms.uBottom.value.set(bottom);
    },
    setSun(visible) {
      uniforms.uSun.value = visible ? 1 : 0;
    },
  };
}

export function createStars(count = 500, radius = 300): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.9);
    positions[i * 3] = Math.cos(theta) * Math.sin(phi) * radius;
    positions[i * 3 + 1] = Math.abs(Math.cos(phi)) * radius;
    positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#cbd5f5',
    size: 1.4,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  return new THREE.Points(geometry, material);
}

/* ── Vehicles ──────────────────────────────────────────────── */

export interface CarOptions {
  color?: string;
  accent?: string;
  spoiler?: boolean;
  underglow?: boolean;
  wheelEmissive?: boolean;
}

export interface CarRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  bodyMaterial: THREE.MeshStandardMaterial;
  brakeMaterial: THREE.MeshStandardMaterial;
  headlightMaterial: THREE.MeshStandardMaterial;
  doorLeft: THREE.Object3D;
  doorRight: THREE.Object3D;
  underglow: THREE.Mesh | null;
  setPaint(color: string): void;
  setHeadlights(on: boolean): void;
  setBrake(on: boolean): void;
}

/** Builds a compact arcade supercar out of primitives. +Z is forward. */
export function createCar(options: CarOptions = {}): CarRig {
  const group = new THREE.Group();
  const paintColor = new THREE.Color(options.color ?? '#22d3ee');
  const accent = new THREE.Color(options.accent ?? '#a855f7');

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: paintColor,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.15,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: '#0a0c11',
    metalness: 0.75,
    roughness: 0.35,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: '#0b1420',
    metalness: 0.95,
    roughness: 0.06,
    transparent: true,
    opacity: 0.82,
    envMapIntensity: 1.6,
  });
  const tyreMaterial = new THREE.MeshStandardMaterial({ color: '#0b0b0e', roughness: 0.9 });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: '#cfd8e3',
    metalness: 1,
    roughness: 0.25,
    envMapIntensity: 1.2,
  });
  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: new THREE.Color('#bfe9ff'),
    emissiveIntensity: 2.2,
    metalness: 0.4,
    roughness: 0.2,
  });
  const brakeMaterial = new THREE.MeshStandardMaterial({
    color: '#7f1d1d',
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 1.4,
  });

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
    rotation: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = group,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };

  // Lower chassis / skirt
  add(new THREE.BoxGeometry(1.94, 0.22, 4.25), trimMaterial, [0, 0.42, 0]);
  add(new THREE.BoxGeometry(1.9, 0.34, 3.6), bodyMaterial, [0, 0.63, -0.1]);
  // Nose wedge
  add(new THREE.BoxGeometry(1.84, 0.24, 1.55), bodyMaterial, [0, 0.74, 1.5], [-0.06, 0, 0]);
  add(new THREE.BoxGeometry(1.6, 0.12, 0.7), trimMaterial, [0, 0.5, 2.05], [0.12, 0, 0]);
  // Side pods / arches
  add(new THREE.BoxGeometry(0.16, 0.4, 3.15), bodyMaterial, [0.96, 0.7, -0.05]);
  add(new THREE.BoxGeometry(0.16, 0.4, 3.15), bodyMaterial, [-0.96, 0.7, -0.05]);
  // Cabin
  add(new THREE.BoxGeometry(1.5, 0.4, 1.9), glassMaterial, [0, 1.0, -0.1]);
  add(new THREE.BoxGeometry(1.34, 0.12, 1.55), bodyMaterial, [0, 1.19, -0.25]);
  // Rear deck
  add(new THREE.BoxGeometry(1.86, 0.26, 1.25), bodyMaterial, [0, 0.8, -1.6]);
  add(new THREE.BoxGeometry(1.72, 0.1, 0.5), trimMaterial, [0, 0.93, -2.08]);

  if (options.spoiler !== false) {
    add(new THREE.BoxGeometry(1.92, 0.07, 0.44), trimMaterial, [0, 1.14, -2.05]);
    add(new THREE.BoxGeometry(0.08, 0.3, 0.12), trimMaterial, [0.7, 1.0, -2.05]);
    add(new THREE.BoxGeometry(0.08, 0.3, 0.12), trimMaterial, [-0.7, 1.0, -2.05]);
  }

  // Lights
  add(new THREE.BoxGeometry(0.46, 0.1, 0.08), headlightMaterial, [0.56, 0.74, 2.24]);
  add(new THREE.BoxGeometry(0.46, 0.1, 0.08), headlightMaterial, [-0.56, 0.74, 2.24]);
  add(new THREE.BoxGeometry(0.5, 0.1, 0.06), brakeMaterial, [0.58, 0.82, -2.19]);
  add(new THREE.BoxGeometry(0.5, 0.1, 0.06), brakeMaterial, [-0.58, 0.82, -2.19]);
  // Accent strip along the side
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: '#0b0f18',
    emissive: accent,
    emissiveIntensity: 1.4,
    metalness: 0.6,
    roughness: 0.3,
  });
  add(new THREE.BoxGeometry(0.02, 0.04, 2.2), accentMaterial, [0.99, 0.54, 0.1]);
  add(new THREE.BoxGeometry(0.02, 0.04, 2.2), accentMaterial, [-0.99, 0.54, 0.1]);

  // Doors (hinged at the front edge so they can open in the showroom)
  const doorLeft = new THREE.Group();
  doorLeft.position.set(-0.99, 0.78, 0.62);
  const doorRight = new THREE.Group();
  doorRight.position.set(0.99, 0.78, 0.62);
  group.add(doorLeft, doorRight);
  add(new THREE.BoxGeometry(0.05, 0.44, 1.18), bodyMaterial, [0, 0, -0.6], [0, 0, 0], doorLeft);
  add(new THREE.BoxGeometry(0.05, 0.44, 1.18), bodyMaterial, [0, 0, -0.6], [0, 0, 0], doorRight);
  add(new THREE.BoxGeometry(0.06, 0.2, 0.8), glassMaterial, [0, 0.24, -0.62], [0, 0, 0], doorLeft);
  add(new THREE.BoxGeometry(0.06, 0.2, 0.8), glassMaterial, [0, 0.24, -0.62], [0, 0, 0], doorRight);

  // Wheels
  const wheels: THREE.Object3D[] = [];
  const wheelGeometry = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 18);
  const rimGeometry = new THREE.CylinderGeometry(0.21, 0.21, 0.3, 12);
  const positions: Array<[number, number]> = [
    [0.92, 1.42],
    [-0.92, 1.42],
    [0.92, -1.42],
    [-0.92, -1.42],
  ];
  for (const [x, z] of positions) {
    const wheel = new THREE.Group();
    wheel.position.set(x, 0.37, z);
    const tyre = new THREE.Mesh(wheelGeometry, tyreMaterial);
    tyre.rotation.z = Math.PI / 2;
    wheel.add(tyre);
    const rim = new THREE.Mesh(rimGeometry, options.wheelEmissive ? accentMaterial : rimMaterial);
    rim.rotation.z = Math.PI / 2;
    wheel.add(rim);
    group.add(wheel);
    wheels.push(wheel);
  }

  const underglow = options.underglow
    ? add(
        new THREE.PlaneGeometry(2.6, 5),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
        [0, 0.03, 0],
        [-Math.PI / 2, 0, 0],
      )
    : null;

  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });

  const rig: CarRig = {
    group,
    wheels,
    bodyMaterial,
    brakeMaterial,
    headlightMaterial,
    doorLeft,
    doorRight,
    underglow,
    setPaint(color: string) {
      bodyMaterial.color.set(color);
    },
    setHeadlights(on: boolean) {
      headlightMaterial.emissiveIntensity = on ? 2.6 : 0.25;
    },
    setBrake(on: boolean) {
      brakeMaterial.emissiveIntensity = on ? 2.8 : 0.6;
    },
  };
  return rig;
}

/** Cheap wheeled traffic car used for AI and ambient traffic. */
export function createTrafficCar(color: string): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#0b1420',
    metalness: 0.9,
    roughness: 0.15,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 3.6), body);
  chassis.position.y = 0.55;
  group.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 1.7), glass);
  cabin.position.set(0, 0.95, -0.15);
  group.add(cabin);
  const wheelGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.24, 10);
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: '#0b0b0e', roughness: 0.95 });
  [
    [0.82, 1.2],
    [-0.82, 1.2],
    [0.82, -1.2],
    [-0.82, -1.2],
  ].forEach(([x, z]) => {
    const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.3, z);
    group.add(wheel);
  });
  return group;
}

/* ── Lights ────────────────────────────────────────────────── */

export function addHemiLight(scene: THREE.Scene, sky = '#93c5fd', ground = '#0b0f18', intensity = 0.5) {
  const light = new THREE.HemisphereLight(sky, ground, intensity);
  scene.add(light);
  return light;
}

export function addDirectionalLight(
  scene: THREE.Scene,
  options: { color?: string; intensity?: number; position?: [number, number, number]; shadows?: boolean; size?: number } = {},
): THREE.DirectionalLight {
  const light = new THREE.DirectionalLight(options.color ?? '#ffffff', options.intensity ?? 1.2);
  light.position.set(...(options.position ?? [8, 14, 6]));
  if (options.shadows) {
    light.castShadow = true;
    const size = options.size ?? 1024;
    light.shadow.mapSize.set(size, size);
    light.shadow.camera.near = 1;
    light.shadow.camera.far = 80;
    light.shadow.camera.left = -25;
    light.shadow.camera.right = 25;
    light.shadow.camera.top = 25;
    light.shadow.camera.bottom = -25;
    light.shadow.bias = -0.0008;
  }
  scene.add(light);
  return light;
}
