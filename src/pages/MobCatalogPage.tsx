import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Shuffle,
  Eye,
  Swords,
  Skull,
  BookOpen,
  Lock,
  Shield,
  Sparkles,
  Crosshair,
  Flame,
  Zap,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { MobAvatarIcon } from '../components/MobAvatarIcon';
import {
  MOB_CATALOG,
  PLAYABLE_MOB_DATA,
  MobCategory,
  MobDimension,
  MobFamily,
} from '../data/mobs/catalog';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';

export function MobCatalogPage() {
  const { lang } = useTranslation();
  const navigate = useNavigate();
  const unlockedFacts = useGameStore((s) => s.unlockedFacts);

  const [category, setCategory] = useState<'all' | MobCategory>('all');
  const [family, setFamily] = useState<'all' | MobFamily>('all');
  const [dimension, setDimension] = useState<'all' | MobDimension>('all');
  const [playableOnly, setPlayableOnly] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOB_CATALOG.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (family !== 'all' && m.family !== family) return false;
      if (dimension !== 'all' && m.dimension !== dimension) return false;
      if (playableOnly && m.status !== 'playable') return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.subCategory.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, family, dimension, playableOnly, query]);

  const counts = {
    all: MOB_CATALOG.length,
    hostile: MOB_CATALOG.filter((m) => m.category === 'hostile').length,
    neutral: MOB_CATALOG.filter((m) => m.category === 'neutral').length,
    passive: MOB_CATALOG.filter((m) => m.category === 'passive').length,
    playable: MOB_CATALOG.filter((m) => m.status === 'playable').length,
    zombieFam: MOB_CATALOG.filter((m) => m.family === 'zombie').length,
    skeletonFam: MOB_CATALOG.filter((m) => m.family === 'skeleton').length,
    villageFam: MOB_CATALOG.filter((m) => m.family === 'village').length,
  };

  const openRandomPlayable = () => {
    const playables = MOB_CATALOG.filter((m) => m.status === 'playable');
    const pick = playables[Math.floor(Math.random() * playables.length)];
    soundEngine.playClick();
    navigate(`/mob/${pick.id}`);
  };

  const getFactProgress = (mobId: string) => {
    const data = PLAYABLE_MOB_DATA[mobId];
    if (!data) return null;
    const done = data.funFacts.filter((f) => unlockedFacts.includes(f.id)).length;
    return { done, total: data.funFacts.length };
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Hero */}
        <div className="dungeons-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#1b2e22] border border-[#9dff4d]/50 font-pixel-ui text-[10px] text-[#9dff4d]">
              <Sparkles className="w-3.5 h-3.5" />
              {counts.playable} PLAYABLE 3D MOBS &amp; VARIANTS · {counts.all} TOTAL
            </div>
            <h1 className="font-pixel-title text-xl sm:text-2xl text-white pixel-shadow-sm">
              {lang === 'id' ? 'KATALOG & KATEGORI MOB' : 'MOB CATALOG & VARIANTS'}
            </h1>
            <p className="text-sm sm:text-base text-[#b8c6de]">
              {lang === 'id'
                ? 'Jelajahi semua mob & varian (Zombi, Skeleton, Creeper, Enderman, Villager, Iron Golem, Pig, Cow, Cat, Wolf) berdasarkan kategori & dimensi!'
                : 'Explore all playable 3D mobs & variants — Hostiles, Village Guardians (Villager & Iron Golem), and Animals (Pig, Cow, Cat, Wolf)!'}
            </p>
          </div>

          <button onClick={openRandomPlayable} className="mc-btn mc-btn-amber px-4 py-3 text-xs">
            <Shuffle className="w-4 h-4" />
            {lang === 'id' ? 'Mob Acak' : 'Random Playable Mob'}
          </button>
        </div>

        {/* Category, Family & Dimension Filters */}
        <div className="dungeons-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Family Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'zombie', label: `Zombie Family (${counts.zombieFam})` },
                  { id: 'skeleton', label: `Skeleton Family (${counts.skeletonFam})` },
                  { id: 'village', label: `Village & Animals (${counts.villageFam})` },
                  { id: 'standalone', label: 'Creeper · Enderman · Others' },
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

            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-[#7c8ca8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari mob atau varian...' : 'Search mobs & variants...'}
                className="w-full pl-9 pr-3 py-1.5 bg-[#0a0c16] border-2 border-[#2a304a] text-sm text-white placeholder-[#6f7e9c] focus:outline-none focus:border-[#9dff4d]"
              />
            </div>
          </div>

          {/* Category + Dimension + Playable Only Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#252a40]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-pixel-ui text-[10px] text-[#9dff4d] mr-1">CATEGORY:</span>
              {(['all', 'hostile', 'neutral', 'passive'] as const).map((c) => (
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

            <label className="inline-flex items-center gap-2 font-pixel-ui text-[11px] text-[#b8ff7a] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={playableOnly}
                onChange={(e) => setPlayableOnly(e.target.checked)}
                className="accent-[#9dff4d] w-4 h-4"
              />
              {lang === 'id' ? 'Hanya yang Bisa Dimainkan' : 'Playable Only'}
            </label>
          </div>
        </div>

        {/* Mob Catalog Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mob) => {
            const isPlayable = mob.status === 'playable';
            const dex = getFactProgress(mob.id);
            const catBadge =
              mob.category === 'hostile'
                ? 'bg-[#3b151a] border-[#ff6b6b]/60 text-[#ff9494]'
                : mob.category === 'neutral'
                  ? 'bg-[#3b2f16] border-[#facc15]/50 text-[#fde047]'
                  : 'bg-[#1b3626] border-[#4ade80]/50 text-[#86efac]';

            return (
              <div
                key={mob.id}
                className={`p-5 flex flex-col justify-between gap-4 transition ${
                  isPlayable ? 'dungeons-card hover:border-white/40' : 'dungeons-card opacity-70'
                }`}
                style={isPlayable ? { borderColor: `${mob.accent}55` } : undefined}
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0 p-1.5 border-2 border-[#06070d] bg-[#0c0f1a] shadow-lg">
                    <MobAvatarIcon mobId={mob.id} size={64} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 border font-pixel-ui text-[9px] uppercase ${catBadge}`}>
                        {mob.category}
                      </span>
                      {mob.isVariant && (
                        <span className="px-2 py-0.5 bg-[#231d3d] border border-[#a78bfa]/60 font-pixel-ui text-[9px] text-[#ddd6fe] uppercase">
                          Variant of {mob.parentId}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-[#121626] border border-[#2f3654] font-pixel-ui text-[9px] text-[#9eb4d6] uppercase">
                        {mob.dimension}
                      </span>
                      {!isPlayable && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#161824] border border-[#32374f] font-pixel-ui text-[9px] text-[#838fa8]">
                          <Lock className="w-2.5 h-2.5" /> SOON
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-pixel-title text-sm sm:text-base text-white">
                        {lang === 'id' ? mob.nameId : mob.name}
                      </h2>
                      <span className="font-pixel-ui text-[10px]" style={{ color: mob.accent }}>
                        {mob.highlightStat}
                      </span>
                    </div>

                    <p className="text-sm text-[#c3d0e6] leading-snug">
                      {lang === 'id' ? mob.taglineId : mob.tagline}
                    </p>
                  </div>
                </div>

                {isPlayable ? (
                  <div className="space-y-3 pt-2 border-t border-white/10">
                    {dex && (
                      <div className="flex items-center justify-between text-[11px] font-pixel-ui">
                        <span className="text-[#9eb0cf]">MOB DEX</span>
                        <span className="text-[#ffd479]">
                          {dex.done} / {dex.total} FACTS
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/mob/${mob.id}`}
                        onClick={() => soundEngine.playClick()}
                        className="mc-btn mc-btn-stone px-3 py-2 text-[11px]"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> 3D Book
                      </Link>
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
                ) : (
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs text-[#7c88a6] font-pixel-ui">
                    <span>{mob.subCategory}</span>
                    <span>HP: {mob.health}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
