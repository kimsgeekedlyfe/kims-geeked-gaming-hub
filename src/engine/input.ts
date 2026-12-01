export type InputAction =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'boost'
  | 'handbrake'
  | 'action'
  | 'camera'
  | 'pause'
  | 'restart';

const KEY_MAP: Record<string, InputAction[]> = {
  KeyW: ['forward'],
  ArrowUp: ['forward'],
  KeyS: ['back'],
  ArrowDown: ['back'],
  KeyA: ['left'],
  ArrowLeft: ['left'],
  KeyD: ['right'],
  ArrowRight: ['right'],
  ShiftLeft: ['boost'],
  ShiftRight: ['boost'],
  Space: ['handbrake', 'action'],
  KeyJ: ['action'],
  Enter: ['action'],
  KeyC: ['camera'],
  Escape: ['pause'],
  KeyP: ['pause'],
  KeyR: ['restart'],
};

const GAMEPAD_MAP: Record<number, InputAction> = {
  0: 'action',
  1: 'boost',
  2: 'handbrake',
  3: 'camera',
  9: 'pause',
};

export interface VirtualControls {
  steer: number;
  /** -1 down / +1 up, used by the football aim reticle */
  steerY: number;
  throttle: number;
  brake: number;
  boost: boolean;
  action: boolean;
  handbrake: boolean;
}

/**
 * Unified input: keyboard, pointer (drag + wheel), touch virtual pads and the
 * standard gamepad mapping. Games read analog values and edge-triggered presses.
 */
export class InputManager {
  readonly virtual: VirtualControls = {
    steer: 0,
    steerY: 0,
    throttle: 0,
    brake: 0,
    boost: false,
    action: false,
    handbrake: false,
  };

  private keys = new Set<string>();
  private pressed = new Set<InputAction>();
  private released = new Set<InputAction>();
  private pointerX = 0;
  private pointerY = 0;
  private dragX = 0;
  private dragY = 0;
  private dragging = false;
  private wheelDelta = 0;
  private touchActive = false;
  private gamepadIndex: number | null = null;
  private gamepadButtons = new Set<number>();
  private element: HTMLElement;
  private disposed = false;

