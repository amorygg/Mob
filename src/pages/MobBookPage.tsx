import { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Eye,
  Swords,
  Skull,
  Lock,
  CheckCircle2,
  Heart,
  Shield,
  Footprints,
  Radar,
  Sparkles,
  Crosshair,
  Grid,
  Flame,
  Zap,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { MobViewer3D } from '../components/MobViewer3D';
import { VillagerTradePanel } from '../components/VillagerTradePanel';
import {
  VILLAGER_PROFESSION_MAP,
  VillagerProfessionId,
} from '../data/mobs/villagerTrades';
import {
  PLAYABLE_MOB_DATA,
  PlayableMobId,
  ZOMBIE_FAMILY_IDS,
  SKELETON_FAMILY_IDS,
  VILLAGE_ANIMAL_IDS,
} from '../data/mobs/catalog';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';

export function MobBookPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const mobId: PlayableMobId =
    id && id in PLAYABLE_MOB_DATA ? (id as PlayableMobId) : 'zombie';
  const mobData = PLAYABLE_MOB_DATA[mobId];

  const paramProf = searchParams.get('variant') as VillagerProfessionId | null;
  const [villagerProf, setVillagerProf] = useState<VillagerProfessionId>(
    paramProf && paramProf in VILLAGER_PROFESSION_MAP ? paramProf : 'librarian'
  );

  useEffect(() => {
    if (paramProf && paramProf in VILLAGER_PROFESSION_MAP) {
      setVillagerProf(paramProf);
    }
  }, [paramProf]);

  const handleSelectProfession = (prof: VillagerProfessionId) => {
    setVillagerProf(prof);
    setSearchParams({ variant: prof }, { replace: true });
    unlockFact('villager-professions');
  };

  const { t, lang } = useTranslation();
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const unlockedForMob = mobData.funFacts.filter((f) => unlockedFacts.includes(f.id)).length;

  const isZombieFam = ZOMBIE_FAMILY_IDS.includes(mobId);
  const isSkeletonFam = SKELETON_FAMILY_IDS.includes(mobId);
  const isVillageAnimal = (VILLAGE_ANIMAL_IDS as string[]).includes(mobId);

  const typeBadgeCls =
    mobData.type === 'passive'
      ? 'bg-[#173a25] border-[#4ade80]/70 text-[#bbf7d0]'
      : mobData.type === 'neutral'
        ? 'bg-[#3d3014] border-[#facc15]/70 text-[#fef08a]'
        : 'bg-[#4f171d] border-[#ff6b6b]/70 text-[#ffd4d4]';

  return (
    <Layout>
      <div className="space-y-6">
        {/* Top Switcher: Main Mobs + Active Family Variants! */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'zombie', label: 'Zombie' },
                  { id: 'skeleton', label: 'Skeleton' },
                  { id: 'creeper', label: 'Creeper' },
                  { id: 'enderman', label: 'Enderman' },
                  { id: 'villager', label: 'Village & Animals' },
                ] as const
              ).map((m) => {
                const active =
                  mobId === m.id ||
                  (m.id === 'zombie' && isZombieFam) ||
                  (m.id === 'skeleton' && isSkeletonFam) ||
                  (m.id === 'villager' && isVillageAnimal);
                return (
                  <Link
                    key={m.id}
                    to={`/mob/${m.id}`}
                    onClick={() => soundEngine.playClick()}
                    className={`mc-btn px-3 py-1.5 text-xs ${active ? 'mc-btn-green' : 'mc-btn-stone'}`}
                  >
                    {m.label}
                  </Link>
                );
              })}
            </div>
            <Link to="/mobs" onClick={() => soundEngine.playClick()} className="mc-btn mc-btn-amber px-3 py-1.5 text-xs">
              <Grid className="w-3.5 h-3.5" /> Full Mob Catalog
            </Link>
          </div>

          {/* Family / Group Quick-Switcher Strip */}
          {(isZombieFam || isSkeletonFam || isVillageAnimal) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="font-pixel-ui text-[10px] text-[#e8a848] mr-1">
                {isZombieFam
                  ? 'ZOMBIE VARIANTS:'
                  : isSkeletonFam
                    ? 'SKELETON VARIANTS:'
                    : 'VILLAGE & ANIMALS:'}
              </span>
              {(isZombieFam
                ? ZOMBIE_FAMILY_IDS
                : isSkeletonFam
                  ? SKELETON_FAMILY_IDS
                  : VILLAGE_ANIMAL_IDS
              ).map((vid) => (
                <Link
                  key={vid}
                  to={`/mob/${vid}`}
                  onClick={() => soundEngine.playClick()}
                  className={`px-2.5 py-1 border font-pixel-ui text-[11px] transition ${
                    mobId === vid
                      ? 'bg-[#213b26] border-[#9dff4d] text-[#d6ffba]'
                      : 'bg-[#0e111f] border-[#29304d] text-[#9eb0cf] hover:text-white'
                  }`}
                >
                  {PLAYABLE_MOB_DATA[vid].name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top Header */}
        <div className="dungeons-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 border font-pixel-ui text-[10px] uppercase ${typeBadgeCls}`}>
                {mobData.type} · {mobData.category}
              </span>
              <span className="px-2 py-0.5 bg-[#1b3324] border border-[#56a844] font-pixel-ui text-[10px] text-[#c8ffba] uppercase">
                {mobData.dimension}
              </span>
            </div>
            <h1 className="font-pixel-title text-2xl sm:text-3xl text-white mt-2 pixel-shadow-sm">
              {lang === 'id' ? mobData.nameId : mobData.name}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/mob/${mobId}/pov`}
              onClick={() => soundEngine.playClick()}
              className="mc-btn mc-btn-green px-4 py-2.5 text-xs"
            >
              {mobId === 'creeper' ? (
                <Flame className="w-4 h-4" />
              ) : mobId === 'enderman' ? (
                <Zap className="w-4 h-4" />
              ) : isSkeletonFam ? (
                <Crosshair className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}{' '}
              Become {mobData.name}
            </Link>
            <Link
              to={`/mob/${mobId}/meet`}
              onClick={() => soundEngine.playSwordSwing()}
              className="mc-btn mc-btn-amber px-4 py-2.5 text-xs"
            >
              {isSkeletonFam ? <Shield className="w-4 h-4" /> : <Swords className="w-4 h-4" />}{' '}
              Meet {mobData.name}
            </Link>
            {isZombieFam && (
              <Link
                to="/mob/zombie/siege"
                onClick={() => soundEngine.playZombieGroan(0.75)}
                className="mc-btn mc-btn-danger px-4 py-2.5 text-xs"
              >
                <Skull className="w-4 h-4" /> {t.nav.siege}
              </Link>
            )}
          </div>
        </div>

        {/* 3D Viewer + Stats/Drops */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <MobViewer3D
              mobId={mobId}
              villagerProfession={mobId === 'villager' ? villagerProf : undefined}
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="dungeons-card p-4 space-y-3">
              <h2 className="font-pixel-title text-xs text-[#9dff4d]">COMBAT &amp; MOB STATS</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#ff8585]">
                    <Heart className="w-3.5 h-3.5" /> HEALTH
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.health} HP
                  </div>
                </div>
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#93c5fd]">
                    <Shield className="w-3.5 h-3.5" /> ARMOR
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.armor} pts
                  </div>
                </div>
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9dff4d]">
                    <Radar className="w-3.5 h-3.5" /> DETECTION
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.detectionRange} blk
                  </div>
                </div>
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#ffd866]">
                    <Footprints className="w-3.5 h-3.5" /> EYE HEIGHT
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.eyeHeight} m
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="dungeons-card p-4">
                <h2 className="font-pixel-title text-xs text-[#ffd866] mb-2.5">LOOT DROPS</h2>
                <ul className="space-y-1.5 text-sm text-[#d6e2f2]">
                  {mobData.drops.map((d) => (
                    <li key={d.item} className="flex justify-between border-b border-[#252b42] pb-1 gap-2">
                      <span>{d.item}</span>
                      <span className="text-[#94a8c7] text-xs">{d.chance}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="dungeons-card p-4">
                <h2 className="font-pixel-title text-xs text-[#93c5fd] mb-2.5">SPAWN BIOMES</h2>
                <div className="flex flex-wrap gap-1.5">
                  {mobData.biomes.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-1 bg-[#0e1322] border border-[#324066] font-pixel-ui text-[10px] text-[#c7daf5]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* VILLAGER PROFESSION VARIANTS & MINECRAFT WIKI TRADES */}
        {mobId === 'villager' && (
          <VillagerTradePanel
            selected={villagerProf}
            onSelect={handleSelectProfession}
          />
        )}

        {/* MOB DEX — UNLOCKABLE FUN FACTS */}
        <section className="dungeons-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel-title text-sm sm:text-base text-[#9dff4d]">
                {mobData.name.toUpperCase()} MOB DEX
              </h2>
              <p className="text-sm text-[#98a8c7]">
                {lang === 'id'
                  ? 'Mainkan mode POV, Meet, dan Kuis untuk membuka semua fakta terverifikasi!'
                  : 'Play POV mode, Meet mode, and the Quiz to unlock every verified fact!'}
              </p>
            </div>
            <div className="font-pixel-title text-sm text-[#ffd866]">
              {unlockedForMob}/{mobData.funFacts.length} {t.dex.unlocked}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {mobData.funFacts.map((fact) => {
              const isUnlocked = unlockedFacts.includes(fact.id);
              return (
                <div
                  key={fact.id}
                  className={`p-4 border-2 transition ${
                    isUnlocked
                      ? 'bg-[#12221a] border-[#59a845]'
                      : 'bg-[#0c0e18] border-[#252a40]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 font-pixel-ui text-xs">
                      {isUnlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-[#9dff4d] shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#7c8ca8] shrink-0" />
                      )}
                      <span className={isUnlocked ? 'text-[#9dff4d]' : 'text-[#8c9bb8]'}>
                        {isUnlocked ? (lang === 'id' ? fact.titleId : fact.title) : t.dex.locked}
                      </span>
                    </div>

                    {!isUnlocked && (
                      <button
                        onClick={() => {
                          soundEngine.playClick();
                          unlockFact(fact.id);
                        }}
                        className="font-pixel-ui text-[10px] px-2 py-0.5 bg-[#1b2236] border border-[#3a4870] text-[#c7daf5] hover:text-white cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 inline mr-1" />
                        {t.dex.peekReveal}
                      </button>
                    )}
                  </div>

                  <p className="mt-2 text-sm sm:text-base leading-snug text-[#d7e3f2]">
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
