import React, { useRef } from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
  /** Maximum rotation in degrees on each axis. */
  maxTilt?: number;
  /** Scale applied while hovered. */
  hoverScale?: number;
  /** Show the moving light glare. */
  glare?: boolean;
}

/**
 * Wraps content in a perspective container that tilts toward the pointer and
 * paints a soft specular glare. Pure CSS transforms, throttled with rAF, and
 * disabled for touch / reduced-motion users so nothing feels jerky.
 */
export const TiltCard: React.FC<Props> = ({
  children,
  className = '',
  maxTilt = 7,
  hoverScale = 1.015,
  glare = true,
}) => {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef(0);

  const reset = () => {
    const node = bodyRef.current;
    if (!node) return;
    cancelAnimationFrame(rafRef.current);
    node.style.setProperty('--rx', '0deg');
    node.style.setProperty('--ry', '0deg');
    node.style.setProperty('--lift', '1');
    node.style.setProperty('--glare', '0');
  };

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const node = bodyRef.current;
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = node.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      node.style.setProperty('--rx', `${((0.5 - py) * maxTilt * 2).toFixed(2)}deg`);
      node.style.setProperty('--ry', `${((px - 0.5) * maxTilt * 2).toFixed(2)}deg`);
      node.style.setProperty('--lift', `${hoverScale}`);
      node.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      node.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      node.style.setProperty('--glare', '1');
    });
  };

  return (
    <div
      className={`tilt-frame ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      <div ref={bodyRef} className="tilt-body">
        {children}
        {glare && <span className="tilt-glare" aria-hidden="true" />}
      </div>
    </div>
  );
};
