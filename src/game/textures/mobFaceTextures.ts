import * as THREE from 'three';
import type { WikiModelConfig } from '../../data/mobs/wikiMobs';

const texCache = new Map<string, THREE.CanvasTexture>();

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shiftHex(hexNum: number, delta: number): string {
  const r = Math.max(0, Math.min(255, ((hexNum >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((hexNum >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (hexNum & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

function hexStr(hexNum: number): string {
  return `#${hexNum.toString(16).padStart(6, '0')}`;
}

function makeTex(
  key: string,
  seed: number,
  draw: (ctx: CanvasRenderingContext2D, rand: () => number) => void
): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, seededRand(seed));

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function fillBase(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  hexNum: number,
  spread = 14
) {
  const pal = [
    shiftHex(hexNum, -spread),
    shiftHex(hexNum, -Math.round(spread * 0.45)),
    shiftHex(hexNum, 0),
    shiftHex(hexNum, Math.round(spread * 0.45)),
    shiftHex(hexNum, spread),
  ];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// =========================================================================
// FLAGSHIP MOB DEDICATED 16x16 PIXEL SKINS
// =========================================================================

export function getEndermanSkinTexture(): THREE.CanvasTexture {
  return makeTex('enderman-skin', 901, (ctx, rand) => {
    fillBase(ctx, rand, 0x15131f, 10);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rand() > 0.65 ? '#2b2042' : '#0b0a12';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });
}

export function getIronGolemFaceTexture(): THREE.CanvasTexture {
  return makeTex('golem-face', 902, (ctx, rand) => {
    fillBase(ctx, rand, 0xd4cfc7, 13);
    ctx.fillStyle = '#487535';
    ctx.fillRect(0, 0, 5, 4);
    ctx.fillRect(1, 4, 3, 2);
    ctx.fillStyle = '#5e9446';
    ctx.fillRect(1, 1, 3, 2);
    ctx.fillStyle = '#877f73';
    ctx.fillRect(1, 5, 14, 2);
    ctx.fillStyle = '#635d54';
    ctx.fillRect(1, 7, 14, 1);
    ctx.fillStyle = '#1f1615';
    ctx.fillRect(2, 8, 4, 2);
    ctx.fillRect(10, 8, 4, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, 8, 2, 2);
    ctx.fillRect(11, 8, 2, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(3, 8, 1, 1);
    ctx.fillRect(11, 8, 1, 1);
    ctx.fillStyle = '#736c62';
    ctx.fillRect(4, 14, 8, 1);
  });
}

export function getIronGolemChestTexture(): THREE.CanvasTexture {
  return makeTex('golem-chest', 903, (ctx, rand) => {
    fillBase(ctx, rand, 0xd6d1c9, 13);
    ctx.fillStyle = '#8f877b';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#4a7a36' : '#609648';
      ctx.fillRect(1 + i, 1 + Math.floor(i * 0.8), 3, 2);
    }
    ctx.fillStyle = '#365c26';
    ctx.fillRect(2, 5, 2, 5);
  });
}

export function getPigFaceTexture(): THREE.CanvasTexture {
  return makeTex('pig-face', 904, (ctx, rand) => {
    fillBase(ctx, rand, 0xf2a0b0, 12);
    ctx.fillStyle = '#1f1619';
    ctx.fillRect(0, 6, 2, 2);
    ctx.fillRect(14, 6, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 6, 2, 2);
    ctx.fillRect(12, 6, 2, 2);
    ctx.fillStyle = '#e68c9f';
    ctx.fillRect(1, 10, 2, 2);
    ctx.fillRect(13, 10, 2, 2);
  });
}

export function getPigSnoutTexture(): THREE.CanvasTexture {
  return makeTex('pig-snout', 905, (ctx, rand) => {
    fillBase(ctx, rand, 0xf7b6c4, 10);
    ctx.fillStyle = '#d17b8e';
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillStyle = '#5e2b37';
    ctx.fillRect(3, 6, 3, 5);
    ctx.fillRect(10, 6, 3, 5);
  });
}

export function getCowFaceTexture(): THREE.CanvasTexture {
  return makeTex('cow-face', 906, (ctx, rand) => {
    fillBase(ctx, rand, 0x573a26, 14);
    ctx.fillStyle = '#ece7df';
    ctx.fillRect(6, 1, 4, 6);
    ctx.fillRect(5, 3, 6, 3);
    ctx.fillStyle = '#14100e';
    ctx.fillRect(1, 6, 3, 3);
    ctx.fillRect(12, 6, 3, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, 6, 1, 1);
    ctx.fillRect(13, 6, 1, 1);
    ctx.fillStyle = '#c9b8a7';
    ctx.fillRect(2, 10, 12, 6);
    ctx.fillStyle = '#3b2b20';
    ctx.fillRect(4, 11, 2, 2);
    ctx.fillRect(10, 11, 2, 2);
  });
}

export function getCowBodyTexture(): THREE.CanvasTexture {
  return makeTex('cow-body', 907, (ctx, rand) => {
    fillBase(ctx, rand, 0x573a26, 15);
    ctx.fillStyle = '#ede8e0';
    ctx.fillRect(1, 2, 5, 5);
    ctx.fillRect(2, 7, 3, 2);
    ctx.fillRect(9, 7, 6, 5);
    ctx.fillRect(11, 5, 4, 2);
    ctx.fillRect(4, 12, 4, 3);
  });
}

export function getCatFaceTexture(): THREE.CanvasTexture {
  return makeTex('cat-face', 908, (ctx, rand) => {
    fillBase(ctx, rand, 0xeb8d36, 14);
    ctx.fillStyle = '#b35714';
    ctx.fillRect(5, 0, 2, 4);
    ctx.fillRect(9, 0, 2, 4);
    ctx.fillRect(0, 3, 3, 2);
    ctx.fillRect(13, 3, 3, 2);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillStyle = '#0f1712';
    ctx.fillRect(3, 6, 2, 3);
    ctx.fillRect(11, 6, 2, 3);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(4, 10, 8, 5);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(7, 10, 2, 2);
  });
}

export function getCatBodyTexture(): THREE.CanvasTexture {
  return makeTex('cat-body', 909, (ctx, rand) => {
    fillBase(ctx, rand, 0xeb8d36, 14);
    ctx.fillStyle = '#b35714';
    ctx.fillRect(0, 2, 16, 2);
    ctx.fillRect(0, 7, 16, 2);
    ctx.fillRect(0, 12, 16, 2);
  });
}

export function getWolfFaceTexture(angry: boolean): THREE.CanvasTexture {
  return makeTex(angry ? 'wolf-face-angry' : 'wolf-face', angry ? 911 : 910, (ctx, rand) => {
    fillBase(ctx, rand, angry ? 0xb4bcc7 : 0xd6dce3, 13);
    ctx.fillStyle = angry ? '#636c78' : '#96a0ad';
    ctx.fillRect(0, 0, 16, 4);
    if (angry) {
      ctx.fillStyle = '#2b2f38';
      ctx.fillRect(2, 5, 4, 1);
      ctx.fillRect(10, 5, 4, 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      ctx.fillStyle = '#181d26';
      ctx.fillRect(4, 6, 2, 2);
      ctx.fillRect(10, 6, 2, 2);
    }
    ctx.fillStyle = '#edf1f5';
    ctx.fillRect(3, 10, 10, 5);
  });
}

// =========================================================================
// COMPLETE HAND-CRAFTED 16x16 FACE & BODY LIBRARY FOR ALL 62 WIKI MOBS!
// (ZERO generic "-_-" fallbacks — every single species has its authentic face!)
// =========================================================================

export function getWikiMobFaceTexture(mobId: string, cfg: WikiModelConfig): THREE.CanvasTexture {
  return makeTex(`wiki-face-v2-${mobId}`, mobId.length * 97 + (cfg.primary & 0xfff), (ctx, rand) => {
    const faceBase =
      mobId === 'panda'
        ? 0xf5f5f5
        : mobId === 'sheep'
          ? 0xd9c2ad
          : mobId === 'pillager' || mobId === 'vindicator' || mobId === 'evoker'
            ? 0x8f969c
            : mobId === 'witch' || mobId === 'wandering-trader'
              ? 0xc99c77
              : mobId === 'piglin' || mobId === 'piglin-brute' || mobId === 'zombified-piglin'
                ? 0xe8a88a
                : mobId === 'snow-golem'
                  ? 0xd9731a
                  : mobId === 'phantom'
                    ? 0x3b4d78
                    : mobId === 'shulker'
                      ? 0xe8dfa8
                      : mobId === 'ravager'
                        ? 0x5c6470
                        : mobId === 'vex'
                          ? 0x8d9eb5
                          : mobId === 'slime'
                            ? 0x62d65c
                            : mobId === 'pufferfish'
                              ? 0xf5c842
                              : cfg.primary;

    fillBase(ctx, rand, faceBase, 13);
    const eyeHex = hexStr(cfg.eye);

    // 1. PHANTOM — Authentic pale bone skull cap + blazing neon-green undead eyes!
    if (mobId === 'phantom') {
      // Exposed pale bleached bone forehead & bridge
      ctx.fillStyle = '#d4ccb4';
      ctx.fillRect(2, 0, 12, 4);
      ctx.fillRect(6, 4, 4, 6);
      ctx.fillStyle = '#b5ad96';
      ctx.fillRect(0, 0, 2, 3);
      ctx.fillRect(14, 0, 2, 3);
      // Deep shadowed sockets
      ctx.fillStyle = '#141c2e';
      ctx.fillRect(1, 5, 5, 4);
      ctx.fillRect(10, 5, 5, 4);
      // Blazing neon emerald Phantom eyes!
      ctx.fillStyle = '#22e85b';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#c4ffd4';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
      // Lower shadowy jawline (NO green mouth!)
      ctx.fillStyle = '#24304d';
      ctx.fillRect(2, 12, 12, 4);
      ctx.fillStyle = '#b5ad96';
      ctx.fillRect(4, 13, 2, 2);
      ctx.fillRect(10, 13, 2, 2);
      return;
    }

    // 2. PANDA
    if (mobId === 'panda') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(1, 4, 5, 5);
      ctx.fillRect(10, 4, 5, 5);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
      ctx.fillStyle = '#27272a';
      ctx.fillRect(6, 10, 4, 3);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(7, 13, 2, 1);
      return;
    }

    // 3. BEE
    if (mobId === 'bee') {
      ctx.fillStyle = '#3b2611';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = '#14100c';
      ctx.fillRect(2, 5, 3, 5);
      ctx.fillRect(11, 5, 3, 5);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(3, 5, 1, 2);
      ctx.fillRect(12, 5, 1, 2);
      return;
    }

    // 4. GHAST
    if (mobId === 'ghast') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(2, 8, 2, 6);
      ctx.fillRect(12, 8, 2, 6);
      ctx.fillStyle = '#272c36';
      ctx.fillRect(2, 6, 4, 2);
      ctx.fillRect(10, 6, 4, 2);
      ctx.fillStyle = '#525a6b';
      ctx.fillRect(6, 11, 4, 3);
      return;
    }

    // 5. WARDEN
    if (mobId === 'warden') {
      fillBase(ctx, rand, 0x0c2129, 10);
      ctx.fillStyle = '#d6d3c4';
      ctx.fillRect(2, 1, 12, 2);
      ctx.fillRect(1, 3, 2, 4);
      ctx.fillRect(13, 3, 2, 4);
      ctx.fillStyle = '#061014';
      ctx.fillRect(3, 6, 10, 7);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(4, 7, 2, 5);
      ctx.fillRect(10, 7, 2, 5);
      return;
    }

    // 6. BREEZE
    if (mobId === 'breeze') {
      ctx.fillStyle = '#e0e7ff';
      ctx.fillRect(1, 4, 14, 2);
      ctx.fillRect(0, 5, 3, 2);
      ctx.fillRect(13, 5, 3, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3, 7, 3, 2);
      ctx.fillRect(10, 7, 3, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 7, 1, 1);
      ctx.fillRect(11, 7, 1, 1);
      return;
    }

    // 7. SNOW GOLEM
    if (mobId === 'snow-golem') {
      ctx.fillStyle = '#9c4c0e';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      ctx.fillStyle = '#241205';
      ctx.fillRect(3, 5, 3, 3);
      ctx.fillRect(10, 5, 3, 3);
      ctx.fillRect(3, 10, 10, 3);
      ctx.fillStyle = '#d9731a';
      ctx.fillRect(5, 10, 2, 1);
      ctx.fillRect(9, 10, 2, 1);
      ctx.fillRect(7, 12, 2, 1);
      return;
    }

    // 8. AXOLOTL
    if (mobId === 'axolotl') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      ctx.fillStyle = '#db2777';
      ctx.fillRect(1, 9, 2, 2);
      ctx.fillRect(13, 9, 2, 2);
      ctx.fillStyle = '#9d174d';
      ctx.fillRect(5, 10, 6, 1);
      return;
    }

    // 9. ILLAGERS, WITCH & WANDERING TRADER
    if (mobId === 'wandering-trader' || mobId === 'witch') {
      // Authentic classic Minecraft Villager face (thick brown unibrow + emerald white-sclera eyes!)
      ctx.fillStyle = '#ad7e5a';
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillStyle = '#472c1a';
      ctx.fillRect(2, 6, 12, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 8, 4, 2);
      ctx.fillRect(10, 8, 4, 2);
      ctx.fillStyle = mobId === 'witch' ? '#7c3aed' : '#22a854';
      ctx.fillRect(4, 8, 2, 2);
      ctx.fillRect(10, 8, 2, 2);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(4, 8, 1, 1);
      ctx.fillRect(11, 8, 1, 1);
      ctx.fillStyle = '#734b31';
      ctx.fillRect(5, 14, 6, 1);
      return;
    }
    if (mobId === 'pillager' || mobId === 'vindicator' || mobId === 'evoker') {
      // Iconic Illager grey face with furrowed dark unibrow + white-sclera eyes!
      ctx.fillStyle = '#262b33';
      ctx.fillRect(2, 5, 12, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 7, 4, 2);
      ctx.fillRect(10, 7, 4, 2);
      ctx.fillStyle = eyeHex;
      ctx.fillRect(4, 7, 2, 2);
      ctx.fillRect(10, 7, 2, 2);
      ctx.fillStyle = '#474f59';
      ctx.fillRect(5, 13, 6, 1);
      return;
    }

    // 10. RAVAGER — Armored Illager beast with heavy brow, dark nostrils & iron jaw!
    if (mobId === 'ravager') {
      ctx.fillStyle = '#272c36';
      ctx.fillRect(1, 4, 14, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(2, 6, 4, 2);
      ctx.fillRect(10, 6, 4, 2);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(3, 6, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 12, 16, 4);
      ctx.fillStyle = '#14171f';
      ctx.fillRect(5, 9, 2, 2);
      ctx.fillRect(9, 9, 2, 2);
      return;
    }

    // 11. PIGLINS (Piglin, Piglin Brute, Zombified Piglin)
    if (mobId === 'piglin' || mobId === 'piglin-brute' || mobId === 'zombified-piglin') {
      if (mobId === 'zombified-piglin') {
        ctx.fillStyle = '#65a30d';
        ctx.fillRect(9, 0, 7, 7);
        ctx.fillRect(11, 7, 5, 4);
      }
      if (mobId === 'piglin-brute') {
        ctx.fillStyle = '#5c2620';
        ctx.fillRect(2, 3, 2, 8);
      }
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 6, 1, 2);
      ctx.fillRect(12, 6, 1, 2);
      ctx.fillStyle = '#d98c77';
      ctx.fillRect(4, 9, 8, 5);
      ctx.fillStyle = '#4a231c';
      ctx.fillRect(5, 10, 2, 2);
      ctx.fillRect(9, 10, 2, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 12, 2, 3);
      ctx.fillRect(11, 12, 2, 3);
      return;
    }

    // 12. FOX
    if (mobId === 'fox') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 10, 16, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 7, 2, 2);
      ctx.fillRect(12, 7, 2, 2);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, 7, 2, 2);
      ctx.fillRect(10, 7, 2, 2);
      return;
    }

    // 13. SHEEP — Authentic Minecraft bare tan sheep face framed at top by wool tuft,
    // classic wide-set eyes (white inside, black outside) and soft pink muzzle!
    if (mobId === 'sheep') {
      ctx.fillStyle = '#f3f5f8';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(1, 5, 2, 2);
      ctx.fillRect(13, 5, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 5, 2, 2);
      ctx.fillRect(11, 5, 2, 2);
      // Classic Minecraft Sheep soft pink nose/mouth at bottom center
      ctx.fillStyle = '#e8b4ba';
      ctx.fillRect(5, 10, 6, 4);
      ctx.fillStyle = '#c48d94';
      ctx.fillRect(6, 13, 4, 1);
      return;
    }

    // 14. CHICKEN & PARROT (beak is 3D — clean iconic bird eyes!)
    if (mobId === 'chicken') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 5, 2, 2);
      ctx.fillRect(12, 5, 2, 2);
      return;
    }
    if (mobId === 'parrot') {
      // Classic white Parrot cheek rings around dark eyes!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(1, 5, 4, 4);
      ctx.fillRect(11, 5, 4, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      return;
    }

    // 15. ALLAY & VEX (Cute glowing tall spirit eyes vs angry crimson Vex!)
    if (mobId === 'allay') {
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#e0faff';
      ctx.fillRect(3, 6, 3, 5);
      ctx.fillRect(10, 6, 3, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 7, 1, 3);
      ctx.fillRect(11, 7, 1, 3);
      return;
    }
    if (mobId === 'vex') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(2, 5, 4, 2);
      ctx.fillRect(10, 5, 4, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(3, 7, 3, 2);
      ctx.fillRect(10, 7, 3, 2);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(4, 7, 1, 1);
      ctx.fillRect(11, 7, 1, 1);
      return;
    }

    // 16. CREAKING — Iconic 3 asymmetrical glowing orange eyes in dark pale-oak bark!
    if (mobId === 'creaking') {
      fillBase(ctx, rand, 0x4a4540, 12);
      ctx.fillStyle = '#292524';
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      // 3 Glowing Orange Creaking Eyes!
      ctx.fillStyle = '#f97316';
      ctx.fillRect(2, 4, 3, 2);
      ctx.fillRect(10, 5, 3, 2);
      ctx.fillRect(5, 9, 3, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(3, 4, 1, 1);
      ctx.fillRect(11, 5, 1, 1);
      ctx.fillRect(6, 9, 1, 1);
      return;
    }

    // 17. OCELOT — Golden jungle cat with emerald slit eyes & cream muzzle!
    if (mobId === 'ocelot') {
      ctx.fillStyle = '#784421';
      ctx.fillRect(2, 1, 3, 2);
      ctx.fillRect(11, 1, 3, 2);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(2, 6, 4, 3);
      ctx.fillRect(10, 6, 4, 3);
      ctx.fillStyle = '#0f1712';
      ctx.fillRect(3, 6, 2, 3);
      ctx.fillRect(11, 6, 2, 3);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(4, 10, 8, 5);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(7, 10, 2, 2);
      return;
    }

    // 18. EQUINES (Horse, Donkey, Mule, Skeleton Horse, Llama, Camel)
    if (mobId === 'skeleton-horse') {
      fillBase(ctx, rand, 0xd4dbe3, 12);
      ctx.fillStyle = '#181c24';
      ctx.fillRect(2, 5, 3, 3);
      ctx.fillRect(11, 5, 3, 3);
      ctx.fillRect(6, 10, 4, 2);
      ctx.fillRect(4, 13, 8, 2);
      return;
    }
    if (mobId === 'horse' || mobId === 'donkey' || mobId === 'mule') {
      if (mobId === 'horse') {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(6, 1, 4, 8);
      }
      ctx.fillStyle = '#18181b';
      ctx.fillRect(1, 6, 3, 3);
      ctx.fillRect(12, 6, 3, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 1, 1);
      ctx.fillRect(13, 6, 1, 1);
      return;
    }
    if (mobId === 'llama') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 1, 1);
      ctx.fillRect(13, 6, 1, 1);
      ctx.fillStyle = '#bfa893';
      ctx.fillRect(4, 10, 8, 5);
      ctx.fillStyle = '#3b2c22';
      ctx.fillRect(6, 12, 4, 2);
      return;
    }
    if (mobId === 'camel') {
      // Half-lidded sleepy Minecraft Camel eyes!
      ctx.fillStyle = '#b3863d';
      ctx.fillRect(1, 5, 4, 2);
      ctx.fillRect(11, 5, 4, 2);
      ctx.fillStyle = '#1c150e';
      ctx.fillRect(2, 7, 3, 2);
      ctx.fillRect(11, 7, 3, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 7, 1, 1);
      ctx.fillRect(13, 7, 1, 1);
      return;
    }

    // 19. RABBIT, POLAR BEAR, GOAT, ARMADILLO, SNIFFER, MOOSHROOM, TURTLE, FROG
    if (mobId === 'rabbit') {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(2, 6, 3, 3);
      ctx.fillRect(11, 6, 3, 3);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(6, 10, 4, 2);
      return;
    }
    if (mobId === 'polar-bear') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#334155';
      ctx.fillRect(5, 10, 6, 3);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, 10, 4, 2);
      return;
    }
    if (mobId === 'goat') {
      // Iconic horizontal rectangular golden-amber Goat eyes!
      ctx.fillStyle = '#facc15';
      ctx.fillRect(1, 6, 4, 2);
      ctx.fillRect(11, 6, 4, 2);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 2, 1);
      ctx.fillRect(12, 6, 2, 1);
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(6, 12, 4, 4);
      return;
    }
    if (mobId === 'armadillo') {
      ctx.fillStyle = '#855249';
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 7, 2, 2);
      ctx.fillRect(12, 7, 2, 2);
      return;
    }
    if (mobId === 'sniffer') {
      ctx.fillStyle = '#4d8c3e';
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 7, 3, 3);
      ctx.fillRect(11, 7, 3, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, 10, 8, 6);
      return;
    }
    if (mobId === 'mooshroom') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(6, 1, 4, 5);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(1, 6, 3, 3);
      ctx.fillRect(12, 6, 3, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 1, 1);
      ctx.fillRect(13, 6, 1, 1);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(3, 11, 10, 5);
      return;
    }
    if (mobId === 'turtle') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 3, 3);
      ctx.fillRect(11, 6, 3, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
      return;
    }
    if (mobId === 'frog') {
      // Frog eyes are 3D top bulbs — crisp wide frog smile + pale throat!
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(2, 10, 12, 6);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(2, 9, 12, 1);
      return;
    }

    // 20. AQUATICS (Squid, Glow Squid, Dolphin, Cod, Salmon, Tropical Fish, Pufferfish, Tadpole)
    if (mobId === 'squid' || mobId === 'glow-squid') {
      const isGlow = mobId === 'glow-squid';
      ctx.fillStyle = isGlow ? '#a5f3fc' : '#f1f5f9';
      ctx.fillRect(1, 5, 5, 5);
      ctx.fillRect(10, 5, 5, 5);
      ctx.fillStyle = isGlow ? '#0e7490' : '#0f172a';
      ctx.fillRect(3, 7, 2, 2);
      ctx.fillRect(11, 7, 2, 2);
      if (isGlow) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(6, 2, 2, 2);
        ctx.fillRect(12, 12, 2, 2);
        ctx.fillRect(2, 12, 2, 2);
      }
      return;
    }
    if (mobId === 'pufferfish') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 5, 4, 4);
      ctx.fillRect(10, 5, 4, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 6, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(6, 11, 4, 2);
      return;
    }
    if (
      mobId === 'dolphin' ||
      mobId === 'cod' ||
      mobId === 'salmon' ||
      mobId === 'tropical-fish' ||
      mobId === 'tadpole'
    ) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 1, 1);
      ctx.fillRect(13, 6, 1, 1);
      return;
    }

    // 21. SLIME & MAGMA CUBE
    if (mobId === 'slime') {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(2, 5, 3, 3);
      ctx.fillRect(11, 5, 3, 3);
      ctx.fillRect(6, 10, 2, 2);
      return;
    }
    if (mobId === 'magma-cube') {
      fillBase(ctx, rand, 0x2b0d0d, 10);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(2, 6, 4, 3);
      ctx.fillRect(10, 6, 4, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(3, 7, 2, 2);
      ctx.fillRect(11, 7, 2, 2);
      return;
    }

    // 22. BLAZE, HOGLIN, STRIDER, BAT, SILVERFISH, ENDERMITE, SHULKER, WITHER, ENDER DRAGON
    if (mobId === 'blaze') {
      // Iconic Minecraft Blaze: fiery golden-amber face with high-contrast dark scorched sockets & blazing glowing eyes!
      fillBase(ctx, rand, 0xe8941c, 14);
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#290d05';
      ctx.fillRect(1, 5, 6, 4);
      ctx.fillRect(9, 5, 6, 4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(2, 6, 4, 2);
      ctx.fillRect(10, 6, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 6, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      return;
    }
    if (mobId === 'hoglin') {
      ctx.fillStyle = '#5c2c1e';
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 6, 1, 2);
      ctx.fillRect(12, 6, 1, 2);
      ctx.fillStyle = '#4a2016';
      ctx.fillRect(4, 11, 2, 2);
      ctx.fillRect(10, 11, 2, 2);
      return;
    }
    if (mobId === 'strider') {
      // Classic adorable drooping Strider eyes!
      ctx.fillStyle = '#8c2a2a';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(1, 9, 4, 3);
      ctx.fillRect(11, 9, 4, 3);
      ctx.fillStyle = '#57534e';
      ctx.fillRect(2, 9, 2, 1);
      ctx.fillRect(12, 9, 2, 1);
      return;
    }
    if (mobId === 'bat') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 6, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 6, 1, 1);
      ctx.fillRect(12, 6, 1, 1);
      ctx.fillStyle = '#e5e5e5';
      ctx.fillRect(5, 11, 1, 2);
      ctx.fillRect(10, 11, 1, 2);
      return;
    }
    if (mobId === 'silverfish') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 7, 2, 2);
      ctx.fillRect(11, 7, 2, 2);
      return;
    }
    if (mobId === 'endermite') {
      // Single glowing crimson Endermite eye!
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(6, 6, 4, 3);
      ctx.fillStyle = '#fecaca';
      ctx.fillRect(7, 7, 2, 1);
      return;
    }
    if (mobId === 'shulker') {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 6, 3, 3);
      ctx.fillRect(10, 6, 3, 3);
      return;
    }
    if (mobId === 'wither') {
      // Menacing charred pitch-black Wither Skull with pure ghostly glowing-white slit eyes!
      fillBase(ctx, rand, 0x18181f, 8);
      ctx.fillStyle = '#09090d';
      ctx.fillRect(1, 5, 5, 4);
      ctx.fillRect(10, 5, 5, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2, 6, 1, 2);
      ctx.fillRect(13, 6, 1, 2);
      // Hollow skeletal nasal cavity & grimacing teeth
      ctx.fillStyle = '#0b0b10';
      ctx.fillRect(7, 9, 2, 2);
      ctx.fillRect(2, 12, 12, 3);
      ctx.fillStyle = '#475569';
      ctx.fillRect(4, 12, 1, 3);
      ctx.fillRect(7, 12, 2, 3);
      ctx.fillRect(11, 12, 1, 3);
      return;
    }
    if (mobId === 'ender-dragon') {
      // Obsidian dragon skull with blazing bright magenta eyes & grey scale highlight!
      fillBase(ctx, rand, 0x1d1929, 9);
      ctx.fillStyle = '#474259';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = '#f5d0fe';
      ctx.fillRect(1, 4, 5, 3);
      ctx.fillRect(10, 4, 5, 3);
      ctx.fillStyle = '#d946ef';
      ctx.fillRect(2, 4, 3, 3);
      ctx.fillRect(11, 4, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 5, 1, 1);
      ctx.fillRect(12, 5, 1, 1);
      return;
    }

    // 23. ARACHNIDS (Spider, Cave Spider)
    if (cfg.archetype === 'arachnid') {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = eyeHex;
      ctx.fillRect(1, 5, 3, 2);
      ctx.fillRect(5, 6, 2, 2);
      ctx.fillRect(9, 6, 2, 2);
      ctx.fillRect(12, 5, 3, 2);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(2, 5, 1, 1);
      ctx.fillRect(13, 5, 1, 1);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, 11, 3, 4);
      ctx.fillRect(9, 11, 3, 4);
      return;
    }

    // 24. GUARDIANS (Guardian, Elder Guardian)
    if (cfg.archetype === 'guardian') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = eyeHex;
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(7, 7, 2, 2);
      return;
    }

    // Clean eye-only fallback (no goofy mouth!)
    ctx.fillStyle = '#18181b';
    ctx.fillRect(3, 6, 3, 3);
    ctx.fillRect(10, 6, 3, 3);
    ctx.fillStyle = eyeHex;
    ctx.fillRect(4, 7, 1, 1);
    ctx.fillRect(11, 7, 1, 1);
  });
}

