import React, { useEffect, useState } from 'react';
import {
  Car,
  ChevronDown,
  Clapperboard,
  Clock,
  Film,
  Gamepad2,
  HeartHandshake,
  Home,
  Inbox,
  LayoutGrid,
  Lightbulb,
  Lock,
  Mail,
  Menu,
  Newspaper,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenCreatorAuth: () => void;
  isCreatorLoggedIn: boolean;
  onCreatorLogout: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'videos', label: 'Videos', icon: Film },
  { id: 'shorts', label: 'Shorts', icon: Clapperboard },
  { id: 'media-hub', label: 'Media Hub', icon: LayoutGrid },
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'support', label: 'Support', icon: HeartHandshake },
  { id: 'contact', label: 'Contact', icon: Mail },
];

const MORE_ITEMS = [
  { id: 'vehicles', label: 'Vehicle showroom', icon: Car },
  { id: 'coming-soon', label: 'Coming soon', icon: Clock },
  { id: 'updates', label: 'Dev updates', icon: Newspaper },
  { id: 'about', label: 'About the creator', icon: User },
  { id: 'idea', label: 'Share an idea', icon: Lightbulb },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenCreatorAuth,
  isCreatorLoggedIn,
  onCreatorLogout,
  onOpenSearch,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const top = window.scrollY;
        const height = document.documentElement.scrollHeight - window.innerHeight;
        setScrolled(top > 24);
        setProgress(height > 0 ? Math.min(100, (top / height) * 100) : 0);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      {/* Scroll progress */}
      <div className="fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 shadow-[0_0_12px_rgba(34,211,238,0.8)] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div
        className={`relative mx-auto flex h-16 max-w-[88rem] items-center justify-between gap-3 rounded-2xl border px-3 transition-all duration-500 sm:px-4 ${
          scrolled
            ? 'border-white/10 bg-[#050505]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_24px_60px_-30px_#000] backdrop-blur-2xl'
            : 'border-white/[0.07] bg-[#07080c]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl'
        }`}
      >
        {/* Brand */}
        <button
          onClick={() => go('home')}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          aria-label="KIMS GEEKED GAMING HUB home"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 via-purple-500 to-pink-500 p-[1.5px] shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_0_26px_-4px_rgba(34,211,238,0.85)] transition-shadow group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_36px_-2px_rgba(168,85,247,0.95)]">
            <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-[#0d141d] to-[#050505] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <Gamepad2 className="h-5 w-5 text-cyan-300 transition group-hover:scale-110 group-hover:text-purple-300" />
            </span>
          </span>
          <span className="hidden leading-none min-[420px]:block">
            <span className="block font-display text-sm font-black tracking-[0.12em] text-white sm:text-base">
              KIMS GEEKED
            </span>
            <span className="mt-1 block font-mono text-[8px] uppercase tracking-[0.34em] text-cyan-300/80">
              Gaming Hub 🇰🇪
            </span>
          </span>
        </button>

        {/* Desktop dock */}
        <nav className="nav-dock hidden xl:flex" aria-label="Primary">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className="nav-link flex items-center gap-1.5 px-2.5 text-[10px]"
            >
              <Icon className="h-3.5 w-3.5 opacity-80" />
              {label}
            </button>
          ))}

          <div className="relative">
            <button
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className="nav-link flex items-center gap-1 px-2.5 text-[10px]"
            >
              More
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreOpen && (
              <button
                aria-label="Close more menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMoreOpen(false)}
              />
            )}

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-3 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#080a10]/95 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_30px_70px_-20px_#000] backdrop-blur-2xl"
              >
                {MORE_ITEMS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    role="menuitem"
                    onClick={() => go(id)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-cyan-300/80" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={onOpenSearch}
            aria-label="Search games (Ctrl+K)"
            className="btn-glass group flex items-center gap-2 px-2.5 py-2 text-neutral-300 transition hover:text-white sm:px-3"
          >
            <Search className="h-4 w-4" />
            <kbd className="hidden rounded border border-white/10 bg-black/40 px-1.5 py-0.5 font-mono text-[9px] text-neutral-500 2xl:inline">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={() => go('idea')}
            className="btn-gloss hidden items-center gap-2 px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-white 2xl:flex"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Share idea
          </button>

          {isCreatorLoggedIn ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => go('creator')}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] transition ${
                  activeTab === 'creator'
                    ? 'border-purple-400/60 bg-purple-500/20 text-purple-100'
                    : 'border-purple-500/30 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dashboard</span>
              </button>
              <button
                onClick={onCreatorLogout}
                className="px-1.5 py-1 font-mono text-[10px] text-neutral-500 underline transition hover:text-red-400"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenCreatorAuth}
              aria-label="Creator portal login"
              title="Creator portal"
              className="rounded-xl p-2 text-neutral-500 transition hover:bg-white/[0.04] hover:text-cyan-300"
            >
              <Lock className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={() => setMobileOpen((value) => !value)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="btn-glass rounded-xl p-2 text-neutral-200 xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5 text-cyan-300" /> : <Menu className="h-5 w-5 text-cyan-300" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[88rem] overflow-hidden rounded-2xl border border-white/10 bg-[#050505]/95 p-3 shadow-[0_30px_70px_-30px_#000] backdrop-blur-2xl xl:hidden">
          <div className="grid grid-cols-2 gap-2">
            {[...NAV_ITEMS, ...MORE_ITEMS].map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => go(id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-3 text-left font-mono text-[10px] uppercase tracking-[0.1em] transition ${
                    isActive
                      ? 'chip-active'
                      : 'border border-white/8 bg-white/[0.02] text-neutral-300 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              setMobileOpen(false);
              onOpenSearch();
            }}
            className="btn-glass mt-2 flex w-full items-center justify-center gap-2 py-3 font-mono text-[10px] uppercase tracking-[0.14em]"
          >
            <Search className="h-4 w-4" />
            Search the library
          </button>

          {isCreatorLoggedIn && (
            <button
              onClick={() => go('creator')}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-purple-400/40 bg-purple-500/10 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-purple-200"
            >
              <ShieldCheck className="h-4 w-4" />
              Creator dashboard
            </button>
          )}
        </div>
      )}
    </header>
  );
};
