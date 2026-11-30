import React, { useState } from 'react';
import { Gamepad2, Instagram, Lock, X } from 'lucide-react';

interface Props {
  onNavClick: (tab: string) => void;
  onOpenCreatorAuth: () => void;
  isCreatorLoggedIn: boolean;
}

export const Footer: React.FC<Props> = ({ onNavClick, onOpenCreatorAuth, isCreatorLoggedIn }) => {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#050505] px-4 pb-10 pt-16 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent shadow-[0_0_20px_rgba(34,211,238,0.6)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/[0.04] to-transparent" />
      <div className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-cyan-500/8 blur-[110px]" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-purple-600/10 blur-[110px]" />

      <div className="relative mx-auto max-w-7xl space-y-12">
        <div className="glass-card rounded-3xl p-6 sm:p-9">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand */}
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 p-[1.5px]">
                <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#04060a]">
                  <Gamepad2 className="h-5 w-5 text-cyan-300" />
                </span>
              </span>
              <span className="font-display text-base font-black tracking-[0.1em] text-white">
                KIMS GEEKED GAMING HUB
              </span>
            </div>

            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-cyan-300/80">
              Where ideas become games
            </p>

            <p className="max-w-sm text-xs leading-relaxed text-neutral-400">
              Created, developed and powered by{' '}
              <strong className="text-white">Simon Kimutai Ronoh Yegon 🇰🇪</strong>. An independent game
              studio building original worlds, browser demos and a curated download library.
            </p>

            <div className="flex items-center gap-2 pt-1 font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Studio online · Nairobi
            </div>
          </div>

          {/* Navigation */}
          <div className="space-y-3 md:col-span-3">
            <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">
              Explore
            </h4>
            <ul className="space-y-2 font-mono text-[11px] uppercase tracking-[0.1em] text-neutral-400">
              {[
                { id: 'home', label: 'Home' },
                { id: 'games', label: 'Game library' },
                { id: 'videos', label: 'Videos' },
                { id: 'shorts', label: 'Shorts' },
                { id: 'media-hub', label: 'Geeked Media Hub' },
                { id: 'vehicles', label: 'Vehicle showroom' },
                { id: 'coming-soon', label: 'Coming soon' },
                { id: 'updates', label: 'Dev updates' },
                { id: 'about', label: 'About the creator' },
                { id: 'requests', label: 'Game requests' },
                { id: 'support', label: 'Support / advertise' },
                { id: 'contact', label: 'Contact' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onNavClick(item.id)}
                    className="transition hover:text-white"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Social + legal */}
          <div className="space-y-3 md:col-span-4">
            <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-pink-300">
              Connect
            </h4>
            <div className="space-y-2">
              <a
                href="https://instagram.com/simply_.kim_"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 font-mono text-[11px] text-neutral-300 transition hover:text-pink-300"
              >
                <Instagram className="h-4 w-4 text-pink-400" />
                @simply_.kim_
              </a>
              <a
                href="https://instagram.com/_.kimsgeekedlyfe"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 font-mono text-[11px] text-neutral-300 transition hover:text-purple-300"
              >
                <Instagram className="h-4 w-4 text-purple-400" />
                @_.kimsgeekedlyfe
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-neutral-500">
              <button onClick={() => setLegalModal('privacy')} className="underline transition hover:text-neutral-200">
                Privacy
              </button>
              <span>•</span>
              <button onClick={() => setLegalModal('terms')} className="underline transition hover:text-neutral-200">
                Terms
              </button>
              <span>•</span>
              {isCreatorLoggedIn ? (
                <button onClick={() => onNavClick('creator')} className="font-bold text-purple-300 hover:text-purple-200">
                  Creator portal
                </button>
              ) : (
                <button onClick={onOpenCreatorAuth} className="flex items-center gap-1 transition hover:text-cyan-300">
                  <Lock className="h-3 w-3" />
                  Creator portal
                </button>
              )}
            </div>
          </div>
        </div>

        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/8 pt-8 text-center font-mono text-[10px] text-neutral-500 sm:flex-row sm:text-left">
          <p>© 2026 KIMS GEEKED GAMING HUB · Simon Kimutai Ronoh Yegon</p>
          <p className="text-neutral-600">Built with passion in Kenya 🇰🇪 · 100% independent</p>
        </div>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="glass-deep relative w-full max-w-lg space-y-4 rounded-2xl p-6 text-xs text-neutral-300"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              onClick={() => setLegalModal(null)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-md p-1 text-neutral-400 transition hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-display text-sm font-bold text-cyan-300">
              {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
            </h3>
            <p className="leading-relaxed">
              {legalModal === 'privacy'
                ? 'Your privacy is respected. Community ideas and contact details submitted through KIMS GEEKED GAMING HUB are received only by Simon Kimutai Ronoh Yegon for game-development feedback, and are never sold or shared with third parties. No tracking cookies are used by this site.'
                : 'All games, assets and branding on KIMS GEEKED GAMING HUB are created, owned and published by Simon Kimutai Ronoh Yegon 🇰🇪. Visitors may explore, test browser demos and share ideas under fair use. Download library titles remain the property of their respective publishers.'}
            </p>
          </div>
        </div>
      )}
    </footer>
  );
};
