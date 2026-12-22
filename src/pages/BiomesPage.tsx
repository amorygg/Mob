import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Play,
  Heart,
  Skull,
  Shield,
  Sparkles,
  Crown,
  Layers,
  MapPin,
  RotateCw,
  ArrowRight,
  Castle,
  Gem,
  Flame,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import {
  BiomeDiorama3D,
  BIOME_VISUAL_META,
  HabitatSelection,
} from '../components/BiomeDiorama3D';
import { MobAvatarIcon } from '../components/MobAvatarIcon';
import {
  BIOME_INFO,
  BIOME_ORDER,
  MOB_CATALOG,
  MobBiome,
  MobCategory,
} from '../data/mobs/catalog';
import {
  DUNGEON_DATA,
  DUNGEON_ORDER,
  DungeonId,
} from '../data/mobs/dungeons';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';

/**
 * Custom crisp SVG pixel-art landscape banner for each of the 11 Minecraft biomes
 */
function BiomeLandscapeBanner({ biome }: { biome: MobBiome }) {
  switch (biome) {
    case 'plains-village':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#1b3552" />
          <rect x="0" y="24" width="160" height="18" fill="#274b6e" />
          <rect x="128" y="8" width="14" height="14" fill="#fde68a" />
          <rect x="20" y="22" width="28" height="20" fill="#8b5a2b" />
          <rect x="16" y="18" width="36" height="6" fill="#52525b" />
          <rect x="28" y="28" width="8" height="14" fill="#4a2c12" />
          <rect x="38" y="26" width="6" height="6" fill="#fef08a" />
          <rect x="108" y="24" width="6" height="18" fill="#5c3a21" />
          <rect x="98" y="12" width="26" height="14" fill="#2e7d32" />
          <rect x="102" y="8" width="18" height="6" fill="#4ade80" />
          <rect x="0" y="42" width="160" height="8" fill="#3a8c3a" />
          <rect x="0" y="50" width="160" height="14" fill="#4a3325" />
          <rect x="52" y="42" width="34" height="8" fill="#64748b" />
        </svg>
      );
    case 'forest-taiga':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#10221c" />
          <rect x="14" y="18" width="22" height="24" fill="#1f4f38" />
          <rect x="22" y="34" width="6" height="10" fill="#4a2e1a" />
          <rect x="58" y="10" width="26" height="28" fill="#255c42" />
          <rect x="68" y="32" width="6" height="12" fill="#4a2e1a" />
          <rect x="112" y="14" width="28" height="26" fill="#1b4332" />
          <rect x="123" y="34" width="6" height="10" fill="#4a2e1a" />
          <rect x="0" y="42" width="160" height="8" fill="#2e6b3e" />
          <rect x="0" y="50" width="160" height="14" fill="#3b281c" />
          <rect x="44" y="38" width="4" height="4" fill="#facc15" />
          <rect x="96" y="38" width="4" height="4" fill="#ef4444" />
        </svg>
      );
    case 'jungle':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#0d291d" />
          <rect x="0" y="0" width="160" height="12" fill="#166534" />
          <rect x="18" y="10" width="14" height="34" fill="#5c3d24" />
          <rect x="34" y="12" width="4" height="22" fill="#22c55e" />
          <rect x="52" y="12" width="4" height="16" fill="#4ade80" />
          <rect x="96" y="8" width="4" height="36" fill="#65a30d" />
          <rect x="108" y="12" width="4" height="32" fill="#84cc16" />
          <rect x="122" y="6" width="4" height="38" fill="#4d7c0f" />
          <rect x="134" y="14" width="4" height="30" fill="#65a30d" />
          <rect x="0" y="44" width="160" height="8" fill="#22c55e" />
          <rect x="0" y="52" width="160" height="12" fill="#3f2b1e" />
        </svg>
      );
    case 'savanna-badlands':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#3d2217" />
          <rect x="124" y="8" width="16" height="16" fill="#fb923c" />
          <rect x="8" y="18" width="54" height="26" fill="#b4532a" />
          <rect x="8" y="24" width="54" height="5" fill="#d97706" />
          <rect x="8" y="33" width="54" height="4" fill="#7c2d12" />
          <rect x="108" y="24" width="6" height="20" fill="#6b5b4f" />
          <rect x="90" y="18" width="42" height="7" fill="#849435" />
          <rect x="0" y="44" width="160" height="8" fill="#9a983e" />
          <rect x="0" y="52" width="160" height="12" fill="#7c3a1d" />
        </svg>
      );
    case 'desert':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#3b2d18" />
          <rect x="126" y="8" width="14" height="14" fill="#fef08a" />
          <rect x="20" y="32" width="48" height="12" fill="#d4b475" />
          <rect x="28" y="24" width="32" height="8" fill="#e2c588" />
          <rect x="36" y="16" width="16" height="8" fill="#d4b475" />
          <rect x="40" y="32" width="8" height="12" fill="#291d0e" />
          <rect x="102" y="22" width="8" height="22" fill="#16a34a" />
          <rect x="96" y="28" width="6" height="5" fill="#16a34a" />
          <rect x="132" y="28" width="7" height="16" fill="#15803d" />
          <rect x="0" y="44" width="160" height="20" fill="#e0c27d" />
        </svg>
      );
    case 'ocean-river':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#082436" />
          <rect x="0" y="16" width="160" height="32" fill="#0e4666" />
          <rect x="30" y="22" width="44" height="26" fill="#1e6f73" />
          <rect x="38" y="14" width="28" height="8" fill="#2dd4bf" />
          <rect x="48" y="28" width="8" height="8" fill="#a5f3fc" />
          <rect x="104" y="36" width="10" height="12" fill="#f43f5e" />
          <rect x="118" y="38" width="10" height="10" fill="#facc15" />
          <rect x="134" y="34" width="10" height="14" fill="#a855f7" />
          <rect x="0" y="48" width="160" height="16" fill="#c7b27c" />
        </svg>
      );
    case 'snowy-tundra':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#13263d" />
          <rect x="26" y="16" width="10" height="28" fill="#7dd3fc" />
          <rect x="28" y="8" width="6" height="8" fill="#bae6fd" />
          <rect x="48" y="24" width="8" height="20" fill="#38bdf8" />
          <rect x="112" y="14" width="20" height="24" fill="#1e4035" />
          <rect x="114" y="12" width="16" height="5" fill="#f8fafc" />
          <rect x="120" y="36" width="5" height="8" fill="#4a2e1a" />
          <rect x="0" y="44" width="160" height="8" fill="#f1f5f9" />
          <rect x="0" y="52" width="160" height="12" fill="#94a3b8" />
        </svg>
      );
    case 'swamp':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#132118" />
          <rect x="28" y="28" width="8" height="16" fill="#e5e5e5" />
          <rect x="16" y="16" width="32" height="12" fill="#dc2626" />
          <rect x="22" y="19" width="5" height="4" fill="#ffffff" />
          <rect x="36" y="20" width="5" height="4" fill="#ffffff" />
          <rect x="106" y="22" width="28" height="20" fill="#3f2e21" />
          <rect x="116" y="28" width="6" height="6" fill="#a3e635" />
          <rect x="0" y="44" width="84" height="8" fill="#4d7c0f" />
          <rect x="84" y="44" width="76" height="8" fill="#2d4f43" />
          <rect x="96" y="42" width="10" height="3" fill="#4ade80" />
          <rect x="0" y="52" width="160" height="12" fill="#292524" />
        </svg>
      );
    case 'caves-deep-dark':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#060c14" />
          <rect x="0" y="0" width="160" height="10" fill="#1e2430" />
          <rect x="20" y="10" width="8" height="12" fill="#333c4d" />
          <rect x="74" y="10" width="6" height="15" fill="#333c4d" />
          <rect x="132" y="10" width="8" height="10" fill="#333c4d" />
          <rect x="14" y="44" width="62" height="10" fill="#0c3a47" />
          <rect x="22" y="46" width="6" height="4" fill="#2dd4bf" />
          <rect x="44" y="47" width="8" height="3" fill="#5eead4" />
          <rect x="84" y="34" width="8" height="14" fill="#a855f7" />
          <rect x="94" y="38" width="6" height="10" fill="#c084fc" />
          <rect x="108" y="46" width="52" height="10" fill="#0284c7" />
          <rect x="0" y="54" width="160" height="10" fill="#141923" />
        </svg>
      );
    case 'nether':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#26090b" />
          <rect x="20" y="12" width="10" height="34" fill="#3b1d24" />
          <rect x="64" y="12" width="10" height="34" fill="#3b1d24" />
          <rect x="16" y="10" width="62" height="8" fill="#4c232d" />
          <rect x="0" y="44" width="88" height="20" fill="#7f1d1d" />
          <rect x="88" y="44" width="72" height="20" fill="#f97316" />
          <rect x="96" y="48" width="24" height="4" fill="#fde047" />
          <rect x="128" y="52" width="20" height="4" fill="#facc15" />
        </svg>
      );
    case 'end':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#110821" />
          <rect x="24" y="10" width="3" height="3" fill="#c084fc" />
          <rect x="96" y="14" width="3" height="3" fill="#e879f9" />
          <rect x="140" y="8" width="3" height="3" fill="#a855f7" />
          <rect x="36" y="16" width="14" height="30" fill="#1e1b2e" />
          <rect x="39" y="8" width="8" height="8" fill="#f0abfc" />
          <rect x="108" y="22" width="12" height="24" fill="#1e1b2e" />
          <rect x="111" y="15" width="6" height="6" fill="#d946ef" />
          <rect x="12" y="46" width="136" height="12" fill="#e5e0a8" />
          <rect x="28" y="58" width="104" height="6" fill="#c9c283" />
        </svg>
      );
  }
}