  constructor(element: HTMLElement) {
    this.element = element;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    element.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    element.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && /input|textarea|select/i.test(target.tagName)) return;
    const actions = KEY_MAP[event.code];
    if (!actions) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!this.keys.has(event.code)) {
      for (const action of actions) this.pressed.add(action);
    }
    this.keys.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent) => {
    const actions = KEY_MAP[event.code];
    this.keys.delete(event.code);
    if (actions) for (const action of actions) this.released.add(action);
  };

  private onBlur = () => {
    this.keys.clear();
    this.dragging = false;
    this.virtual.throttle = 0;
    this.virtual.brake = 0;
    this.virtual.steer = 0;
    this.virtual.steerY = 0;
    this.virtual.boost = false;
    this.virtual.action = false;
    this.virtual.handbrake = false;
  };

  private onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') this.touchActive = true;
    this.dragging = true;
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent) => {
    if (!this.dragging) return;
    this.dragX += event.clientX - this.pointerX;
    this.dragY += event.clientY - this.pointerY;
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
  };

  private onPointerUp = () => {
    this.dragging = false;
  };

  private onWheel = (event: WheelEvent) => {
    event.preventDefault();
    this.wheelDelta += event.deltaY;
  };

  private onGamepadConnected = (event: GamepadEvent) => {
    this.gamepadIndex = event.gamepad.index;
  };

  private onGamepadDisconnected = (event: GamepadEvent) => {
    if (this.gamepadIndex === event.gamepad.index) this.gamepadIndex = null;
  };

  /** Poll the gamepad once per frame; converts the standard mapping into actions. */
  poll(): void {
    if (this.gamepadIndex == null || typeof navigator.getGamepads !== 'function') return;
    const pad = navigator.getGamepads()[this.gamepadIndex];
    if (!pad) return;
    const [lx = 0, ly = 0] = pad.axes;
    if (Math.abs(lx) > 0.18) this.virtual.steer = Math.max(-1, Math.min(1, lx));
    if (Math.abs(ly) > 0.18) this.virtual.steerY = Math.max(-1, Math.min(1, -ly));
    if (ly < -0.18) this.virtual.throttle = Math.max(this.virtual.throttle, -ly);
    if (ly > 0.18) this.virtual.brake = Math.max(this.virtual.brake, ly);

    pad.buttons.forEach((button, index) => {
      const action = GAMEPAD_MAP[index];
      if (!action) return;
      const down = button.pressed || button.value > 0.5;
      const wasDown = this.gamepadButtons.has(index);
      if (down && !wasDown) this.pressed.add(action);
      if (!down && wasDown) this.released.add(action);
      if (down) this.gamepadButtons.add(index);
      else this.gamepadButtons.delete(index);
      if (action === 'action') this.virtual.action = down;
      if (action === 'boost') this.virtual.boost = this.virtual.boost || down;
      if (action === 'handbrake') this.virtual.handbrake = this.virtual.handbrake || down;
    });
  }

  isDown(action: InputAction): boolean {
    if (this.isVirtual(action)) return true;
    for (const [code, actions] of Object.entries(KEY_MAP)) {
      if (this.keys.has(code) && actions.includes(action)) return true;
    }
    return false;
  }

  private isVirtual(action: InputAction): boolean {
    switch (action) {
      case 'forward':
        return this.virtual.throttle > 0.05;
      case 'back':
        return this.virtual.brake > 0.05;
      case 'left':
        return this.virtual.steer < -0.15;
      case 'right':
        return this.virtual.steer > 0.15;
      case 'boost':
        return this.virtual.boost;
      case 'handbrake':
        return this.virtual.handbrake;
      case 'action':
        return this.virtual.action;
      default:
        return false;
    }
  }

  /** Edge-triggered press, true only on the frame the key went down. */
  consume(action: InputAction): boolean {
    if (this.pressed.has(action)) {
      this.pressed.delete(action);
      return true;
    }
    return false;
  }

  consumeReleased(action: InputAction): boolean {
    if (this.released.has(action)) {
      this.released.delete(action);
      return true;
    }
    return false;
  }

  /** -1 (left) .. 1 (right), analog on gamepad / touch. */
  steer(): number {
    let value = 0;
    if (this.isDown('left')) value -= 1;
    if (this.isDown('right')) value += 1;
    if (Math.abs(this.virtual.steer) > 0.08) value = this.virtual.steer;
    return Math.max(-1, Math.min(1, value));
  }

  throttle(): number {
    if (this.isDown('forward')) return 1;
    return Math.max(0, Math.min(1, this.virtual.throttle));
  }

  /** -1 (down/back) .. 1 (up/forward): 2D aim and gamepad left-stick Y. */
  moveY(): number {
    let value = this.virtual.steerY;
    if (this.isDown('forward')) value += 1;
    if (this.isDown('back')) value -= 1;
    return Math.max(-1, Math.min(1, value));
  }

  brake(): number {
    if (this.isDown('back')) return 1;
    return Math.max(0, Math.min(1, this.virtual.brake));
  }

  takeDrag(): { x: number; y: number } {
    const drag = { x: this.dragX, y: this.dragY };
    this.dragX = 0;
    this.dragY = 0;
    return drag;
  }

  takeWheel(): number {
    const value = this.wheelDelta;
    this.wheelDelta = 0;
    return value;
  }

  /** Resume frames drop any stale input. */
  clearFrame(): void {
    this.pressed.clear();
    this.released.clear();
    this.virtual.throttle = 0;
    this.virtual.brake = 0;
    this.virtual.boost = false;
    this.virtual.action = false;
    this.virtual.handbrake = false;
    if (!this.gamepadButtons.size) {
      this.virtual.steer = 0;
      this.virtual.steerY = 0;
    }
  }

  get usingTouch(): boolean {
    return this.touchActive;
  }

  markTouch(): void {
    this.touchActive = true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.element.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.element.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }
}
