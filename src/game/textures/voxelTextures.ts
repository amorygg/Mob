import * as THREE from 'three';

/**
 * 100% original procedural 16x16 pixel-art texture generator.
 * Uses NearestFilter + SRGBColorSpace for crisp, classic voxel pixels.
 */

type PixelDrawer = (ctx: CanvasRenderingContext2D, rand: () => number) => void;

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makePixelTexture(size: number, seed: number, draw: PixelDrawer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, seededRand(seed));
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  rand: () => number,
  palette: string[],
  x0 = 0,
  y0 = 0,
  w = 16,
  h = 16
) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export interface VoxelTextureSet {
  grassTop: THREE.CanvasTexture;
  grassSide: THREE.CanvasTexture;
  dirt: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  oakLog: THREE.CanvasTexture;
  oakLogTop: THREE.CanvasTexture;
  oakPlanks: THREE.CanvasTexture;
  leaves: THREE.CanvasTexture;
  doorWood: THREE.CanvasTexture;
  doorIron: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  torchWood: THREE.CanvasTexture;
  // Original Zombie skin parts
  zombieFace: THREE.CanvasTexture;
  zombieHeadSide: THREE.CanvasTexture;
  zombieHeadTop: THREE.CanvasTexture;
  zombieShirt: THREE.CanvasTexture;
  zombiePants: THREE.CanvasTexture;
  zombieArm: THREE.CanvasTexture;
  // Original Villager skin parts
  villagerFace: THREE.CanvasTexture;
  villagerRobe: THREE.CanvasTexture;
}

let cachedSet: VoxelTextureSet | null = null;