/**
 * Custom crisp SVG pixel-art architectural banner for all 9 Minecraft Dungeons & Structures!
 */
function DungeonBanner({ dungeon }: { dungeon: DungeonId }) {
  switch (dungeon) {
    case 'trial-chambers':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#141e26" />
          {/* Copper & Oxidized Copper Pillars */}
          <rect x="16" y="6" width="14" height="40" fill="#c26b4a" />
          <rect x="16" y="20" width="14" height="12" fill="#4fa68c" />
          <rect x="130" y="6" width="14" height="40" fill="#4fa68c" />
          <rect x="130" y="24" width="14" height="10" fill="#c26b4a" />
          {/* Tuff Brick Ceiling + Glowing Copper Bulbs */}
          <rect x="0" y="0" width="160" height="10" fill="#4b524d" />
          <rect x="46" y="10" width="10" height="8" fill="#fb923c" />
          <rect x="104" y="10" width="10" height="8" fill="#fb923c" />
          {/* Center Trial Spawner glowing cyan/orange */}
          <rect x="70" y="30" width="20" height="16" fill="#1e3a4c" />
          <rect x="74" y="34" width="12" height="8" fill="#38bdf8" />
          <rect x="0" y="46" width="160" height="18" fill="#59615b" />
          <rect x="30" y="46" width="100" height="6" fill="#4fa68c" />
        </svg>
      );
    case 'nether-fortress':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#24090c" />
          {/* Tall Nether Brick Fortress Bridge & Arches */}
          <rect x="10" y="14" width="140" height="10" fill="#3b1922" />
          <rect x="20" y="24" width="14" height="32" fill="#2d131a" />
          <rect x="73" y="24" width="14" height="32" fill="#2d131a" />
          <rect x="126" y="24" width="14" height="32" fill="#2d131a" />
          {/* Blaze Spawner flame on bridge */}
          <rect x="46" y="6" width="12" height="8" fill="#f97316" />
          <rect x="49" y="8" width="6" height="4" fill="#fef08a" />
          {/* Blazing Lava Sea below */}
          <rect x="0" y="50" width="160" height="14" fill="#ea580c" />
          <rect x="18" y="54" width="32" height="4" fill="#facc15" />
          <rect x="92" y="52" width="44" height="5" fill="#fde047" />
        </svg>
      );
    case 'bastion-remnant':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#1c110d" />
          {/* Ruined Blackstone Towers */}
          <rect x="12" y="10" width="34" height="40" fill="#26222b" />
          <rect x="22" y="18" width="8" height="8" fill="#eab308" />
          <rect x="114" y="14" width="34" height="36" fill="#26222b" />
          <rect x="124" y="26" width="6" height="6" fill="#ca8a04" />
          {/* Stacked Gold Blocks Vault in Center! */}
          <rect x="60" y="34" width="40" height="16" fill="#facc15" />
          <rect x="70" y="22" width="20" height="12" fill="#fde047" />
          <rect x="0" y="50" width="160" height="14" fill="#18151c" />
        </svg>
      );
    case 'ancient-city':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#050e16" />
          {/* Monumental Warden Portal Frame */}
          <rect x="34" y="8" width="92" height="10" fill="#27303d" />
          <rect x="34" y="18" width="12" height="30" fill="#27303d" />
          <rect x="114" y="18" width="12" height="30" fill="#27303d" />
          {/* Soul Lanterns & Blue Wool Stealth Path */}
          <rect x="20" y="34" width="6" height="10" fill="#2dd4bf" />
          <rect x="134" y="34" width="6" height="10" fill="#2dd4bf" />
          <rect x="0" y="48" width="160" height="16" fill="#0b3440" />
          <rect x="64" y="48" width="32" height="16" fill="#1d4ed8" />
          <rect x="18" y="52" width="8" height="4" fill="#5eead4" />
          <rect x="130" y="54" width="10" height="4" fill="#2dd4bf" />
        </svg>
      );
    case 'ocean-monument':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#062230" />
          <rect x="0" y="12" width="160" height="38" fill="#0c3c52" />
          {/* Stepped Prismarine Monument */}
          <rect x="24" y="32" width="112" height="18" fill="#1b696e" />
          <rect x="40" y="20" width="80" height="12" fill="#238287" />
          <rect x="58" y="12" width="44" height="8" fill="#2dd4bf" />
          {/* Glowing Sea Lanterns & Gold Core */}
          <rect x="46" y="38" width="8" height="8" fill="#a5f3fc" />
          <rect x="106" y="38" width="8" height="8" fill="#a5f3fc" />
          <rect x="74" y="36" width="12" height="10" fill="#facc15" />
          <rect x="0" y="50" width="160" height="14" fill="#114b52" />
        </svg>
      );
    case 'woodland-mansion':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#15101c" />
          {/* Dark Oak Mansion Facade */}
          <rect x="16" y="12" width="128" height="36" fill="#3d2616" />
          <rect x="16" y="12" width="12" height="36" fill="#52525b" />
          <rect x="132" y="12" width="12" height="36" fill="#52525b" />
          {/* Lit Windows & Crimson Entrance */}
          <rect x="38" y="20" width="14" height="12" fill="#fef08a" />
          <rect x="108" y="20" width="14" height="12" fill="#fef08a" />
          <rect x="70" y="26" width="20" height="22" fill="#1f140c" />
          <rect x="0" y="48" width="160" height="16" fill="#291b12" />
          <rect x="66" y="48" width="28" height="16" fill="#991b1b" />
        </svg>
      );
    case 'stronghold':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#11171a" />
          {/* Stone Brick Walls + Iron Bars */}
          <rect x="0" y="0" width="28" height="48" fill="#3f474d" />
          <rect x="132" y="0" width="28" height="48" fill="#3f474d" />
          <rect x="6" y="16" width="10" height="10" fill="#4d7c0f" />
          {/* End Portal Frame + Glowing Eyes of Ender + Void Pool */}
          <rect x="38" y="34" width="84" height="14" fill="#3b6e5c" />
          <rect x="52" y="38" width="56" height="10" fill="#050816" />
          <rect x="44" y="30" width="6" height="4" fill="#4ade80" />
          <rect x="77" y="30" width="6" height="4" fill="#4ade80" />
          <rect x="110" y="30" width="6" height="4" fill="#4ade80" />
          <rect x="0" y="48" width="160" height="16" fill="#2c3338" />
        </svg>
      );
    case 'end-city':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#130924" />
          {/* Purpur Sky Towers & Glowing End Rods */}
          <rect x="34" y="12" width="24" height="36" fill="#8b5ca3" />
          <rect x="28" y="10" width="36" height="8" fill="#a875c2" />
          <rect x="100" y="20" width="26" height="28" fill="#7c4e94" />
          <rect x="64" y="28" width="34" height="8" fill="#c9c283" />
          <rect x="44" y="22" width="4" height="10" fill="#fef9c3" />
          <rect x="112" y="28" width="4" height="10" fill="#fef9c3" />
          <rect x="0" y="48" width="160" height="16" fill="#dfd9a0" />
        </svg>
      );
    case 'monster-room':
      return (
        <svg viewBox="0 0 160 64" className="w-full h-full block" preserveAspectRatio="none" shapeRendering="crispEdges">
          <rect width="160" height="64" fill="#111712" />
          {/* Mossy Cobblestone Chamber + Mineshaft Support Beam */}
          <rect x="0" y="0" width="160" height="10" fill="#3a403c" />
          <rect x="18" y="10" width="8" height="38" fill="#6e4726" />
          <rect x="134" y="10" width="8" height="38" fill="#6e4726" />
          {/* Flaming Mob Spawner + Loot Chest */}
          <rect x="68" y="30" width="24" height="18" fill="#1e293b" />
          <rect x="74" y="34" width="12" height="10" fill="#f97316" />
          <rect x="104" y="34" width="18" height="14" fill="#a16207" />
          <rect x="0" y="48" width="160" height="16" fill="#374238" />
          <rect x="22" y="48" width="28" height="10" fill="#4d7c0f" />
          <rect x="92" y="50" width="32" height="10" fill="#4d7c0f" />
        </svg>
      );
  }
}

