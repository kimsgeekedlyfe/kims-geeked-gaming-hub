import React from 'react';
import { ArrowUpRight, Gamepad2, Heart, Megaphone, Sparkles } from 'lucide-react';
import { Reveal } from './Reveal';

interface Props {
  onNavigateSupport: () => void;
  onNavigateIdea: () => void;
}

const CARDS = [
  {
    id: 'sponsor',
    eyebrow: 'Sponsored slot',
    title: 'Put your brand in the hub',
    copy: 'Reach an indie gaming audience across Kenya and beyond. Banner, launcher and showroom placements available.',
    cta: 'Request media kit',
    icon: Megaphone,
    accent: 'from-cyan-400 to-sky-500',
    ring: 'hover:border-cyan-400/45',
  },
  {
    id: 'support',
    eyebrow: 'Creator support',
    title: 'Fund the next build',
    copy: 'Back development directly via M-Pesa, Airtel Money or PayPal and keep new worlds shipping.',
    cta: 'Support the hub',
    icon: Heart,
    accent: 'from-pink-400 to-purple-500',
    ring: 'hover:border-pink-400/45',
  },
  {
    id: 'commission',
    eyebrow: 'Paid requests',
    title: 'Commission a game',
    copy: 'Need a custom build, a playable promo or a game request? Open a request and get a quote.',
    cta: 'Start a request',
    icon: Gamepad2,
    accent: 'from-emerald-400 to-cyan-500',
    ring: 'hover:border-emerald-400/45',
  },
];

export const MonetizationStrip: React.FC<Props> = ({ onNavigateSupport, onNavigateIdea }) => {
  const handle = (id: string) => {
    if (id === 'commission') onNavigateIdea();
    else onNavigateSupport();
  };

  return (
    <section id="partner" className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="eyebrow mb-2 flex items-center gap-2 text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Partner with the hub
            </div>
            <h2 className="font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
              Built to <span className="text-gradient-neon">sustain</span> the studio
            </h2>
          </div>
          <p className="max-w-sm font-mono text-[9px] uppercase tracking-[0.18em] text-neutral-500">
            Ad space · creator funding · commissioned builds
          </p>
        </Reveal>

        <div className="grid gap-4 md:grid-cols-3">
          {CARDS.map((card, index) => {
            const Icon = card.icon;
            return (
              <Reveal key={card.id} delay={index * 90} variant="up">
                <div
                  data-ad-slot={card.id === 'sponsor' ? 'hub-banner' : undefined}
                  className={`glass glass-hover group relative flex h-full flex-col overflow-hidden rounded-2xl p-5 ${card.ring}`}
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${card.accent} opacity-60`}
                  />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-neutral-400">
                      {card.eyebrow}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${card.accent} p-[1px]`}
                    >
                      <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#060a11]">
                        <Icon className="h-4 w-4 text-white" />
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-base font-bold text-white">{card.title}</h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-neutral-400">{card.copy}</p>

                  <button
                    onClick={() => handle(card.id)}
                    className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-200 transition hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
                  >
                    {card.cta}
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