export function getVoxelTextures(): VoxelTextureSet {
  if (cachedSet) return cachedSet;

  const grassTop = makePixelTexture(16, 101, (ctx, rand) => {
    fillNoise(ctx, rand, ['#4c8a36', '#54963c', '#447d2f', '#5ca342', '#3f732b']);
    // Subtle dark blades
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#66b349' : '#376624';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });

  const dirt = makePixelTexture(16, 102, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6e4d33', '#7a5639', '#61432b', '#825d3f']);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#4f3521' : '#8f6c4e';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });

  const grassSide = makePixelTexture(16, 103, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6e4d33', '#7a5639', '#61432b', '#825d3f']);
    // Jagged grass overhang
    for (let x = 0; x < 16; x++) {
      const overhang = 3 + Math.floor(rand() * 3);
      for (let y = 0; y < overhang; y++) {
        ctx.fillStyle = y === overhang - 1 ? '#396b27' : rand() > 0.45 ? '#54963c' : '#468031';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const stone = makePixelTexture(16, 104, (ctx, rand) => {
    fillNoise(ctx, rand, ['#737875', '#7f8581', '#696e6b', '#878c89']);
    // Horizontal strata cracks
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#585c5a';
      ctx.fillRect(Math.floor(rand() * 12), Math.floor(rand() * 16), 3 + Math.floor(rand() * 3), 1);
    }
  });

  const cobble = makePixelTexture(16, 105, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6d7270', '#7c827f', '#5e6361', '#89908c']);
    // Original blocky stone mortar grid
    ctx.fillStyle = '#3f4341';
    for (let x = 0; x < 16; x++) {
      ctx.fillRect(x, 0, 1, 1);
      ctx.fillRect(x, 5, 1, 1);
      ctx.fillRect(x, 11, 1, 1);
    }
    for (let y = 0; y < 5; y++) {
      ctx.fillRect(6, y, 1, 1);
      ctx.fillRect(13, y, 1, 1);
    }
    for (let y = 5; y < 11; y++) {
      ctx.fillRect(3, y, 1, 1);
      ctx.fillRect(10, y, 1, 1);
    }
    for (let y = 11; y < 16; y++) {
      ctx.fillRect(7, y, 1, 1);
      ctx.fillRect(15, y, 1, 1);
    }
    // Highlights inside stones
    ctx.fillStyle = '#9aa19d';
    ctx.fillRect(1, 1, 4, 1);
    ctx.fillRect(8, 1, 4, 1);
    ctx.fillRect(4, 6, 5, 1);
    ctx.fillRect(1, 12, 5, 1);
    ctx.fillRect(9, 12, 5, 1);
  });

  const oakLog = makePixelTexture(16, 106, (ctx, rand) => {
    for (let x = 0; x < 16; x++) {
      const darkStripe = x % 4 === 0;
      for (let y = 0; y < 16; y++) {
        const pal = darkStripe ? ['#422f1d', '#4c3621'] : ['#5e4329', '#6b4d30', '#543b24'];
        ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const oakLogTop = makePixelTexture(16, 107, (ctx, rand) => {
    fillNoise(ctx, rand, ['#4c3621', '#593f27']);
    fillNoise(ctx, rand, ['#9c7c52', '#a8875b', '#8f7048'], 2, 2, 12, 12);
    ctx.strokeStyle = '#755936';
    ctx.lineWidth = 1;
    ctx.strokeRect(4.5, 4.5, 7, 7);
  });

  const oakPlanks = makePixelTexture(16, 108, (ctx, rand) => {
    fillNoise(ctx, rand, ['#9d7b49', '#a98550', '#917041', '#b08b55']);
    ctx.fillStyle = '#694f2c';
    for (let x = 0; x < 16; x++) {
      ctx.fillRect(x, 0, 1, 1);
      ctx.fillRect(x, 4, 1, 1);
      ctx.fillRect(x, 8, 1, 1);
      ctx.fillRect(x, 12, 1, 1);
    }
    ctx.fillRect(5, 0, 1, 4);
    ctx.fillRect(11, 4, 1, 4);
    ctx.fillRect(3, 8, 1, 4);
    ctx.fillRect(12, 12, 1, 4);
  });

  const leaves = makePixelTexture(16, 109, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2c6121', '#367529', '#25521c', '#408531', '#1f4517']);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = rand() > 0.4 ? '#4d963b' : '#183812';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 2, 1);
    }
  });

  const doorWood = makePixelTexture(16, 110, (ctx, rand) => {
    fillNoise(ctx, rand, ['#7d5832', '#8a6239', '#704e2b']);
    // Outer frame
    ctx.fillStyle = '#4f351c';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    // Inset window slats + crossbars
    ctx.fillStyle = '#2a1c10';
    ctx.fillRect(3, 2, 4, 4);
    ctx.fillRect(9, 2, 4, 4);
    ctx.fillStyle = '#5e4022';
    ctx.fillRect(2, 8, 12, 6);
    ctx.fillStyle = '#8a6239';
    ctx.fillRect(3, 9, 10, 4);
    // Iron handle
    ctx.fillStyle = '#c8d1cc';
    ctx.fillRect(12, 8, 2, 2);
  });

  const doorIron = makePixelTexture(16, 111, (ctx, rand) => {
    fillNoise(ctx, rand, ['#bfc7c4', '#cfd6d3', '#aeb6b3']);
    ctx.fillStyle = '#6f7875';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(3, 2, 4, 4);
    ctx.fillRect(9, 2, 4, 4);
    ctx.fillStyle = '#8b9491';
    ctx.fillRect(3, 9, 10, 4);
    ctx.fillStyle = '#474f4c';
    ctx.fillRect(12, 8, 2, 2);
  });

  const water = makePixelTexture(16, 112, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2364a8', '#2a70ba', '#1d5694', '#337ec9']);
    ctx.fillStyle = '#6db3f2';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(Math.floor(rand() * 13), Math.floor(rand() * 16), 3, 1);
    }
  });

  const torchWood = makePixelTexture(16, 113, (ctx, rand) => {
    fillNoise(ctx, rand, ['#5c3d22', '#6e4b2b', '#4d321b']);
    fillNoise(ctx, rand, ['#ffae2b', '#ffe066', '#ff6e1a'], 0, 0, 16, 4);
  });

  // Original Zombie Face (distinctive stitched/mossy brow + glowing chartreuse pupils + pixel teeth!)
  const zombieFace = makePixelTexture(16, 201, (ctx, rand) => {
    fillNoise(ctx, rand, ['#4c8240', '#548c47', '#427337', '#5d964f']);
    // Mossy dark hairline
    fillNoise(ctx, rand, ['#2a4d24', '#31592a', '#23401e'], 0, 0, 16, 3);
    ctx.fillStyle = '#2a4d24';
    ctx.fillRect(2, 3, 3, 1);
    ctx.fillRect(11, 3, 3, 2);
    // Forehead stitch scar (original character detail)
    ctx.fillStyle = '#243d1f';
    ctx.fillRect(10, 4, 4, 1);
    ctx.fillRect(11, 3, 1, 3);
    ctx.fillRect(13, 3, 1, 3);
    // Sunken eye sockets with glowing lime pupils
    ctx.fillStyle = '#152113';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillStyle = '#b4ff69';
    ctx.fillRect(3, 7, 2, 1);
    ctx.fillRect(11, 7, 2, 1);
    // Nose bridge
    ctx.fillStyle = '#335c2c';
    ctx.fillRect(7, 8, 2, 2);
    // Grinning undead mouth with 2 jagged pixel teeth
    ctx.fillStyle = '#1b3018';
    ctx.fillRect(4, 11, 8, 3);
    ctx.fillStyle = '#d7e8c3';
    ctx.fillRect(5, 11, 1, 1);
    ctx.fillRect(10, 11, 1, 1);
    ctx.fillRect(8, 13, 1, 1);
  });

  const zombieHeadSide = makePixelTexture(16, 202, (ctx, rand) => {
    fillNoise(ctx, rand, ['#4c8240', '#548c47', '#427337', '#5d964f']);
    fillNoise(ctx, rand, ['#2a4d24', '#31592a', '#23401e'], 0, 0, 16, 4);
    ctx.fillStyle = '#2a4d24';
    ctx.fillRect(0, 4, 6, 2);
    ctx.fillRect(10, 4, 6, 1);
  });

  const zombieHeadTop = makePixelTexture(16, 203, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2a4d24', '#335c2b', '#23401e', '#3b6932']);
  });

  // Original torn mossy-teal adventurer tunic
  const zombieShirt = makePixelTexture(16, 204, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2a7d7b', '#236e6c', '#328c89', '#206160']);
    // Tattered moss patches & dark belt
    fillNoise(ctx, rand, ['#4c8240', '#3d6b33'], 2, 10, 4, 3);
    fillNoise(ctx, rand, ['#1a4746', '#163d3c'], 10, 3, 4, 4);
    ctx.fillStyle = '#3d2c1e';
    ctx.fillRect(0, 13, 16, 3);
    ctx.fillStyle = '#b59d4a';
    ctx.fillRect(6, 13, 4, 2);
  });

  const zombiePants = makePixelTexture(16, 205, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3a3c63', '#313357', '#454875', '#2c2e4d']);
    // Muddy boots at bottom
    fillNoise(ctx, rand, ['#2d2722', '#3b332c'], 0, 12, 16, 4);
  });

  const zombieArm = makePixelTexture(16, 206, (ctx, rand) => {
    fillNoise(ctx, rand, ['#4c8240', '#548c47', '#427337']);
    // Torn sleeve at top
    fillNoise(ctx, rand, ['#2a7d7b', '#236e6c', '#328c89'], 0, 0, 16, 6);
    ctx.fillStyle = '#1b4f4d';
    ctx.fillRect(0, 6, 16, 1);
  });

  // Original Villager Face (friendly blocky explorer-merchant look)
  const villagerFace = makePixelTexture(16, 301, (ctx, rand) => {
    fillNoise(ctx, rand, ['#c99c77', '#d1a480', '#bf926d']);
    // Warm hood/cap top
    fillNoise(ctx, rand, ['#593b24', '#69462b'], 0, 0, 16, 3);
    // Expressive eyebrows
    ctx.fillStyle = '#472d1b';
    ctx.fillRect(2, 5, 12, 1);
    // Emerald-bright eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 6, 3, 2);
    ctx.fillRect(10, 6, 3, 2);
    ctx.fillStyle = '#2d8f4e';
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(10, 6, 2, 2);
    // Signature big nose block shaded
    ctx.fillStyle = '#b38460';
    ctx.fillRect(6, 8, 4, 4);
    ctx.fillStyle = '#996d4d';
    ctx.fillRect(6, 11, 4, 1);
    // Calm mouth
    ctx.fillStyle = '#734d34';
    ctx.fillRect(5, 13, 6, 1);
  });

  const villagerRobe = makePixelTexture(16, 302, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6e4b2e', '#785233', '#614126']);
    // Green emerald sash
    fillNoise(ctx, rand, ['#2d8a4b', '#369e57'], 6, 0, 4, 16);
    ctx.fillStyle = '#d9b54a';
    ctx.fillRect(0, 10, 16, 2);
  });

  cachedSet = {
    grassTop,
    grassSide,
    dirt,
    stone,
    cobble,
    oakLog,
    oakLogTop,
    oakPlanks,
    leaves,
    doorWood,
    doorIron,
    water,
    torchWood,
    zombieFace,
    zombieHeadSide,
    zombieHeadTop,
    zombieShirt,
    zombiePants,
    zombieArm,
    villagerFace,
    villagerRobe,
  };

  return cachedSet;
}
