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
    // Subtle dark obsidian sheen & faint violet speckles
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rand() > 0.65 ? '#2b2042' : '#0b0a12';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });
}

export function getIronGolemFaceTexture(): THREE.CanvasTexture {
  return makeTex('golem-face', 902, (ctx, rand) => {
    fillBase(ctx, rand, 0xd4cfc7, 13);
    // Moss creeping across upper left forehead
    ctx.fillStyle = '#487535';
    ctx.fillRect(0, 0, 5, 4);
    ctx.fillRect(1, 4, 3, 2);
    ctx.fillStyle = '#5e9446';
    ctx.fillRect(1, 1, 3, 2);
    // Heavy riveted iron brow bar
    ctx.fillStyle = '#877f73';
    ctx.fillRect(1, 5, 14, 2);
    ctx.fillStyle = '#635d54';
    ctx.fillRect(1, 7, 14, 1);
    // Sunken glowing crimson eyes
    ctx.fillStyle = '#1f1615';
    ctx.fillRect(2, 8, 4, 2);
    ctx.fillRect(10, 8, 4, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(3, 8, 2, 2);
    ctx.fillRect(11, 8, 2, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(3, 8, 1, 1);
    ctx.fillRect(11, 8, 1, 1);
    // Iron jaw rivets
    ctx.fillStyle = '#736c62';
    ctx.fillRect(4, 14, 8, 1);
  });
}

export function getIronGolemChestTexture(): THREE.CanvasTexture {
  return makeTex('golem-chest', 903, (ctx, rand) => {
    fillBase(ctx, rand, 0xd6d1c9, 13);
    // Plate seam & rivets
    ctx.fillStyle = '#8f877b';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    // Diagonal creeping emerald moss vine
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
    // Classic wide-set Minecraft Pig eyes (black outside, white inside!)
    ctx.fillStyle = '#1f1619';
    ctx.fillRect(0, 6, 2, 2);
    ctx.fillRect(14, 6, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, 6, 2, 2);
    ctx.fillRect(12, 6, 2, 2);
    // Subtle cheek blush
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
    // Two cute dark nostrils
    ctx.fillStyle = '#5e2b37';
    ctx.fillRect(3, 6, 3, 5);
    ctx.fillRect(10, 6, 3, 5);
  });
}

export function getCowFaceTexture(): THREE.CanvasTexture {
  return makeTex('cow-face', 906, (ctx, rand) => {
    fillBase(ctx, rand, 0x573a26, 14);
    // White blaze down forehead
    ctx.fillStyle = '#ece7df';
    ctx.fillRect(6, 1, 4, 6);
    ctx.fillRect(5, 3, 6, 3);
    // Wide dark eyes with subtle white glint
    ctx.fillStyle = '#14100e';
    ctx.fillRect(1, 6, 3, 3);
    ctx.fillRect(12, 6, 3, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, 6, 1, 1);
    ctx.fillRect(13, 6, 1, 1);
    // Pale grey-pink cow muzzle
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
    // Organic white cow patches!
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
    // Tabby forehead stripes
    ctx.fillStyle = '#b35714';
    ctx.fillRect(5, 0, 2, 4);
    ctx.fillRect(9, 0, 2, 4);
    ctx.fillRect(0, 3, 3, 2);
    ctx.fillRect(13, 3, 3, 2);
    // Almond emerald cat eyes with vertical black slits
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillStyle = '#0f1712';
    ctx.fillRect(3, 6, 2, 3);
    ctx.fillRect(11, 6, 2, 3);
    // Cream muzzle + cute pink nose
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
    // Darker brow & forehead tuft
    ctx.fillStyle = angry ? '#636c78' : '#96a0ad';
    ctx.fillRect(0, 0, 16, 4);
    if (angry) {
      // Furrowed angry brow + glowing red eyes!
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
      // Classic friendly Wolf eyes (white outer, dark inner!)
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 6, 2, 2);
      ctx.fillRect(12, 6, 2, 2);
      ctx.fillStyle = '#181d26';
      ctx.fillRect(4, 6, 2, 2);
      ctx.fillRect(10, 6, 2, 2);
    }
    // Cream lower cheeks
    ctx.fillStyle = '#edf1f5';
    ctx.fillRect(3, 10, 10, 5);
  });
}

// =========================================================================
// PROCEDURAL 16x16 SPECIES FACE & BODY LIBRARY FOR ALL 62 WIKI MOBS!
// =========================================================================

export function getWikiMobFaceTexture(mobId: string, cfg: WikiModelConfig): THREE.CanvasTexture {
  return makeTex(`wiki-face-${mobId}`, mobId.length * 97 + (cfg.primary & 0xfff), (ctx, rand) => {
    const faceBase =
      mobId === 'panda'
        ? 0xf5f5f5
        : mobId === 'sheep'
          ? 0xd9c2ad
          : mobId === 'illager' || mobId === 'pillager' || mobId === 'vindicator' || mobId === 'evoker'
            ? 0x8f969c
            : mobId === 'witch' || mobId === 'wandering-trader'
              ? 0xc99c77
              : mobId === 'snow-golem'
                ? 0xd9731a
                : cfg.archetype === 'quadruped'
                  ? cfg.primary
                  : cfg.primary;

    fillBase(ctx, rand, faceBase, 14);
    const eyeHex = hexStr(cfg.eye);
    const accHex = hexStr(cfg.accent);
    const secHex = hexStr(cfg.secondary);

    if (mobId === 'panda') {
      // Iconic black oval eye patches + cute black snout!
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

    if (mobId === 'bee') {
      // Tall cute Bee eyes with cyan glint + stripes!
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

    if (mobId === 'ghast') {
      // Sad crying gray tear streaks + dark squinting eyes!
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

    if (mobId === 'warden') {
      // Blind Deep Dark Sculk skull with hollow bone mouth slats!
      fillBase(ctx, rand, 0x0c2129, 10);
      ctx.fillStyle = '#d6d3c4';
      ctx.fillRect(2, 1, 12, 2);
      ctx.fillStyle = '#061014';
      ctx.fillRect(3, 6, 10, 7);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(4, 7, 2, 5);
      ctx.fillRect(10, 7, 2, 5);
      return;
    }

    if (mobId === 'breeze') {
      // Sweeping pale wind eyebrows + glowing golden eyes!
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

    if (mobId === 'snow-golem') {
      // Classic Carved Jack-o'-Lantern / Pumpkin face!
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

    if (mobId === 'axolotl') {
      // Cute wide-set black eyes + rosy cheeks + smile!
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

    if (
      mobId === 'pillager' ||
      mobId === 'vindicator' ||
      mobId === 'evoker' ||
      mobId === 'witch' ||
      mobId === 'wandering-trader'
    ) {
      // Iconic Illager / Witch furrowed unibrow + white-sclera eyes!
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
      // Snout + ivory tusks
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

    if (mobId === 'sheep') {
      // Fluffy white wool top frame around warm tan face!
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, 16, 4);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 6, 3, 2);
      ctx.fillRect(11, 6, 3, 2);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(2, 6, 1, 2);
      ctx.fillRect(13, 6, 1, 2);
      ctx.fillStyle = '#f4a4b4';
      ctx.fillRect(5, 11, 6, 3);
      return;
    }

    if (cfg.archetype === 'arachnid') {
      // 8 glowing crimson spider eyes + fangs!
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

    if (cfg.archetype === 'guardian') {
      // Detailed Guardian cyclops eye & prismarine frame!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = eyeHex;
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(7, 7, 2, 2);
      return;
    }

    // Default crisp Minecraft-style face for all remaining Wiki mobs!
    ctx.fillStyle = secHex;
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillStyle = eyeHex;
    ctx.fillRect(3, 7, 2, 2);
    ctx.fillRect(11, 7, 2, 2);
    ctx.fillStyle = accHex;
    ctx.fillRect(6, 11, 4, 2);
  });
}

export function getWikiMobBodyTexture(mobId: string, cfg: WikiModelConfig): THREE.CanvasTexture {
  return makeTex(`wiki-body-${mobId}`, mobId.length * 131 + (cfg.secondary & 0xfff), (ctx, rand) => {
    fillBase(ctx, rand, cfg.primary, 15);

    if (mobId === 'bee') {
      // Crisp horizontal black & yellow bee stripes!
      ctx.fillStyle = '#291c10';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillRect(0, 6, 16, 3);
      ctx.fillRect(0, 12, 16, 3);
      return;
    }

    if (mobId === 'panda') {
      // Black shoulder band across white panda torso!
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, 16, 6);
      return;
    }

    if (mobId === 'warden') {
      // Glowing pulsing teal soul-heart ribcage!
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
      // Patterned armored shell mosaic!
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
      // White spots on crimson mooshroom coat!
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 2, 4, 4);
      ctx.fillRect(10, 8, 5, 4);
      return;
    }

    if (mobId === 'magma-cube') {
      // Glowing magma fissures!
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
