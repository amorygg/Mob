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
  Flame,
  Radar,
  DoorOpen,
  Shield,
  Sparkles,
  Lock,
} from 'lucide-react';
import { DungeonsBackdrop3D } from '../components/DungeonsBackdrop3D';
import { DungeonsEdgeZombie3D } from '../components/DungeonsEdgeZombie3D';
import { FactToast } from '../components/FactToast';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';
import zombieData from '../data/mobs/zombie.json';

const UPCOMING_MOBS = [
  { id: 'zombie', name: 'Zombie (+3 Variants)', role: 'Hostile · Undead', ready: true, accent: '#9dff4d' },
  { id: 'skeleton', name: 'Skeleton (+3 Variants)', role: 'Hostile · Archer', ready: true, accent: '#7dd3fc' },
  { id: 'creeper', name: 'Creeper', role: 'Hostile · Fuse', ready: true, accent: '#4ade80' },
  { id: 'enderman', name: 'Enderman', role: 'Neutral · Teleport', ready: true, accent: '#c084fc' },
  { id: 'wolf', name: 'Wolf', role: 'Neutral · Pack AI', ready: false, accent: '#cbd5e1' },
];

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

  const scrollProgressRef = useRef(0);
  const pokeTriggerRef = useRef(0);
  const lastPeekEdgeRef = useRef<string>('right');
  const jumpscareActiveRef = useRef(false);
  const jumpscareStartTimeRef = useRef(0);
  const redFlashTimeoutRef = useRef<number | null>(null);
  const attackedTimeoutRef = useRef<number | null>(null);

  const [attacked, setAttacked] = useState(false);
  const [scareShock, setScareShock] = useState(false);
  const [briefRedFlash, setBriefRedFlash] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = p;

      // Subtle rustle when Zombie briefly stalks a new edge
      let edge: 'right' | 'top' | 'left' | 'none' | 'scare' = 'none';
      if (p >= 0.02 && p <= 0.16) edge = 'right';
      else if (p >= 0.28 && p <= 0.41) edge = 'top';
      else if (p >= 0.55 && p <= 0.69) edge = 'left';
      else if (p >= 0.88) edge = 'scare';

      if (edge !== lastPeekEdgeRef.current) {
        if (edge === 'top' || edge === 'left') {
          soundEngine.playPeekRustle();
        }
        lastPeekEdgeRef.current = edge;
      }

      // TIMELINE:
      // 0.00s -> 2.30s : Pure unobstructed 3D Zombie jumpscare (NO red overlay, NO black screen!)
      // 2.30s -> 2.46s : Brief 160ms crimson cut flash!
      // 2.46s+         : "YOU HAVE BEEN ATTACKED BY A ZOMBIE!" screen
      if (p >= 0.91 && !jumpscareActiveRef.current) {
        jumpscareActiveRef.current = true;
        jumpscareStartTimeRef.current = performance.now();
        soundEngine.playJumpscare();
        setScareShock(true);
        setBriefRedFlash(false);

        if (redFlashTimeoutRef.current) window.clearTimeout(redFlashTimeoutRef.current);
        if (attackedTimeoutRef.current) window.clearTimeout(attackedTimeoutRef.current);

        // Brief 160ms red flash right before transitioning to Attacked screen
        redFlashTimeoutRef.current = window.setTimeout(() => {
          if (jumpscareActiveRef.current) {
            setBriefRedFlash(true);
          }
        }, 2300);

        attackedTimeoutRef.current = window.setTimeout(() => {
          setScareShock(false);
          setBriefRedFlash(false);
          if (jumpscareActiveRef.current) {
            setAttacked(true);
            unlockAchievement(
              'dungeon-jumpscare',
              lang === 'id' ? 'Korban Jumpscare Dungeon!' : 'Jumpscared in the Dark',
              lang === 'id'
                ? 'Kamu menggulir sampai dasar dan disergap Zombi!'
                : 'You scrolled all the way to the bottom and survived the Zombie jumpscare!'
            );
          }
        }, 2460);
      } else if (p < 0.72 && jumpscareActiveRef.current) {
        jumpscareActiveRef.current = false;
        if (redFlashTimeoutRef.current) window.clearTimeout(redFlashTimeoutRef.current);
        if (attackedTimeoutRef.current) window.clearTimeout(attackedTimeoutRef.current);
        setScareShock(false);
        setBriefRedFlash(false);
        setAttacked(false);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (redFlashTimeoutRef.current) window.clearTimeout(redFlashTimeoutRef.current);
      if (attackedTimeoutRef.current) window.clearTimeout(attackedTimeoutRef.current);
    };
  }, [lang, unlockAchievement]);

  const handleToggleDay = () => {
    const nextIsDay = heroTimeOfDay === 'night';
    toggleHeroTimeOfDay();
    pokeTriggerRef.current += 1;
    if (nextIsDay) {
      soundEngine.playBurnSizzle();
      unlockFact('sunlight-burn');
    } else {
      soundEngine.playZombieGroan(0.92);
    }
  };

  const respawnTop = () => {
    soundEngine.playClick();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const factPercent = Math.round((unlockedFacts.length / zombieData.funFacts.length) * 100);

  return (
    <div className="relative min-h-screen text-[#edf2f8]">
      {/* LAYER 0: Fixed 3D Minecraft Dungeons Moody Fantasy Ruins & Embers */}
      <DungeonsBackdrop3D scrollProgressRef={scrollProgressRef} isDay={heroTimeOfDay === 'day'} />

      {/* LAYER 30: Fixed Transparent 3D Multi-Jointed Zombie Peeking from Right -> Top -> Left -> Jumpscare! */}
      <DungeonsEdgeZombie3D
        scrollProgressRef={scrollProgressRef}
        isDay={heroTimeOfDay === 'day'}
        pokeTriggerRef={pokeTriggerRef}
        jumpscareActiveRef={jumpscareActiveRef}
        jumpscareStartTimeRef={jumpscareStartTimeRef}
      />

      {/* Subtle brief initial shock pop (0.28s) so the screaming 3D Zombie stays 100% clear for 2.2s! */}
      {scareShock && !briefRedFlash && (
        <div className="fixed inset-0 z-[34] pointer-events-none animate-subtle-shock" />
      )}

      {/* Brief 180ms red impact cut ONLY right before transitioning to "YOU HAVE BEEN ATTACKED!" */}
      {briefRedFlash && (
        <div className="fixed inset-0 z-[36] pointer-events-none bg-[#8a060c] animate-brief-red" />
      )}

      {/* Clean dark dungeon vignette (NO heavy red overlay during the 2.2s Zombie jumpscare!) */}
      <div
        className="fixed inset-0 z-20 pointer-events-none transition-opacity duration-200"
        style={{
          background: scareShock
            ? 'radial-gradient(circle, transparent 42%, rgba(4, 6, 12, 0.88) 100%)'
            : 'radial-gradient(circle, transparent 52%, rgba(5, 6, 14, 0.72) 100%)',
        }}
      />

      {/* FLOATING DUNGEONS NAVBAR */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#070812]/80 backdrop-blur-md border-b border-[#e8a848]/25">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" onClick={respawnTop} className="flex items-center gap-2.5 group">
            <img
              src="/favicon.svg"
              alt="Mob"
              className="w-8 h-8 border-2 border-[#e8a848]/70 shadow-lg group-hover:scale-110 transition-transform"
            />
            <div className="leading-none">
              <span className="font-pixel-title text-sm sm:text-base text-[#9dff4d] pixel-shadow-sm block">
                Mob
              </span>
              <span className="font-pixel-ui text-[10px] text-[#e8a848] tracking-widest">
                78 MOBS · 11 BIOMES · 3D
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <Link to="/mobs" className="mc-btn mc-btn-amber px-3 py-1.5 text-[11px]">
              {t.nav.catalog}
            </Link>
            <Link to="/biomes" className="mc-btn mc-btn-green px-3 py-1.5 text-[11px]">
              {lang === 'id' ? 'Bioma & Dungeon' : 'Biomes & Dungeons'}
            </Link>
            <Link to="/mob/zombie/siege" className="mc-btn mc-btn-danger px-3 py-1.5 text-[11px]">
              {t.nav.siege}
            </Link>
            <Link to="/quiz" className="mc-btn mc-btn-stone px-3 py-1.5 text-[11px]">
              {t.nav.quiz}
            </Link>
            <Link to="/about" className="mc-btn mc-btn-stone px-3 py-1.5 text-[11px]">
              {t.nav.about}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleDay}
              className="mc-btn mc-btn-stone px-2.5 py-1.5 text-xs"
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
              className="mc-btn mc-btn-stone px-2 py-1.5 text-xs"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang.toUpperCase()}
            </button>
            <button
              onClick={() => toggleSound()}
              className="mc-btn mc-btn-stone px-2 py-1.5 text-xs"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#9dff4d]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* EDITORIAL LANDING CONTENT (Pure "What is a Mob?" Codex while Zombie silently stalks!) */}
      {/* ===================================================================== */}
      <main
        className={`relative z-10 max-w-4xl mx-auto px-4 sm:px-6 ${
          scareShock ? 'animate-jumpscare-shake' : ''
        }`}
      >
        {/* SECTION 1: HERO — WHAT IS A MOB? (Zombie peeks from RIGHT edge!) */}
        <section className="min-h-screen flex flex-col justify-center pt-24 pb-16">
          <div className="dungeons-card p-6 sm:p-10 space-y-6 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#18291d] border border-[#9dff4d]/50 font-pixel-ui text-[11px] text-[#9dff4d]">
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'id' ? 'ENSIKLOPEDIA & GAME 3D VOXEL' : 'INTERACTIVE 3D MOB CODEX'}
            </div>

            <h1 className="font-pixel-title text-2xl sm:text-4xl leading-snug text-white pixel-shadow">
              {lang === 'id' ? 'APA ITU MOB?' : 'WHAT IS A MOB?'}
            </h1>

            <p className="text-base sm:text-lg text-[#d2dced] leading-relaxed">
              {lang === 'id' ? (
                <>
                  Singkatan dari <strong className="text-[#ffd479]">Mobile Entity</strong> — mob
                  adalah setiap makhluk hidup bergaya blok yang menghuni dunia voxel. Mereka bukan
                  sekadar pajangan: setiap mob memiliki <strong className="text-[#9dff4d]">penglihatan,
                  kebiasaan, kecerdasan buatan (AI), dan kelemahan</strong> sendiri.
                </>
              ) : (
                <>
                  Short for <strong className="text-[#ffd479]">Mobile Entity</strong> — a mob is any
                  living, roaming, flying, or stalking creature inside a blocky voxel world. They
                  aren&apos;t just decorations: every mob has its own{' '}
                  <strong className="text-[#9dff4d]">eye height, AI instincts, senses, and weaknesses</strong>.
                </>
              )}
            </p>

            <p className="text-sm sm:text-base text-[#98a8c7]">
              {lang === 'id'
                ? 'Di Mob, kamu bisa membaca cara kerja mereka, lalu masuk langsung ke sudut pandang mata mereka dalam mode 3D POV atau menghadapi mereka di arena.'
                : 'On Mob, explore how blocky creatures think and survive — then step behind their eyes in 3D POV or meet them head-on in a voxel arena.'}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/mob/zombie/pov"
                onClick={() => soundEngine.playZombieGroan(0.95)}
                className="mc-btn mc-btn-green px-4 py-3 text-xs sm:text-sm"
              >
                <Eye className="w-4 h-4" />
                {t.hero.ctaPov}
              </Link>
              <Link
                to="/mob/zombie/meet"
                onClick={() => soundEngine.playSwordSwing()}
                className="mc-btn mc-btn-amber px-4 py-3 text-xs sm:text-sm"
              >
                <Swords className="w-4 h-4" />
                {t.hero.ctaMeet}
              </Link>
              <Link
                to="/mob/zombie/siege"
                onClick={() => soundEngine.playZombieGroan(0.75)}
                className="mc-btn mc-btn-danger px-4 py-3 text-xs sm:text-sm"
              >
                <Skull className="w-4 h-4" />
                {t.nav.siege}
              </Link>
              <Link
                to="/mobs"
                onClick={() => soundEngine.playClick()}
                className="mc-btn mc-btn-stone px-4 py-3 text-xs sm:text-sm"
              >
                <BookOpen className="w-4 h-4" />
                {t.nav.catalog}
              </Link>
            </div>
          </div>

          <div className="mt-10 flex items-center gap-2 text-xs font-pixel-ui text-[#e8a848] animate-bounce">
            <ChevronDown className="w-4 h-4" />
            {lang === 'id'
              ? 'Scroll ke bawah untuk mempelajari jenis Mob...'
              : 'Scroll down to explore the Mob Codex...'}
          </div>
        </section>

        {/* SECTION 2: THE 3 CLASSES OF MOBS (Zombie drops upside-down from TOP edge!) */}
        <section className="min-h-screen flex flex-col justify-center py-20 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <span className="font-pixel-ui text-xs text-[#e8a848] tracking-widest">
              CHAPTER 01 · CLASSIFICATION
            </span>
            <h2 className="font-pixel-title text-xl sm:text-2xl text-white pixel-shadow-sm">
              {lang === 'id' ? '3 KELOMPOK BESAR MOB' : 'THE 3 CLASSES OF MOBS'}
            </h2>
            <p className="text-base text-[#b7c4db]">
              {lang === 'id'
                ? 'Setiap mob dikelompokkan berdasarkan bagaimana mereka bereaksi ketika melihat pemain.'
                : 'Every creature in a voxel world falls into one of three behavioral archetypes depending on how it reacts to you.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Passive */}
            <div className="dungeons-card p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1b3626] border border-[#4ade80]/50 font-pixel-ui text-[10px] text-[#86efac]">
                <Shield className="w-3.5 h-3.5" /> PASSIVE
              </div>
              <h3 className="font-pixel-ui text-base text-white">Peaceful Wanderers</h3>
              <p className="text-sm text-[#b9c7de] leading-relaxed">
                Never attack players — even when provoked. Examples include Cows, Chickens, Pigs,
                and Villagers who trade and shelter indoors at dusk.
              </p>
            </div>

            {/* Neutral */}
            <div className="dungeons-card p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#3b2f16] border border-[#facc15]/50 font-pixel-ui text-[10px] text-[#fde047]">
                <Eye className="w-3.5 h-3.5" /> NEUTRAL
              </div>
              <h3 className="font-pixel-ui text-base text-white">Calm Until Provoked</h3>
              <p className="text-sm text-[#b9c7de] leading-relaxed">
                Ignore you until a trigger fires: hit a Wolf and its pack swarms; stare an Enderman
                in the eyes and it teleports right behind you.
              </p>
            </div>

            {/* Hostile Spotlight: ZOMBIE */}
            <div className="dungeons-card-zombie p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#3b151a] border border-[#ff6b6b]/60 font-pixel-ui text-[10px] text-[#ff9494]">
                <Skull className="w-3.5 h-3.5" /> HOSTILE · FEATURED
              </div>
              <h3 className="font-pixel-ui text-base text-[#9dff4d]">Hunters of the Dark</h3>
              <p className="text-sm text-[#d4e8d2] leading-relaxed">
                Spawn in pitch darkness (Light Level 0) and relentlessly pursue players &amp;
                Villagers. Our first playable mob is the classic undead stalker: <strong className="text-white">the Zombie</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 3: INSIDE A ZOMBIE'S MIND (Zombie creeps out from LEFT edge!) */}
        <section className="min-h-screen flex flex-col justify-center py-20 space-y-6">
          <div className="ml-auto max-w-2xl space-y-6">
            <div className="space-y-2">
              <span className="font-pixel-ui text-xs text-[#9dff4d] tracking-widest">
                CHAPTER 02 · ZOMBIE ANATOMY &amp; AI
              </span>
              <h2 className="font-pixel-title text-xl sm:text-2xl text-white pixel-shadow-sm">
                {lang === 'id' ? 'CARA BERPIKIR SEORANG ZOMBI' : "INSIDE A ZOMBIE'S MIND"}
              </h2>
              <p className="text-base text-[#b7c4db]">
                {lang === 'id'
                  ? 'Zombi tampak lambat, tetapi AI mereka menyimpan empat aturan mematikan yang bisa kamu uji sendiri di dalam game:'
                  : 'Zombies look slow and clumsy, yet their AI follows four signature rules you can experience firsthand in our 3D arenas:'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="dungeons-card p-4 space-y-2">
                <div className="flex items-center gap-2 font-pixel-ui text-xs text-[#9dff4d]">
                  <Radar className="w-4 h-4" /> 40-BLOCK AGGRO SENSE
                </div>
                <p className="text-sm text-[#c3d0e6]">
                  Most hostile Overworld mobs spot you at 16 blocks. Zombies lock onto your scent
                  from <strong className="text-white">40 blocks away</strong>.
                </p>
              </div>

              <div className="dungeons-card p-4 space-y-2">
                <div className="flex items-center gap-2 font-pixel-ui text-xs text-[#ff9d42]">
                  <Flame className="w-4 h-4" /> SUNLIGHT IS LAVA
                </div>
                <p className="text-sm text-[#c3d0e6]">
                  Direct daylight ignites unshaded Zombies — forcing them to hide under{' '}
                  <strong className="text-white">tree canopies, roofs, water, or helmets</strong>.
                </p>
              </div>

              <div className="dungeons-card p-4 space-y-2">
                <div className="flex items-center gap-2 font-pixel-ui text-xs text-[#ffd479]">
                  <DoorOpen className="w-4 h-4" /> WOODEN DOOR BREAKERS
                </div>
                <p className="text-sm text-[#c3d0e6]">
                  Wooden doors won&apos;t save Villagers on Hard difficulty — Zombies hammer them to
                  splinters. Only <strong className="text-white">Iron Doors</strong> stop them.
                </p>
              </div>

              <div className="dungeons-card p-4 space-y-2">
                <div className="flex items-center gap-2 font-pixel-ui text-xs text-[#c084fc]">
                  <Sparkles className="w-4 h-4" /> UNDEAD CURE &amp; POTIONS
                </div>
                <p className="text-sm text-[#c3d0e6]">
                  Healing potions hurt them, Harming heals them — and{' '}
                  <strong className="text-white">Weakness + Golden Apple</strong> cures Zombie Villagers!
                </p>
              </div>
            </div>

            {/* Mob Dex Progress + Upcoming Mobs Strip */}
            <div className="dungeons-card-zombie p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-pixel-ui">
                <span className="text-[#9dff4d]">YOUR ZOMBIE MOB DEX PROGRESS</span>
                <span className="text-[#ffd479]">
                  {unlockedFacts.length} / {zombieData.funFacts.length} UNLOCKED ({factPercent}%)
                </span>
              </div>
              <div className="w-full h-3 bg-[#090d14] border border-[#2d4530] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#45a832] to-[#9dff4d] transition-all duration-500"
                  style={{ width: `${factPercent}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {UPCOMING_MOBS.map((m) =>
                  m.ready ? (
                    <Link
                      key={m.id}
                      to={`/mob/${m.id}`}
                      onClick={() => soundEngine.playClick()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-pixel-ui border bg-[#19301e] border-[#9dff4d] text-[#d6ffba] hover:brightness-115"
                    >
                      {m.name} (Playable!)
                    </Link>
                  ) : (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-pixel-ui border bg-[#111321] border-[#2c314a] text-[#7c88a6]"
                    >
                      <Lock className="w-3 h-3" />
                      {m.name}
                    </span>
                  )
                )}
                <Link
                  to="/mobs"
                  className="ml-auto font-pixel-ui text-[11px] text-[#ffd479] hover:underline"
                >
                  Open Full Catalog →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: PLAY BOTH SIDES — NO WARNING! (Ends like a normal codex page right before the surprise jumpscare!) */}
        <section className="min-h-[80vh] flex flex-col justify-center py-20 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <span className="font-pixel-ui text-xs text-[#e8a848] tracking-widest">
              CHAPTER 03 · CHOOSE YOUR PERSPECTIVE
            </span>
            <h2 className="font-pixel-title text-xl sm:text-2xl text-white pixel-shadow-sm">
              {lang === 'id' ? 'DUA CARA BERMAIN DI MOB' : 'TWO WAYS TO EXPERIENCE A MOB'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/mob/zombie/pov"
              onClick={() => soundEngine.playZombieGroan()}
              className="dungeons-card-zombie p-5 space-y-3 hover:brightness-110 transition group"
            >
              <div className="font-pixel-ui text-sm text-[#9dff4d] flex items-center gap-2 group-hover:underline">
                <Eye className="w-5 h-5" /> {t.modes.povTitle}
              </div>
              <p className="text-sm text-[#cde3cc]">{t.modes.povDesc}</p>
            </Link>

            <Link
              to="/mob/zombie/meet"
              onClick={() => soundEngine.playSwordSwing()}
              className="dungeons-card p-5 space-y-3 hover:border-[#e8a848] transition group"
            >
              <div className="font-pixel-ui text-sm text-[#ffd479] flex items-center gap-2 group-hover:underline">
                <Swords className="w-5 h-5" /> {t.modes.meetTitle}
              </div>
              <p className="text-sm text-[#c6d2e8]">{t.modes.meetDesc}</p>
            </Link>

            <Link
              to="/mob/zombie/siege"
              onClick={() => soundEngine.playZombieGroan(0.72)}
              className="dungeons-card border-[#ff5959]/45 p-5 space-y-3 hover:border-[#ff7b7b] transition group"
            >
              <div className="font-pixel-ui text-sm text-[#ff8282] flex items-center gap-2 group-hover:underline">
                <Skull className="w-5 h-5" /> {t.modes.siegeTitle}
              </div>
              <p className="text-sm text-[#e8d2d2]">{t.modes.siegeDesc}</p>
            </Link>
          </div>

          <div className="dungeons-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-pixel-ui text-xs text-[#d8b4fe]">
                {lang === 'id' ? 'UJI PENGETAHUAN MOB KAMU' : 'TEST YOUR MOB KNOWLEDGE'}
              </div>
              <p className="text-sm text-[#b9c7de]">
                {lang === 'id'
                  ? 'Coba Daily Mobdle siluet buram dan 5 pertanyaan kuis fakta Zombi.'
                  : 'Try the blurred-silhouette Daily Mobdle and the 5-question Zombie challenge.'}
              </p>
            </div>
            <Link to="/quiz" className="mc-btn mc-btn-stone px-4 py-2.5 text-xs shrink-0">
              <Brain className="w-4 h-4" /> {t.nav.quiz}
            </Link>
          </div>
        </section>

        {/* SECTION 5: Compact footer area (no long empty dark void before the Zombie strikes!) */}
        <section className="h-[34vh] flex flex-col items-center justify-end pb-10 text-center opacity-70 pointer-events-none">
          <p className="font-pixel-ui text-[10px] text-[#8391ad] tracking-widest">
            {t.footer.disclaimer}
          </p>
        </section>
      </main>

      {/* ===================================================================== */}
      {/* FULLSCREEN "YOU HAVE BEEN ATTACKED BY A ZOMBIE!" FINALE OVERLAY       */}
      {/* ===================================================================== */}
      <div
        className={`fixed inset-0 z-40 flex flex-col items-center justify-between p-4 sm:p-6 pt-20 transition-all duration-300 ${
          attacked
            ? 'opacity-100 pointer-events-auto bg-gradient-to-b from-[#2b0509]/78 via-[#42070c]/82 to-[#140306]/92 backdrop-blur-[4px]'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div />

        <div className="max-w-2xl w-full text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#29070a]/95 border-2 border-[#ff5959] font-pixel-ui text-xs text-[#ffb8b8]">
            <Skull className="w-4 h-4 text-[#ff6666]" />
            {lang === 'id' ? 'SERGAPAN ZOMBI!' : 'AMBUSHED IN THE DUNGEON!'}
          </div>

          <h2 className="font-pixel-title text-2xl sm:text-4xl leading-snug text-[#ff6b6b] pixel-shadow">
            {lang === 'id'
              ? 'KAMU TELAH DISERANG OLEH ZOMBI!'
              : 'YOU HAVE BEEN ATTACKED BY A ZOMBIE!'}
          </h2>

          <p className="text-base sm:text-lg text-[#ffe5e5] max-w-xl mx-auto">
            {lang === 'id'
              ? 'Zombi yang mengikutimu dari kanan, atas, dan kiri akhirnya menerkam! Sekarang giliranmu memilih:'
              : 'The Zombie stalking you from the right, ceiling, and left finally struck! Now choose your fate:'}
          </p>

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
              to="/mob/zombie/siege"
              onClick={() => soundEngine.playZombieGroan(0.75)}
              className="mc-btn mc-btn-danger py-3.5 px-4 text-xs sm:text-sm sm:col-span-2"
            >
              <Skull className="w-4 h-4" />
              {t.modes.siegeTitle}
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
            <button onClick={respawnTop} className="mc-btn mc-btn-danger px-5 py-2.5 text-xs">
              <RotateCcw className="w-4 h-4" />
              {lang === 'id' ? 'Respawn (Kembali ke Atas)' : 'Respawn (Scroll to Top)'}
            </button>
          </div>
        </div>

        {/* Legal disclaimer cleanly visible */}
        <footer className="text-center space-y-1 max-w-3xl">
          <p className="font-pixel-ui text-[10px] text-[#e3bdbd] tracking-wide">
            {t.footer.disclaimer}
          </p>
          <p className="text-xs text-[#c79b9b]">
            <Link to="/about" className="underline hover:text-white">
              {t.nav.about}
            </Link>{' '}
            · Mob · Original Dungeons-inspired voxel art &amp; procedural audio
          </p>
        </footer>
      </div>

      <FactToast />
    </div>
  );
}
