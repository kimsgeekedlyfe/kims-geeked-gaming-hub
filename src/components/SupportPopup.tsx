import React, { useState, useEffect } from 'react';
import { X, Smartphone, CreditCard, Heart, Star, Zap } from 'lucide-react';

const SESSION_KEY = 'geeked_support_popup_dismissed';

interface Props {
  onNavigateToSupport: () => void;
}

export const SupportPopup: React.FC<Props> = ({ onNavigateToSupport }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Only show once per session
    const dismissed = sessionStorage.getItem(SESSION_KEY);
    if (!dismissed) {
      const timer = setTimeout(() => setIsOpen(true), 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    sessionStorage.setItem(SESSION_KEY, 'true');
  };

  const handlePayAndRequest = () => {
    setIsOpen(false);
    sessionStorage.setItem(SESSION_KEY, 'true');
    onNavigateToSupport();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
      onClick={handleDismiss}
    >
      <div
        className="relative w-full max-w-lg bg-gradient-to-b from-neutral-900 via-neutral-950 to-neutral-900 border border-cyan-500/30 rounded-3xl shadow-[0_0_80px_rgba(6,182,212,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-600/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 rounded-full blur-[80px] pointer-events-none" />

        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 z-10 p-2 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="relative z-10 p-8 text-center space-y-6">
          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 via-purple-600 to-pink-600 p-[2px] mx-auto shadow-[0_0_30px_rgba(6,182,212,0.4)]">
            <div className="w-full h-full bg-neutral-950 rounded-[14px] flex items-center justify-center">
              <Star className="w-7 h-7 text-yellow-400 animate-pulse" />
            </div>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              <Zap className="w-3 h-3" />
              <span>SUPPORT THE HUB</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
              Support & Request AAA Games
            </h2>
          </div>

          {/* Message */}
          <p className="text-sm text-neutral-300 font-sans leading-relaxed max-w-sm mx-auto">
            Support the hub with <strong className="text-emerald-400">100 KSh</strong> (Kenya) or <strong className="text-cyan-400">$20</strong> (abroad) and <strong className="text-purple-300">request the AAA game you want</strong> added to our collection!
          </p>

          {/* Payment buttons */}
          <div className="space-y-3">
            {/* M-Pesa */}
            <button
              onClick={handlePayAndRequest}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-mono font-bold text-sm tracking-wider uppercase flex items-center justify-center space-x-3 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <Smartphone className="w-5 h-5" />
              <span>Pay with M-Pesa — 100 KSh</span>
            </button>

            {/* Airtel Money */}
            <button
              onClick={handlePayAndRequest}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-mono font-bold text-sm tracking-wider uppercase flex items-center justify-center space-x-3 shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:shadow-[0_0_30px_rgba(239,68,68,0.5)] hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <Smartphone className="w-5 h-5" />
              <span>Pay with Airtel Money — 100 KSh</span>
            </button>

            {/* PayPal / Card */}
            <button
              onClick={handlePayAndRequest}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-mono font-bold text-sm tracking-wider uppercase flex items-center justify-center space-x-3 shadow-[0_0_20px_rgba(59,130,246,0.3)] hover:shadow-[0_0_30px_rgba(59,130,246,0.5)] hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <CreditCard className="w-5 h-5" />
              <span>Pay with PayPal / Card — $20</span>
            </button>
          </div>

          {/* Maybe later */}
          <button
            onClick={handleDismiss}
            className="text-xs font-mono text-neutral-500 hover:text-neutral-300 underline underline-offset-4 transition-colors cursor-pointer pt-2"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
};
