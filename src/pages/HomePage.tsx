import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  Swords,
  BookOpen,
  Brain,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Globe,
  ChevronDown,
  RotateCcw,
  Skull,
  Hand,
} from 'lucide-react';
import { FullscreenPovAmbush } from '../components/FullscreenPovAmbush';
import { FactToast } from '../components/FactToast';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';
import zombieData from '../data/mobs/zombie.json';

export function HomePage() {
  const { t, lang } = useTranslation();
  const heroTimeOfDay = useGameStore((s) => s.heroTimeOfDay);
  const toggleHeroTimeOfDay = useGameStore((s) => s.toggleHeroTimeOfDay);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setLang = useGameStore((s) => s.setLang);
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);
  const incrementPokes = useGameStore((s) => s.incrementPokes);
  const pokesCount = useGameStore((s) => s.pokesCount);

  const scrollProgressRef = useRef(0);
  const pokeTriggerRef = useRef(0);
  const ambushSoundFiredRef = useRef(false);

  const [scrollPct, setScrollPct] = useState(0);
  const [attacked, setAttacked] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;
      setScrollPct(p);

      // Fire jump-attack SFX & red hit flash when crossing 0.76
      if (p >= 0.76 && !ambushSoundFiredRef.current) {
        ambushSoundFiredRef.current = true;
        soundEngine.playZombieGroan(0.72);
        soundEngine.playHit();
        setDamageFlash(true);
        setTimeout(() => setDamageFlash(false), 380);
        unlockAchievement(
          'ambushed-by-zombie',
          lang === 'id' ? 'Disergap Zombi!' : 'Ambushed in the Dark',
          lang === 'id'
            ? 'Kamu berjalan terlalu dekat ke Zombi yang mengintip!'
            : 'You walked straight into the side-peeking Zombie!'
        );
      } else if (p < 0.55) {
        ambushSoundFiredRef.current = false;
      }

      setAttacked(p >= 0.89);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lang, unlockAchievement]);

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

  const handlePoke = () => {
    if (attacked) return;
    pokeTriggerRef.current += 1;
    incrementPokes();
    if (heroTimeOfDay === 'day') {
      soundEngine.playBurnSizzle();
    } else {
      soundEngine.playZombieGroan(0.88 + Math.random() * 0.3);
    }
    if (pokesCount + 1 >= 3) {
      unlockAchievement(
        'dont-poke-zombie',
        lang === 'id' ? 'Jangan Colek Zombi' : "Don't Poke the Lurker",
        lang === 'id'
          ? 'Kamu menyenggol Zombi yang mengintip 3 kali!'
          : 'You poked the side-peeking Zombie 3 times!'
      );
    }
  };

  const respawnTop = () => {
    soundEngine.playClick();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToBottom = () => {
    soundEngine.playZombieGroan(0.85);
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  };

  // Hearts drop dramatically during the jump attack (scroll 0.72 -> 0.89)
  const heartsRemaining =
    scrollPct < 0.74 ? 10 : scrollPct < 0.82 ? 4 : scrollPct < 0.88 ? 1 : 0;

  // Dynamic first-person story caption based on scroll depth
  const getStoryCaption = () => {
    if (heroTimeOfDay === 'day' && scrollPct < 0.35) {
      return lang === 'id'
        ? 'HISSS! Zombi di balik pilar terbakar sinar matahari!'
        : 'HISSS! The Zombie behind the pillar is burning in daylight!';
    }
    if (scrollPct < 0.25) {
      return lang === 'id'
        ? 'Psst... lihat ke sisi kanan pilar. Ada yang mengintip.'
        : 'Psst... look at the right pillar. Something is peeking at you.';
    }
    if (scrollPct < 0.54) {
      return lang === 'id'
        ? 'Ia mulai melangkah keluar... Zombi bisa menciummu dari 40 blok.'
        : 'It is stepping out... Zombies can detect you from 40 blocks away.';
    }
    if (scrollPct < 0.74) {
      return lang === 'id' ? 'IA MELIHATMU! AWAS!!' : 'IT LOCKED ONTO YOU!! WATCH OUT!!';
    }
    return lang === 'id' ? 'GRRAAAAH!!' : 'GRRAAAAH!!';
  };

  return (
    <div className="relative bg-[#09111c] text-[#e8f5e3]">
      {/* 330vh scrollable track driving the fullscreen POV ambush */}
      <div className="relative h-[330vh]">
        {/* FULLSCREEN STICKY POV VIEWPORT */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <FullscreenPovAmbush
            scrollProgressRef={scrollProgressRef}
            isDay={heroTimeOfDay === 'day'}
            onPoke={handlePoke}
            pokeTriggerRef={pokeTriggerRef}
          />

          {/* Subtle Minecraft POV crosshair (hidden once attacked overlay takes over) */}
          {!attacked && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
              <div className="w-5 h-5 relative opacity-80">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white -translate-y-1/2 shadow" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white -translate-x-1/2 shadow" />
              </div>
            </div>
          )}

          {/* Crimson attack flash vignette during jump-attack lunge */}
          <div
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
            style={{
              background:
                damageFlash || scrollPct >= 0.75
                  ? `radial-gradient(circle, rgba(160,15,15,${
                      attacked ? 0.58 : Math.min(0.45, (scrollPct - 0.72) * 2.5)
                    }) 20%, rgba(90,5,5,${attacked ? 0.88 : 0.72}) 100%)`
                  : 'radial-gradient(circle, transparent 58%, rgba(4, 8, 12, 0.58) 100%)',
            }}
          />

          {/* FLOATING TOP OVERLAY NAVBAR (keeps the POV truly fullscreen!) */}
          <header className="absolute top-0 inset-x-0 z-30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/35 to-transparent">
            <div className="flex items-center gap-2.5">
              <img
                src="/favicon.svg"
                alt="mob.my.id"
                className="w-8 h-8 border-2 border-[#080c08] shadow"
              />
              <div className="leading-none">
                <span className="font-pixel-title text-sm sm:text-base text-[#9bff66] pixel-shadow-sm block">
                  mob.my.id
                </span>
                <span className="font-pixel-ui text-[10px] text-[#9ec497]">
                  ZOMBIE EDITION · POV
                </span>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1.5">
              <Link to="/mob/zombie/pov" className="mc-btn mc-btn-green px-2.5 py-1 text-[11px]">
                {t.nav.pov}
              </Link>
              <Link to="/mob/zombie/meet" className="mc-btn mc-btn-amber px-2.5 py-1 text-[11px]">
                {t.nav.meet}
              </Link>
              <Link to="/mob/zombie" className="mc-btn mc-btn-stone px-2.5 py-1 text-[11px]">
                {t.nav.mobBook}
              </Link>
              <Link to="/quiz" className="mc-btn mc-btn-stone px-2.5 py-1 text-[11px]">
                {t.nav.quiz}
              </Link>
            </nav>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleToggleDay}
                className="mc-btn mc-btn-stone px-2.5 py-1 text-xs"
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
              >
                <Globe className="w-3.5 h-3.5" />
                {lang.toUpperCase()}
              </button>
              <button
                onClick={() => toggleSound()}
                className="mc-btn mc-btn-stone px-2 py-1 text-xs"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#9bff66]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
                )}
              </button>
            </div>
          </header>

          {/* IN-WORLD POV HUD (Visible while peeking & walking before final death/attacked screen) */}
          {!attacked && (
            <>
              {/* Story Caption Banner */}
              <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 w-full max-w-xl px-4 text-center">
                <div
                  className={`inline-block px-4 py-2 border-2 border-[#080d09] font-pixel-ui text-xs sm:text-sm shadow-xl transition-colors ${
                    scrollPct >= 0.54
                      ? 'bg-[#8f1d1d]/92 text-[#ffe5e5]'
                      : 'bg-black/72 text-[#b4ff69]'
                  }`}
                >
                  {getStoryCaption()}
                </div>
              </div>

              {/* Bottom Minecraft-style Hearts + Scroll Down Prompt */}
              <div className="absolute bottom-5 inset-x-0 z-20 px-4 flex flex-col items-center gap-3">
                {/* Hearts Bar */}
                <div className="flex items-center gap-1 bg-black/65 border-2 border-[#0a0f0b] px-3 py-1.5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`inline-block w-3.5 h-3.5 border border-black transition-colors ${
                        idx < heartsRemaining ? 'bg-[#e63946]' : 'bg-[#2a2424]'
                      }`}
                    />
                  ))}
                  <span className="ml-2 font-pixel-ui text-[11px] text-[#ffb3ba]">
                    {heartsRemaining * 2}/20
                  </span>
                </div>

                {/* Action + Scroll Indicator */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button onClick={handlePoke} className="mc-btn mc-btn-stone px-3 py-1.5 text-xs">
                    <Hand className="w-3.5 h-3.5" /> {t.hero.pokeBtn}
                  </button>
                  <button
                    onClick={jumpToBottom}
                    className="mc-btn mc-btn-green px-4 py-1.5 text-xs animate-bounce"
                  >
                    <ChevronDown className="w-4 h-4" />
                    {lang === 'id'
                      ? 'Scroll ke bawah untuk mendekat...'
                      : 'Scroll down to walk closer...'}
                  </button>
                </div>

                {/* Scroll Progress Bar */}
                <div className="w-48 h-2 bg-black/70 border border-[#3d543f] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      scrollPct >= 0.72 ? 'bg-[#ff4242]' : 'bg-[#78e055]'
                    }`}
                    style={{ width: `${Math.round(scrollPct * 100)}%` }}
                  />
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* "YOU HAVE BEEN ATTACKED BY A ZOMBIE!" FULLSCREEN OVERLAY       */}
          {/* ============================================================== */}
          <div
            className={`absolute inset-0 z-30 flex flex-col items-center justify-between p-4 sm:p-6 pt-20 transition-all duration-300 ${
              attacked
                ? 'opacity-100 pointer-events-auto bg-[#4a0909]/70 backdrop-blur-[3px]'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            <div />

            <div className="max-w-2xl w-full text-center space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#290808]/90 border-2 border-[#ff5959] font-pixel-ui text-xs text-[#ffb8b8]">
                <Skull className="w-4 h-4 text-[#ff6666]" />
                {lang === 'id' ? 'SERGAPAN ZOMBI!' : 'AMBUSHED!'}
              </div>

              <h1 className="font-pixel-title text-2xl sm:text-4xl leading-snug text-[#ff6b6b] pixel-shadow">
                {lang === 'id'
                  ? 'KAMU TELAH DISERANG OLEH ZOMBI!'
                  : 'YOU HAVE BEEN ATTACKED BY A ZOMBIE!'}
              </h1>

              <p className="text-xl sm:text-2xl text-[#ffe8e8] pixel-shadow-sm max-w-xl mx-auto">
                {lang === 'id'
                  ? 'Zombi yang mengintip dari samping menerkammu di kegelapan. Sekarang pilih langkahmu:'
                  : 'The Zombie peeking from the side ambushed you in the dark. Choose what happens next:'}
              </p>

              {/* Main Game Mode Choices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-xl mx-auto">
                <Link
                  to="/mob/zombie/pov"
                  onClick={() => soundEngine.playZombieGroan(0.95)}
                  className="mc-btn mc-btn-green py-3.5 px-4 text-xs sm:text-sm"
                >
                  <Eye className="w-4 h-4" />
                  {t.hero.ctaPov}
                </Link>

                <Link
                  to="/mob/zombie/meet"
                  onClick={() => soundEngine.playSwordSwing()}
                  className="mc-btn mc-btn-amber py-3.5 px-4 text-xs sm:text-sm"
                >
                  <Swords className="w-4 h-4" />
                  {lang === 'id' ? 'Lawan Balik (Temui Zombi)' : 'Fight Back (Meet Zombie)'}
                </Link>

                <Link
                  to="/mob/zombie"
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-stone py-3 px-4 text-xs"
                >
                  <BookOpen className="w-4 h-4" />
                  {t.hero.ctaBook} ({unlockedFacts.length}/{zombieData.funFacts.length})
                </Link>

                <Link
                  to="/quiz"
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-stone py-3 px-4 text-xs"
                >
                  <Brain className="w-4 h-4" />
                  {t.nav.quiz}
                </Link>
              </div>

              <div className="pt-1">
                <button
                  onClick={respawnTop}
                  className="mc-btn mc-btn-danger px-5 py-2.5 text-xs"
                >
                  <RotateCcw className="w-4 h-4" />
                  {lang === 'id' ? 'Respawn (Ulangi dari Atas)' : 'Respawn (Replay Ambush)'}
                </button>
              </div>
            </div>

            {/* Legal disclaimer cleanly visible at bottom */}
            <div className="text-center space-y-1 max-w-3xl">
              <p className="font-pixel-ui text-[10px] text-[#e3bdbd] tracking-wide">
                {t.footer.disclaimer}
              </p>
              <p className="text-sm text-[#c79b9b]">
                <Link to="/about" className="underline hover:text-white">
                  {t.nav.about}
                </Link>{' '}
                · mob.my.id Zombie Edition
              </p>
            </div>
          </div>
        </div>
      </div>

      <FactToast />
    </div>
  );
}
