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

  // Moody Dungeons tattered teal-slate tunic with bronze belt buckle
  const zombieShirt = makePixelTexture(16, 204, (ctx, rand) => {
    fillNoise(ctx, rand, ['#205e66', '#1b5159', '#276d75', '#17454d']);
    fillNoise(ctx, rand, ['#3d7039', '#2e592b'], 2, 9, 4, 3);
    fillNoise(ctx, rand, ['#112f36', '#0e282e'], 10, 3, 4, 4);
    ctx.fillStyle = '#2e211b';
    ctx.fillRect(0, 13, 16, 3);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(6, 13, 4, 2);
  });

  const zombiePants = makePixelTexture(16, 205, (ctx, rand) => {
    fillNoise(ctx, rand, ['#2b2c4a', '#242540', '#343659', '#1f2038']);
    fillNoise(ctx, rand, ['#241e1b', '#2e2622'], 0, 12, 16, 4);
  });

  const zombieArm = makePixelTexture(16, 206, (ctx, rand) => {
    fillNoise(ctx, rand, ['#40753c', '#478042', '#376634']);
    fillNoise(ctx, rand, ['#205e66', '#1b5159', '#276d75'], 0, 0, 16, 8);
    ctx.fillStyle = '#123338';
    ctx.fillRect(0, 8, 16, 1);
  });

  const zombieForearm = makePixelTexture(16, 207, (ctx, rand) => {
    fillNoise(ctx, rand, ['#40753c', '#478042', '#376634', '#4e8a48']);
    // Muddy/dark knuckle tips
    fillNoise(ctx, rand, ['#2b5229', '#234221'], 0, 13, 16, 3);
  });

  const villagerFace = makePixelTexture(16, 301, (ctx, rand) => {
    fillNoise(ctx, rand, ['#c99c77', '#d1a480', '#bf926d']);
    fillNoise(ctx, rand, ['#4a301e', '#593b25'], 0, 0, 16, 3);
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(2, 5, 12, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 6, 3, 2);
    ctx.fillRect(10, 6, 3, 2);
    ctx.fillStyle = '#2d9954';
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(10, 6, 2, 2);
    ctx.fillStyle = '#b38460';
    ctx.fillRect(6, 8, 4, 4);
    ctx.fillStyle = '#734d34';
    ctx.fillRect(5, 13, 6, 1);
  });

  const villagerRobe = makePixelTexture(16, 302, (ctx, rand) => {
    fillNoise(ctx, rand, ['#5c3e26', '#66452b', '#4f3520']);
    fillNoise(ctx, rand, ['#288246', '#329653'], 6, 0, 4, 16);
    ctx.fillStyle = '#e0b34c';
    ctx.fillRect(0, 10, 16, 2);
  });

  // Original Dungeons-styled Skeleton Skull & Ribcage textures
  const skeletonFace = makePixelTexture(16, 401, (ctx, rand) => {
    fillNoise(ctx, rand, ['#cfd7e0', '#dce3eb', '#bfc8d1', '#e4eaf0']);
    // Subtle bone forehead crack (original character detail!)
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(10, 2, 1, 3);
    ctx.fillRect(11, 4, 2, 1);
    // Deep hollow eye sockets
    ctx.fillStyle = '#11141c';
    ctx.fillRect(2, 6, 4, 3);
    ctx.fillRect(10, 6, 4, 3);
    // Hollow nasal cavity
    ctx.fillStyle = '#252a36';
    ctx.fillRect(7, 9, 2, 2);
    // Dark bony grin with teeth bars
    ctx.fillStyle = '#181c26';
    ctx.fillRect(3, 12, 10, 2);
    ctx.fillStyle = '#dce3eb';
    ctx.fillRect(5, 12, 1, 2);
    ctx.fillRect(8, 12, 1, 2);
    ctx.fillRect(11, 12, 1, 2);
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
    zombieFace,
    zombieFaceBase,
    zombieHeadSide,
    zombieHeadTop,
    zombieShirt,
    zombiePants,
    zombieArm,
    zombieForearm,
    villagerFace,
    villagerRobe,
    skeletonFace,
    skeletonSkullSide,
    skeletonRibs,
    skeletonBone,
  };

  return cachedSet;
}
