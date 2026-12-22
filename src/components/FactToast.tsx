import { BookOpen, Trophy, Info, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export function FactToast() {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 right-4 z-50 flex flex-col gap-3 max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const Icon = t.kind === 'fact' ? BookOpen : t.kind === 'achievement' ? Trophy : Info;
        const accent =
          t.kind === 'fact'
            ? 'border-[#66b850] text-[#a9ff70]'
            : t.kind === 'achievement'
              ? 'border-[#f0b429] text-[#ffd866]'
              : 'border-[#60a5fa] text-[#93c5fd]';

        return (
          <div
            key={t.id}
            className={`mc-panel p-3.5 pointer-events-auto border-l-4 ${accent} animate-in fade-in slide-in-from-right-4 duration-200`}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-pixel-ui text-xs uppercase tracking-wide leading-snug">
                  {t.title}
                </div>
                <p className="text-[#d4e8cf] text-base leading-tight mt-1">{t.body}</p>
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-[#88a384] hover:text-white cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
