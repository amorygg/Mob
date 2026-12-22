import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Sun, Moon, Globe, BookOpen } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';
import { FactToast } from './FactToast';
import { ALL_FACTS } from '../data/mobs/catalog';

interface LayoutProps {
  children: ReactNode;
  fullBleed?: boolean;
}

export function Layout({ children, fullBleed = false }: LayoutProps) {
  const { pathname } = useLocation();
  const { t, lang } = useTranslation();
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setLang = useGameStore((s) => s.setLang);
  const heroTimeOfDay = useGameStore((s) => s.heroTimeOfDay);
  const toggleHeroTimeOfDay = useGameStore((s) => s.toggleHeroTimeOfDay);
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/mobs', label: t.nav.catalog },
    { to: '/biomes', label: lang === 'id' ? 'Bioma & Dungeon' : 'Biomes & Dungeons' },
    { to: '/mob/zombie/siege', label: t.nav.siege },
    { to: '/quiz', label: t.nav.quiz },
    { to: '/about', label: t.nav.about },
  ];

  const handleToggleDay = () => {
    const nextIsDay = heroTimeOfDay === 'night';
    toggleHeroTimeOfDay();
    if (nextIsDay) {
      soundEngine.playBurnSizzle();
      unlockFact('sunlight-burn');
    } else {
      soundEngine.playZombieGroan(0.95);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-500 ${
        heroTimeOfDay === 'day' ? 'voxel-bg-day' : 'voxel-bg-night'
      }`}
    >
      {/* Top Dungeons-styled navbar */}
      <header className="sticky top-0 z-40 bg-[#070812]/92 backdrop-blur-md border-b-2 border-[#e8a848]/30">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            onClick={() => soundEngine.playClick()}
            className="flex items-center gap-2.5 group"
          >
            <img
              src="/favicon.svg"
              alt="Mob zombie icon"
              className="w-8 h-8 border-2 border-[#080c08] shadow-md group-hover:scale-110 transition-transform"
            />
            <div className="leading-none">
              <span className="font-pixel-title text-sm sm:text-base text-[#9bff66] pixel-shadow-sm block">
                Mob
              </span>
              <span className="font-pixel-ui text-[10px] text-[#e8a848] tracking-wider">
                MULTI-MOB 3D
              </span>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {navItems.map((item) => {
              const active =
                pathname === item.to ||
                (item.to === '/biomes' && pathname === '/arena/cave') ||
                (item.to === '/mobs' &&
                  pathname.startsWith('/mob/') &&
                  pathname !== '/mob/zombie/siege');
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => soundEngine.playClick()}
                  className={`font-pixel-ui text-[11px] px-2 py-1 border-2 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#367028] border-[#7de359] text-white'
                      : 'bg-[#1a241c] border-[#0a0f0b] text-[#bad4b4] hover:text-white hover:bg-[#243327]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <Link
              to="/mobs"
              onClick={() => soundEngine.playClick()}
              title="Total Mob Dex Progress"
              className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 bg-[#141729] border-2 border-[#0a0f0b] font-pixel-ui text-[11px] text-[#a8ff60]"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {unlockedFacts.length}/{ALL_FACTS.length}
            </Link>

            <button
              onClick={handleToggleDay}
              className="mc-btn mc-btn-stone px-2 py-1 text-xs"
              title={heroTimeOfDay === 'night' ? t.hero.toggleSun : t.hero.toggleNight}
            >
              {heroTimeOfDay === 'night' ? (
                <Sun className="w-3.5 h-3.5 text-[#ffd866]" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#93c5fd]" />
              )}
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setLang(lang === 'en' ? 'id' : 'en');
              }}
              className="mc-btn mc-btn-stone px-2 py-1 text-xs"
              title="Switch Language (EN / ID)"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang.toUpperCase()}</span>
            </button>

            <button
              onClick={() => toggleSound()}
              className="mc-btn mc-btn-stone px-2 py-1 text-xs"
              title={soundEnabled ? 'Mute SFX' : 'Unmute SFX'}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#9bff66]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className={fullBleed ? 'flex-1 flex flex-col' : 'flex-1 max-w-6xl w-full mx-auto px-4 py-6'}>
        {children}
      </main>

      {/* Required legal disclaimer footer on every page */}
      <footer className="mt-auto border-t-2 border-[#e8a848]/20 bg-[#05060d] py-5 px-4 text-center">
        <div className="max-w-5xl mx-auto space-y-1.5">
          <p className="font-pixel-ui text-[10px] sm:text-xs text-[#9cb397] tracking-wide">
            {t.footer.disclaimer}
          </p>
          <p className="text-sm text-[#6b8267]">
            {t.footer.tagline} ·{' '}
            <Link to="/about" className="underline hover:text-[#a8ff60]">
              {t.nav.about}
            </Link>
          </p>
        </div>
      </footer>

      <FactToast />
    </div>
  );
}
