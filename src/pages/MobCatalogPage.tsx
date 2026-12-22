import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Shuffle,
  Eye,
  Swords,
  Skull,
  BookOpen,
  Shield,
  Sparkles,
  Crosshair,
  Flame,
  Zap,
  Compass,
  LayoutGrid,
  Layers,
  Crown,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { MobAvatarIcon } from '../components/MobAvatarIcon';
import {
  MOB_CATALOG,
  PLAYABLE_MOB_DATA,
  BIOME_INFO,
  BIOME_ORDER,
  MobCategory,
  MobDimension,
  MobFamily,
  MobBiome,
  MobCatalogEntry,
} from '../data/mobs/catalog';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';

export function MobCatalogPage() {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);

  const paramBiome = searchParams.get('biome') as MobBiome | null;
  const [category, setCategory] = useState<'all' | MobCategory>('all');
  const [family, setFamily] = useState<'all' | MobFamily>('all');
  const [dimension, setDimension] = useState<'all' | MobDimension>('all');
  const [biome, setBiome] = useState<'all' | MobBiome>(
    paramBiome && paramBiome in BIOME_INFO ? paramBiome : 'all'
  );
  const [groupByBiome, setGroupByBiome] = useState(true);
  const [arenaOnly, setArenaOnly] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (paramBiome && paramBiome in BIOME_INFO) {
      setBiome(paramBiome);
    }
  }, [paramBiome]);

  const handleSelectBiome = (b: 'all' | MobBiome) => {
    soundEngine.playClick();
    setBiome(b);
    if (b === 'all') setSearchParams({}, { replace: true });
    else setSearchParams({ biome: b }, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOB_CATALOG.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (family !== 'all' && m.family !== family) return false;
      if (dimension !== 'all' && m.dimension !== dimension) return false;
      if (biome !== 'all' && !m.biomes.includes(biome)) return false;
      if (arenaOnly && !m.hasArena) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.subCategory.toLowerCase().includes(q) &&
        !m.tagline.toLowerCase().includes(q) &&
        !BIOME_INFO[m.primaryBiome].name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, family, dimension, biome, arenaOnly, query]);

  const biomeSections = useMemo(() => {
    if (!groupByBiome || biome !== 'all') return null;
    return BIOME_ORDER.map((b) => ({
      biome: b,
      info: BIOME_INFO[b],
      mobs: filtered.filter((m) => m.primaryBiome === b),
    })).filter((s) => s.mobs.length > 0);
  }, [filtered, groupByBiome, biome]);

  const counts = {
    all: MOB_CATALOG.length,
    arenas: MOB_CATALOG.filter((m) => m.hasArena).length,
    zombieFam: MOB_CATALOG.filter((m) => m.family === 'zombie').length,
    skeletonFam: MOB_CATALOG.filter((m) => m.family === 'skeleton').length,
    villageFam: MOB_CATALOG.filter((m) => m.family === 'village').length,
  };

  const openRandomMob = () => {
    const pick = MOB_CATALOG[Math.floor(Math.random() * MOB_CATALOG.length)];
    soundEngine.playClick();
    navigate(`/mob/${pick.id}`);
  };

  const getFactProgress = (mobId: string) => {
    const data = PLAYABLE_MOB_DATA[mobId];
    if (!data) return null;
    const done = data.funFacts.filter((f) => unlockedFacts.includes(f.id)).length;
    return { done, total: data.funFacts.length };
  };

  const renderMobCard = (mob: MobCatalogEntry) => {
    const dex = getFactProgress(mob.id);
    const bInfo = BIOME_INFO[mob.primaryBiome];
    const catBadge =
      mob.category === 'boss'
        ? 'bg-[#3b124f] border-[#e879f9]/70 text-[#f5d0fe]'
        : mob.category === 'hostile'
          ? 'bg-[#3b151a] border-[#ff6b6b]/60 text-[#ff9494]'
          : mob.category === 'neutral'
            ? 'bg-[#3b2f16] border-[#facc15]/50 text-[#fde047]'
            : 'bg-[#1b3626] border-[#4ade80]/50 text-[#86efac]';

    return (
      <div
        key={mob.id}
        className="dungeons-card p-5 flex flex-col justify-between gap-4 transition hover:border-white/40"
        style={{ borderColor: `${mob.accent}50` }}
      >
        <div className="flex items-start gap-4">
          <Link
            to={`/mob/${mob.id}`}
            onClick={() => soundEngine.playClick()}
            className="shrink-0 p-1.5 border-2 border-[#06070d] bg-[#0c0f1a] shadow-lg hover:scale-105 transition-transform"
          >
            <MobAvatarIcon mobId={mob.id} size={62} />
          </Link>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`px-2 py-0.5 border font-pixel-ui text-[9px] uppercase ${catBadge}`}>
                {mob.category === 'boss' && <Crown className="w-2.5 h-2.5 inline mr-0.5" />}
                {mob.category}
              </span>
              {mob.isVariant && (
                <span className="px-2 py-0.5 bg-[#231d3d] border border-[#a78bfa]/60 font-pixel-ui text-[9px] text-[#ddd6fe] uppercase">
                  Variant of {mob.parentId}
                </span>
              )}
              <button
                onClick={() => handleSelectBiome(mob.primaryBiome)}
                className="px-2 py-0.5 bg-[#121626] border font-pixel-ui text-[9px] uppercase cursor-pointer hover:brightness-125"
                style={{ borderColor: `${bInfo.accent}66`, color: bInfo.accent }}
              >
                {lang === 'id' ? bInfo.nameId : bInfo.name}
              </button>
              <span className="px-1.5 py-0.5 bg-[#0e1320] border border-[#29324d] font-pixel-ui text-[9px] text-[#ffb3ba]">
                {mob.health} HP
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <Link
                to={`/mob/${mob.id}`}
                onClick={() => soundEngine.playClick()}
                className="font-pixel-title text-sm sm:text-base text-white hover:text-[#9dff4d] transition"
              >
                {lang === 'id' ? mob.nameId : mob.name}
              </Link>
              <span className="font-pixel-ui text-[10px] shrink-0" style={{ color: mob.accent }}>
                {mob.highlightStat}
              </span>
            </div>

            <p className="text-sm text-[#c3d0e6] leading-snug">
              {lang === 'id' ? mob.taglineId : mob.tagline}
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-white/10">
          {dex && (
            <div className="flex items-center justify-between text-[11px] font-pixel-ui">
              <span className="text-[#9eb0cf]">WIKI MOB DEX</span>
              <span className="text-[#ffd479]">
                {dex.done} / {dex.total} FACTS
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/mob/${mob.id}`}
              onClick={() => soundEngine.playClick()}
              className={`mc-btn px-3 py-2 text-[11px] ${
                mob.hasArena ? 'mc-btn-stone' : 'mc-btn-green'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />{' '}
              {mob.id === 'villager' ? '3D Book & Trades' : '3D Wiki Book'}
            </Link>
            {mob.modes.includes('pov') && (
              <Link
                to={`/mob/${mob.id}/pov`}
                onClick={() => soundEngine.playClick()}
                className="mc-btn mc-btn-green px-3 py-2 text-[11px]"
              >
                {mob.id === 'creeper' ? (
                  <Flame className="w-3.5 h-3.5" />
                ) : mob.id === 'enderman' ? (
                  <Zap className="w-3.5 h-3.5" />
                ) : mob.family === 'skeleton' ? (
                  <Crosshair className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}{' '}
                POV
              </Link>
            )}
            {mob.modes.includes('meet') && (
              <Link
                to={`/mob/${mob.id}/meet`}
                onClick={() => soundEngine.playClick()}
                className="mc-btn mc-btn-amber px-3 py-2 text-[11px]"
              >
                {mob.family === 'skeleton' ? (
                  <Shield className="w-3.5 h-3.5" />
                ) : (
                  <Swords className="w-3.5 h-3.5" />
                )}{' '}
                Meet
              </Link>
            )}
            {mob.modes.includes('siege') && (
              <Link
                to="/mob/zombie/siege"
                onClick={() => soundEngine.playZombieGroan(0.75)}
                className="mc-btn mc-btn-danger px-3 py-2 text-[11px]"
              >
                <Skull className="w-3.5 h-3.5" /> Horde Siege
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  };

  const selectedBiomeInfo = biome !== 'all' ? BIOME_INFO[biome] : null;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Hero */}
        <div className="dungeons-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#1b2e22] border border-[#9dff4d]/50 font-pixel-ui text-[10px] text-[#9dff4d]">
              <Sparkles className="w-3.5 h-3.5" />
              {counts.all} INTERACTIVE 3D MINECRAFT WIKI MOBS · {BIOME_ORDER.length} BIOMES · {counts.arenas} FULL 3D ARENAS
            </div>
            <h1 className="font-pixel-title text-xl sm:text-2xl text-white pixel-shadow-sm">
              {lang === 'id' ? 'ENSIKLOPEDIA MOB 3D PER BIOME' : 'INTERACTIVE BIOME MOB ENCYCLOPEDIA'}
            </h1>
            <p className="text-sm sm:text-base text-[#b8c6de]">
              {lang === 'id'
                ? 'Semua mob dari Minecraft Wiki dikelompokkan dalam 11 Biome — lengkap dengan model 3D interaktif, statistik, drop, perilaku, dan 16 arena 3D!'
                : 'Every Minecraft Wiki mob organized across 11 Biomes — inspect interactive 3D models, verified stats, drops, spawning rules, survival tips, and 16 playable 3D arenas!'}
            </p>
          </div>

          <button onClick={openRandomMob} className="mc-btn mc-btn-amber px-4 py-3 text-xs">
            <Shuffle className="w-4 h-4" />
            {lang === 'id' ? 'Mob Acak' : 'Random Mob'}
          </button>
        </div>

        {/* Filters Panel */}
        <div className="dungeons-card p-4 space-y-3">
          {/* Row 1: Family + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'zombie', label: `Zombie Family (${counts.zombieFam})` },
                  { id: 'skeleton', label: `Skeleton Family (${counts.skeletonFam})` },
                  { id: 'village', label: `Animals & Towns (${counts.villageFam})` },
                  { id: 'standalone', label: 'Monsters & Bosses' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setFamily(f.id);
                  }}
                  className={`mc-btn px-3 py-1.5 text-xs ${
                    family === f.id ? 'mc-btn-green' : 'mc-btn-stone'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#7c8ca8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari mob, drop, atau biome...' : 'Search mobs, abilities, biomes...'}
                className="w-full pl-9 pr-3 py-1.5 bg-[#0a0c16] border-2 border-[#2a304a] text-sm text-white placeholder-[#6f7e9c] focus:outline-none focus:border-[#9dff4d]"
              />
            </div>
          </div>

          {/* Row 2: 11 BIOME FILTER PILLS */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#252a40]">
            <span className="inline-flex items-center gap-1 font-pixel-ui text-[10px] text-[#38bdf8] mr-1">
              <Compass className="w-3.5 h-3.5" /> BIOME:
            </span>
            <button
              onClick={() => handleSelectBiome('all')}
              className={`px-2.5 py-1 border font-pixel-ui text-[10px] uppercase cursor-pointer ${
                biome === 'all'
                  ? 'bg-[#193045] border-[#38bdf8] text-white'
                  : 'bg-[#0e101c] border-[#252a40] text-[#8a99b8] hover:text-white'
              }`}
            >
              All 11 Biomes
            </button>
            {BIOME_ORDER.map((b) => {
              const info = BIOME_INFO[b];
              const active = biome === b;
              const bCount = MOB_CATALOG.filter((m) => m.biomes.includes(b)).length;
              return (
                <button
                  key={b}
                  onClick={() => handleSelectBiome(b)}
                  className={`px-2.5 py-1 border font-pixel-ui text-[10px] cursor-pointer transition ${
                    active ? 'text-white' : 'bg-[#0e101c] border-[#252a40] text-[#9eb0cf] hover:text-white'
                  }`}
                  style={
                    active
                      ? { backgroundColor: `${info.accent}28`, borderColor: info.accent }
                      : undefined
                  }
                >
                  {lang === 'id' ? info.nameId : info.name}{' '}
                  <span className="opacity-70">({bCount})</span>
                </button>
              );
            })}
          </div>

          {/* Row 3: Category (incl. Boss) + Dimension + View Toggle + 3D Arena Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#252a40]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-pixel-ui text-[10px] text-[#9dff4d] mr-1">CATEGORY:</span>
              {(['all', 'hostile', 'neutral', 'passive', 'boss'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-2 py-0.5 border font-pixel-ui text-[10px] uppercase cursor-pointer ${
                    category === c
                      ? 'bg-[#1d3b24] border-[#9dff4d] text-white'
                      : 'bg-[#0e101c] border-[#252a40] text-[#8a99b8] hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}

              <span className="font-pixel-ui text-[10px] text-[#e8a848] ml-2 mr-1">DIM:</span>
              {(['all', 'overworld', 'nether', 'end'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDimension(d)}
                  className={`px-2 py-0.5 border font-pixel-ui text-[10px] uppercase cursor-pointer ${
                    dimension === d
                      ? 'bg-[#283552] border-[#93c5fd] text-white'
                      : 'bg-[#0e101c] border-[#252a40] text-[#8a99b8] hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex border border-[#2d3654] bg-[#0a0c16]">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setGroupByBiome(true);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 font-pixel-ui text-[10px] cursor-pointer ${
                    groupByBiome ? 'bg-[#1d3b24] text-[#9dff4d]' : 'text-[#8a99b8] hover:text-white'
                  }`}
                >
                  <Layers className="w-3 h-3" /> By Biome
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setGroupByBiome(false);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 font-pixel-ui text-[10px] cursor-pointer ${
                    !groupByBiome ? 'bg-[#1d3b24] text-[#9dff4d]' : 'text-[#8a99b8] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" /> Grid
                </button>
              </div>

              <label className="inline-flex items-center gap-2 font-pixel-ui text-[11px] text-[#ffd866] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={arenaOnly}
                  onChange={(e) => setArenaOnly(e.target.checked)}
                  className="accent-[#ffd866] w-4 h-4"
                />
                POV / Meet Arenas Only ({counts.arenas})
              </label>
            </div>
          </div>
        </div>

        {/* Active Single-Biome Field Banner */}
        {selectedBiomeInfo && (
          <div
            className="dungeons-card p-5 flex flex-wrap items-center justify-between gap-4 border-l-4"
            style={{ borderLeftColor: selectedBiomeInfo.accent }}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-pixel-ui text-[10px] px-2 py-0.5 bg-[#121826] border border-white/20 text-[#e2eaf7]">
                  BIOME FIELD GUIDE · DANGER: {selectedBiomeInfo.danger.toUpperCase()}
                </span>
              </div>
              <h2
                className="font-pixel-title text-lg sm:text-xl"
                style={{ color: selectedBiomeInfo.accent }}
              >
                {lang === 'id' ? selectedBiomeInfo.nameId : selectedBiomeInfo.name}
              </h2>
              <p className="text-sm text-[#c3d0e6]">{selectedBiomeInfo.desc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-pixel-ui text-[10px]">
              {biome === 'caves-deep-dark' && (
                <Link
                  to="/arena/cave"
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-green px-3 py-1.5 text-[11px]"
                >
                  <Eye className="w-3.5 h-3.5" /> Enter 3D Cave
                </Link>
              )}
              <span className="px-2.5 py-1 bg-[#1b3626] border border-[#4ade80]/50 text-[#86efac]">
                PASSIVE: {filtered.filter((m) => m.category === 'passive').length}
              </span>
              <span className="px-2.5 py-1 bg-[#3b2f16] border border-[#facc15]/50 text-[#fde047]">
                NEUTRAL: {filtered.filter((m) => m.category === 'neutral').length}
              </span>
              <span className="px-2.5 py-1 bg-[#3b151a] border border-[#ff6b6b]/60 text-[#ff9494]">
                HOSTILE: {filtered.filter((m) => m.category === 'hostile').length}
              </span>
              {filtered.some((m) => m.category === 'boss') && (
                <span className="px-2.5 py-1 bg-[#3b124f] border border-[#e879f9]/70 text-[#f5d0fe]">
                  BOSS: {filtered.filter((m) => m.category === 'boss').length}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Mobs Divided by Biome Sections OR Filtered Flat Grid */}
        {filtered.length === 0 ? (
          <div className="dungeons-card p-8 text-center space-y-2">
            <div className="font-pixel-title text-sm text-[#ffd866]">NO MOBS MATCH THIS FILTER</div>
            <button
              onClick={() => {
                setCategory('all');
                setFamily('all');
                setDimension('all');
                setArenaOnly(false);
                setQuery('');
                handleSelectBiome('all');
              }}
              className="mc-btn mc-btn-green px-4 py-2 text-xs mt-2"
            >
              Reset All Filters
            </button>
          </div>
        ) : biomeSections ? (
          <div className="space-y-8">
            {biomeSections.map((sec) => (
              <section key={sec.biome} className="space-y-3">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0c101c] border-l-4 border border-[#252c44]"
                  style={{ borderLeftColor: sec.info.accent }}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="inline-block w-3 h-3 border border-black"
                      style={{ backgroundColor: sec.info.accent }}
                    />
                    <h2
                      className="font-pixel-title text-sm sm:text-base"
                      style={{ color: sec.info.accent }}
                    >
                      {lang === 'id' ? sec.info.nameId : sec.info.name}
                    </h2>
                    <span className="hidden md:inline text-xs text-[#8e9eb8]">
                      — {sec.info.desc}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-pixel-ui text-[10px] text-[#9eb4d1]">
                      {sec.mobs.length} {sec.mobs.length === 1 ? 'MOB' : 'MOBS'}
                    </span>
                    <button
                      onClick={() => handleSelectBiome(sec.biome)}
                      className="font-pixel-ui text-[10px] px-2 py-0.5 bg-[#151c2e] border border-[#324066] text-[#93c5fd] hover:text-white cursor-pointer"
                    >
                      Focus Biome →
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sec.mobs.map(renderMobCard)}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map(renderMobCard)}
          </div>
        )}
      </div>
    </Layout>
  );
}
