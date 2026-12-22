import * as THREE from 'three';

/**
 * Procedural 16x16 pixel-art texture generator styled after
 * Minecraft Dungeons — Moody Torchlit Fantasy (rich contrast, mossy stone,
 * deep obsidian undertones, glowing highlights, crisp NearestFilter).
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
  mossyCobble: THREE.CanvasTexture;
  oakLog: THREE.CanvasTexture;
  oakLogTop: THREE.CanvasTexture;
  oakPlanks: THREE.CanvasTexture;
  leaves: THREE.CanvasTexture;
  doorWood: THREE.CanvasTexture;
  doorIron: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  torchWood: THREE.CanvasTexture;
  // 6 New Biome Block Textures!
  endStone: THREE.CanvasTexture;
  obsidian: THREE.CanvasTexture;
  purpur: THREE.CanvasTexture;
  netherBrick: THREE.CanvasTexture;
  netherrack: THREE.CanvasTexture;
  lava: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  cactus: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  ice: THREE.CanvasTexture;
  spruceLeaves: THREE.CanvasTexture;
  prismarine: THREE.CanvasTexture;
  seaLantern: THREE.CanvasTexture;
  swampGrass: THREE.CanvasTexture;
  swampWater: THREE.CanvasTexture;
  redMushroom: THREE.CanvasTexture;
  // Dungeons-styled Zombie skin parts (head face without eyes/jaw so 3D eyes/jaw animate!)
  zombieFace: THREE.CanvasTexture;
  zombieFaceBase: THREE.CanvasTexture;
  zombieHeadSide: THREE.CanvasTexture;
  zombieHeadTop: THREE.CanvasTexture;
  zombieShirt: THREE.CanvasTexture;
  zombiePants: THREE.CanvasTexture;
  zombieArm: THREE.CanvasTexture;
  zombieForearm: THREE.CanvasTexture;
  // Villager skin parts
  villagerFace: THREE.CanvasTexture;
  villagerHeadSide: THREE.CanvasTexture;
  villagerRobe: THREE.CanvasTexture;
  // Original Skeleton bone textures
  skeletonFace: THREE.CanvasTexture;
  skeletonSkullSide: THREE.CanvasTexture;
  skeletonRibs: THREE.CanvasTexture;
  skeletonBone: THREE.CanvasTexture;
}

let cachedSet: VoxelTextureSet | null = null;

export function getVoxelTextures(): VoxelTextureSet {
  if (cachedSet) return cachedSet;

  const grassTop = makePixelTexture(16, 101, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2e6638', '#357540', '#275931', '#3e8249', '#214d2a']);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#4ea358' : '#1b3d22';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });

  const dirt = makePixelTexture(16, 102, (ctx, rand) => {
    fillNoise(ctx, rand, ['#453129', '#4f382f', '#3b2922', '#594036']);
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#2b1e19' : '#694e42';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 1, 1);
    }
  });

  const grassSide = makePixelTexture(16, 103, (ctx, rand) => {
    fillNoise(ctx, rand, ['#453129', '#4f382f', '#3b2922', '#594036']);
    for (let x = 0; x < 16; x++) {
      const overhang = 3 + Math.floor(rand() * 3);
      for (let y = 0; y < overhang; y++) {
        ctx.fillStyle = y === overhang - 1 ? '#1e4726' : rand() > 0.45 ? '#3b8045' : '#2d6636';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const stone = makePixelTexture(16, 104, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3f4252', '#494d5e', '#363847', '#53586b']);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#252733';
      ctx.fillRect(Math.floor(rand() * 12), Math.floor(rand() * 16), 3 + Math.floor(rand() * 3), 1);
    }
  });

  const cobble = makePixelTexture(16, 105, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3e4152', '#4a4e61', '#333645', '#555a70']);
    // Deep Dungeons mortar lines
    ctx.fillStyle = '#1e202b';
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
    // Crisp bevel highlights on stone bricks
    ctx.fillStyle = '#6c738f';
    ctx.fillRect(1, 1, 4, 1);
    ctx.fillRect(8, 1, 4, 1);
    ctx.fillRect(4, 6, 5, 1);
    ctx.fillRect(1, 12, 5, 1);
    ctx.fillRect(9, 12, 5, 1);
  });

  const mossyCobble = makePixelTexture(16, 115, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3e4152', '#4a4e61', '#333645', '#555a70']);
    ctx.fillStyle = '#1e202b';
    for (let x = 0; x < 16; x++) {
      ctx.fillRect(x, 0, 1, 1);
      ctx.fillRect(x, 5, 1, 1);
      ctx.fillRect(x, 11, 1, 1);
    }
    // Rich creeping emerald dungeon moss
    for (let i = 0; i < 34; i++) {
      const mx = Math.floor(rand() * 15);
      const my = Math.floor(rand() * 15);
      ctx.fillStyle = rand() > 0.45 ? '#2f6e3a' : '#418c4a';
      ctx.fillRect(mx, my, 2, 1);
    }
  });

  const oakLog = makePixelTexture(16, 106, (ctx, rand) => {
    for (let x = 0; x < 16; x++) {
      const darkStripe = x % 4 === 0;
      for (let y = 0; y < 16; y++) {
        const pal = darkStripe ? ['#291d19', '#30231e'] : ['#423026', '#4d382c', '#382820'];
        ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  const oakLogTop = makePixelTexture(16, 107, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2e211b', '#382820']);
    fillNoise(ctx, rand, ['#785d44', '#85684d', '#6b523b'], 2, 2, 12, 12);
    ctx.strokeStyle = '#523e2c';
    ctx.lineWidth = 1;
    ctx.strokeRect(4.5, 4.5, 7, 7);
  });

  const oakPlanks = makePixelTexture(16, 108, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6e5038', '#78583e', '#614630', '#826044']);
    ctx.fillStyle = '#3d2a1c';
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
    fillNoise(ctx, rand, ['#1c4529', '#235432', '#163821', '#2c663d', '#112c1a']);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = rand() > 0.4 ? '#387d4a' : '#0e2415';
      ctx.fillRect(Math.floor(rand() * 16), Math.floor(rand() * 16), 2, 1);
    }
  });

  const doorWood = makePixelTexture(16, 110, (ctx, rand) => {
    fillNoise(ctx, rand, ['#66452a', '#734f31', '#593b23']);
    ctx.fillStyle = '#362213';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#1b120c';
    ctx.fillRect(3, 2, 4, 4);
    ctx.fillRect(9, 2, 4, 4);
    ctx.fillStyle = '#4a311d';
    ctx.fillRect(2, 8, 12, 6);
    ctx.fillStyle = '#734f31';
    ctx.fillRect(3, 9, 10, 4);
    ctx.fillStyle = '#e0b354';
    ctx.fillRect(12, 8, 2, 2);
  });

  const doorIron = makePixelTexture(16, 111, (ctx, rand) => {
    fillNoise(ctx, rand, ['#9aa6b5', '#aab6c4', '#8a96a6']);
    ctx.fillStyle = '#4e5866';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(3, 2, 4, 4);
    ctx.fillRect(9, 2, 4, 4);
    ctx.fillStyle = '#717d8c';
    ctx.fillRect(3, 9, 10, 4);
    ctx.fillStyle = '#2d3540';
    ctx.fillRect(12, 8, 2, 2);
  });

  const water = makePixelTexture(16, 112, (ctx, rand) => {
    fillNoise(ctx, rand, ['#1a4f8a', '#215da1', '#154275', '#296cb8']);
    ctx.fillStyle = '#6ec2ff';
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(Math.floor(rand() * 13), Math.floor(rand() * 16), 3, 1);
    }
  });

  const torchWood = makePixelTexture(16, 113, (ctx, rand) => {
    fillNoise(ctx, rand, ['#472e1c', '#573923', '#3b2516']);
    fillNoise(ctx, rand, ['#ff991f', '#ffe066', '#ff5514'], 0, 0, 16, 4);
  });

  // Clean Zombie face base (for 3D articulated eyes, brows & hinged jaw!)
  const zombieFaceBase = makePixelTexture(16, 201, (ctx, rand) => {
    fillNoise(ctx, rand, ['#40753c', '#478042', '#376634', '#4e8a48']);
    // Mossy hairline
    fillNoise(ctx, rand, ['#1e3d1e', '#244724', '#183018'], 0, 0, 16, 3);
    ctx.fillStyle = '#1e3d1e';
    ctx.fillRect(2, 3, 3, 1);
    ctx.fillRect(11, 3, 3, 2);
    // Stitch scar across brow (original character motif)
    ctx.fillStyle = '#172e17';
    ctx.fillRect(10, 4, 4, 1);
    ctx.fillRect(11, 3, 1, 3);
    ctx.fillRect(13, 3, 1, 3);
    // Dark sunken sockets behind 3D animated eyes
    ctx.fillStyle = '#0d170e';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    // Sculpted nose bridge shadow
    ctx.fillStyle = '#294f28';
    ctx.fillRect(7, 8, 2, 2);
    // Dark mouth cavity behind hinged 3D jaw
    ctx.fillStyle = '#101f11';
    ctx.fillRect(4, 11, 8, 4);
    // Upper teeth along top lip
    ctx.fillStyle = '#dcebc8';
    ctx.fillRect(5, 11, 1, 1);
    ctx.fillRect(10, 11, 1, 1);
  });

  // Legacy full face (for 2D icons/fallback)
  const zombieFace = makePixelTexture(16, 201, (ctx, rand) => {
    fillNoise(ctx, rand, ['#40753c', '#478042', '#376634', '#4e8a48']);
    fillNoise(ctx, rand, ['#1e3d1e', '#244724', '#183018'], 0, 0, 16, 3);
    ctx.fillStyle = '#0d170e';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    ctx.fillStyle = '#9dff4d';
    ctx.fillRect(3, 7, 2, 1);
    ctx.fillRect(11, 7, 2, 1);
    ctx.fillStyle = '#101f11';
    ctx.fillRect(4, 11, 8, 3);
  });

  const zombieHeadSide = makePixelTexture(16, 202, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3d7039', '#457a40', '#346131', '#4c8546']);
    fillNoise(ctx, rand, ['#1e3d1e', '#244724', '#183018'], 0, 0, 16, 4);
    ctx.fillStyle = '#1e3d1e';
    ctx.fillRect(0, 4, 6, 2);
    ctx.fillRect(10, 4, 6, 1);
  });

  const zombieHeadTop = makePixelTexture(16, 203, (ctx, rand) => {
    fillNoise(ctx, rand, ['#1e3d1e', '#264a26', '#183018', '#2e572e']);
  });

  // Iconic classic Minecraft Zombie cyan-teal tunic with V-neck collar & subtle weathered texture
  const zombieShirt = makePixelTexture(16, 204, (ctx, rand) => {
    fillNoise(ctx, rand, ['#009e9e', '#008c8c', '#12b0b0', '#007d7d']);
    // Classic V-neck collar exposing olive zombie skin at top center
    ctx.fillStyle = '#467a3f';
    ctx.fillRect(5, 0, 6, 2);
    ctx.fillRect(6, 2, 4, 2);
    ctx.fillStyle = '#366131';
    ctx.fillRect(6, 0, 4, 1);
    // Subtle dark shirt folds & hem
    ctx.fillStyle = '#006666';
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(1, 5, 2, 7);
    ctx.fillRect(13, 5, 2, 7);
  });

  // Classic Minecraft Zombie indigo-blue pants with grey boots
  const zombiePants = makePixelTexture(16, 205, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3d3d94', '#333380', '#4848a8', '#2c2c70']);
    // Subtle knee crease & classic dark-grey boots at bottom
    ctx.fillStyle = '#23235c';
    ctx.fillRect(0, 0, 16, 1);
    fillNoise(ctx, rand, ['#4d4d52', '#5c5c63', '#3e3e42'], 0, 12, 16, 4);
  });

  const zombieArm = makePixelTexture(16, 206, (ctx, rand) => {
    fillNoise(ctx, rand, ['#457a3f', '#4d8746', '#3b6b36']);
    // Classic short cyan sleeve matching shirt
    fillNoise(ctx, rand, ['#009e9e', '#008c8c', '#12b0b0'], 0, 0, 16, 7);
    ctx.fillStyle = '#006666';
    ctx.fillRect(0, 7, 16, 1);
  });

  const zombieForearm = makePixelTexture(16, 207, (ctx, rand) => {
    fillNoise(ctx, rand, ['#40753c', '#478042', '#376634', '#4e8a48']);
    // Muddy/dark knuckle tips
    fillNoise(ctx, rand, ['#2b5229', '#234221'], 0, 13, 16, 3);
  });

  const villagerFace = makePixelTexture(16, 301, (ctx, rand) => {
    // Classic warm shaded Villager skin
    fillNoise(ctx, rand, ['#c79873', '#cfa17c', '#be8e68', '#d6aa85']);
    // Subtle dark outer cheek shading
    ctx.fillStyle = '#ad7e5a';
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillRect(0, 15, 16, 1);
    // Iconic thick dark brown unibrow across brow!
    ctx.fillStyle = '#472c1a';
    ctx.fillRect(2, 6, 12, 2);
    ctx.fillStyle = '#5c3b24';
    ctx.fillRect(3, 6, 10, 1);
    // Classic Villager eyes: crisp white sclera + emerald green pupils!
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, 8, 4, 2);
    ctx.fillRect(10, 8, 4, 2);
    ctx.fillStyle = '#238c47';
    ctx.fillRect(4, 8, 2, 2);
    ctx.fillRect(10, 8, 2, 2);
    ctx.fillStyle = '#145429';
    ctx.fillRect(4, 8, 1, 1);
    ctx.fillRect(11, 8, 1, 1);
    // Subtle nose bridge shadow & mouth line
    ctx.fillStyle = '#996a48';
    ctx.fillRect(6, 10, 4, 3);
    ctx.fillStyle = '#734b31';
    ctx.fillRect(5, 14, 6, 1);
  });

  const villagerHeadSide = makePixelTexture(16, 303, (ctx, rand) => {
    fillNoise(ctx, rand, ['#c49570', '#cc9e78', '#ba8a65', '#d4a782']);
    ctx.fillStyle = '#a87a56';
    ctx.fillRect(0, 14, 16, 2);
  });

  const villagerRobe = makePixelTexture(16, 302, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6b482d', '#755033', '#5c3c24', '#7f5738']);
    // Center robe lapel & cloth fold shading
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(7, 2, 2, 14);
    // Leather belt + golden buckle
    ctx.fillStyle = '#2e1f14';
    ctx.fillRect(0, 9, 16, 2);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(6, 9, 4, 2);
  });

  // ============== 6 NEW BIOME BLOCK TEXTURES ==============
  const endStone = makePixelTexture(16, 501, (ctx, rand) => {
    fillNoise(ctx, rand, ['#dbd69e', '#cfc98f', '#e3dfa8', '#c4be82']);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#b3ac70' : '#edeab9';
      ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
    }
  });

  const obsidian = makePixelTexture(16, 502, (ctx, rand) => {
    fillNoise(ctx, rand, ['#141021', '#1b152e', '#0e0b17', '#241b3d']);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#432d6b' : '#2e1f4d';
      ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1);
    }
  });

  const purpur = makePixelTexture(16, 503, (ctx, rand) => {
    fillNoise(ctx, rand, ['#9b6ea8', '#a87ab5', '#8c6199', '#b588c2']);
    ctx.fillStyle = '#5e3c69';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 8, 16, 1);
    ctx.fillRect(8, 0, 1, 8);
    ctx.fillRect(0, 8, 1, 8);
  });

  const netherBrick = makePixelTexture(16, 504, (ctx, rand) => {
    fillNoise(ctx, rand, ['#36181d', '#421e24', '#2b1317', '#4a2229']);
    ctx.fillStyle = '#1c0b0e';
    for (const y of [0, 4, 8, 12]) ctx.fillRect(0, y, 16, 1);
    ctx.fillRect(7, 0, 1, 4);
    ctx.fillRect(15, 4, 1, 4);
    ctx.fillRect(5, 8, 1, 4);
    ctx.fillRect(12, 12, 1, 4);
  });

  const netherrack = makePixelTexture(16, 505, (ctx, rand) => {
    fillNoise(ctx, rand, ['#6b2727', '#7a2f2f', '#591f1f', '#873636', '#4a1919']);
  });

  const lava = makePixelTexture(16, 506, (ctx, rand) => {
    fillNoise(ctx, rand, ['#ea580c', '#f97316', '#dc2626', '#fb923c']);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = rand() > 0.4 ? '#fde047' : '#facc15';
      ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 14), 2, 2);
    }
  });

  const sand = makePixelTexture(16, 507, (ctx, rand) => {
    fillNoise(ctx, rand, ['#e3d096', '#d9c489', '#ebd9a2', '#cfba7e']);
  });

  const sandstone = makePixelTexture(16, 508, (ctx, rand) => {
    fillNoise(ctx, rand, ['#d9c282', '#e3cd8f', '#cfb674']);
    ctx.fillStyle = '#b59d5e';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 6, 16, 1);
    ctx.fillRect(0, 14, 16, 1);
    ctx.fillStyle = '#f0dfa8';
    ctx.fillRect(0, 1, 16, 1);
  });

  const cactus = makePixelTexture(16, 509, (ctx, rand) => {
    for (let x = 0; x < 16; x++) {
      const ridge = x % 4 === 0;
      for (let y = 0; y < 16; y++) {
        ctx.fillStyle = ridge ? '#1e5222' : rand() > 0.5 ? '#2f7d32' : '#3a8f3d';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#0f2911';
    for (let i = 0; i < 12; i++) ctx.fillRect((i * 5) % 15, (i * 3) % 15, 1, 1);
  });

  const snow = makePixelTexture(16, 510, (ctx, rand) => {
    fillNoise(ctx, rand, ['#eef6fc', '#e2effa', '#f7fbff', '#d6e7f5']);
  });

  const ice = makePixelTexture(16, 511, (ctx, rand) => {
    fillNoise(ctx, rand, ['#78b7e6', '#8ac4f0', '#6ba9d9', '#9ed1f7']);
    ctx.fillStyle = '#e0f4ff';
    ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(3, 3, 2, 1);
    ctx.fillRect(10, 10, 4, 1);
  });

  const spruceLeaves = makePixelTexture(16, 512, (ctx, rand) => {
    fillNoise(ctx, rand, ['#1a3d2b', '#224c36', '#143022', '#295940']);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = '#e6f2fc';
      ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 6), 2, 1);
    }
  });

  const prismarine = makePixelTexture(16, 513, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2e7872', '#388c85', '#25635e', '#459e96']);
    ctx.fillStyle = '#1b4744';
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 11, 16, 1);
    ctx.fillRect(6, 0, 1, 5);
    ctx.fillRect(11, 5, 1, 6);
  });

  const seaLantern = makePixelTexture(16, 514, (ctx, rand) => {
    fillNoise(ctx, rand, ['#9ee8e0', '#b5f5ee', '#82d6ce']);
    fillNoise(ctx, rand, ['#e0fffc', '#ffffff'], 3, 3, 10, 10);
    ctx.fillStyle = '#4ea89e';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
  });

  const swampGrass = makePixelTexture(16, 515, (ctx, rand) => {
    fillNoise(ctx, rand, ['#3c542e', '#476136', '#314525', '#4f6b3d']);
  });

  const swampWater = makePixelTexture(16, 516, (ctx, rand) => {
    fillNoise(ctx, rand, ['#29473a', '#315445', '#213b30', '#386150']);
    ctx.fillStyle = '#5f947c';
    for (let i = 0; i < 6; i++) ctx.fillRect(Math.floor(rand() * 13), Math.floor(rand() * 16), 3, 1);
  });

  const redMushroom = makePixelTexture(16, 517, (ctx, rand) => {
    fillNoise(ctx, rand, ['#b91c1c', '#c72424', '#a61717']);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(2, 3, 3, 3);
    ctx.fillRect(10, 2, 3, 2);
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillRect(12, 11, 2, 2);
  });

  // Iconic original-style Minecraft Skeleton Skull & Ribcage textures
  const skeletonFace = makePixelTexture(16, 401, (ctx, rand) => {
    fillNoise(ctx, rand, ['#cfcfcf', '#dcdcdc', '#c4c4c4', '#e3e3e3']);
    // Subtle shaded lower jaw edge
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(0, 14, 16, 2);
    // Classic wide rectangular dark eye sockets (4x2)
    ctx.fillStyle = '#1a1a1f';
    ctx.fillRect(2, 7, 4, 2);
    ctx.fillRect(10, 7, 4, 2);
    // Centered dark-grey nasal triangle/cavity
    ctx.fillStyle = '#5e5e66';
    ctx.fillRect(6, 9, 4, 2);
    ctx.fillStyle = '#2e2e36';
    ctx.fillRect(7, 9, 2, 2);
    // Iconic horizontal dark Skeleton mouth bar!
    ctx.fillStyle = '#222229';
    ctx.fillRect(2, 12, 12, 2);
    ctx.fillStyle = '#474752';
    ctx.fillRect(2, 11, 12, 1);
  });

  const skeletonSkullSide = makePixelTexture(16, 402, (ctx, rand) => {
    fillNoise(ctx, rand, ['#c4cdd6', '#cfd7e0', '#b5bec7', '#d8e0e8']);
    ctx.fillStyle = '#8b95a1';
    ctx.fillRect(0, 12, 16, 4);
  });

  const skeletonRibs = makePixelTexture(16, 403, (ctx, rand) => {
    fillNoise(ctx, rand, ['#1a1e29', '#141720']);
    // Vertical spine + crisp horizontal rib bars!
    ctx.fillStyle = '#cfd7e0';
    ctx.fillRect(7, 0, 2, 16);
    for (const ry of [2, 5, 8, 11]) {
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(2, ry, 12, 2);
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(2, ry + 1, 12, 1);
    }
    // Pelvis band at bottom
    ctx.fillStyle = '#bfc8d1';
    ctx.fillRect(3, 14, 10, 2);
  });

  const skeletonBone = makePixelTexture(16, 404, (ctx, rand) => {
    fillNoise(ctx, rand, ['#cfd7e0', '#dce3eb', '#bfc8d1', '#b4bdc7']);
    ctx.fillStyle = '#8d96a1';
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
  });

  cachedSet = {
    grassTop,
    grassSide,
    dirt,
    stone,
    cobble,
    mossyCobble,
    oakLog,
    oakLogTop,
    oakPlanks,
    leaves,
    doorWood,
    doorIron,
    water,
    torchWood,
    endStone,
    obsidian,
    purpur,
    netherBrick,
    netherrack,
    lava,
    sand,
    sandstone,
    cactus,
    snow,
    ice,
    spruceLeaves,
    prismarine,
    seaLantern,
    swampGrass,
    swampWater,
    redMushroom,
    zombieFace,
    zombieFaceBase,
    zombieHeadSide,
    zombieHeadTop,
    zombieShirt,
    zombiePants,
    zombieArm,
    zombieForearm,
    villagerFace,
    villagerHeadSide,
    villagerRobe,
    skeletonFace,
    skeletonSkullSide,
    skeletonRibs,
    skeletonBone,
  };

  return cachedSet;
}

// =========================================================================
// CACHED PROCEDURAL 16x16 PIXEL-SHADED MOB SKIN GENERATOR
// Replaces flat solid colors on Villagers, Animals, Iron Golem & Wiki Mobs!
// =========================================================================
const dynamicSkinCache = new Map<string, THREE.CanvasTexture>();

function shiftHex(hexNum: number, delta: number): string {
  const r = Math.max(0, Math.min(255, ((hexNum >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((hexNum >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (hexNum & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

export function getPixelShadedTexture(
  baseHex: number,
  style: 'cloth' | 'fur' | 'iron' | 'stone' | 'skin' = 'cloth',
  seed = 777
): THREE.CanvasTexture {
  const key = `${baseHex}-${style}-${seed}`;
  const hit = dynamicSkinCache.get(key);
  if (hit) return hit;

  const spread = style === 'iron' ? 14 : style === 'fur' ? 20 : style === 'stone' ? 18 : 13;
  const pal = [
    shiftHex(baseHex, -spread),
    shiftHex(baseHex, -Math.round(spread * 0.45)),
    shiftHex(baseHex, 0),
    shiftHex(baseHex, Math.round(spread * 0.5)),
    shiftHex(baseHex, spread),
  ];

  const tex = makePixelTexture(16, seed + (baseHex & 0xfff), (ctx, rand) => {
    fillNoise(ctx, rand, pal);
    if (style === 'cloth') {
      // Subtle vertical cloth weave & darker hem edge
      ctx.fillStyle = shiftHex(baseHex, -26);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillStyle = shiftHex(baseHex, 16);
      ctx.fillRect(2, 1, 12, 1);
    } else if (style === 'iron') {
      // Riveted iron plate border & highlight bevel
      ctx.fillStyle = shiftHex(baseHex, -28);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = shiftHex(baseHex, 24);
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillStyle = shiftHex(baseHex, -34);
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(13, 2, 1, 1);
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
    } else if (style === 'fur') {
      // Organic pixel tufts
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = rand() > 0.5 ? shiftHex(baseHex, 22) : shiftHex(baseHex, -22);
        ctx.fillRect(Math.floor(rand() * 14), Math.floor(rand() * 15), 2, 1);
      }
    }
  });

  dynamicSkinCache.set(key, tex);
  return tex;
}

export function getVillagerProfessionRobeTexture(
  robeHex: number,
  apronHex: number,
  hasBadge: boolean
): THREE.CanvasTexture {
  const key = `v-robe-${robeHex}-${apronHex}-${hasBadge}`;
  const hit = dynamicSkinCache.get(key);
  if (hit) return hit;

  const tex = makePixelTexture(16, robeHex & 0xffff, (ctx, rand) => {
    // Shaded robe base
    fillNoise(ctx, rand, [
      shiftHex(robeHex, -16),
      shiftHex(robeHex, -6),
      shiftHex(robeHex, 0),
      shiftHex(robeHex, 12),
    ]);
    // Side shadow folds
    ctx.fillStyle = shiftHex(robeHex, -32);
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    // Front stitched apron panel
    fillNoise(
      ctx,
      rand,
      [shiftHex(apronHex, -12), shiftHex(apronHex, 0), shiftHex(apronHex, 10)],
      3,
      2,
      10,
      13
    );
    ctx.fillStyle = shiftHex(apronHex, -28);
    ctx.fillRect(3, 2, 1, 13);
    ctx.fillRect(12, 2, 1, 13);
    ctx.fillRect(3, 14, 10, 1);
    // Leather belt + buckle + Emerald tier gem
    if (hasBadge) {
      ctx.fillStyle = '#261b12';
      ctx.fillRect(0, 9, 16, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(7, 9, 2, 2);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(10, 8, 3, 3);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(11, 9, 1, 1);
    }
  });

  dynamicSkinCache.set(key, tex);
  return tex;
}
