import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import zombieData from '../data/mobs/zombie.json';

export interface ToastNotice {
  id: string;
  title: string;
  body: string;
  kind: 'fact' | 'achievement' | 'info';
}

interface GameState {
  lang: 'en' | 'id';
  soundEnabled: boolean;
  lowGraphics: boolean;
  heroTimeOfDay: 'night' | 'day';
  sensesView: boolean;
  unlockedFacts: string[];
  achievements: string[];
  bestPovTimeSec: number | null;
  pokesCount: number;
  toasts: ToastNotice[];

  setLang: (lang: 'en' | 'id') => void;
  toggleSound: () => void;
  toggleLowGraphics: () => void;
  setHeroTimeOfDay: (time: 'night' | 'day') => void;
  toggleHeroTimeOfDay: () => void;
  toggleSensesView: () => void;
  unlockFact: (factId: string) => void;
  unlockAchievement: (id: string, title: string, desc: string) => void;
  recordPovTime: (seconds: number) => void;
  incrementPokes: () => void;
  pushToast: (toast: Omit<ToastNotice, 'id'>) => void;
  dismissToast: (id: string) => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      soundEnabled: true,
      lowGraphics: false,
      heroTimeOfDay: 'night',
      sensesView: false,
      unlockedFacts: [],
      achievements: [],
      bestPovTimeSec: null,
      pokesCount: 0,
      toasts: [],

      setLang: (lang) => set({ lang }),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      toggleLowGraphics: () => set((s) => ({ lowGraphics: !s.lowGraphics })),
      setHeroTimeOfDay: (heroTimeOfDay) => set({ heroTimeOfDay }),
      toggleHeroTimeOfDay: () =>
        set((s) => ({
          heroTimeOfDay: s.heroTimeOfDay === 'night' ? 'day' : 'night',
        })),
      toggleSensesView: () => set((s) => ({ sensesView: !s.sensesView })),

      unlockFact: (factId) => {
        const state = get();
        if (state.unlockedFacts.includes(factId)) return;
        const fact = zombieData.funFacts.find((f) => f.id === factId);
        const nextFacts = [...state.unlockedFacts, factId];
        set({ unlockedFacts: nextFacts });
        if (fact) {
          const isId = state.lang === 'id';
          state.pushToast({
            kind: 'fact',
            title: isId ? `Mob Dex Terbuka: ${fact.titleId}` : `Mob Dex Unlocked: ${fact.title}`,
            body: isId ? fact.textId : fact.text,
          });
        }
      },

      unlockAchievement: (id, title, desc) => {
        const state = get();
        if (state.achievements.includes(id)) return;
        set({ achievements: [...state.achievements, id] });
        state.pushToast({
          kind: 'achievement',
          title: `Achievement: ${title}`,
          body: desc,
        });
      },

      recordPovTime: (seconds) => {
        const cur = get().bestPovTimeSec;
        if (cur === null || seconds < cur) {
          set({ bestPovTimeSec: Number(seconds.toFixed(1)) });
        }
      },

      incrementPokes: () => set((s) => ({ pokesCount: s.pokesCount + 1 })),

      pushToast: (toast) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id }] }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 5200);
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'mob-my-id-zombie-save-v1',
      partialize: (state) => ({
        lang: state.lang,
        soundEnabled: state.soundEnabled,
        lowGraphics: state.lowGraphics,
        unlockedFacts: state.unlockedFacts,
        achievements: state.achievements,
        bestPovTimeSec: state.bestPovTimeSec,
        pokesCount: state.pokesCount,
      }),
    }
  )
);
