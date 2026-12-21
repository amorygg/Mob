import { Link } from 'react-router-dom';
import { Eye, Swords, Lock, CheckCircle2, Heart, Shield, Footprints, Radar, Sparkles } from 'lucide-react';
import { Layout } from '../components/Layout';
import { ZombieViewer3D } from '../components/ZombieViewer3D';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';
import zombieData from '../data/mobs/zombie.json';

export function MobBookPage() {
  const { t, lang } = useTranslation();
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);
  const unlockFact = useGameStore((s) => s.unlockFact);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="mc-panel p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-[#6e1f1f] border border-[#d45b5b] font-pixel-ui text-[10px] text-[#ffd4d4] uppercase">
                {zombieData.type} · {zombieData.category}
              </span>
              <span className="px-2 py-0.5 bg-[#1d3b22] border border-[#56a844] font-pixel-ui text-[10px] text-[#c8ffba] uppercase">
                {zombieData.dimension}
              </span>
            </div>
            <h1 className="font-pixel-title text-2xl sm:text-3xl text-white mt-2 pixel-shadow-sm">
              {lang === 'id' ? zombieData.nameId : zombieData.name}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/mob/zombie/pov"
              onClick={() => soundEngine.playZombieGroan()}
              className="mc-btn mc-btn-green px-4 py-2.5 text-xs"
            >
              <Eye className="w-4 h-4" /> {t.hero.ctaPov}
            </Link>
            <Link
              to="/mob/zombie/meet"
              onClick={() => soundEngine.playSwordSwing()}
              className="mc-btn mc-btn-amber px-4 py-2.5 text-xs"
            >
              <Swords className="w-4 h-4" /> {t.hero.ctaMeet}
            </Link>
          </div>
        </div>

        {/* 3D Viewer + Stats/Drops */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <ZombieViewer3D />
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* Core Stats */}
            <div className="mc-panel p-4 space-y-3">
              <h2 className="font-pixel-title text-xs text-[#a8ff60]">COMBAT &amp; MOB STATS</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[#121913] border-2 border-[#080c08] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#ff8585]">
                    <Heart className="w-3.5 h-3.5" /> HEALTH
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {zombieData.stats.health} HP
                  </div>
                </div>
                <div className="bg-[#121913] border-2 border-[#080c08] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#93c5fd]">
                    <Shield className="w-3.5 h-3.5" /> NATURAL ARMOR
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {zombieData.stats.armor} pts
                  </div>
                </div>
                <div className="bg-[#121913] border-2 border-[#080c08] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#a8ff60]">
                    <Radar className="w-3.5 h-3.5" /> DETECTION
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {zombieData.stats.detectionRange} blk
                  </div>
                </div>
                <div className="bg-[#121913] border-2 border-[#080c08] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#ffd866]">
                    <Footprints className="w-3.5 h-3.5" /> EYE HEIGHT
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {zombieData.stats.eyeHeight} m
                  </div>
                </div>
              </div>
            </div>

            {/* Drops & Spawning */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="mc-panel p-4">
                <h2 className="font-pixel-title text-xs text-[#ffd866] mb-2.5">LOOT DROPS</h2>
                <ul className="space-y-1.5 text-lg text-[#d6ebd1]">
                  {zombieData.drops.map((d) => (
                    <li key={d.item} className="flex justify-between border-b border-[#273629] pb-1">
                      <span>{d.item}</span>
                      <span className="text-[#8cb386] text-base">{d.chance}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mc-panel p-4">
                <h2 className="font-pixel-title text-xs text-[#93c5fd] mb-2.5">SPAWN BIOMES</h2>
                <div className="flex flex-wrap gap-1.5">
                  {zombieData.biomes.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-1 bg-[#142117] border border-[#3a593f] font-pixel-ui text-[11px] text-[#c5e8bf]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-base text-[#9ab596]">
                  Spawns in light level 0 in the Overworld. Never spawns on Mushroom Fields!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* MOB DEX — UNLOCKABLE FUN FACTS */}
        <section className="mc-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel-title text-sm sm:text-base text-[#a8ff60]">{t.dex.title}</h2>
              <p className="text-base text-[#9ab596]">
                {lang === 'id'
                  ? 'Mainkan mode POV, Meet, dan Kuis untuk membuka semua fakta Zombi!'
                  : 'Play POV mode, Meet mode, and the Quiz to unlock every verified Zombie fact!'}
              </p>
            </div>
            <div className="font-pixel-title text-sm text-[#ffd866]">
              {unlockedFacts.length}/{zombieData.funFacts.length} {t.dex.unlocked}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {zombieData.funFacts.map((fact) => {
              const isUnlocked = unlockedFacts.includes(fact.id);
              return (
                <div
                  key={fact.id}
                  className={`p-4 border-2 transition ${
                    isUnlocked
                      ? 'bg-[#172619] border-[#59a845]'
                      : 'bg-[#121713] border-[#263028]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 font-pixel-ui text-xs">
                      {isUnlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-[#a8ff60] shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#7c8f7a] shrink-0" />
                      )}
                      <span className={isUnlocked ? 'text-[#a8ff60]' : 'text-[#8ea38b]'}>
                        {isUnlocked
                          ? lang === 'id'
                            ? fact.titleId
                            : fact.title
                          : t.dex.locked}
                      </span>
                    </div>

                    {!isUnlocked && (
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          unlockFact(fact.id);
                        }}
                        className="font-pixel-ui text-[10px] px-2 py-0.5 bg-[#263328] border border-[#49664d] text-[#c0e0ba] hover:text-white cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 inline mr-1" />
                        {t.dex.peekReveal}
                      </button>
                    )}
                  </div>

                  <p className="mt-2 text-lg leading-snug text-[#d7ebd2]">
                    {isUnlocked
                      ? lang === 'id'
                        ? fact.textId
                        : fact.text
                      : `Hint: ${lang === 'id' ? fact.unlockHintId : fact.unlockHint}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </Layout>
  );
}