export function BiomesPage() {
  const { lang } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramTab = searchParams.get('tab');
  const paramBiome = searchParams.get('b') as MobBiome | null;
  const paramDungeon = searchParams.get('d') as DungeonId | null;

  const [activeTab, setActiveTab] = useState<'biomes' | 'dungeons'>(
    paramTab === 'dungeons' || (paramDungeon && paramDungeon in DUNGEON_DATA) ? 'dungeons' : 'biomes'
  );
  const [selectedBiome, setSelectedBiome] = useState<MobBiome>(
    paramBiome && paramBiome in BIOME_INFO ? paramBiome : 'caves-deep-dark'
  );
  const [selectedDungeon, setSelectedDungeon] = useState<DungeonId>(
    paramDungeon && paramDungeon in DUNGEON_DATA ? paramDungeon : 'trial-chambers'
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | MobCategory>('all');

  useEffect(() => {
    if (paramTab === 'dungeons' || (paramDungeon && paramDungeon in DUNGEON_DATA)) {
      setActiveTab('dungeons');
      if (paramDungeon && paramDungeon in DUNGEON_DATA) setSelectedDungeon(paramDungeon);
    } else if (paramBiome && paramBiome in BIOME_INFO) {
      setActiveTab('biomes');
      setSelectedBiome(paramBiome);
    }
  }, [paramTab, paramBiome, paramDungeon]);

  const handleSwitchTab = (tab: 'biomes' | 'dungeons') => {
    soundEngine.playClick();
    setActiveTab(tab);
    setCategoryFilter('all');
    if (tab === 'dungeons') {
      setSearchParams({ tab: 'dungeons', d: selectedDungeon }, { replace: true });
    } else {
      setSearchParams({ b: selectedBiome }, { replace: true });
    }
  };

  const handleSelectBiome = (b: MobBiome) => {
    soundEngine.playClick();
    setActiveTab('biomes');
    setSelectedBiome(b);
    setCategoryFilter('all');
    setSearchParams({ b }, { replace: true });
  };

  const handleSelectDungeon = (d: DungeonId) => {
    soundEngine.playClick();
    setActiveTab('dungeons');
    setSelectedDungeon(d);
    setCategoryFilter('all');
    setSearchParams({ tab: 'dungeons', d }, { replace: true });
  };

  // Authentic Biome Mob Roster (Breeze is exclusive to Trial Chambers Dungeon, NOT natural Caves!)
  const biomeStats = useMemo(() => {
    const map = {} as Record<MobBiome, typeof MOB_CATALOG>;
    BIOME_ORDER.forEach((b) => {
      map[b] = MOB_CATALOG.filter((m) => {
        if (b === 'caves-deep-dark' && m.id === 'breeze') return false;
        return m.biomes.includes(b);
      });
    });
    return map;
  }, []);

  const dungeonMobsMap = useMemo(() => {
    const map = {} as Record<DungeonId, typeof MOB_CATALOG>;
    DUNGEON_ORDER.forEach((d) => {
      const ids = DUNGEON_DATA[d].mobs;
      map[d] = ids
        .map((id) => MOB_CATALOG.find((m) => m.id === id))
        .filter((x): x is (typeof MOB_CATALOG)[number] => Boolean(x));
    });
    return map;
  }, []);

  const selection: HabitatSelection =
    activeTab === 'biomes'
      ? { kind: 'biome', id: selectedBiome }
      : { kind: 'dungeon', id: selectedDungeon };

  const currentBiomeInfo = BIOME_INFO[selectedBiome];
  const currentBiomeVisual = BIOME_VISUAL_META[selectedBiome];
  const currentDungeon = DUNGEON_DATA[selectedDungeon];

  const activeAccent = activeTab === 'biomes' ? currentBiomeInfo.accent : currentDungeon.accent;
  const activeTitle =
    activeTab === 'biomes'
      ? lang === 'id'
        ? currentBiomeInfo.nameId
        : currentBiomeInfo.name
      : lang === 'id'
        ? currentDungeon.nameId
        : currentDungeon.name;
  const activeDimension =
    activeTab === 'biomes' ? currentBiomeVisual.dimensionLabel : currentDungeon.dimension;
  const activeDanger = activeTab === 'biomes' ? currentBiomeInfo.danger : currentDungeon.danger;
  const activeDesc = activeTab === 'biomes' ? currentBiomeInfo.desc : currentDungeon.desc;
  const activeTerrain =
    activeTab === 'biomes' ? currentBiomeVisual.terrainSummary : currentDungeon.terrainSummary;
  const activeFeaturedMobs =
    activeTab === 'biomes' ? currentBiomeVisual.featuredMobs : currentDungeon.featuredMobs;
  const activeArenaRoute =
    activeTab === 'biomes' ? currentBiomeVisual.arenaRoute : currentDungeon.arenaRoute;
  const activeArenaLabel =
    activeTab === 'biomes' ? currentBiomeVisual.arenaLabel : currentDungeon.arenaLabel;

  const currentMobs =
    activeTab === 'biomes' ? biomeStats[selectedBiome] : dungeonMobsMap[selectedDungeon];

  const visibleMobs = useMemo(() => {
    if (categoryFilter === 'all') return currentMobs;
    return currentMobs.filter((m) => m.category === categoryFilter);
  }, [currentMobs, categoryFilter]);

  const catBadge = (cat: MobCategory) => {
    if (cat === 'boss')
      return { label: 'BOSS', cls: 'bg-[#581c87] border-[#c084fc] text-[#f3e8ff]', icon: Crown };
    if (cat === 'hostile')
      return { label: 'HOSTILE', cls: 'bg-[#7f1d1d] border-[#ef4444] text-[#fecaca]', icon: Skull };
    if (cat === 'neutral')
      return { label: 'NEUTRAL', cls: 'bg-[#78350f] border-[#f59e0b] text-[#fef08a]', icon: Shield };
    return { label: 'PASSIVE', cls: 'bg-[#14532d] border-[#4ade80] text-[#dcfce7]', icon: Sparkles };
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header + Biomes / Dungeons Switcher */}
        <section className="dungeons-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-pixel-ui text-[11px] uppercase tracking-widest text-[#e8a848]">
                <Compass className="w-4 h-4" />
                <span>11 BIOMES · 9 DUNGEONS &amp; STRUCTURES · LIVE 3D DIORAMAS</span>
              </div>
              <h1 className="font-pixel-title text-xl sm:text-2xl text-[#9dff4d] pixel-shadow-sm">
                BIOMES &amp; DUNGEONS EXPLORER
              </h1>
              <p className="text-sm sm:text-base text-[#c5d6cc] max-w-2xl">
                Explore what every natural <strong className="text-[#4ade80]">Biome</strong> and iconic{' '}
                <strong className="text-[#38bdf8]">Dungeon</strong> (like{' '}
                <strong className="text-[#38bdf8]">Trial Chambers</strong>,{' '}
                <strong className="text-[#f97316]">Nether Fortress</strong>,{' '}
                <strong className="text-[#facc15]">Bastion Remnant</strong>, and{' '}
                <strong className="text-[#84cc16]">Stronghold</strong>) looks like in 3D — plus every mob
                spawning inside!
              </p>
            </div>
            <Link
              to="/mobs"
              onClick={() => soundEngine.playClick()}
              className="mc-btn mc-btn-amber px-4 py-2 text-xs inline-flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              FULL 78-MOB CATALOG
            </Link>
          </div>

          {/* Primary Mode Tabs: BIOMES (11) vs DUNGEONS & STRUCTURES (9) */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            <button
              onClick={() => handleSwitchTab('biomes')}
              className={`font-pixel-ui text-xs px-4 py-2.5 border-2 inline-flex items-center gap-2 transition-all ${
                activeTab === 'biomes'
                  ? 'bg-[#2c5c22] border-[#9dff4d] text-white shadow-[0_0_16px_rgba(157,255,77,0.2)]'
                  : 'bg-[#0e151a] border-[#26362d] text-[#a7bfb1] hover:text-white hover:border-[#9dff4d]/60'
              }`}
            >
              <Compass className="w-4 h-4 text-[#4ade80]" />
              <span>NATURAL BIOMES ({BIOME_ORDER.length})</span>
            </button>
            <button
              onClick={() => handleSwitchTab('dungeons')}
              className={`font-pixel-ui text-xs px-4 py-2.5 border-2 inline-flex items-center gap-2 transition-all ${
                activeTab === 'dungeons'
                  ? 'bg-[#17364a] border-[#38bdf8] text-white shadow-[0_0_16px_rgba(56,189,248,0.25)]'
                  : 'bg-[#0e151a] border-[#26362d] text-[#a7bfb1] hover:text-white hover:border-[#38bdf8]/60'
              }`}
            >
              <Castle className="w-4 h-4 text-[#38bdf8]" />
              <span>DUNGEONS &amp; STRUCTURES ({DUNGEON_ORDER.length})</span>
            </button>
          </div>
        </section>

        {/* Visual Selector Grid (11 Biomes OR 9 Dungeons) */}
        {activeTab === 'biomes' ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel-ui text-xs uppercase tracking-widest text-[#9cb397] flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#e8a848]" />
                SELECT A BIOME ({BIOME_ORDER.length} HABITATS)
              </h2>
              <span className="font-pixel-ui text-[11px] text-[#7c9480]">
                Click any biome landscape to preview in 3D
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {BIOME_ORDER.map((b) => {
                const info = BIOME_INFO[b];
                const mobsInBiome = biomeStats[b];
                const isSelected = b === selectedBiome;
                const has3dCave = b === 'caves-deep-dark';

                return (
                  <button
                    key={b}
                    onClick={() => handleSelectBiome(b)}
                    className={`group text-left overflow-hidden border-2 transition-all ${
                      isSelected
                        ? 'bg-[#14231d] border-[#9dff4d] shadow-[0_0_20px_rgba(157,255,77,0.22)] -translate-y-0.5'
                        : 'bg-[#0c1218] border-[#26342c] hover:border-[#e8a848]/70 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden border-b-2 border-[#080c0a]">
                      <BiomeLandscapeBanner biome={b} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <span
                        className="absolute top-1.5 right-1.5 px-1.5 py-0.5 text-[9px] font-pixel-ui border bg-black/75"
                        style={{ borderColor: info.accent, color: info.accent }}
                      >
                        {mobsInBiome.length} MOBS
                      </span>
                      {has3dCave && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[9px] font-pixel-ui bg-[#082f49]/90 border border-[#38bdf8] text-[#7dd3fc]">
                          3D CAVE
                        </span>
                      )}
                    </div>

                    <div className="p-2.5 space-y-2">
                      <div>
                        <div
                          className="font-pixel-ui text-xs font-bold leading-tight truncate"
                          style={{ color: isSelected ? '#9dff4d' : info.accent }}
                        >
                          {lang === 'id' ? info.nameId : info.name}
                        </div>
                        <div className="text-[11px] text-[#8ba394] truncate mt-0.5">
                          Danger: {info.danger}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 pt-0.5">
                        {mobsInBiome.slice(0, 5).map((m) => (
                          <div
                            key={m.id}
                            title={m.name}
                            className="w-6 h-6 bg-[#070a0f] border border-[#24332b] flex items-center justify-center shrink-0"
                          >
                            <MobAvatarIcon mobId={m.id} size={20} />
                          </div>
                        ))}
                        {mobsInBiome.length > 5 && (
                          <span className="font-pixel-ui text-[9px] text-[#94a3b8] pl-0.5">
                            +{mobsInBiome.length - 5}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel-ui text-xs uppercase tracking-widest text-[#7dd3fc] flex items-center gap-2">
                <Castle className="w-3.5 h-3.5 text-[#38bdf8]" />
                SELECT A DUNGEON OR STRUCTURE ({DUNGEON_ORDER.length} STRUCTURES)
              </h2>
              <span className="font-pixel-ui text-[11px] text-[#7c9480]">
                Includes Trial Chambers (Breeze), Nether Fortress, Bastion, Stronghold &amp; more
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DUNGEON_ORDER.map((dId) => {
                const d = DUNGEON_DATA[dId];
                const mobsHere = dungeonMobsMap[dId];
                const isSelected = dId === selectedDungeon;

                return (
                  <button
                    key={dId}
                    onClick={() => handleSelectDungeon(dId)}
                    className={`group text-left overflow-hidden border-2 transition-all ${
                      isSelected
                        ? 'bg-[#121e28] border-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.25)] -translate-y-0.5'
                        : 'bg-[#0c1218] border-[#26342c] hover:border-[#e8a848]/70 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden border-b-2 border-[#080c0a]">
                      <DungeonBanner dungeon={dId} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <span
                        className="absolute top-1.5 right-1.5 px-1.5 py-0.5 text-[9px] font-pixel-ui border bg-black/80"
                        style={{ borderColor: d.accent, color: d.accent }}
                      >
                        {mobsHere.length} {mobsHere.length === 1 ? 'MOB' : 'MOBS'}
                      </span>
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[9px] font-pixel-ui bg-black/80 border border-white/25 text-[#fde68a]">
                        {d.exclusiveTag}
                      </span>
                    </div>

                    <div className="p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="font-pixel-ui text-xs font-bold leading-tight truncate"
                          style={{ color: isSelected ? '#7dd3fc' : d.accent }}
                        >
                          {lang === 'id' ? d.nameId : d.name}
                        </div>
                        <span className="text-[10px] font-pixel-ui text-[#94a3b8] shrink-0">
                          {d.dimension}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 pt-0.5">
                        {mobsHere.slice(0, 6).map((m) => (
                          <div
                            key={m.id}
                            title={m.name}
                            className="w-6 h-6 bg-[#070a0f] border border-[#24332b] flex items-center justify-center shrink-0"
                          >
                            <MobAvatarIcon mobId={m.id} size={20} />
                          </div>
                        ))}
                        {mobsHere.length > 6 && (
                          <span className="font-pixel-ui text-[9px] text-[#94a3b8] pl-0.5">
                            +{mobsHere.length - 6}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Hero Selected Biome / Dungeon Live 3D Diorama Visual Stage */}
        <section
          className="dungeons-card overflow-hidden border-2"
          style={{ borderColor: `${activeAccent}88` }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 relative bg-[#080d14] border-b-2 lg:border-b-0 lg:border-r-2 border-[#1f2e28]">
              <BiomeDiorama3D selection={selection} />

              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
                <span
                  className="px-2.5 py-1 bg-black/75 border font-pixel-ui text-[10px] uppercase tracking-wider"
                  style={{ borderColor: activeAccent, color: activeAccent }}
                >
                  {activeTab === 'dungeons' ? `DUNGEON · ${activeDimension}` : activeDimension}
                </span>
                <span className="px-2 py-1 bg-black/70 border border-white/15 font-pixel-ui text-[10px] text-[#cbd5e1] inline-flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  DRAG TO ORBIT 3D
                </span>
              </div>

              <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-1 bg-black/75 border border-white/15 font-pixel-ui text-[10px] text-[#e8a848]">
                  SHOWN IN 3D:
                </span>
                {activeFeaturedMobs.map((fid) => {
                  const m = MOB_CATALOG.find((x) => x.id === fid);
                  if (!m) return null;
                  return (
                    <Link
                      key={fid}
                      to={`/mob/${fid}`}
                      onClick={() => soundEngine.playClick()}
                      className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#0b1318]/90 hover:bg-[#192b24] border border-[#324a3e] hover:border-[#9dff4d] transition-colors text-[11px] font-pixel-ui text-white"
                    >
                      <MobAvatarIcon mobId={fid} size={16} />
                      <span>{m.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-[#0a1016]">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-pixel-ui text-[11px] uppercase tracking-widest"
                      style={{ color: activeAccent }}
                    >
                      DANGER: {activeDanger}
                    </span>
                    <span className="font-pixel-ui text-[11px] text-[#94a3b8]">
                      {currentMobs.length} {currentMobs.length === 1 ? 'MOB' : 'MOBS'} INSIDE
                    </span>
                  </div>
                  <h2
                    className="font-pixel-title text-lg sm:text-xl mt-1 pixel-shadow-sm"
                    style={{ color: activeAccent }}
                  >
                    {activeTitle}
                  </h2>
                  <p className="text-sm text-[#cbd8d0] mt-2 leading-relaxed">{activeDesc}</p>
                </div>

                <div className="p-3.5 bg-[#0f1820] border border-[#24343f] space-y-1.5">
                  <div className="font-pixel-ui text-[10px] uppercase tracking-widest text-[#e8a848]">
                    {activeTab === 'dungeons'
                      ? 'ARCHITECTURE & INTERIOR LOOK'
                      : 'WHAT THIS BIOME LOOKS LIKE'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#b9ccd8] leading-relaxed">
                    {activeTerrain}
                  </p>
                </div>

                {activeTab === 'dungeons' ? (
                  <>
                    <div className="p-3 bg-[#121622] border border-[#2c3448] space-y-1">
                      <div className="font-pixel-ui text-[10px] uppercase tracking-widest text-[#fb923c] flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" />
                        SPAWNER &amp; COMBAT MECHANIC
                      </div>
                      <p className="text-xs text-[#cbd5e1] leading-relaxed">
                        {currentDungeon.spawnerInfo}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="font-pixel-ui text-[10px] uppercase tracking-widest text-[#9cb397] flex items-center gap-1.5">
                        <Gem className="w-3.5 h-3.5 text-[#38bdf8]" />
                        ICONIC DUNGEON LOOT
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentDungeon.iconicLoot.map((loot) => (
                          <span
                            key={loot}
                            className="px-2.5 py-1 bg-[#131d24] border border-[#2a3b47] text-xs text-[#fde68a]"
                          >
                            {loot}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    <div className="font-pixel-ui text-[10px] uppercase tracking-widest text-[#9cb397]">
                      LANDMARKS &amp; STRUCTURES
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {currentBiomeVisual.structures.map((st) => (
                        <span
                          key={st}
                          className="px-2.5 py-1 bg-[#131d24] border border-[#2a3b47] text-xs text-[#e2e8f0]"
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                    {selectedBiome === 'caves-deep-dark' && (
                      <button
                        onClick={() => handleSelectDungeon('trial-chambers')}
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0f2536] hover:bg-[#16364f] border border-[#38bdf8] font-pixel-ui text-[10px] text-[#7dd3fc] transition-colors"
                      >
                        <Castle className="w-3.5 h-3.5" />
                        LOOKING FOR BREEZE? OPEN TRIAL CHAMBERS DUNGEON →
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#1e2d36]">
                {activeArenaRoute && (
                  <Link
                    to={activeArenaRoute}
                    onClick={() => soundEngine.playClick()}
                    className="mc-btn mc-btn-green w-full py-3 px-4 text-xs flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{activeArenaLabel}</span>
                  </Link>
                )}
                {activeTab === 'biomes' && currentBiomeVisual.secondaryArenaRoute && (
                  <Link
                    to={currentBiomeVisual.secondaryArenaRoute}
                    onClick={() => soundEngine.playClick()}
                    className="mc-btn mc-btn-danger w-full py-2.5 px-4 text-xs flex items-center justify-center gap-2"
                  >
                    <Skull className="w-4 h-4" />
                    <span>{currentBiomeVisual.secondaryArenaLabel}</span>
                  </Link>
                )}
                <Link
                  to={
                    activeTab === 'biomes'
                      ? `/mobs?biome=${selectedBiome}`
                      : '/mobs'
                  }
                  onClick={() => soundEngine.playClick()}
                  className="mc-btn mc-btn-stone w-full py-2 px-4 text-[11px] flex items-center justify-center gap-1.5"
                >
                  <span>
                    {activeTab === 'biomes'
                      ? 'FILTER IN FULL MOB CATALOG'
                      : 'BROWSE ALL 78 MOBS'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Complete Mob Roster Inside Selected Biome or Dungeon */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-pixel-title text-sm sm:text-base text-white flex items-center gap-2">
              <span style={{ color: activeAccent }}>
                MOBS IN {activeTitle.toUpperCase()}
              </span>
              <span className="font-pixel-ui text-xs text-[#94a3b8]">
                ({visibleMobs.length})
              </span>
            </h3>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'hostile', 'neutral', 'passive', 'boss'] as const).map((cat) => {
                const count =
                  cat === 'all'
                    ? currentMobs.length
                    : currentMobs.filter((m) => m.category === cat).length;
                if (cat !== 'all' && count === 0) return null;
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      soundEngine.playClick();
                      setCategoryFilter(cat);
                    }}
                    className={`font-pixel-ui text-[10px] uppercase px-2.5 py-1 border transition-colors ${
                      active
                        ? 'bg-[#367028] border-[#9dff4d] text-white'
                        : 'bg-[#0e151b] border-[#25352d] text-[#a7bfb1] hover:text-white'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleMobs.map((mob) => {
              const badge = catBadge(mob.category);
              const BadgeIcon = badge.icon;
              return (
                <Link
                  key={mob.id}
                  to={`/mob/${mob.id}`}
                  onClick={() => soundEngine.playClick()}
                  className="dungeons-card p-4 flex flex-col justify-between gap-3 hover:border-[#9dff4d] transition-all group"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-14 h-14 shrink-0 bg-[#080d12] border-2 flex items-center justify-center group-hover:scale-105 transition-transform"
                      style={{ borderColor: `${mob.accent}88` }}
                    >
                      <MobAvatarIcon mobId={mob.id} size={46} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-pixel-ui text-sm font-bold text-white group-hover:text-[#9dff4d] truncate">
                          {lang === 'id' ? mob.nameId : mob.name}
                        </h4>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-pixel-ui border shrink-0 ${badge.cls}`}
                        >
                          <BadgeIcon className="w-2.5 h-2.5" />
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#a9bdb2] line-clamp-2">
                        {lang === 'id' ? mob.taglineId : mob.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] font-pixel-ui">
                    <span className="inline-flex items-center gap-1 text-[#f87171]">
                      <Heart className="w-3.5 h-3.5 fill-current" />
                      {mob.health} HP
                    </span>
                    <span className="text-[#cbd5e1] truncate max-w-[155px]">
                      {mob.highlightStat}
                    </span>
                    <span className="text-[#9dff4d] group-hover:translate-x-0.5 transition-transform">
                      3D →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </Layout>
  );
}
