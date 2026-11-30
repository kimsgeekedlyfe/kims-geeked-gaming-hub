import React, { useEffect, useRef } from 'react';

type Variant = 'up' | 'left' | 'right' | 'zoom' | 'fade';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: Variant;
  as?: 'div' | 'section' | 'li' | 'article' | 'header';
}

/**
 * Reveals its children once they enter the viewport.
 * Uses IntersectionObserver + CSS transitions so it costs nothing on the main thread.
 */
export const Reveal: React.FC<Props> = ({
  children,
  className = '',
  delay = 0,
  variant = 'up',
  as: Tag = 'div',
}) => {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      node.classList.add('is-visible');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -70px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      data-variant={variant}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
};