export function getWikiMobBodyTexture(mobId: string, cfg: WikiModelConfig): THREE.CanvasTexture {
  return makeTex(`wiki-body-v2-${mobId}`, mobId.length * 131 + (cfg.secondary & 0xfff), (ctx, rand) => {
    fillBase(ctx, rand, cfg.primary, 14);

    if (mobId === 'wandering-trader') {
      // Authentic Minecraft Wandering Trader royal blue robe with golden embroidered lapels & leather sash!
      fillBase(ctx, rand, 0x1e40af, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(5, 0, 2, 16);
      ctx.fillRect(9, 0, 2, 16);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(7, 0, 2, 14);
      // Brown leather belt + travel pouch
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(0, 9, 16, 2);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(6, 9, 4, 2);
      return;
    }

    if (mobId === 'evoker') {
      // Charcoal Illager robe with gold-embroidered trim!
      fillBase(ctx, rand, 0x27272a, 10);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(5, 0, 2, 16);
      ctx.fillRect(9, 0, 2, 16);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(7, 0, 2, 14);
      return;
    }

    if (mobId === 'witch') {
      // Deep purple alchemist cloak with emerald vial buckle!
      fillBase(ctx, rand, 0x4c1d95, 12);
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 9, 16, 2);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(7, 9, 2, 2);
      return;
    }

    if (mobId === 'phantom') {
      // Iconic Phantom exposed pale bone spine & ribcage across dark navy back!
      ctx.fillStyle = '#24314f';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d4ccb4';
      ctx.fillRect(7, 0, 2, 16);
      for (const ry of [2, 6, 10, 14]) {
        ctx.fillRect(2, ry, 12, 2);
      }
      ctx.fillStyle = '#3b4d78';
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      return;
    }

    if (mobId === 'bee') {
      ctx.fillStyle = '#291c10';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillRect(0, 6, 16, 3);
      ctx.fillRect(0, 12, 16, 3);
      return;
    }

    if (mobId === 'piglin') {
      // Authentic Minecraft Piglin brown leather tunic + gold belt buckle!
      fillBase(ctx, rand, 0x6b3e26, 12);
      ctx.fillStyle = '#e8a88a';
      ctx.fillRect(5, 0, 6, 2);
      ctx.fillStyle = '#4a2918';
      ctx.fillRect(0, 11, 16, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(6, 11, 4, 3);
      ctx.fillStyle = '#854d27';
      ctx.fillRect(2, 3, 12, 7);
      return;
    }

    if (mobId === 'piglin-brute') {
      // Authentic Minecraft Piglin Brute black tunic with ornate gold chest trim & gold belt!
      fillBase(ctx, rand, 0x262229, 10);
      ctx.fillStyle = '#e8a88a';
      ctx.fillRect(5, 0, 6, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(3, 2, 2, 12);
      ctx.fillRect(11, 2, 2, 12);
      ctx.fillRect(5, 11, 6, 3);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(0, 14, 16, 2);
      return;
    }

    if (mobId === 'zombified-piglin') {
      // Authentic Minecraft Zombified Piglin: rotting pink/olive flesh + exposed white bone ribs + brown loincloth!
      fillBase(ctx, rand, 0xe096a0, 12);
      // Olive zombie rot patches & exposed white ribs
      ctx.fillStyle = '#5f8a22';
      ctx.fillRect(0, 0, 7, 6);
      ctx.fillRect(9, 4, 7, 5);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(3, 4, 5, 2);
      ctx.fillRect(4, 7, 4, 2);
      // Tattered brown leather loincloth belt at waist!
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(0, 11, 16, 5);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(0, 11, 16, 1);
      return;
    }

    if (mobId === 'panda') {
      // Pure crisp white panda fur (black chest band is sculpted separately in 3D!)
      fillBase(ctx, rand, 0xf5f5f5, 8);
      return;
    }

    if (mobId === 'ocelot') {
      // Jungle leopard/ocelot spots!
      ctx.fillStyle = '#784421';
      ctx.fillRect(2, 2, 3, 2);
      ctx.fillRect(10, 3, 3, 3);
      ctx.fillRect(5, 8, 3, 2);
      ctx.fillRect(11, 11, 3, 2);
      ctx.fillRect(2, 12, 2, 2);
      return;
    }

    if (mobId === 'creaking') {
      // Pale oak bark with glowing orange Creaking Heart slit!
      fillBase(ctx, rand, 0x4f4a45, 12);
      ctx.fillStyle = '#262220';
      ctx.fillRect(6, 3, 4, 10);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(7, 4, 2, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(7, 6, 2, 3);
      return;
    }

    if (mobId === 'skeleton-horse') {
      fillBase(ctx, rand, 0x262b33, 8);
      ctx.fillStyle = '#d4dbe3';
      ctx.fillRect(0, 0, 16, 2);
      for (const rx of [2, 6, 10, 14]) ctx.fillRect(rx, 2, 2, 12);
      return;
    }

    if (mobId === 'tropical-fish') {
      // Clownfish orange & white bands!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 0, 3, 16);
      ctx.fillRect(11, 0, 2, 16);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(3, 0, 1, 16);
      ctx.fillRect(7, 0, 1, 16);
      return;
    }

    if (mobId === 'warden') {
      fillBase(ctx, rand, 0x0d2630, 10);
      ctx.fillStyle = '#051014';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#d6d3c4';
      ctx.fillRect(2, 3, 3, 2);
      ctx.fillRect(11, 3, 3, 2);
      ctx.fillRect(2, 8, 3, 2);
      ctx.fillRect(11, 8, 3, 2);
      return;
    }

    if (mobId === 'turtle' || mobId === 'armadillo') {
      ctx.fillStyle = hexStr(cfg.secondary);
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = hexStr(cfg.accent);
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillRect(5, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      return;
    }

    if (mobId === 'mooshroom') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 2, 4, 4);
      ctx.fillRect(10, 8, 5, 4);
      return;
    }

    if (mobId === 'magma-cube') {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 5, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3, 5, 5, 1);
      ctx.fillRect(9, 11, 4, 1);
      return;
    }
  });
}
