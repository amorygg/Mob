import { useState, useMemo } from 'react';
import {
  ArrowRight,
  Briefcase,
  Gift,
  Sparkles,
  Tag,
  Gem,
  ShoppingBag,
  Ban,
} from 'lucide-react';
import {
  VILLAGER_PROFESSIONS,
  VILLAGER_PROFESSION_MAP,
  TIER_BADGES,
  VillagerProfessionId,
  TradeTier,
} from '../data/mobs/villagerTrades';
import { soundEngine } from '../game/audio/soundEngine';
import { useTranslation } from '../i18n/useTranslation';

interface VillagerTradePanelProps {
  selected: VillagerProfessionId;
  onSelect: (prof: VillagerProfessionId) => void;
}

const ALL_TIERS: TradeTier[] = ['Novice', 'Apprentice', 'Journeyman', 'Expert', 'Master'];

export function VillagerTradePanel({ selected, onSelect }: VillagerTradePanelProps) {
  const { lang } = useTranslation();
  const [tierFilter, setTierFilter] = useState<'all' | TradeTier>('all');
  const [dirFilter, setDirFilter] = useState<'all' | 'earn' | 'buy'>('all');
  const [curedDiscount, setCuredDiscount] = useState(false);

  const prof = VILLAGER_PROFESSION_MAP[selected];

  const visibleTrades = useMemo(() => {
    return prof.trades.filter((tr) => {
      if (tierFilter !== 'all' && tr.tier !== tierFilter) return false;
      if (dirFilter !== 'all' && tr.direction !== dirFilter) return false;
      return true;
    });
  }, [prof, tierFilter, dirFilter]);

  return (
    <section className="dungeons-card p-5 space-y-5 border-[#34d399]/50">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#122e22] border border-[#34d399]/60 font-pixel-ui text-[10px] text-[#6ee7b7]">
            <Gem className="w-3.5 h-3.5" />
            MINECRAFT WIKI TRADING GUIDE · 14 VILLAGER VARIANTS
          </div>
          <h2 className="font-pixel-title text-base sm:text-lg text-white mt-2">
            {lang === 'id'
              ? 'PILIH VARIAN PROFESI & DAFTAR DAGANG'
              : 'VILLAGER PROFESSION VARIANTS & TRADES'}
          </h2>
          <p className="text-sm text-[#9eb4d1] mt-0.5">
            {lang === 'id'
              ? 'Klik profesi di bawah untuk mengubah topi/kostum 3D Villager dan melihat semua item yang bisa diperdagangkan!'
              : 'Pick any profession below to swap the 3D Villager’s outfit & hat live and see every Novice-to-Master trade!'}
          </p>
        </div>

        {/* Cured Zombie Villager Discount Toggle */}
        <button
          onClick={() => {
            soundEngine.playCureChime();
            setCuredDiscount((v) => !v);
          }}
          className={`mc-btn px-3.5 py-2 text-xs ${
            curedDiscount ? 'mc-btn-green' : 'mc-btn-stone'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          {curedDiscount ? 'Cured Discount: ON' : 'Simulate Cured Discount'}
        </button>
      </div>

      {/* 14 Profession Variant Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
        {VILLAGER_PROFESSIONS.map((p) => {
          const active = p.id === selected;
          return (
            <button
              key={p.id}
              onClick={() => {
                soundEngine.playVillagerHmm();
                onSelect(p.id);
                setTierFilter('all');
                setDirFilter('all');
              }}
              className={`p-2.5 text-left border-2 transition cursor-pointer flex flex-col justify-between gap-1 ${
                active
                  ? 'bg-[#152e23] border-[#34d399] shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                  : 'bg-[#0c0f1a] border-[#252c44] hover:border-[#4b5882]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="inline-block w-2.5 h-2.5 shrink-0 border border-black"
                  style={{ backgroundColor: p.accent }}
                />
                <span className="font-pixel-ui text-[9px] text-[#8fa2c2] truncate">
                  {p.trades.length > 0 ? `${p.trades.length} trades` : '0 trades'}
                </span>
              </div>
              <div className="font-pixel-ui text-xs text-white leading-tight truncate">
                {p.name}
              </div>
              <div className="text-[11px] text-[#9eb4d1] truncate">
                {p.id === 'nitwit' ? 'No Job Site' : p.jobSite}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Profession Info Banner */}
      <div
        className="p-4 border-2 bg-[#0b0e18] space-y-3"
        style={{ borderColor: `${prof.accent}70` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-pixel-title text-base sm:text-lg" style={{ color: prof.accent }}>
                {lang === 'id' ? prof.nameId : prof.name}
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#151c2e] border border-[#3a4a73] font-pixel-ui text-[10px] text-[#dbeafe]">
                <Briefcase className="w-3 h-3 text-[#facc15]" />
                JOB SITE: {lang === 'id' ? prof.jobSiteId : prof.jobSite}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#1b2e21] border border-[#34d399]/60 font-pixel-ui text-[10px] text-[#bbf7d0]">
                <Gift className="w-3 h-3" />
                HERO GIFT: {prof.heroGift}
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#d5e3f5]">
              {lang === 'id' ? prof.summaryId : prof.summary}
            </p>
          </div>
        </div>

        <div className="px-3 py-2 bg-[#131b2b] border-l-4 border-[#facc15] text-xs sm:text-sm text-[#fde68a]">
          <b className="font-pixel-ui text-[10px] mr-1.5 text-[#facc15]">WIKI PRO TIP:</b>
          {lang === 'id' ? prof.proTipId : prof.proTip}
        </div>
      </div>

      {/* Trade Filters & Table */}
      {prof.trades.length === 0 ? (
        <div className="p-6 bg-[#0d1912] border-2 border-[#2f7d32] text-center space-y-2">
          <Ban className="w-8 h-8 text-[#4ade80] mx-auto" />
          <div className="font-pixel-title text-sm text-[#86efac]">
            NITWITS REFUSE ALL TRADES!
          </div>
          <p className="text-sm text-[#c7e6ce] max-w-xl mx-auto">
            Right-clicking a green-robed Nitwit only makes them shake their head and grunt &ldquo;Hrmm!&rdquo;.
            They cannot claim a job block, though they still breed normal baby Villagers!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Direction + Tier Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Trades (${prof.trades.length})` },
                  { id: 'earn', label: 'Earn Emeralds' },
                  { id: 'buy', label: 'Buy Items' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setDirFilter(d.id);
                  }}
                  className={`mc-btn px-2.5 py-1 text-[11px] ${
                    dirFilter === d.id ? 'mc-btn-green' : 'mc-btn-stone'
                  }`}
                >
                  {d.id === 'earn' && <Gem className="w-3 h-3" />}
                  {d.id === 'buy' && <ShoppingBag className="w-3 h-3" />}
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                onClick={() => setTierFilter('all')}
                className={`px-2 py-0.5 border font-pixel-ui text-[10px] cursor-pointer ${
                  tierFilter === 'all'
                    ? 'bg-[#1d3b24] border-[#9dff4d] text-white'
                    : 'bg-[#0e101c] border-[#252a40] text-[#8a99b8]'
                }`}
              >
                ALL TIERS
              </button>
              {ALL_TIERS.map((tier) => (
                <button
                  key={tier}
                  onClick={() => setTierFilter(tier)}
                  className={`px-2 py-0.5 border font-pixel-ui text-[10px] cursor-pointer ${
                    tierFilter === tier
                      ? 'border-white text-white'
                      : 'border-[#252a40] text-[#9eb0cf] hover:text-white'
                  }`}
                  style={{
                    backgroundColor: tierFilter === tier ? TIER_BADGES[tier].bg : '#0e101c',
                  }}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          {/* Minecraft-Style Trade Rows */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleTrades.map((tr, idx) => {
              const tb = TIER_BADGES[tr.tier];
              const displayGive = curedDiscount && tr.curedGive ? tr.curedGive : tr.give;
              const isDiscounted = curedDiscount && tr.curedGive && tr.curedGive !== tr.give;
              return (
                <div
                  key={`${tr.tier}-${idx}`}
                  className="p-3 bg-[#0c101b] border-2 border-[#232b42] hover:border-[#34d399]/60 transition flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2 py-0.5 border font-pixel-ui text-[9px] uppercase"
                      style={{
                        backgroundColor: tb.bg,
                        borderColor: `${tb.color}66`,
                        color: tb.color,
                      }}
                    >
                      {tb.label} · {tb.xp}
                    </span>
                    <span
                      className={`px-2 py-0.5 font-pixel-ui text-[9px] uppercase border ${
                        tr.direction === 'earn'
                          ? 'bg-[#133322] border-[#34d399]/60 text-[#6ee7b7]'
                          : 'bg-[#362612] border-[#fbbf24]/60 text-[#fde68a]'
                      }`}
                    >
                      {tr.direction === 'earn' ? 'EARN EMERALDS' : 'BUY ITEM'}
                    </span>
                  </div>

                  {/* YOU GIVE -> YOU GET */}
                  <div className="flex items-center justify-between gap-2 bg-[#080a12] border border-[#1d2336] px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <div className="font-pixel-ui text-[9px] text-[#7c8ca8]">YOU GIVE</div>
                      <div
                        className={`text-sm font-semibold leading-snug ${
                          isDiscounted ? 'text-[#9dff4d]' : 'text-[#e2eaf7]'
                        }`}
                      >
                        {displayGive}
                      </div>
                      {isDiscounted && (
                        <div className="text-[11px] line-through text-[#6f7e9c]">{tr.give}</div>
                      )}
                    </div>

                    <ArrowRight className="w-4 h-4 text-[#34d399] shrink-0" />

                    <div className="flex-1 min-w-0 text-right">
                      <div className="font-pixel-ui text-[9px] text-[#7c8ca8]">YOU GET</div>
                      <div
                        className={`text-sm font-semibold leading-snug ${
                          tr.direction === 'earn' ? 'text-[#34d399]' : 'text-[#ffd866]'
                        }`}
                      >
                        {tr.get}
                      </div>
                    </div>
                  </div>

                  {tr.note && (
                    <div className="flex items-center gap-1 text-[11px] text-[#93c5fd]">
                      <Tag className="w-3 h-3 shrink-0" /> {tr.note}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-[#7c8ca8] font-pixel-ui pt-1">
            Source: Minecraft Wiki (Java Edition Trading Tables · Novices start at 0 XP → Master at 250 XP; exact offers pick randomly from each tier pool).
          </div>
        </div>
      )}
    </section>
  );
}
