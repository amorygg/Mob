import { useState, useEffect, useMemo } from 'react';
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
  Compass,
  Brain,
  Info,
  Ruler,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { MobViewer3D } from '../components/MobViewer3D';
import { MobAvatarIcon } from '../components/MobAvatarIcon';
import { VillagerTradePanel } from '../components/VillagerTradePanel';
import {
  VILLAGER_PROFESSION_MAP,
  VillagerProfessionId,
} from '../data/mobs/villagerTrades';
import { WIKI_MOB_MAP } from '../data/mobs/wikiMobs';
import {
  PLAYABLE_MOB_DATA,
  MOB_CATALOG,
  MOB_CATALOG_MAP,
  BIOME_INFO,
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
    id && id in PLAYABLE_MOB_DATA ? id : 'zombie';
  const mobData = PLAYABLE_MOB_DATA[mobId];
  const catalogEntry = MOB_CATALOG_MAP[mobId];
  const wikiEntry = WIKI_MOB_MAP[mobId];

  const paramProf = searchParams.get('variant') as VillagerProfessionId | null;
  const [villagerProf, setVillagerProf] = useState<VillagerProfessionId>(
    paramProf && paramProf in VILLAGER_PROFESSION_MAP ? paramProf : 'librarian'
  );

  useEffect(() => {
    if (paramProf && paramProf in VILLAGER_PROFESSION_MAP) {
      setVillagerProf(paramProf);
    }
  }, [paramProf]);

  const { t, lang } = useTranslation();
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const handleSelectProfession = (prof: VillagerProfessionId) => {
    setVillagerProf(prof);
    setSearchParams({ variant: prof }, { replace: true });
    unlockFact('villager-professions');
  };

  const unlockedForMob = mobData.funFacts.filter((f) => unlockedFacts.includes(f.id)).length;

  const isZombieFam = (ZOMBIE_FAMILY_IDS as string[]).includes(mobId);
  const isSkeletonFam = (SKELETON_FAMILY_IDS as string[]).includes(mobId);
  const isVillageAnimal = (VILLAGE_ANIMAL_IDS as string[]).includes(mobId);
  const hasArena = Boolean(catalogEntry?.hasArena);

  const primaryBiome = catalogEntry?.primaryBiome ?? 'plains-village';
  const biomeInfo = BIOME_INFO[primaryBiome];

  // All sibling mobs found in the same biome so users can explore interactively!
  const sameBiomeMobs = useMemo(() => {
    return MOB_CATALOG.filter((m) => m.biomes.includes(primaryBiome));
  }, [primaryBiome]);

  const typeBadgeCls =
    mobData.type === 'passive'
      ? 'bg-[#173a25] border-[#4ade80]/70 text-[#bbf7d0]'
      : mobData.type === 'neutral'
        ? 'bg-[#3d3014] border-[#facc15]/70 text-[#fef08a]'
        : mobData.type === 'boss'
          ? 'bg-[#3b124f] border-[#e879f9]/80 text-[#f5d0fe]'
          : 'bg-[#4f171d] border-[#ff6b6b]/70 text-[#ffd4d4]';

  const playerHeightRatio = Math.min(100, Math.round((mobData.stats.height / 3.2) * 100));
  const playerRefPct = Math.round((1.8 / 3.2) * 100);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Top Switcher: Flagship Families + Full Catalog */}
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
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                to={`/mobs?biome=${primaryBiome}`}
                onClick={() => soundEngine.playClick()}
                className="mc-btn mc-btn-stone px-3 py-1.5 text-xs"
              >
                <Compass className="w-3.5 h-3.5" style={{ color: biomeInfo.accent }} />
                {lang === 'id' ? biomeInfo.nameId : biomeInfo.name}
              </Link>
              <Link
                to="/mobs"
                onClick={() => soundEngine.playClick()}
                className="mc-btn mc-btn-amber px-3 py-1.5 text-xs"
              >
                <Grid className="w-3.5 h-3.5" /> All {MOB_CATALOG.length} Mobs
              </Link>
            </div>
          </div>

          {/* Family Variant Strip for flagship families */}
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
          <div className="flex items-center gap-4">
            <div className="p-1.5 border-2 border-[#06070d] bg-[#0c0f1a] shrink-0">
              <MobAvatarIcon mobId={mobId} size={58} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 border font-pixel-ui text-[10px] uppercase ${typeBadgeCls}`}>
                  {mobData.type} · {mobData.category}
                </span>
                <Link
                  to={`/mobs?biome=${primaryBiome}`}
                  className="px-2 py-0.5 bg-[#121728] border font-pixel-ui text-[10px] uppercase hover:brightness-125"
                  style={{ borderColor: `${biomeInfo.accent}88`, color: biomeInfo.accent }}
                >
                  {lang === 'id' ? biomeInfo.nameId : biomeInfo.name}
                </Link>
                <span className="px-2 py-0.5 bg-[#1b3324] border border-[#56a844] font-pixel-ui text-[10px] text-[#c8ffba] uppercase">
                  {mobData.dimension}
                </span>
              </div>
              <h1 className="font-pixel-title text-2xl sm:text-3xl text-white mt-2 pixel-shadow-sm">
                {lang === 'id' ? mobData.nameId : mobData.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasArena ? (
              <>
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
              </>
            ) : (
              <>
                <Link
                  to={`/mob/${mobId}/pov`}
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-green px-4 py-2.5 text-xs"
                >
                  <Eye className="w-4 h-4" /> Become {mobData.name} (POV)
                </Link>
                {primaryBiome === 'caves-deep-dark' && mobId !== 'breeze' && (
                  <Link
                    to="/arena/cave"
                    onClick={() => soundEngine.playClick()}
                    className="mc-btn mc-btn-amber px-4 py-2.5 text-xs"
                  >
                    <Compass className="w-4 h-4" /> 3D Cave Arena
                  </Link>
                )}
                <Link
                  to={`/biomes?b=${primaryBiome}`}
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-stone px-4 py-2.5 text-xs"
                >
                  <Compass className="w-4 h-4" /> Explore {biomeInfo.name}
                </Link>
                <Link
                  to="/quiz"
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-amber px-4 py-2.5 text-xs"
                >
                  <Brain className="w-4 h-4" /> Take Mob Quiz
                </Link>
              </>
            )}
          </div>
        </div>

        {/* 3D Viewer + Interactive Wiki Stats & Height Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5">
            <MobViewer3D
              mobId={mobId}
              villagerProfession={mobId === 'villager' ? villagerProf : undefined}
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="dungeons-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-pixel-title text-xs text-[#9dff4d]">
                  MINECRAFT WIKI STATS &amp; SCALE
                </h2>
                <span className="font-pixel-ui text-[10px] text-[#9eb4d1]">
                  {Math.round(mobData.stats.health / 2)} HEARTS ·{' '}
                  {mobData.stats.attackDamage > 0 ? `${mobData.stats.attackDamage} DMG` : 'NON-HOSTILE'}
                </span>
              </div>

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
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#fb923c]">
                    <Swords className="w-3.5 h-3.5" /> ATTACK
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.attackDamage} dmg
                  </div>
                </div>
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#9dff4d]">
                    <Radar className="w-3.5 h-3.5" /> SIGHT
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.detectionRange} blk
                  </div>
                </div>
                <div className="bg-[#0b0d17] border border-[#28304d] p-2.5">
                  <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#ffd866]">
                    <Footprints className="w-3.5 h-3.5" /> HEIGHT
                  </div>
                  <div className="font-pixel-title text-base text-white mt-1">
                    {mobData.stats.height} m
                  </div>
                </div>
              </div>

              {/* Interactive Height Scale vs Player (1.8m) */}
              <div className="bg-[#0a0c16] border border-[#232b42] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-pixel-ui text-[#9eb4d1]">
                  <span className="inline-flex items-center gap-1">
                    <Ruler className="w-3 h-3 text-[#38bdf8]" /> SIZE VS PLAYER (1.8m)
                  </span>
                  <span className="text-white">
                    {mobData.name}: {mobData.stats.height}m (Eye: {mobData.stats.eyeHeight}m)
                  </span>
                </div>
                <div className="relative h-3 bg-[#151a2b] border border-[#2a3350] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.max(8, playerHeightRatio)}%`,
                      backgroundColor: catalogEntry?.accent ?? '#9dff4d',
                    }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white"
                    style={{ left: `${playerRefPct}%` }}
                    title="Player Height (1.8m)"
                  />
                </div>
              </div>
            </div>

            {/* Minecraft Wiki Field Guide (for Wiki Mobs!) */}
            {wikiEntry && (
              <div className="dungeons-card p-4 space-y-2.5 border-[#38bdf8]/40">
                <div className="flex items-center gap-1.5 font-pixel-title text-xs text-[#38bdf8]">
                  <Info className="w-4 h-4" /> MINECRAFT WIKI FIELD GUIDE
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  <div className="bg-[#0b0e18] border border-[#232b42] p-2.5">
                    <div className="font-pixel-ui text-[9px] text-[#93c5fd] mb-1">SPAWNING</div>
                    <p className="text-[#d6e2f2] leading-snug">{wikiEntry.spawnRule}</p>
                  </div>
                  <div className="bg-[#0b0e18] border border-[#232b42] p-2.5">
                    <div className="font-pixel-ui text-[9px] text-[#9dff4d] mb-1">BEHAVIOR &amp; AI</div>
                    <p className="text-[#d6e2f2] leading-snug">{wikiEntry.behavior}</p>
                  </div>
                  {wikiEntry.tameOrBreed && (
                    <div className="bg-[#0b0e18] border border-[#232b42] p-2.5">
                      <div className="font-pixel-ui text-[9px] text-[#f472b6] mb-1">TAMING &amp; BREEDING</div>
                      <p className="text-[#d6e2f2] leading-snug">{wikiEntry.tameOrBreed}</p>
                    </div>
                  )}
                  <div
                    className={`bg-[#131b2b] border-l-4 border-[#facc15] p-2.5 ${
                      wikiEntry.tameOrBreed ? '' : 'sm:col-span-2'
                    }`}
                  >
                    <div className="font-pixel-ui text-[9px] text-[#facc15] mb-1">SURVIVAL PRO TIP</div>
                    <p className="text-[#fde68a] leading-snug">{wikiEntry.counterOrTip}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="dungeons-card p-4">
                <h2 className="font-pixel-title text-xs text-[#ffd866] mb-2.5">LOOT DROPS</h2>
                <ul className="space-y-1.5 text-sm text-[#d6e2f2]">
                  {mobData.drops.map((d) => (
                    <li key={d.item} className="flex justify-between border-b border-[#252b42] pb-1 gap-2">
                      <span>{d.item}</span>
                      <span className="text-[#94a8c7] text-xs text-right">{d.chance}</span>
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

        {/* INTERACTIVE BIOME NEIGHBORS — Hop across every mob in this Biome! */}
        <section className="dungeons-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel-title text-xs sm:text-sm" style={{ color: biomeInfo.accent }}>
                OTHER MOBS IN {biomeInfo.name.toUpperCase()} ({sameBiomeMobs.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#98a8c7]">{biomeInfo.desc}</p>
            </div>
            <Link
              to={`/mobs?biome=${primaryBiome}`}
              onClick={() => soundEngine.playClick()}
              className="font-pixel-ui text-[10px] text-[#93c5fd] hover:underline"
            >
              View Full Biome →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {sameBiomeMobs.map((m) => (
              <Link
                key={m.id}
                to={`/mob/${m.id}`}
                onClick={() => soundEngine.playClick()}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 border-2 transition ${
                  m.id === mobId
                    ? 'bg-[#193322] border-[#9dff4d] text-white'
                    : 'bg-[#0b0e18] border-[#252c44] text-[#c3d0e6] hover:border-white/40 hover:text-white'
                }`}
              >
                <MobAvatarIcon mobId={m.id} size={22} />
                <span className="font-pixel-ui text-[11px]">{m.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* MOB DEX — UNLOCKABLE FUN FACTS */}
        <section className="dungeons-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-pixel-title text-sm sm:text-base text-[#9dff4d]">
                {mobData.name.toUpperCase()} MOB DEX
              </h2>
              <p className="text-sm text-[#98a8c7]">
                {lang === 'id'
                  ? 'Buka dan pelajari fakta Minecraft Wiki terverifikasi untuk mob ini!'
                  : 'Explore and reveal verified Minecraft Wiki facts for this mob!'}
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
