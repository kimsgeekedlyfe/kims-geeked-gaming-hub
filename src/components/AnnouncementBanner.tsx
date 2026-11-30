import React from 'react';
import { Sparkles, X } from 'lucide-react';

interface Props {
  text: string;
  isActive: boolean;
  onDismiss: () => void;
}

export const AnnouncementBanner: React.FC<Props> = ({ text, isActive, onDismiss }) => {
  if (!isActive || !text) return null;

  return (
    <div className="sheen relative z-50 flex items-center justify-between border-b border-white/10 bg-[linear-gradient(100deg,rgba(49,17,90,0.92),rgba(20,20,48,0.88)_45%,rgba(7,30,52,0.92))] px-4 py-2.5 text-xs text-white backdrop-blur-2xl md:text-sm">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />
      <div className="mx-auto flex items-center space-x-2 truncate">
        <Sparkles className="h-4 w-4 shrink-0 animate-pulse text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
          [Announcement]
        </span>
        <span className="truncate text-gray-100">{text}</span>
      </div>
      <button
        onClick={onDismiss}
        className="ml-2 shrink-0 rounded-md border border-transparent p-1 text-gray-400 transition-colors hover:border-white/15 hover:bg-white/10 hover:text-white"
        aria-label="Close Announcement"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
