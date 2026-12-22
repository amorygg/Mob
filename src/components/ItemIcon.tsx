export type ItemIconId =
  | 'emerald'
  | 'stick'
  | 'paper'
  | 'book'
  | 'enchanted_book'
  | 'bookshelf'
  | 'lantern'
  | 'glass'
  | 'clock'
  | 'compass'
  | 'nametag'
  | 'ink_sac'
  | 'coal'
  | 'iron_ingot'
  | 'gold_ingot'
  | 'diamond'
  | 'bell'
  | 'lava_bucket'
  | 'shield'
  | 'iron_armor'
  | 'chain_armor'
  | 'diamond_armor'
  | 'leather_armor'
  | 'gravel'
  | 'flint'
  | 'arrow'
  | 'tipped_arrow'
  | 'bow'
  | 'crossbow'
  | 'string'
  | 'feather'
  | 'tripwire_hook'
  | 'wheat'
  | 'bread'
  | 'pumpkin'
  | 'pumpkin_pie'
  | 'melon'
  | 'cookie'
  | 'cake'
  | 'stew'
  | 'golden_carrot'
  | 'rotten_flesh'
  | 'redstone'
  | 'lapis'
  | 'rabbit_foot'
  | 'glowstone'
  | 'scute'
  | 'ender_pearl'
  | 'nether_wart'
  | 'xp_bottle'
  | 'stone_tool'
  | 'iron_tool'
  | 'diamond_tool'
  | 'diamond_sword'
  | 'iron_sword'
  | 'map'
  | 'item_frame'
  | 'banner'
  | 'globe'
  | 'raw_meat'
  | 'cooked_meat'
  | 'kelp'
  | 'sweet_berries'
  | 'raw_fish'
  | 'cooked_fish'
  | 'bucket_fish'
  | 'campfire'
  | 'fishing_rod'
  | 'boat'
  | 'leather'
  | 'rabbit_hide'
  | 'horse_armor'
  | 'saddle'
  | 'clay'
  | 'brick'
  | 'stone'
  | 'quartz'
  | 'terracotta'
  | 'wool'
  | 'dye'
  | 'shears'
  | 'bed'
  | 'painting';

interface ItemIconProps {
  id: ItemIconId;
  size?: number;
  className?: string;
}

/**
 * 100% original 16x16 pixel-art SVG item icons for Villager Trading UI.
 */
