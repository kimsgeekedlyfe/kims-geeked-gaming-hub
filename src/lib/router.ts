import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'games' }
  | { name: 'game'; slug: string };

const ROUTE_EVENT = 'kge:route';

export function parseRoute(pathname: string): Route {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/games') return { name: 'games' };
  const match = clean.match(/^\/games\/([a-z0-9-]+)$/i);
  if (match) return { name: 'game', slug: match[1].toLowerCase() };
  return { name: 'home' };
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname === path) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  try {
    if (options.replace) window.history.replaceState({}, '', path);
    else window.history.pushState({}, '', path);
  } catch {
    window.location.assign(path);
    return;
  }
  window.dispatchEvent(new Event(ROUTE_EVENT));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? { name: 'home' } : parseRoute(window.location.pathname),
  );

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', sync);
    window.addEventListener(ROUTE_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(ROUTE_EVENT, sync);
    };
  }, []);

  return route;
}
