import { WIKI_MOB_MAP } from '../data/mobs/wikiMobs';

interface MobAvatarIconProps {
  mobId: string;
  size?: number;
  className?: string;
}

function hex(n: number) {
  return `#${n.toString(16).padStart(6, '0')}`;
}

/**
 * Crisp 16x16 original pixel-art SVG portraits for all 10 playable mobs & upcoming roster.
 */
export function MobAvatarIcon({ mobId, size = 56, className = '' }: MobAvatarIconProps) {
  if (mobId === 'zombie') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#42783c" />
        <rect width="16" height="3" fill="#21401e" />
        <rect x="2" y="3" width="3" height="1" fill="#21401e" />
        <rect x="11" y="3" width="3" height="2" fill="#21401e" />
        <rect x="3" y="6" width="3" height="3" fill="#101a11" />
        <rect x="4" y="7" width="1" height="1" fill="#9dff4d" />
        <rect x="10" y="6" width="3" height="3" fill="#101a11" />
        <rect x="11" y="7" width="1" height="1" fill="#9dff4d" />
        <rect x="5" y="11" width="6" height="3" fill="#142414" />
        <rect x="6" y="11" width="1" height="1" fill="#dcebc8" />
        <rect x="9" y="11" width="1" height="1" fill="#dcebc8" />
      </svg>
    );
  }

  if (mobId === 'drowned') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#2b6e68" />
        <rect width="16" height="3" fill="#1b4744" />
        <rect x="1" y="4" width="2" height="3" fill="#47bfb3" />
        <rect x="13" y="9" width="2" height="4" fill="#47bfb3" />
        <rect x="3" y="6" width="3" height="3" fill="#0d2625" />
        <rect x="4" y="7" width="2" height="1" fill="#52fff4" />
        <rect x="10" y="6" width="3" height="3" fill="#0d2625" />
        <rect x="10" y="7" width="2" height="1" fill="#52fff4" />
        <rect x="5" y="11" width="6" height="3" fill="#0f2e2c" />
        <rect x="6" y="12" width="4" height="1" fill="#52fff4" />
      </svg>
    );
  }

  if (mobId === 'husk') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#9c895e" />
        <rect width="16" height="3" fill="#6e5c3a" />
        <rect x="0" y="12" width="16" height="4" fill="#7d6b47" />
        <rect x="3" y="6" width="3" height="3" fill="#261f14" />
        <rect x="4" y="7" width="1" height="1" fill="#ffd25c" />
        <rect x="10" y="6" width="3" height="3" fill="#261f14" />
        <rect x="11" y="7" width="1" height="1" fill="#ffd25c" />
        <rect x="5" y="11" width="6" height="2" fill="#3b3120" />
      </svg>
    );
  }

  if (mobId === 'zombie-villager') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#547a44" />
        <rect width="16" height="2" fill="#344f29" />
        <rect x="2" y="4" width="12" height="1" fill="#253b1d" />
        <rect x="3" y="5" width="3" height="3" fill="#182414" />
        <rect x="4" y="6" width="2" height="1" fill="#ff6647" />
        <rect x="10" y="5" width="3" height="3" fill="#182414" />
        <rect x="10" y="6" width="2" height="1" fill="#ff6647" />
        <rect x="6" y="8" width="4" height="5" fill="#466638" />
        <rect x="6" y="12" width="4" height="1" fill="#324a28" />
      </svg>
    );
  }

  if (mobId === 'skeleton') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#d2dbe3" />
        <rect x="10" y="2" width="1" height="3" fill="#687380" />
        <rect x="2" y="6" width="4" height="3" fill="#121620" />
        <rect x="3" y="7" width="2" height="1" fill="#99f0ff" />
        <rect x="10" y="6" width="4" height="3" fill="#121620" />
        <rect x="11" y="7" width="2" height="1" fill="#99f0ff" />
        <rect x="7" y="9" width="2" height="2" fill="#262c3a" />
        <rect x="3" y="12" width="10" height="2" fill="#181d29" />
        <rect x="5" y="12" width="1" height="2" fill="#dce3eb" />
        <rect x="8" y="12" width="1" height="2" fill="#dce3eb" />
        <rect x="11" y="12" width="1" height="2" fill="#dce3eb" />
      </svg>
    );
  }

  if (mobId === 'stray') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#96b9cf" />
        <rect width="16" height="4" fill="#3f5d73" />
        <rect x="0" y="4" width="2" height="12" fill="#3f5d73" />
        <rect x="14" y="4" width="2" height="12" fill="#3f5d73" />
        <rect x="3" y="6" width="3" height="3" fill="#111d29" />
        <rect x="4" y="7" width="2" height="1" fill="#e0f7ff" />
        <rect x="10" y="6" width="3" height="3" fill="#111d29" />
        <rect x="10" y="7" width="2" height="1" fill="#e0f7ff" />
        <rect x="4" y="12" width="8" height="2" fill="#1d2f40" />
      </svg>
    );
  }

  if (mobId === 'wither-skeleton') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#2b2d36" />
        <rect x="0" y="0" width="16" height="2" fill="#1d1e24" />
        <rect x="2" y="6" width="4" height="3" fill="#0c0d12" />
        <rect x="3" y="7" width="2" height="1" fill="#cbd5e1" />
        <rect x="10" y="6" width="4" height="3" fill="#0c0d12" />
        <rect x="11" y="7" width="2" height="1" fill="#cbd5e1" />
        <rect x="7" y="9" width="2" height="2" fill="#17181f" />
        <rect x="3" y="12" width="10" height="2" fill="#0f1017" />
        <rect x="5" y="12" width="1" height="2" fill="#444754" />
        <rect x="8" y="12" width="1" height="2" fill="#444754" />
      </svg>
    );
  }

  if (mobId === 'bogged') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#92ab82" />
        <rect x="1" y="0" width="5" height="3" fill="#c92a2a" />
        <rect x="2" y="1" width="1" height="1" fill="#ffffff" />
        <rect x="10" y="0" width="4" height="2" fill="#7d5636" />
        <rect x="2" y="6" width="4" height="3" fill="#141f14" />
        <rect x="3" y="7" width="2" height="1" fill="#a3e635" />
        <rect x="10" y="6" width="4" height="3" fill="#141f14" />
        <rect x="11" y="7" width="2" height="1" fill="#a3e635" />
        <rect x="3" y="12" width="10" height="2" fill="#1e2b1d" />
      </svg>
    );
  }

  if (mobId === 'creeper') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#3da337" />
        <rect x="2" y="2" width="3" height="2" fill="#52bd4a" />
        <rect x="11" y="10" width="3" height="3" fill="#2c7a27" />
        <rect x="3" y="5" width="3" height="3" fill="#0d170d" />
        <rect x="10" y="5" width="3" height="3" fill="#0d170d" />
        <rect x="6" y="8" width="4" height="3" fill="#0d170d" />
        <rect x="4" y="10" width="2" height="4" fill="#0d170d" />
        <rect x="10" y="10" width="2" height="4" fill="#0d170d" />
      </svg>
    );
  }

  if (mobId === 'enderman') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#15131f" />
        <rect x="1" y="7" width="5" height="2" fill="#f0abfc" />
        <rect x="3" y="7" width="2" height="2" fill="#c026d3" />
        <rect x="10" y="7" width="5" height="2" fill="#f0abfc" />
        <rect x="11" y="7" width="2" height="2" fill="#c026d3" />
      </svg>
    );
  }

  if (mobId === 'wolf') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#cfd6de" />
        <rect x="1" y="1" width="3" height="3" fill="#9aa4b0" />
        <rect x="12" y="1" width="3" height="3" fill="#9aa4b0" />
        <rect x="3" y="6" width="2" height="2" fill="#161b24" />
        <rect x="11" y="6" width="2" height="2" fill="#161b24" />
        <rect x="5" y="9" width="6" height="5" fill="#e6edf5" />
        <rect x="6" y="9" width="4" height="2" fill="#1a1f29" />
      </svg>
    );
  }

  if (mobId === 'bee') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#facc15" />
        <rect x="0" y="0" width="16" height="3" fill="#3b2611" />
        <rect x="2" y="6" width="3" height="4" fill="#18120c" />
        <rect x="3" y="6" width="1" height="2" fill="#7dd3fc" />
        <rect x="11" y="6" width="3" height="4" fill="#18120c" />
        <rect x="12" y="6" width="1" height="2" fill="#7dd3fc" />
      </svg>
    );
  }

  if (mobId === 'villager') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#c99c77" />
        <rect width="16" height="3" fill="#593b25" />
        <rect x="2" y="5" width="12" height="1" fill="#3b2416" />
        <rect x="3" y="6" width="3" height="2" fill="#2d9954" />
        <rect x="10" y="6" width="3" height="2" fill="#2d9954" />
        <rect x="6" y="8" width="4" height="5" fill="#b38460" />
      </svg>
    );
  }

  if (mobId === 'iron-golem') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#d9d4cc" />
        <rect x="0" y="0" width="4" height="4" fill="#4f7d3a" />
        <rect x="12" y="1" width="4" height="2" fill="#4f7d3a" />
        <rect x="1" y="5" width="14" height="2" fill="#8c8478" />
        <rect x="2" y="7" width="3" height="2" fill="#261918" />
        <rect x="3" y="7" width="2" height="1" fill="#ef4444" />
        <rect x="11" y="7" width="3" height="2" fill="#261918" />
        <rect x="11" y="7" width="2" height="1" fill="#ef4444" />
        <rect x="6" y="8" width="4" height="6" fill="#bcb5aa" />
        <rect x="6" y="13" width="4" height="1" fill="#8c8478" />
      </svg>
    );
  }

  if (mobId === 'pig') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#f4a4b4" />
        <rect x="0" y="0" width="3" height="3" fill="#d97d90" />
        <rect x="13" y="0" width="3" height="3" fill="#d97d90" />
        <rect x="1" y="6" width="2" height="2" fill="#1f171a" />
        <rect x="3" y="6" width="2" height="2" fill="#ffffff" />
        <rect x="11" y="6" width="2" height="2" fill="#ffffff" />
        <rect x="13" y="6" width="2" height="2" fill="#1f171a" />
        <rect x="4" y="9" width="8" height="5" fill="#f7b8c4" />
        <rect x="5" y="10" width="2" height="2" fill="#6b3441" />
        <rect x="9" y="10" width="2" height="2" fill="#6b3441" />
      </svg>
    );
  }

  if (mobId === 'cow') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#5c3d28" />
        <rect x="0" y="0" width="2" height="3" fill="#b5aca0" />
        <rect x="14" y="0" width="2" height="3" fill="#b5aca0" />
        <rect x="5" y="1" width="6" height="5" fill="#ebe6df" />
        <rect x="2" y="6" width="2" height="2" fill="#14110f" />
        <rect x="12" y="6" width="2" height="2" fill="#14110f" />
        <rect x="3" y="10" width="10" height="5" fill="#c8b8a8" />
        <rect x="4" y="11" width="2" height="2" fill="#3b2b20" />
        <rect x="10" y="11" width="2" height="2" fill="#3b2b20" />
      </svg>
    );
  }

  if (mobId === 'cat') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill="#eb8c34" />
        <rect x="1" y="0" width="3" height="3" fill="#b85b18" />
        <rect x="12" y="0" width="3" height="3" fill="#b85b18" />
        <rect x="6" y="1" width="4" height="2" fill="#b85b18" />
        <rect x="2" y="6" width="3" height="2" fill="#4ade80" />
        <rect x="3" y="6" width="1" height="2" fill="#121c15" />
        <rect x="11" y="6" width="3" height="2" fill="#4ade80" />
        <rect x="12" y="6" width="1" height="2" fill="#121c15" />
        <rect x="5" y="10" width="6" height="4" fill="#fef3c7" />
        <rect x="7" y="10" width="2" height="1" fill="#f472b6" />
      </svg>
    );
  }

  // Procedural crisp 16x16 blocky face portrait for all 49 Minecraft Wiki mobs!
  const wiki = WIKI_MOB_MAP[mobId];
  if (wiki) {
    const m = wiki.model;
    const p = hex(m.primary);
    const s = hex(m.secondary);
    const a = hex(m.accent);
    const e = hex(m.eye);

    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
        <rect width="16" height="16" fill={p} />
        <rect width="16" height="3" fill={s} />

        {/* Ears / Horns / Hat / Mushrooms / Sculk */}
        {(m.feature === 'horns' || m.feature === 'sculk') && (
          <>
            <rect x="0" y="0" width="3" height="4" fill={a} />
            <rect x="13" y="0" width="3" height="4" fill={a} />
          </>
        )}
        {m.feature === 'ears' && (
          <>
            <rect x="1" y="0" width="3" height="3" fill={a} />
            <rect x="12" y="0" width="3" height="3" fill={a} />
          </>
        )}
        {m.feature === 'mushrooms' && (
          <>
            <rect x="1" y="0" width="5" height="3" fill={a} />
            <rect x="2" y="1" width="1" height="1" fill="#ffffff" />
            <rect x="10" y="0" width="4" height="2" fill={a} />
          </>
        )}
        {m.feature === 'hat' && (
          <>
            <rect x="0" y="0" width="16" height="4" fill={s} />
            <rect x="4" y="2" width="8" height="2" fill={a} />
          </>
        )}

        {/* Species & Archetype-specific Eyes & Mouth */}
        {mobId === 'wandering-trader' ? (
          <>
            {/* Authentic Blue-Hooded Gold-Trimmed Villager Wandering Trader Icon! */}
            <rect width="16" height="16" fill="#c99c77" />
            <rect x="0" y="0" width="16" height="3" fill="#1d4ed8" />
            <rect x="0" y="3" width="16" height="1" fill="#facc15" />
            <rect x="0" y="0" width="2" height="16" fill="#1d4ed8" />
            <rect x="14" y="0" width="2" height="16" fill="#1d4ed8" />
            <rect x="2" y="6" width="12" height="2" fill="#472c1a" />
            <rect x="2" y="8" width="4" height="2" fill="#f8fafc" />
            <rect x="10" y="8" width="4" height="2" fill="#f8fafc" />
            <rect x="4" y="8" width="2" height="2" fill="#22a854" />
            <rect x="10" y="8" width="2" height="2" fill="#22a854" />
            <rect x="6" y="10" width="4" height="5" fill="#b3835e" />
            <rect x="7" y="10" width="2" height="4" fill="#d4a782" />
          </>
        ) : mobId === 'witch' ? (
          <>
            <rect width="16" height="16" fill="#c99c77" />
            <rect x="0" y="0" width="16" height="4" fill="#1e293b" />
            <rect x="3" y="3" width="10" height="1" fill="#22c55e" />
            <rect x="2" y="6" width="12" height="2" fill="#472c1a" />
            <rect x="2" y="8" width="4" height="2" fill="#f8fafc" />
            <rect x="10" y="8" width="4" height="2" fill="#f8fafc" />
            <rect x="4" y="8" width="2" height="2" fill="#7c3aed" />
            <rect x="10" y="8" width="2" height="2" fill="#7c3aed" />
            <rect x="6" y="10" width="4" height="5" fill="#b3835e" />
            <rect x="9" y="12" width="1" height="1" fill="#3f6212" />
          </>
        ) : mobId === 'pillager' || mobId === 'vindicator' || mobId === 'evoker' ? (
          <>
            <rect width="16" height="16" fill="#8f969c" />
            <rect x="2" y="5" width="12" height="2" fill="#262b33" />
            <rect x="2" y="7" width="4" height="2" fill="#f8fafc" />
            <rect x="10" y="7" width="4" height="2" fill="#f8fafc" />
            <rect x="4" y="7" width="2" height="2" fill={e} />
            <rect x="10" y="7" width="2" height="2" fill={e} />
            <rect x="6" y="9" width="4" height="5" fill="#787f85" />
          </>
        ) : mobId === 'skeleton-horse' ? (
          <>
            <rect width="16" height="16" fill="#d8dfe6" />
            <rect x="2" y="5" width="4" height="3" fill="#181c24" />
            <rect x="10" y="5" width="4" height="3" fill="#181c24" />
            <rect x="6" y="9" width="4" height="2" fill="#475569" />
            <rect x="3" y="12" width="10" height="2" fill="#181c24" />
          </>
        ) : mobId === 'sheep' ? (
          <>
            <rect width="16" height="16" fill="#d9c2ad" />
            <rect x="0" y="0" width="16" height="4" fill="#f3f5f8" />
            <rect x="1" y="6" width="2" height="2" fill="#18181b" />
            <rect x="3" y="6" width="2" height="2" fill="#ffffff" />
            <rect x="11" y="6" width="2" height="2" fill="#ffffff" />
            <rect x="13" y="6" width="2" height="2" fill="#18181b" />
            <rect x="5" y="10" width="6" height="4" fill="#e8b4ba" />
          </>
        ) : mobId === 'ender-dragon' ? (
          <>
            <rect width="16" height="16" fill="#1e1a2b" />
            <rect x="0" y="0" width="16" height="2" fill="#524c66" />
            <rect x="1" y="5" width="5" height="3" fill="#f5d0fe" />
            <rect x="10" y="5" width="5" height="3" fill="#f5d0fe" />
            <rect x="3" y="5" width="2" height="3" fill="#d946ef" />
            <rect x="11" y="5" width="2" height="3" fill="#d946ef" />
            <rect x="4" y="11" width="8" height="3" fill="#322c45" />
            <rect x="5" y="12" width="2" height="1" fill="#69637d" />
            <rect x="9" y="12" width="2" height="1" fill="#69637d" />
          </>
        ) : mobId === 'ghast' ? (
          <>
            <rect width="16" height="16" fill="#f1f5f9" />
            <rect x="2" y="6" width="4" height="2" fill="#272c36" />
            <rect x="10" y="6" width="4" height="2" fill="#272c36" />
            <rect x="2" y="8" width="2" height="6" fill="#94a3b8" />
            <rect x="12" y="8" width="2" height="6" fill="#94a3b8" />
            <rect x="6" y="11" width="4" height="3" fill="#525a6b" />
          </>
        ) : mobId === 'piglin' || mobId === 'piglin-brute' ? (
          <>
            <rect width="16" height="16" fill="#e8a88a" />
            {mobId === 'piglin-brute' && (
              <>
                <rect x="2" y="2" width="2" height="7" fill="#7f1d1d" />
                <rect x="3" y="4" width="1" height="4" fill="#991b1b" />
              </>
            )}
            <rect x="2" y="5" width="3" height="2" fill="#f8fafc" />
            <rect x="11" y="5" width="3" height="2" fill="#f8fafc" />
            <rect x="3" y="5" width="2" height="2" fill="#1c1917" />
            <rect x="11" y="5" width="2" height="2" fill="#1c1917" />
            <rect x="4" y="8" width="8" height="5" fill="#d99173" />
            <rect x="5" y="9" width="2" height="2" fill="#4a231c" />
            <rect x="9" y="9" width="2" height="2" fill="#4a231c" />
            <rect x="3" y="12" width="2" height="3" fill="#f8fafc" />
            <rect x="11" y="12" width="2" height="3" fill="#f8fafc" />
          </>
        ) : mobId === 'zombified-piglin' ? (
          <>
            <rect width="16" height="16" fill="#d6969d" />
            <rect x="9" y="0" width="7" height="16" fill="#5c7a38" />
            <rect x="10" y="2" width="4" height="4" fill="#ebe6d8" />
            <rect x="2" y="5" width="3" height="2" fill="#18181b" />
            <rect x="11" y="5" width="3" height="2" fill="#18181b" />
            <rect x="12" y="5" width="1" height="2" fill="#e2e8f0" />
            <rect x="4" y="8" width="8" height="5" fill="#c28088" />
            <rect x="5" y="9" width="2" height="2" fill="#3b1d24" />
            <rect x="9" y="9" width="2" height="2" fill="#3b1d24" />
          </>
        ) : mobId === 'frog' ? (
          <>
            <rect width="16" height="16" fill="#d07428" />
            <rect x="1" y="1" width="4" height="4" fill="#c2651f" />
            <rect x="11" y="1" width="4" height="4" fill="#c2651f" />
            <rect x="2" y="2" width="2" height="2" fill="#18181b" />
            <rect x="12" y="2" width="2" height="2" fill="#18181b" />
            <rect x="2" y="9" width="12" height="1" fill="#7c2d12" />
            <rect x="2" y="10" width="12" height="5" fill="#f2e3b8" />
          </>
        ) : mobId === 'rabbit' ? (
          <>
            <rect width="16" height="16" fill="#9c7248" />
            <rect x="2" y="0" width="3" height="4" fill="#855e38" />
            <rect x="11" y="0" width="3" height="4" fill="#855e38" />
            <rect x="3" y="1" width="1" height="2" fill="#e8b4b8" />
            <rect x="12" y="1" width="1" height="2" fill="#e8b4b8" />
            <rect x="2" y="6" width="3" height="3" fill="#7f1d1d" />
            <rect x="11" y="6" width="3" height="3" fill="#7f1d1d" />
            <rect x="3" y="6" width="1" height="1" fill="#fca5a5" />
            <rect x="12" y="6" width="1" height="1" fill="#fca5a5" />
            <rect x="6" y="10" width="4" height="2" fill="#f472b6" />
          </>
        ) : mobId === 'ocelot' ? (
          <>
            <rect width="16" height="16" fill="#eab543" />
            <rect x="2" y="1" width="3" height="2" fill="#784421" />
            <rect x="11" y="1" width="3" height="2" fill="#784421" />
            <rect x="2" y="6" width="4" height="3" fill="#4ade80" />
            <rect x="10" y="6" width="4" height="3" fill="#4ade80" />
            <rect x="3" y="6" width="2" height="3" fill="#0f1712" />
            <rect x="11" y="6" width="2" height="3" fill="#0f1712" />
            <rect x="4" y="10" width="8" height="5" fill="#fef3c7" />
            <rect x="7" y="10" width="2" height="2" fill="#f472b6" />
          </>
        ) : mobId === 'hoglin' ? (
          <>
            <rect width="16" height="16" fill="#c27762" />
            <rect x="0" y="0" width="16" height="3" fill="#eae0d0" />
            <rect x="2" y="5" width="3" height="2" fill="#f8fafc" />
            <rect x="11" y="5" width="3" height="2" fill="#f8fafc" />
            <rect x="3" y="5" width="2" height="2" fill="#18181b" />
            <rect x="11" y="5" width="2" height="2" fill="#18181b" />
            <rect x="1" y="8" width="2" height="6" fill="#f8fafc" />
            <rect x="13" y="8" width="2" height="6" fill="#f8fafc" />
            <rect x="4" y="9" width="8" height="4" fill="#8a4c3d" />
            <rect x="5" y="10" width="2" height="2" fill="#3b1d18" />
            <rect x="9" y="10" width="2" height="2" fill="#3b1d18" />
          </>
        ) : mobId === 'pufferfish' ? (
          <>
            <rect width="16" height="16" fill="#f5c842" />
            <rect x="0" y="0" width="16" height="2" fill="#eab308" />
            <rect x="0" y="14" width="16" height="2" fill="#fef3c7" />
            <rect x="2" y="5" width="4" height="4" fill="#f8fafc" />
            <rect x="10" y="5" width="4" height="4" fill="#f8fafc" />
            <rect x="3" y="6" width="2" height="2" fill="#18181b" />
            <rect x="11" y="6" width="2" height="2" fill="#18181b" />
            <rect x="6" y="11" width="4" height="2" fill="#f472b6" />
          </>
        ) : mobId === 'blaze' ? (
          <>
            <rect width="16" height="16" fill="#f59e0b" />
            <rect x="0" y="0" width="16" height="4" fill="#9a3412" />
            <rect x="2" y="6" width="4" height="3" fill="#431407" />
            <rect x="10" y="6" width="4" height="3" fill="#431407" />
            <rect x="3" y="7" width="2" height="2" fill="#fef08a" />
            <rect x="11" y="7" width="2" height="2" fill="#fef08a" />
          </>
        ) : mobId === 'phantom' ? (
          <>
            <rect x="2" y="0" width="12" height="4" fill="#d4ccb4" />
            <rect x="6" y="4" width="4" height="5" fill="#d4ccb4" />
            <rect x="1" y="5" width="5" height="4" fill="#141c2e" />
            <rect x="10" y="5" width="5" height="4" fill="#141c2e" />
            <rect x="2" y="6" width="3" height="2" fill="#22e85b" />
            <rect x="11" y="6" width="3" height="2" fill="#22e85b" />
            <rect x="3" y="6" width="1" height="1" fill="#c4ffd4" />
            <rect x="12" y="6" width="1" height="1" fill="#c4ffd4" />
          </>
        ) : mobId === 'allay' ? (
          <>
            <rect x="3" y="6" width="3" height="5" fill="#e0faff" />
            <rect x="10" y="6" width="3" height="5" fill="#e0faff" />
            <rect x="4" y="7" width="1" height="3" fill="#ffffff" />
            <rect x="11" y="7" width="1" height="3" fill="#ffffff" />
          </>
        ) : mobId === 'creaking' ? (
          <>
            <rect x="2" y="4" width="3" height="2" fill="#f97316" />
            <rect x="10" y="5" width="3" height="2" fill="#f97316" />
            <rect x="5" y="9" width="3" height="2" fill="#f97316" />
            <rect x="3" y="4" width="1" height="1" fill="#fef08a" />
            <rect x="11" y="5" width="1" height="1" fill="#fef08a" />
            <rect x="6" y="9" width="1" height="1" fill="#fef08a" />
          </>
        ) : mobId === 'panda' ? (
          <>
            <rect x="1" y="4" width="5" height="5" fill="#18181b" />
            <rect x="10" y="4" width="5" height="5" fill="#18181b" />
            <rect x="3" y="6" width="1" height="1" fill="#f8fafc" />
            <rect x="12" y="6" width="1" height="1" fill="#f8fafc" />
            <rect x="6" y="10" width="4" height="3" fill="#27272a" />
          </>
        ) : mobId === 'bee' ? (
          <>
            <rect x="0" y="0" width="16" height="3" fill="#3b2611" />
            <rect x="2" y="5" width="3" height="5" fill="#14100c" />
            <rect x="11" y="5" width="3" height="5" fill="#14100c" />
            <rect x="3" y="5" width="1" height="2" fill="#7dd3fc" />
            <rect x="12" y="5" width="1" height="2" fill="#7dd3fc" />
          </>
        ) : mobId === 'breeze' ? (
          <>
            <rect x="1" y="4" width="14" height="2" fill="#e0e7ff" />
            <rect x="3" y="7" width="3" height="2" fill="#facc15" />
            <rect x="10" y="7" width="3" height="2" fill="#facc15" />
          </>
        ) : mobId === 'warden' ? (
          <>
            <rect x="2" y="1" width="12" height="2" fill="#d6d3c4" />
            <rect x="3" y="6" width="10" height="7" fill="#061014" />
            <rect x="4" y="7" width="2" height="5" fill="#2dd4bf" />
            <rect x="10" y="7" width="2" height="5" fill="#2dd4bf" />
          </>
        ) : mobId === 'slime' ? (
          <>
            <rect x="2" y="5" width="3" height="3" fill="#14532d" />
            <rect x="11" y="5" width="3" height="3" fill="#14532d" />
            <rect x="6" y="10" width="2" height="2" fill="#14532d" />
          </>
        ) : mobId === 'strider' ? (
          <>
            <rect x="1" y="9" width="4" height="3" fill="#1c1917" />
            <rect x="11" y="9" width="4" height="3" fill="#1c1917" />
          </>
        ) : m.archetype === 'guardian' ? (
          <>
            <rect x="4" y="4" width="8" height="8" fill="#f8fafc" />
            <rect x="6" y="6" width="4" height="4" fill={e} />
            <rect x="7" y="7" width="2" height="2" fill="#18181b" />
          </>
        ) : m.archetype === 'arachnid' ? (
          <>
            <rect x="2" y="6" width="2" height="2" fill={e} />
            <rect x="5" y="7" width="2" height="2" fill={e} />
            <rect x="9" y="7" width="2" height="2" fill={e} />
            <rect x="12" y="6" width="2" height="2" fill={e} />
            <rect x="5" y="11" width="6" height="2" fill="#111111" />
          </>
        ) : m.archetype === 'boss-wither' ? (
          <>
            <rect width="16" height="16" fill="#18181f" />
            <rect x="2" y="6" width="4" height="2" fill="#f8fafc" />
            <rect x="10" y="6" width="4" height="2" fill="#f8fafc" />
            <rect x="3" y="11" width="10" height="3" fill="#09090d" />
            <rect x="5" y="11" width="1" height="3" fill="#475569" />
            <rect x="8" y="11" width="1" height="3" fill="#475569" />
            <rect x="11" y="11" width="1" height="3" fill="#475569" />
          </>
        ) : (
          <>
            <rect x="2" y="6" width="4" height="3" fill="#0d1117" />
            <rect x="3" y="7" width="2" height="2" fill={e} />
            <rect x="10" y="6" width="4" height="3" fill="#0d1117" />
            <rect x="11" y="7" width="2" height="2" fill={e} />
            <rect x="5" y="11" width="6" height="2" fill={s} />
          </>
        )}
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
      <rect width="16" height="16" fill="#e6edf5" />
      <rect x="2" y="6" width="4" height="2" fill="#2a2f3b" />
      <rect x="10" y="6" width="4" height="2" fill="#2a2f3b" />
      <rect x="3" y="8" width="2" height="3" fill="#94a3b8" />
      <rect x="11" y="8" width="2" height="3" fill="#94a3b8" />
      <rect x="6" y="10" width="4" height="3" fill="#8f202c" />
    </svg>
  );
}