export function ItemIcon({ id, size = 28, className = '' }: ItemIconProps) {
  const wrap = (children: React.ReactNode) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );

  switch (id) {
    case 'emerald':
      return wrap(
        <>
          <rect x="6" y="1" width="4" height="2" fill="#10b981" />
          <rect x="4" y="3" width="8" height="10" fill="#10b981" />
          <rect x="6" y="13" width="4" height="2" fill="#047857" />
          <rect x="5" y="4" width="6" height="8" fill="#34d399" />
          <rect x="6" y="5" width="2" height="4" fill="#a7f3d0" />
          <rect x="9" y="8" width="2" height="4" fill="#059669" />
        </>
      );

    case 'stick':
      return wrap(
        <>
          <rect x="11" y="2" width="2" height="2" fill="#6b4423" />
          <rect x="10" y="3" width="2" height="2" fill="#9c6635" />
          <rect x="9" y="4" width="2" height="2" fill="#825329" />
          <rect x="8" y="5" width="2" height="2" fill="#9c6635" />
          <rect x="7" y="6" width="2" height="2" fill="#6b4423" />
          <rect x="6" y="7" width="2" height="2" fill="#9c6635" />
          <rect x="5" y="8" width="2" height="2" fill="#825329" />
          <rect x="4" y="9" width="2" height="2" fill="#9c6635" />
          <rect x="3" y="10" width="2" height="2" fill="#6b4423" />
          <rect x="2" y="11" width="2" height="2" fill="#523318" />
        </>
      );

    case 'paper':
      return wrap(
        <>
          <rect x="3" y="2" width="9" height="12" fill="#cbd5e1" />
          <rect x="4" y="3" width="8" height="10" fill="#f8fafc" />
          <rect x="5" y="5" width="5" height="1" fill="#94a3b8" />
          <rect x="5" y="7" width="6" height="1" fill="#94a3b8" />
          <rect x="5" y="9" width="4" height="1" fill="#94a3b8" />
        </>
      );

    case 'book':
      return wrap(
        <>
          <rect x="3" y="2" width="10" height="12" fill="#7c4724" />
          <rect x="4" y="3" width="8" height="10" fill="#9c5c30" />
          <rect x="4" y="11" width="9" height="2" fill="#f1f5f9" />
          <rect x="3" y="2" width="2" height="12" fill="#522e16" />
        </>
      );

    case 'enchanted_book':
      return wrap(
        <>
          <rect x="3" y="2" width="10" height="12" fill="#6d28d9" />
          <rect x="4" y="3" width="8" height="10" fill="#a855f7" />
          <rect x="4" y="11" width="9" height="2" fill="#f3e8ff" />
          <rect x="6" y="5" width="4" height="3" fill="#facc15" />
          <rect x="7" y="4" width="2" height="7" fill="#fde047" />
        </>
      );

    case 'bookshelf':
      return wrap(
        <>
          <rect x="1" y="1" width="14" height="14" fill="#8f6338" />
          <rect x="2" y="3" width="12" height="4" fill="#2b1e12" />
          <rect x="2" y="9" width="12" height="4" fill="#2b1e12" />
          <rect x="3" y="3" width="2" height="4" fill="#dc2626" />
          <rect x="6" y="3" width="2" height="4" fill="#2563eb" />
          <rect x="9" y="3" width="3" height="4" fill="#16a34a" />
          <rect x="3" y="9" width="3" height="4" fill="#ca8a04" />
          <rect x="7" y="9" width="2" height="4" fill="#9333ea" />
          <rect x="10" y="9" width="3" height="4" fill="#e11d48" />
        </>
      );

    case 'lantern':
      return wrap(
        <>
          <rect x="6" y="1" width="4" height="2" fill="#475569" />
          <rect x="4" y="3" width="8" height="2" fill="#334155" />
          <rect x="4" y="5" width="8" height="8" fill="#1e293b" />
          <rect x="5" y="6" width="6" height="6" fill="#fb923c" />
          <rect x="6" y="7" width="4" height="4" fill="#fef08a" />
          <rect x="4" y="13" width="8" height="2" fill="#334155" />
        </>
      );

    case 'glass':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#93c5fd" fillOpacity="0.3" />
          <rect x="2" y="2" width="12" height="1" fill="#e0f2fe" />
          <rect x="2" y="13" width="12" height="1" fill="#e0f2fe" />
          <rect x="2" y="2" width="1" height="12" fill="#e0f2fe" />
          <rect x="13" y="2" width="1" height="12" fill="#e0f2fe" />
          <rect x="4" y="4" width="2" height="2" fill="#ffffff" />
          <rect x="10" y="9" width="2" height="2" fill="#bae6fd" />
        </>
      );

    case 'clock':
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="12" fill="#eab308" />
          <rect x="2" y="4" width="12" height="8" fill="#eab308" />
          <rect x="4" y="4" width="8" height="8" fill="#1e3a8a" />
          <rect x="4" y="4" width="8" height="4" fill="#38bdf8" />
          <rect x="7" y="5" width="2" height="2" fill="#fde047" />
        </>
      );

    case 'compass':
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="12" fill="#94a3b8" />
          <rect x="2" y="4" width="12" height="8" fill="#94a3b8" />
          <rect x="4" y="4" width="8" height="8" fill="#1e293b" />
          <rect x="7" y="4" width="2" height="5" fill="#ef4444" />
          <rect x="7" y="9" width="2" height="3" fill="#e2e8f0" />
        </>
      );

    case 'nametag':
      return wrap(
        <>
          <rect x="3" y="5" width="10" height="7" fill="#d6c5a7" />
          <rect x="4" y="6" width="8" height="5" fill="#efe3cd" />
          <rect x="10" y="7" width="2" height="2" fill="#78716c" />
          <rect x="5" y="7" width="4" height="1" fill="#57534e" />
          <rect x="5" y="9" width="3" height="1" fill="#57534e" />
          <rect x="11" y="4" width="2" height="2" fill="#94a3b8" />
        </>
      );

    case 'ink_sac':
      return wrap(
        <>
          <rect x="5" y="3" width="6" height="10" fill="#18181b" />
          <rect x="4" y="5" width="8" height="7" fill="#27272a" />
          <rect x="6" y="4" width="2" height="3" fill="#52525b" />
        </>
      );

    case 'coal':
      return wrap(
        <>
          <rect x="5" y="3" width="6" height="10" fill="#18181b" />
          <rect x="3" y="5" width="10" height="6" fill="#27272a" />
          <rect x="5" y="5" width="3" height="2" fill="#52525b" />
          <rect x="8" y="8" width="2" height="2" fill="#09090b" />
        </>
      );

    case 'iron_ingot':
    case 'gold_ingot': {
      const c1 = id === 'gold_ingot' ? '#facc15' : '#e2e8f0';
      const c2 = id === 'gold_ingot' ? '#ca8a04' : '#94a3b8';
      const hi = id === 'gold_ingot' ? '#fef08a' : '#ffffff';
      return wrap(
        <>
          <rect x="3" y="6" width="10" height="5" fill={c2} />
          <rect x="4" y="5" width="8" height="5" fill={c1} />
          <rect x="5" y="6" width="5" height="2" fill={hi} />
        </>
      );
    }

    case 'diamond':
      return wrap(
        <>
          <rect x="5" y="2" width="6" height="2" fill="#38bdf8" />
          <rect x="3" y="4" width="10" height="6" fill="#22d3ee" />
          <rect x="5" y="10" width="6" height="3" fill="#0284c7" />
          <rect x="5" y="5" width="3" height="3" fill="#cffafe" />
        </>
      );

    case 'bell':
      return wrap(
        <>
          <rect x="3" y="2" width="10" height="2" fill="#78350f" />
          <rect x="5" y="4" width="6" height="7" fill="#facc15" />
          <rect x="4" y="10" width="8" height="3" fill="#eab308" />
          <rect x="6" y="5" width="2" height="4" fill="#fef08a" />
          <rect x="7" y="13" width="2" height="1" fill="#a16207" />
        </>
      );

    case 'lava_bucket':
    case 'bucket_fish':
      return wrap(
        <>
          <rect x="4" y="4" width="8" height="9" fill="#94a3b8" />
          <rect x="5" y="5" width="6" height="7" fill="#cbd5e1" />
          <rect
            x="5"
            y="4"
            width="6"
            height="3"
            fill={id === 'lava_bucket' ? '#f97316' : '#38bdf8'}
          />
          <rect
            x="6"
            y="5"
            width="3"
            height="2"
            fill={id === 'lava_bucket' ? '#fde047' : '#d6b48c'}
          />
        </>
      );

    case 'shield':
      return wrap(
        <>
          <rect x="3" y="2" width="10" height="12" fill="#94a3b8" />
          <rect x="4" y="3" width="8" height="10" fill="#855e42" />
          <rect x="7" y="3" width="2" height="10" fill="#6b4423" />
          <rect x="4" y="6" width="8" height="2" fill="#cbd5e1" />
        </>
      );

    case 'iron_armor':
    case 'chain_armor':
    case 'diamond_armor':
    case 'leather_armor': {
      const col =
        id === 'diamond_armor'
          ? '#22d3ee'
          : id === 'leather_armor'
            ? '#9a5b32'
            : id === 'chain_armor'
              ? '#94a3b8'
              : '#e2e8f0';
      const dark =
        id === 'diamond_armor'
          ? '#0284c7'
          : id === 'leather_armor'
            ? '#6b3a19'
            : '#475569';
      return wrap(
        <>
          <rect x="2" y="3" width="4" height="5" fill={col} />
          <rect x="10" y="3" width="4" height="5" fill={col} />
          <rect x="4" y="4" width="8" height="9" fill={col} />
          <rect x="6" y="4" width="4" height="2" fill="#0b0e18" />
          <rect x="5" y="8" width="6" height="4" fill={dark} />
        </>
      );
    }

    case 'gravel':
    case 'stone':
    case 'clay': {
      const c1 = id === 'clay' ? '#94a3b8' : id === 'gravel' ? '#78716c' : '#64748b';
      const c2 = id === 'clay' ? '#cbd5e1' : id === 'gravel' ? '#a8a29e' : '#94a3b8';
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill={c1} />
          <rect x="4" y="4" width="3" height="3" fill={c2} />
          <rect x="9" y="6" width="3" height="3" fill={c2} />
          <rect x="5" y="9" width="4" height="2" fill="#475569" />
        </>
      );
    }

    case 'flint':
      return wrap(
        <>
          <rect x="6" y="3" width="4" height="3" fill="#52525b" />
          <rect x="4" y="6" width="8" height="5" fill="#27272a" />
          <rect x="5" y="11" width="6" height="2" fill="#18181b" />
          <rect x="6" y="5" width="2" height="3" fill="#71717a" />
        </>
      );

    case 'arrow':
    case 'tipped_arrow':
      return wrap(
        <>
          <rect x="11" y="2" width="3" height="3" fill={id === 'tipped_arrow' ? '#a855f7' : '#cbd5e1'} />
          <rect x="9" y="5" width="2" height="2" fill="#855e42" />
          <rect x="7" y="7" width="2" height="2" fill="#855e42" />
          <rect x="5" y="9" width="2" height="2" fill="#855e42" />
          <rect x="2" y="11" width="3" height="3" fill="#f8fafc" />
        </>
      );

    case 'bow':
    case 'crossbow':
      return wrap(
        <>
          <rect x="4" y="2" width="4" height="2" fill="#855e42" />
          <rect x="8" y="4" width="3" height="2" fill="#855e42" />
          <rect x="10" y="6" width="2" height="4" fill="#6b4423" />
          <rect x="8" y="10" width="3" height="2" fill="#855e42" />
          <rect x="4" y="12" width="4" height="2" fill="#855e42" />
          <rect x="4" y="4" width="1" height="8" fill="#e2e8f0" />
          {id === 'crossbow' && <rect x="3" y="7" width="9" height="2" fill="#94a3b8" />}
        </>
      );

    case 'string':
      return wrap(
        <>
          <rect x="4" y="3" width="6" height="2" fill="#f1f5f9" />
          <rect x="8" y="5" width="2" height="4" fill="#cbd5e1" />
          <rect x="4" y="8" width="6" height="2" fill="#f1f5f9" />
          <rect x="4" y="10" width="2" height="3" fill="#cbd5e1" />
        </>
      );

    case 'feather':
      return wrap(
        <>
          <rect x="8" y="2" width="4" height="4" fill="#f8fafc" />
          <rect x="6" y="5" width="5" height="4" fill="#e2e8f0" />
          <rect x="4" y="8" width="4" height="3" fill="#cbd5e1" />
          <rect x="3" y="11" width="2" height="3" fill="#94a3b8" />
        </>
      );

    case 'tripwire_hook':
      return wrap(
        <>
          <rect x="6" y="9" width="4" height="5" fill="#855e42" />
          <rect x="7" y="4" width="2" height="6" fill="#cbd5e1" />
          <rect x="5" y="2" width="6" height="3" fill="#94a3b8" />
        </>
      );

    case 'wheat':
      return wrap(
        <>
          <rect x="4" y="4" width="2" height="9" fill="#eab308" />
          <rect x="7" y="3" width="2" height="10" fill="#facc15" />
          <rect x="10" y="4" width="2" height="9" fill="#ca8a04" />
          <rect x="3" y="10" width="10" height="2" fill="#a16207" />
        </>
      );

    case 'bread':
    case 'pumpkin_pie':
    case 'cookie':
      return wrap(
        <>
          <rect x="2" y="6" width="12" height="6" fill="#9a5b25" />
          <rect x="3" y="5" width="10" height="5" fill="#d9913b" />
          <rect x="5" y="6" width="4" height="2" fill="#f3c677" />
        </>
      );

    case 'pumpkin':
      return wrap(
        <>
          <rect x="7" y="2" width="2" height="2" fill="#4d7c0f" />
          <rect x="3" y="4" width="10" height="10" fill="#ea580c" />
          <rect x="6" y="4" width="4" height="10" fill="#f97316" />
        </>
      );

    case 'melon':
      return wrap(
        <>
          <rect x="3" y="4" width="10" height="9" fill="#22c55e" />
          <rect x="4" y="5" width="8" height="6" fill="#ef4444" />
          <rect x="6" y="6" width="1" height="1" fill="#18181b" />
          <rect x="9" y="7" width="1" height="1" fill="#18181b" />
        </>
      );

    case 'cake':
      return wrap(
        <>
          <rect x="2" y="7" width="12" height="6" fill="#b45309" />
          <rect x="2" y="5" width="12" height="3" fill="#f8fafc" />
          <rect x="4" y="5" width="2" height="2" fill="#ef4444" />
          <rect x="10" y="5" width="2" height="2" fill="#ef4444" />
        </>
      );

    case 'stew':
      return wrap(
        <>
          <rect x="3" y="7" width="10" height="5" fill="#855e42" />
          <rect x="4" y="6" width="8" height="3" fill="#ea580c" />
          <rect x="6" y="6" width="2" height="2" fill="#facc15" />
        </>
      );

    case 'golden_carrot':
      return wrap(
        <>
          <rect x="10" y="2" width="3" height="3" fill="#22c55e" />
          <rect x="8" y="4" width="4" height="4" fill="#facc15" />
          <rect x="5" y="7" width="4" height="4" fill="#eab308" />
          <rect x="3" y="10" width="3" height="3" fill="#ca8a04" />
          <rect x="8" y="5" width="2" height="2" fill="#fef08a" />
        </>
      );

    case 'rotten_flesh':
      return wrap(
        <>
          <rect x="4" y="3" width="8" height="10" fill="#8f432c" />
          <rect x="5" y="5" width="4" height="4" fill="#65a30d" />
          <rect x="7" y="9" width="4" height="3" fill="#70301e" />
        </>
      );

    case 'redstone':
      return wrap(
        <>
          <rect x="5" y="5" width="6" height="6" fill="#dc2626" />
          <rect x="3" y="8" width="10" height="4" fill="#ef4444" />
          <rect x="6" y="6" width="2" height="2" fill="#fca5a5" />
        </>
      );

    case 'lapis':
      return wrap(
        <>
          <rect x="4" y="3" width="8" height="10" fill="#1d4ed8" />
          <rect x="5" y="5" width="5" height="6" fill="#3b82f6" />
          <rect x="6" y="5" width="2" height="2" fill="#93c5fd" />
        </>
      );

    case 'glowstone':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#ca8a04" />
          <rect x="4" y="4" width="4" height="4" fill="#fef08a" />
          <rect x="8" y="8" width="4" height="4" fill="#fde047" />
        </>
      );

    case 'ender_pearl':
      return wrap(
        <>
          <rect x="4" y="3" width="8" height="10" fill="#0f766e" />
          <rect x="3" y="4" width="10" height="8" fill="#14b8a6" />
          <rect x="5" y="5" width="5" height="5" fill="#0d9488" />
          <rect x="5" y="5" width="2" height="2" fill="#99f6e4" />
        </>
      );

    case 'xp_bottle':
      return wrap(
        <>
          <rect x="6" y="2" width="4" height="2" fill="#855e42" />
          <rect x="5" y="4" width="6" height="2" fill="#cbd5e1" />
          <rect x="4" y="6" width="8" height="7" fill="#a3e635" />
          <rect x="6" y="7" width="3" height="4" fill="#fef08a" />
        </>
      );

    case 'nether_wart':
      return wrap(
        <>
          <rect x="4" y="4" width="8" height="6" fill="#991b1b" />
          <rect x="5" y="5" width="6" height="4" fill="#dc2626" />
          <rect x="6" y="10" width="4" height="3" fill="#7f1d1d" />
        </>
      );

    case 'rabbit_foot':
    case 'scute':
      return wrap(
        <>
          <rect
            x="4"
            y="4"
            width="8"
            height="8"
            fill={id === 'scute' ? '#4ade80' : '#d6b48c'}
          />
          <rect
            x="5"
            y="5"
            width="5"
            height="5"
            fill={id === 'scute' ? '#22c55e' : '#f3e3ce'}
          />
        </>
      );

    case 'diamond_sword':
    case 'iron_sword': {
      const blade = id === 'diamond_sword' ? '#22d3ee' : '#e2e8f0';
      return wrap(
        <>
          <rect x="11" y="2" width="3" height="3" fill={blade} />
          <rect x="9" y="4" width="3" height="3" fill={blade} />
          <rect x="7" y="6" width="3" height="3" fill={blade} />
          <rect x="4" y="8" width="5" height="2" fill="#6b4423" />
          <rect x="3" y="11" width="3" height="3" fill="#855e42" />
        </>
      );
    }

    case 'diamond_tool':
    case 'iron_tool':
    case 'stone_tool': {
      const headCol =
        id === 'diamond_tool' ? '#22d3ee' : id === 'iron_tool' ? '#e2e8f0' : '#94a3b8';
      return wrap(
        <>
          <rect x="5" y="2" width="7" height="3" fill={headCol} />
          <rect x="10" y="4" width="3" height="5" fill={headCol} />
          <rect x="7" y="5" width="2" height="2" fill="#855e42" />
          <rect x="5" y="7" width="2" height="2" fill="#855e42" />
          <rect x="3" y="9" width="2" height="3" fill="#6b4423" />
        </>
      );
    }

    case 'map':
    case 'globe':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#d6c5a7" />
          <rect x="3" y="3" width="10" height="10" fill="#efe3cd" />
          <rect x="4" y="4" width="4" height="4" fill="#38bdf8" />
          <rect x="7" y="7" width="4" height="4" fill="#4ade80" />
          <rect x="9" y="4" width="2" height="2" fill="#ef4444" />
        </>
      );

    case 'item_frame':
    case 'painting':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#855e42" />
          <rect
            x="4"
            y="4"
            width="8"
            height="8"
            fill={id === 'painting' ? '#38bdf8' : '#b45309'}
          />
          {id === 'painting' && <rect x="4" y="9" width="8" height="3" fill="#22c55e" />}
        </>
      );

    case 'banner':
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="11" fill="#3b82f6" />
          <rect x="4" y="2" width="8" height="2" fill="#855e42" />
          <rect x="6" y="5" width="4" height="4" fill="#facc15" />
        </>
      );

    case 'raw_meat':
    case 'cooked_meat': {
      const c1 = id === 'cooked_meat' ? '#9a4a24' : '#f472b6';
      const c2 = id === 'cooked_meat' ? '#6b2f14' : '#fb7185';
      return wrap(
        <>
          <rect x="3" y="4" width="10" height="8" fill={c2} />
          <rect x="4" y="5" width="8" height="6" fill={c1} />
          <rect x="5" y="6" width="3" height="2" fill="#fde68a" />
        </>
      );
    }

    case 'kelp':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#1e3a24" />
          <rect x="2" y="6" width="12" height="3" fill="#855e42" />
          <rect x="5" y="3" width="3" height="2" fill="#365314" />
        </>
      );

    case 'sweet_berries':
      return wrap(
        <>
          <rect x="5" y="3" width="6" height="4" fill="#16a34a" />
          <rect x="4" y="7" width="3" height="3" fill="#dc2626" />
          <rect x="9" y="7" width="3" height="3" fill="#dc2626" />
          <rect x="6" y="10" width="4" height="3" fill="#ef4444" />
        </>
      );

    case 'raw_fish':
    case 'cooked_fish': {
      const fCol = id === 'cooked_fish' ? '#c27849' : '#94a3b8';
      return wrap(
        <>
          <rect x="4" y="5" width="8" height="6" fill={fCol} />
          <rect x="2" y="6" width="2" height="4" fill={fCol} />
          <rect x="12" y="4" width="2" height="8" fill={fCol} />
          <rect x="5" y="6" width="1" height="1" fill="#09090b" />
        </>
      );
    }

    case 'campfire':
      return wrap(
        <>
          <rect x="2" y="10" width="12" height="3" fill="#78350f" />
          <rect x="5" y="5" width="6" height="6" fill="#f97316" />
          <rect x="6" y="4" width="4" height="5" fill="#facc15" />
        </>
      );

    case 'fishing_rod':
      return wrap(
        <>
          <rect x="10" y="3" width="2" height="2" fill="#855e42" />
          <rect x="8" y="5" width="2" height="2" fill="#855e42" />
          <rect x="6" y="7" width="2" height="2" fill="#855e42" />
          <rect x="4" y="9" width="2" height="4" fill="#6b4423" />
          <rect x="11" y="5" width="1" height="7" fill="#e2e8f0" />
          <rect x="10" y="11" width="2" height="2" fill="#ef4444" />
        </>
      );

    case 'boat':
      return wrap(
        <>
          <rect x="2" y="7" width="12" height="5" fill="#9c6635" />
          <rect x="4" y="8" width="8" height="2" fill="#6b4423" />
          <rect x="3" y="11" width="10" height="2" fill="#7c4f27" />
        </>
      );

    case 'leather':
    case 'rabbit_hide':
    case 'saddle':
    case 'horse_armor':
      return wrap(
        <>
          <rect x="3" y="4" width="10" height="8" fill="#9a4b24" />
          <rect x="4" y="5" width="8" height="6" fill="#b85d2c" />
          {id === 'saddle' && <rect x="6" y="8" width="4" height="3" fill="#475569" />}
        </>
      );

    case 'brick':
      return wrap(
        <>
          <rect x="2" y="3" width="12" height="10" fill="#cbd5e1" />
          <rect x="3" y="4" width="4" height="3" fill="#b91c1c" />
          <rect x="8" y="4" width="5" height="3" fill="#dc2626" />
          <rect x="3" y="8" width="6" height="4" fill="#dc2626" />
          <rect x="10" y="8" width="3" height="4" fill="#b91c1c" />
        </>
      );

    case 'quartz':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#e2e8f0" />
          <rect x="3" y="3" width="10" height="10" fill="#f8fafc" />
          <rect x="5" y="5" width="6" height="6" fill="#e7e5e4" />
        </>
      );

    case 'terracotta':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#c2410c" />
          <rect x="4" y="4" width="8" height="8" fill="#fb923c" />
          <rect x="6" y="6" width="4" height="4" fill="#38bdf8" />
        </>
      );

    case 'wool':
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="12" fill="#e2e8f0" />
          <rect x="3" y="3" width="10" height="10" fill="#f8fafc" />
          <rect x="5" y="5" width="2" height="2" fill="#cbd5e1" />
          <rect x="9" y="8" width="2" height="2" fill="#cbd5e1" />
        </>
      );

    case 'dye':
      return wrap(
        <>
          <rect x="4" y="4" width="8" height="8" fill="#ec4899" />
          <rect x="5" y="5" width="6" height="6" fill="#f472b6" />
          <rect x="6" y="6" width="2" height="2" fill="#fbcfe8" />
        </>
      );

    case 'shears':
      return wrap(
        <>
          <rect x="3" y="9" width="4" height="4" fill="#cbd5e1" />
          <rect x="9" y="9" width="4" height="4" fill="#cbd5e1" />
          <rect x="6" y="6" width="4" height="4" fill="#64748b" />
          <rect x="4" y="3" width="3" height="4" fill="#e2e8f0" />
          <rect x="9" y="3" width="3" height="4" fill="#e2e8f0" />
        </>
      );

    case 'bed':
      return wrap(
        <>
          <rect x="2" y="7" width="12" height="5" fill="#dc2626" />
          <rect x="2" y="7" width="4" height="3" fill="#f8fafc" />
          <rect x="2" y="11" width="12" height="2" fill="#855e42" />
        </>
      );

    default:
      return wrap(<rect x="3" y="3" width="10" height="10" fill="#94a3b8" />);
  }
}
