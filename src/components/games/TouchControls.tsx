import React, { useRef } from 'react';
import type { InputManager } from '../../engine/input';

interface Props {
  input: InputManager;
  actionLabel?: string;
  boostLabel?: string;
}

/** Virtual joystick + pedals for phones and tablets. Writes straight into the engine input. */
export const TouchControls: React.FC<Props> = ({ input, actionLabel = 'ACTION', boostLabel = 'BOOST' }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);

  const setKnob = (x: number, y: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    }
  };

  const updateFromEvent = (event: React.PointerEvent) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = (event.clientX - (rect.left + radius)) / radius;
    const dy = (event.clientY - (rect.top + radius)) / radius;
    const magnitude = Math.hypot(dx, dy);
    const clampedX = magnitude > 1 ? dx / magnitude : dx;
    const clampedY = magnitude > 1 ? dy / magnitude : dy;
    input.markTouch();
    input.virtual.steer = clampedX;
    input.virtual.steerY = -clampedY;
    setKnob(clampedX, clampedY);
  };

  const release = () => {
    activePointer.current = null;
    input.virtual.steer = 0;
    input.virtual.steerY = 0;
    setKnob(0, 0);
  };

  const button = (
    label: string,
    prop: 'boost' | 'action' | 'handbrake',
    extra = '',
  ) => (
    <button
      type="button"
      aria-label={label}
      className={`pointer-events-auto select-none rounded-full border font-mono text-[9px] font-bold uppercase tracking-[0.12em] backdrop-blur-md active:scale-95 ${extra}`}
      onPointerDown={(event) => {
        event.preventDefault();
        input.markTouch();
        input.virtual[prop] = true;
      }}
      onPointerUp={() => {
        input.virtual[prop] = false;
      }}
      onPointerLeave={() => {
        input.virtual[prop] = false;
      }}
      onPointerCancel={() => {
        input.virtual[prop] = false;
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {label}
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
      {/* Steering / aim stick */}
      <div
        ref={padRef}
        role="group"
        aria-label="Movement joystick"
        className="pointer-events-auto relative h-32 w-32 touch-none select-none rounded-full border border-white/15 bg-black/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_30px_-8px_rgba(34,211,238,0.6)] backdrop-blur-md sm:h-36 sm:w-36"
        onPointerDown={(event) => {
          activePointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          updateFromEvent(event);
        }}
        onPointerMove={(event) => {
          if (activePointer.current !== event.pointerId) return;
          updateFromEvent(event);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="pointer-events-none absolute inset-0 rounded-full border border-cyan-300/20" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-1 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/25" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300/25" />
        <div
          ref={knobRef}
          className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/50 bg-gradient-to-b from-cyan-400/60 to-purple-500/50 shadow-[0_0_24px_-4px_rgba(34,211,238,0.9)]"
        />
      </div>

      {/* Pedals + action buttons */}
      <div className="flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2.5">
          {button(boostLabel, 'boost', 'h-14 w-14 border-purple-300/50 bg-purple-500/25 text-purple-100 sm:h-16 sm:w-16')}
          {button(actionLabel, 'action', 'h-16 w-16 border-cyan-300/50 bg-cyan-500/25 text-cyan-100 sm:h-20 sm:w-20')}
        </div>
        <div className="flex items-center gap-2.5">
          {button('Drift', 'handbrake', 'h-12 w-12 border-amber-300/40 bg-amber-500/20 text-amber-100')}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              aria-label="Accelerate"
              className="pointer-events-auto h-14 w-16 touch-none select-none rounded-2xl border border-emerald-300/50 bg-emerald-500/25 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-50 backdrop-blur-md active:scale-95"
              onPointerDown={(event) => {
                event.preventDefault();
                input.markTouch();
                input.virtual.throttle = 1;
              }}
              onPointerUp={() => {
                input.virtual.throttle = 0;
              }}
              onPointerLeave={() => {
                input.virtual.throttle = 0;
              }}
              onPointerCancel={() => {
                input.virtual.throttle = 0;
              }}
            >
              Gas
            </button>
            <button
              type="button"
              aria-label="Brake and reverse"
              className="pointer-events-auto h-12 w-16 touch-none select-none rounded-2xl border border-rose-300/50 bg-rose-500/20 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-rose-50 backdrop-blur-md active:scale-95"
              onPointerDown={(event) => {
                event.preventDefault();
                input.markTouch();
                input.virtual.brake = 1;
              }}
              onPointerUp={() => {
                input.virtual.brake = 0;
              }}
              onPointerLeave={() => {
                input.virtual.brake = 0;
              }}
              onPointerCancel={() => {
                input.virtual.brake = 0;
              }}
            >
              Brake
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
