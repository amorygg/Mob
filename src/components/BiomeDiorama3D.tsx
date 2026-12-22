import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MobBiome } from '../data/mobs/catalog';
import { DungeonId } from '../data/mobs/dungeons';
import { WIKI_MOB_MAP } from '../data/mobs/wikiMobs';
import { getVoxelTextures, getPixelShadedTexture } from '../game/textures/voxelTextures';
import { createZombieRig } from '../game/models/zombieRig';
import { createSkeletonRig } from '../game/models/skeletonRig';
import { createCreeperRig } from '../game/models/creeperRig';
import { createEndermanRig } from '../game/models/endermanRig';
import { createVillagerRig } from '../game/models/villagerRig';
import {
  createIronGolemRig,
  createPigRig,
  createCowRig,
  createCatRig,
  createWolfRig,
} from '../game/models/friendlyRigs';
import { createWikiMobRig } from '../game/models/wikiMobRig';

export type HabitatSelection =
  | { kind: 'biome'; id: MobBiome }
  | { kind: 'dungeon'; id: DungeonId };

interface BiomeDiorama3DProps {
  selection: HabitatSelection;
}

export interface BiomeVisualMeta {
  skyBg: string;
  fogColor: number;
  ambientSky: number;
  ambientGround: number;
  sunColor: number;
  featuredMobs: string[];
  arenaRoute: string | null;
  arenaLabel: string;
  secondaryArenaRoute?: string;
  secondaryArenaLabel?: string;
  dimensionLabel: string;
  structures: string[];
  terrainSummary: string;
}

export const BIOME_VISUAL_META: Record<MobBiome, BiomeVisualMeta> = {
  'plains-village': {
    skyBg: '#162738',
    fogColor: 0x162738,
    ambientSky: 0xaed9ff,
    ambientGround: 0x263b22,
    sunColor: 0xfff3cc,
    featuredMobs: ['villager', 'iron-golem', 'pig', 'cow'],
    arenaRoute: '/mob/villager/meet',
    arenaLabel: 'PLAY 3D VILLAGE ARENA',
    secondaryArenaRoute: '/mob/zombie/siege',
    secondaryArenaLabel: 'VILLAGE HORDE SIEGE',
    dimensionLabel: 'Overworld',
    structures: ['Oak Village Cottages', 'Cobble Watchtower', 'Village Well', 'Blacksmith Forge'],
    terrainSummary: 'Expanded emerald plains with timber cottages, cobbled crossroads, watchtower & flower meadows.',
  },
  'forest-taiga': {
    skyBg: '#12211c',
    fogColor: 0x12211c,
    ambientSky: 0x9ec9b0,
    ambientGround: 0x1e2e1d,
    sunColor: 0xfef3c7,
    featuredMobs: ['wolf', 'fox', 'bee'],
    arenaRoute: '/mob/wolf/meet',
    arenaLabel: 'PLAY 3D FOREST ARENA',
    dimensionLabel: 'Overworld',
    structures: ['Woodland Outpost Lodge', 'Spruce & Oak Groves', 'Bee Wildflower Clearing'],
    terrainSummary: 'Dense spruce & oak canopies surrounding a timber woodland lodge, mossy boulders & flower meadow.',
  },
  jungle: {
    skyBg: '#0e241b',
    fogColor: 0x0e241b,
    ambientSky: 0x86efac,
    ambientGround: 0x14331d,
    sunColor: 0xfde68a,
    featuredMobs: ['panda', 'parrot', 'ocelot'],
    arenaRoute: '/mob/panda/pov',
    arenaLabel: 'PLAY PANDA 3D POV',
    dimensionLabel: 'Overworld',
    structures: ['Mossy Jungle Temple', 'Giant Canopy Trees', 'Bamboo Thicket'],
    terrainSummary: 'Stepped mossy cobblestone Jungle Temple nestled under towering vine trees & dense bamboo groves.',
  },
  'savanna-badlands': {
    skyBg: '#261a14',
    fogColor: 0x261a14,
    ambientSky: 0xfdba74,
    ambientGround: 0x452715,
    sunColor: 0xfef08a,
    featuredMobs: ['armadillo', 'llama'],
    arenaRoute: '/mob/armadillo/pov',
    arenaLabel: 'PLAY ARMADILLO 3D POV',
    dimensionLabel: 'Overworld',
    structures: ['Red Terracotta Mesa Arch', 'Badlands Mineshaft', 'Acacia Outpost'],
    terrainSummary: 'Layered red terracotta mesa cliffs with a timber Badlands Mineshaft entrance & flat-topped acacia trees.',
  },
  desert: {
    skyBg: '#261e12',
    fogColor: 0x261e12,
    ambientSky: 0xfde68a,
    ambientGround: 0x5c4322,
    sunColor: 0xfffbeb,
    featuredMobs: ['husk', 'camel'],
    arenaRoute: '/mob/husk/meet',
    arenaLabel: 'PLAY 3D DESERT ARENA',
    dimensionLabel: 'Overworld',
    structures: ['Desert Pyramid Temple', 'Sandstone House', 'Palm Oasis Pool'],
    terrainSummary: 'Grand twin-tower Desert Pyramid overlooking a sandstone house, palm oasis & towering green cacti.',
  },
  'ocean-river': {
    skyBg: '#091f2c',
    fogColor: 0x091f2c,
    ambientSky: 0x67e8f9,
    ambientGround: 0x0d2b3b,
    sunColor: 0xa5f3fc,
    featuredMobs: ['drowned', 'guardian', 'dolphin'],
    arenaRoute: '/mob/drowned/meet',
    arenaLabel: 'PLAY 3D OCEAN ARENA',
    dimensionLabel: 'Overworld',
    structures: ['Prismarine Ocean Monument', 'Sunken Shipwreck', 'Coral Reefs'],
    terrainSummary: 'Multi-tiered Prismarine Ocean Monument with glowing Sea Lanterns, sunken wooden Shipwreck & vibrant coral.',
  },
  'snowy-tundra': {
    skyBg: '#101d2e',
    fogColor: 0x101d2e,
    ambientSky: 0xbae6fd,
    ambientGround: 0x263c52,
    sunColor: 0xe0f2fe,
    featuredMobs: ['stray', 'polar-bear', 'snow-golem'],
    arenaRoute: '/mob/stray/meet',
    arenaLabel: 'PLAY 3D SNOWY ARENA',
    dimensionLabel: 'Overworld',
    structures: ['Snowy Spruce Cabin', 'Ice Igloo Dome', 'Glacial Ice Spikes'],
    terrainSummary: 'Warm-lit timber cabin, domed snow Igloo, crystalline Ice Spikes cathedral & frost-capped spruce pines.',
  },
  swamp: {
    skyBg: '#101c16',
    fogColor: 0x101c16,
    ambientSky: 0xa3e635,
    ambientGround: 0x1e2b1d,
    sunColor: 0xd9f99d,
    featuredMobs: ['bogged', 'witch', 'frog', 'slime'],
    arenaRoute: '/mob/bogged/meet',
    arenaLabel: 'PLAY 3D SWAMP ARENA',
    dimensionLabel: 'Overworld',
    structures: ['Elevated Witch Hut', 'Wooden Pier', 'Giant Spotted Mushrooms'],
    terrainSummary: 'Stilt-elevated Swamp Witch Hut above lily-pad marsh pools, wooden boardwalk & giant red spotted mushrooms.',
  },
  'caves-deep-dark': {
    skyBg: '#070e16',
    fogColor: 0x070e16,
    ambientSky: 0x38bdf8,
    ambientGround: 0x0c1622,
    sunColor: 0x67e8f9,
    featuredMobs: ['warden', 'axolotl', 'glow-squid', 'cave-spider'],
    arenaRoute: '/arena/cave',
    arenaLabel: 'ENTER 3D CAVE ARENA',
    dimensionLabel: 'Underground',
    structures: ['Stone Refuge Cabin', 'Ancient City Arch', 'Amethyst Geode', 'Lush Axolotl Pool'],
    terrainSummary:
      'Vast subterranean cavern with a timber refuge cabin, deepslate stalactites, glowing Sculk, amethyst crystals & Lush Pool.',
  },
  nether: {
    skyBg: '#220b0d',
    fogColor: 0x220b0d,
    ambientSky: 0xfca5a5,
    ambientGround: 0x3b120e,
    sunColor: 0xfb923c,
    featuredMobs: ['wither-skeleton', 'ghast', 'blaze', 'piglin'],
    arenaRoute: '/mob/wither-skeleton/meet',
    arenaLabel: 'PLAY 3D NETHER ARENA',
    dimensionLabel: 'The Nether',
    structures: ['Nether Fortress Bridge', 'Bastion Blackstone Keep', 'Blazing Lava Sea'],
    terrainSummary: 'Towering Nether Brick fortress bridge spanning glowing lava beside a gilded Blackstone Bastion tower.',
  },
  end: {
    skyBg: '#120a21',
    fogColor: 0x120a21,
    ambientSky: 0xd8b4fe,
    ambientGround: 0x1e1136,
    sunColor: 0xf5d0fe,
    featuredMobs: ['enderman', 'shulker', 'ender-dragon'],
    arenaRoute: '/mob/enderman/meet',
    arenaLabel: 'PLAY 3D END ARENA',
    dimensionLabel: 'The End',
    structures: ['Twin Obsidian Crystal Spires', 'End City Purpur Tower', 'End Rod Walkways'],
    terrainSummary: 'Sprawling End Stone citadel anchored by twin End-Crystal Obsidian towers & a glowing Purpur skyscraper.',
  },
};

const DUNGEON_ATMOSPHERE: Record<
  DungeonId,
  { skyBg: string; fogColor: number; ambientSky: number; ambientGround: number; sunColor: number }
> = {
  'trial-chambers': {
    skyBg: '#111b24',
    fogColor: 0x111b24,
    ambientSky: 0x7dd3fc,
    ambientGround: 0x2b2019,
    sunColor: 0xfdba74,
  },
  'nether-fortress': {
    skyBg: '#220a0d',
    fogColor: 0x220a0d,
    ambientSky: 0xfb923c,
    ambientGround: 0x381115,
    sunColor: 0xfef08a,
  },
  'bastion-remnant': {
    skyBg: '#1c120d',
    fogColor: 0x1c120d,
    ambientSky: 0xfacc15,
    ambientGround: 0x291a12,
    sunColor: 0xfde047,
  },
  'ancient-city': {
    skyBg: '#061119',
    fogColor: 0x061119,
    ambientSky: 0x2dd4bf,
    ambientGround: 0x091620,
    sunColor: 0x5eead4,
  },
  'ocean-monument': {
    skyBg: '#071f2b',
    fogColor: 0x071f2b,
    ambientSky: 0x22d3ee,
    ambientGround: 0x0b2a36,
    sunColor: 0xa5f3fc,
  },
  'woodland-mansion': {
    skyBg: '#16111c',
    fogColor: 0x16111c,
    ambientSky: 0xd8b4fe,
    ambientGround: 0x241712,
    sunColor: 0xfde68a,
  },
  stronghold: {
    skyBg: '#0e1416',
    fogColor: 0x0e1416,
    ambientSky: 0xa3e635,
    ambientGround: 0x1d2428,
    sunColor: 0xd9f99d,
  },
  'end-city': {
    skyBg: '#140b24',
    fogColor: 0x140b24,
    ambientSky: 0xe879f9,
    ambientGround: 0x26153d,
    sunColor: 0xf5d0fe,
  },
  'monster-room': {
    skyBg: '#0f1410',
    fogColor: 0x0f1410,
    ambientSky: 0xbef264,
    ambientGround: 0x1d241b,
    sunColor: 0xfdba74,
  },
};

type UpdatableMob = (elapsed: number) => void;

/**
 * Grand 11x11 Interactive Rotating 3D Voxel Habitat Diorama supporting ALL 11 Biomes
 * and ALL 9 Dungeons with full miniature buildings, structures, and live animated 3D mobs!
 */
export function BiomeDiorama3D({ selection }: BiomeDiorama3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const atmo =
      selection.kind === 'biome'
        ? BIOME_VISUAL_META[selection.id]
        : DUNGEON_ATMOSPHERE[selection.id];

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 390;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(atmo.skyBg);
    scene.fog = new THREE.FogExp2(atmo.fogColor, 0.025);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    camera.position.set(0, 7.2, 14.4);
    camera.lookAt(0, 1.8, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(atmo.ambientSky, atmo.ambientGround, 1.1));
    const sun = new THREE.DirectionalLight(atmo.sunColor, 0.95);
    sun.position.set(8, 14, 9);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(atmo.ambientSky, 0.38);
    rim.position.set(-9, 6, -8);
    scene.add(rim);

    const tex = getVoxelTextures();
    const island = new THREE.Group();
    scene.add(island);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const placeBlock = (
      x: number,
      y: number,
      z: number,
      mat: THREE.Material | THREE.Material[],
      sx = 1,
      sy = 1,
      sz = 1
    ) => {
      const m = new THREE.Mesh(boxGeo, mat);
      m.position.set(x, y, z);
      if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
      island.add(m);
      return m;
    };

    // Shared voxel materials
    const grassBlockMat = [
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassTop }),
      new THREE.MeshLambertMaterial({ map: tex.dirt }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
    ];
    const dirtMat = new THREE.MeshLambertMaterial({ map: tex.dirt });
    const stoneMat = new THREE.MeshLambertMaterial({ map: tex.stone });
    const cobbleMat = new THREE.MeshLambertMaterial({ map: tex.cobble });
    const mossyMat = new THREE.MeshLambertMaterial({ map: tex.mossyCobble });
    const oakLogMat = new THREE.MeshLambertMaterial({ map: tex.oakLog });
    const oakPlanksMat = new THREE.MeshLambertMaterial({ map: tex.oakPlanks });
    const leavesMat = new THREE.MeshLambertMaterial({ map: tex.leaves });
    const spruceMat = new THREE.MeshLambertMaterial({ map: tex.spruceLeaves });
    const doorWoodMat = new THREE.MeshLambertMaterial({ map: tex.doorWood });
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const waterMat = new THREE.MeshLambertMaterial({ map: tex.water, transparent: true, opacity: 0.78 });
    const swampWaterMat = new THREE.MeshLambertMaterial({ map: tex.swampWater, transparent: true, opacity: 0.82 });
    const swampGrassMat = new THREE.MeshLambertMaterial({ map: tex.swampGrass });
    const sandMat = new THREE.MeshLambertMaterial({ map: tex.sand });
    const sandstoneMat = new THREE.MeshLambertMaterial({ map: tex.sandstone });
    const cactusMat = new THREE.MeshLambertMaterial({ map: tex.cactus });
    const snowMat = new THREE.MeshLambertMaterial({ map: tex.snow });
    const iceMat = new THREE.MeshLambertMaterial({ map: tex.ice, transparent: true, opacity: 0.86 });
    const prismarineMat = new THREE.MeshLambertMaterial({ map: tex.prismarine });
    const seaLanternMat = new THREE.MeshLambertMaterial({
      map: tex.seaLantern,
      emissive: 0x67e8f9,
      emissiveIntensity: 0.5,
    });
    const redMushMat = new THREE.MeshLambertMaterial({ map: tex.redMushroom });
    const netherrackMat = new THREE.MeshLambertMaterial({ map: tex.netherrack });
    const netherBrickMat = new THREE.MeshLambertMaterial({ map: tex.netherBrick });
    const lavaMat = new THREE.MeshLambertMaterial({
      map: tex.lava,
      emissive: 0xf97316,
      emissiveIntensity: 0.65,
    });
    const endStoneMat = new THREE.MeshLambertMaterial({ map: tex.endStone });
    const obsidianMat = new THREE.MeshLambertMaterial({ map: tex.obsidian });
    const purpurMat = new THREE.MeshLambertMaterial({ map: tex.purpur });

    // Rich custom architecture materials
    const deepslateMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x282c36, 'stone', 950) });
    const sculkMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x0c3442, 'stone', 951),
      emissive: 0x14b8a6,
      emissiveIntensity: 0.35,
    });
    const amethystMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x9333ea, 'stone', 952),
      emissive: 0xa855f7,
      emissiveIntensity: 0.45,
    });
    const terracottaMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xb4532a, 'stone', 953) });
    const orangeTerracottaMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xd97706, 'stone', 971) });
    const savannaGrassMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x8a8c3c, 'fur', 954) });
    const bambooMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x4d9c32, 'cloth', 955) });
    const copperMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xc26b4a, 'iron', 960) });
    const oxCopperMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x4fa68c, 'iron', 961) });
    const tuffMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x5d635e, 'stone', 962) });
    const blackstoneMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x231f26, 'stone', 963) });
    const gildedBlackstoneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x524222, 'iron', 964),
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
    });
    const goldBlockMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xfacc15, 'iron', 965),
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
    });
    const darkOakMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x3b2414, 'cloth', 966) });
    const crimsonCarpetMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x991b1b, 'cloth', 967) });
    const blueWoolMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x1d4ed8, 'cloth', 968) });
    const bookshelfMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x7c4a26, 'cloth', 972) });
    const spawnerCageMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
    const orangeSpawnerMat = new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true });
    const endPortalFrameMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x3f6e5c, 'stone', 969) });
    const endPortalVoidMat = new THREE.MeshBasicMaterial({ color: 0x050816 });
    const cobwebMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });

    // Grand 11x11 (-5..5) floating island base with tapered underside!
    const buildBase = (
      topMatFor: (x: number, z: number) => THREE.Material | THREE.Material[],
      subMat: THREE.Material
    ) => {
      for (let x = -5; x <= 5; x++) {
        for (let z = -5; z <= 5; z++) {
          if (Math.abs(x) === 5 && Math.abs(z) === 5) continue;
          placeBlock(x, -0.5, z, topMatFor(x, z));
          if (Math.abs(x) <= 4 && Math.abs(z) <= 4) {
            placeBlock(x, -1.5, z, subMat);
          }
          if (Math.abs(x) <= 2 && Math.abs(z) <= 2) {
            placeBlock(x, -2.5, z, subMat);
          }
        }
      }
    };

    // Helper: Miniature full Minecraft House with pitched roof, window & door!
    const buildMiniHouse = (
      cx: number,
      cz: number,
      wallMat: THREE.Material,
      cornerMat: THREE.Material,
      roofMat: THREE.Material,
      baseY = 0
    ) => {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let y = 0; y < 3; y++) {
            const isCorner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
            const isFrontMid = dx === 0 && dz === 1;
            if (isFrontMid && y < 2) continue;
            if (dx === 0 && dz === 0) continue; // hollow interior
            placeBlock(cx + dx, baseY + y + 0.5, cz + dz, isCorner ? cornerMat : wallMat);
          }
        }
      }
      // Wooden door & lit warm window!
      placeBlock(cx, baseY + 1.0, cz + 1.02, doorWoodMat, 0.88, 1.85, 0.16);
      placeBlock(cx + 1.02, baseY + 1.5, cz, windowGlowMat, 0.16, 0.72, 0.72);
      // Pitched 2-tier roof!
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          placeBlock(cx + dx, baseY + 3.4, cz + dz, roofMat, 1, 0.65, 1);
        }
      }
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          placeBlock(cx + dx, baseY + 4.0, cz + dz, roofMat, 1, 0.65, 1);
        }
      }
    };

    const extraSpinners: THREE.Object3D[] = [];
    const addSpawnerCage = (x: number, y: number, z: number, wireMat: THREE.Material, flameColor: number) => {
      placeBlock(x, y, z, wireMat, 0.96, 0.96, 0.96);
      const flame = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: flameColor })
      );
      flame.position.set(x, y, z);
      island.add(flame);
      extraSpinners.push(flame);
    };

    // =========================================================================
    // 1. EXPANDED 11x11 BIOME DIORAMAS WITH FULL STRUCTURE BUILDINGS!
    // =========================================================================
    if (selection.kind === 'biome') {
      const biome = selection.id;
      if (biome === 'plains-village') {
        buildBase((x, z) => (Math.abs(x) <= 0 || z === 1 ? cobbleMat : grassBlockMat), dirtMat);
        // Full Oak Village Cottage (NW)
        buildMiniHouse(-3, -3, oakPlanksMat, oakLogMat, cobbleMat);
        // Village Cobble Watchtower (NE)
        for (let y = 0.5; y <= 4.5; y++) {
          placeBlock(2, y, -4, cobbleMat);
          placeBlock(4, y, -4, cobbleMat);
          placeBlock(2, y, -2, cobbleMat);
          placeBlock(4, y, -2, cobbleMat);
        }
        for (let x = 2; x <= 4; x++) {
          for (let z = -4; z <= -2; z++) placeBlock(x, 5.4, z, oakPlanksMat, 1, 0.6, 1);
        }
        placeBlock(3, 6.2, -3, windowGlowMat, 0.5, 0.5, 0.5);
        // Village Well (SW) + Oak Trees (SE)
        placeBlock(-3, 0.3, 3, cobbleMat, 1.8, 0.6, 1.8);
        placeBlock(-3, 0.65, 3, waterMat, 1.1, 0.12, 1.1);
        placeBlock(4, 0.5, 2, oakLogMat);
        placeBlock(4, 1.5, 2, oakLogMat);
        placeBlock(4, 2.5, 2, leavesMat, 2.2, 1.4, 2.2);
      } else if (biome === 'forest-taiga') {
        buildBase((x, z) => ((x + z) % 5 === 0 ? mossyMat : grassBlockMat), dirtMat);
        // Woodland Outpost Timber Lodge!
        buildMiniHouse(-3, -3, darkOakMat, oakLogMat, spruceMat);
        // Dense Tall Spruce & Oak Canopy
        [
          [3, -3, 4],
          [4, 1, 3],
          [-4, 2, 3],
          [0, -4, 4],
        ].forEach(([tx, tz, th]) => {
          for (let y = 0.5; y <= th - 0.5; y++) placeBlock(tx, y, tz, oakLogMat);
          placeBlock(tx, th + 0.2, tz, spruceMat, 2.2, 1.2, 2.2);
          placeBlock(tx, th + 1.2, tz, spruceMat, 1.3, 1.1, 1.3);
        });
        // Wildflower meadow for hovering Bee
        const flY = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.3 });
        placeBlock(2.2, 0.18, 2.5, flY, 0.26, 0.36, 0.26);
        placeBlock(2.8, 0.18, 3.0, new THREE.MeshLambertMaterial({ color: 0xef4444 }), 0.26, 0.36, 0.26);
      } else if (biome === 'jungle') {
        buildBase((x, z) => (x >= 2 && x <= 4 && z >= 2 && z <= 4 ? waterMat : grassBlockMat), dirtMat);
        // Stepped Mossy Cobblestone Jungle Temple (NW)!
        for (let y = 0; y < 3; y++) {
          for (let x = -4; x <= -1; x++) {
            for (let z = -4; z <= -1; z++) {
              if (x === -2 && z === -1 && y < 2) continue;
              placeBlock(x, y + 0.5, z, (x + y + z) % 2 === 0 ? mossyMat : cobbleMat);
            }
          }
        }
        placeBlock(-2.5, 3.5, -2.5, mossyMat, 2.4, 1, 2.4);
        // Giant 2x2 Jungle Canopy Tree (NE)
        for (let y = 0.5; y <= 4.5; y++) placeBlock(3, y, -3, oakLogMat, 1.3, 1, 1.3);
        placeBlock(3, 5.2, -3, leavesMat, 3.6, 1.3, 3.6);
        // Tall Bamboo Forest!
        [
          [-4.2, 2.0, 4.4],
          [-3.4, 3.2, 3.8],
          [-4.0, 3.8, 4.0],
          [1.2, -4.0, 4.2],
          [0.4, -3.5, 3.4],
        ].forEach(([bx, bz, bh]) => {
          placeBlock(bx, bh / 2, bz, bambooMat, 0.26, bh, 0.26);
        });
      } else if (biome === 'savanna-badlands') {
        buildBase((x, z) => (x <= -1 && z <= 0 ? terracottaMat : savannaGrassMat), terracottaMat);
        // Banded Red Terracotta Mesa Arch & Badlands Mineshaft Tunnel!
        for (let y = 0.5; y <= 4.5; y++) {
          const mat = y === 2.5 ? orangeTerracottaMat : terracottaMat;
          placeBlock(-4, y, -4, mat, 2, 1, 2);
          placeBlock(-1, y, -4, mat, 1.4, 1, 1.8);
        }
        placeBlock(-2.5, 4.5, -4, orangeTerracottaMat, 4.2, 1, 1.8);
        // Timber Mineshaft Entrance
        placeBlock(-3, 1.5, -2.2, oakLogMat, 0.35, 3, 0.35);
        placeBlock(-1, 1.5, -2.2, oakLogMat, 0.35, 3, 0.35);
        placeBlock(-2, 2.9, -2.2, oakPlanksMat, 2.5, 0.35, 0.45);
        // Savanna Acacia House + Flat-Topped Acacia Trees!
        buildMiniHouse(3, -3, oakPlanksMat, terracottaMat, savannaGrassMat);
        placeBlock(3.6, 1.5, 2.8, oakLogMat, 0.5, 3, 0.5);
        placeBlock(3.6, 3.1, 2.8, savannaGrassMat, 3.0, 0.6, 3.0);
      } else if (biome === 'desert') {
        buildBase(
          (x, z) =>
            x >= 2 && x <= 4 && z >= 2 && z <= 4
              ? waterMat
              : x <= 0 && z <= -1
                ? sandstoneMat
                : sandMat,
          sandstoneMat
        );
        // Iconic Desert Pyramid Temple with Twin Towers (NW)!
        for (let step = 0; step < 3; step++) {
          const sz = 4.4 - step * 1.2;
          placeBlock(-2.5, 0.5 + step, -2.5, step === 1 ? orangeTerracottaMat : sandstoneMat, sz, 1, sz);
        }
        placeBlock(-4.2, 2.0, -0.8, sandstoneMat, 1.2, 4, 1.2);
        placeBlock(-0.8, 2.0, -0.8, sandstoneMat, 1.2, 4, 1.2);
        placeBlock(-2.5, 1.0, -0.3, blackstoneMat, 1.1, 2, 0.3);
        // Sandstone Desert Village House (NE)
        buildMiniHouse(3, -3, sandstoneMat, sandstoneMat, sandMat);
        // Palm Tree by Oasis + Cacti!
        for (let y = 0.5; y <= 3.5; y++) placeBlock(4, y, 4, oakLogMat, 0.6, 1, 0.6);
        placeBlock(4, 4.1, 4, leavesMat, 2.4, 0.7, 2.4);
        [
          [-4, 2.5, 3],
          [-2.5, 3.8, 2],
          [0.5, 3.5, 3],
        ].forEach(([cx, cz, ch]) => {
          placeBlock(cx, ch / 2, cz, cactusMat, 0.78, ch, 0.78);
        });
      } else if (biome === 'ocean-river') {
        buildBase((x, z) => (Math.abs(x) <= 2 && Math.abs(z) <= 2 ? prismarineMat : sandMat), prismarineMat);
        for (let x = -4; x <= 4; x++) {
          for (let z = -4; z <= 4; z++) {
            placeBlock(x, 0.28, z, waterMat, 1, 0.56, 1);
          }
        }
        // Full Multi-Tiered Prismarine Ocean Monument (North)!
        placeBlock(-1.5, 1.0, -3.0, prismarineMat, 5.2, 2.0, 3.2);
        placeBlock(-1.5, 2.6, -3.0, prismarineMat, 3.4, 1.2, 2.4);
        placeBlock(-1.5, 3.6, -3.0, seaLanternMat, 1.6, 0.9, 1.6);
        placeBlock(-3.5, 2.2, -1.6, seaLanternMat, 0.9, 2.8, 0.9);
        placeBlock(0.5, 2.2, -1.6, seaLanternMat, 0.9, 2.8, 0.9);
        // Sunken Wooden Shipwreck Bow (SE)!
        placeBlock(3.2, 0.9, 2.4, oakPlanksMat, 2.2, 1.4, 3.2);
        placeBlock(3.2, 2.6, 2.4, oakLogMat, 0.35, 3.2, 0.35);
        // Vibrant Coral Reefs
        placeBlock(-3.5, 0.5, 2.8, new THREE.MeshLambertMaterial({ color: 0xf43f5e }), 0.7, 0.8, 0.7);
        placeBlock(-2.4, 0.5, 3.5, new THREE.MeshLambertMaterial({ color: 0xfacc15 }), 0.7, 0.65, 0.7);
        placeBlock(-4.0, 0.5, 1.4, new THREE.MeshLambertMaterial({ color: 0xa855f7 }), 0.65, 0.75, 0.65);
      } else if (biome === 'snowy-tundra') {
        buildBase((x, z) => (x >= 1 && x <= 4 && z >= 2 && z <= 4 ? iceMat : snowMat), stoneMat);
        // Warm-Lit Snowy Spruce Cabin (NW)!
        buildMiniHouse(-3, -3, oakPlanksMat, oakLogMat, snowMat);
        // Domed Snowy Igloo (SW)!
        placeBlock(-3.2, 0.8, 2.8, snowMat, 2.6, 1.6, 2.6);
        placeBlock(-3.2, 1.9, 2.8, snowMat, 1.8, 0.7, 1.8);
        placeBlock(-1.8, 0.7, 2.8, snowMat, 1.0, 1.4, 1.2);
        // Towering Glacial Ice Spikes Cathedral (NE)!
        [
          [3.2, -3.2, 5.2],
          [1.6, -4.0, 3.8],
          [4.2, -1.4, 3.4],
        ].forEach(([ix, iz, ih]) => {
          placeBlock(ix, ih / 2, iz, iceMat, 1.0, ih, 1.0);
          placeBlock(ix, ih + 0.5, iz, iceMat, 0.55, 1.0, 0.55);
        });
      } else if (biome === 'swamp') {
        buildBase(
          (x, z) => (x >= -1 && z >= 0 && x <= 4 && z <= 4 ? swampWaterMat : swampGrassMat),
          dirtMat
        );
        // Elevated Swamp Witch Hut on Oak Stilts (NW)!
        [-4, -2].forEach((sx) => {
          [-4, -2].forEach((sz) => placeBlock(sx, 0.7, sz, oakLogMat, 0.45, 1.4, 0.45));
        });
        buildMiniHouse(-3, -3, darkOakMat, oakLogMat, mossyMat, 1.2);
        // Wooden Boardwalk Pier + Giant Red Spotted Mushrooms!
        for (let z = -1; z <= 3; z++) placeBlock(-1, 0.25, z, oakPlanksMat, 1.0, 0.3, 1.0);
        [
          [3, -3],
          [-3.5, 3],
        ].forEach(([mx, mz]) => {
          const stemMat = new THREE.MeshLambertMaterial({ color: 0xe7e5e4 });
          placeBlock(mx, 1.4, mz, stemMat, 0.7, 2.8, 0.7);
          placeBlock(mx, 3.0, mz, redMushMat, 2.6, 0.9, 2.6);
        });
        placeBlock(2, 0.06, 2, new THREE.MeshLambertMaterial({ color: 0x22c55e }), 0.85, 0.08, 0.85);
      } else if (biome === 'caves-deep-dark') {
        buildBase(
          (x, z) =>
            x >= 1 && z >= 1 && x <= 4 && z <= 4
              ? waterMat
              : (x + z) % 2 === 0
                ? sculkMat
                : deepslateMat,
          deepslateMat
        );
        // Subterranean Stone Refuge Cabin (NW)!
        buildMiniHouse(-3, -3, cobbleMat, oakLogMat, deepslateMat);
        // Tall Deepslate Cavern Wall + Hanging Stalactites (NE)
        for (let x = 0; x <= 4; x++) {
          placeBlock(x, 2.0, -4.5, x === 2 ? sculkMat : deepslateMat, 1, 4.0, 1);
        }
        placeBlock(2, 4.3, -3.2, deepslateMat, 4.8, 0.8, 3.2);
        placeBlock(1, 3.4, -2.5, stoneMat, 0.4, 1.2, 0.4);
        placeBlock(3, 3.2, -2.8, stoneMat, 0.45, 1.5, 0.45);
        // Sparkling Amethyst Geode Cluster (SW)!
        const c1 = placeBlock(-3.6, 0.9, 2.6, amethystMat, 0.52, 1.7, 0.52);
        c1.rotation.z = 0.25;
        const c2 = placeBlock(-2.8, 0.7, 3.2, amethystMat, 0.42, 1.3, 0.42);
        c2.rotation.z = -0.3;
        const c3 = placeBlock(-3.8, 0.65, 3.6, amethystMat, 0.36, 1.1, 0.36);
        c3.rotation.x = 0.25;
      } else if (biome === 'nether') {
        buildBase(
          (x, z) => (x >= 1 && z >= 0 && x <= 4 && z <= 4 ? lavaMat : netherrackMat),
          netherrackMat
        );
        // Grand Nether Brick Fortress Multi-Arch Bridge (North)!
        for (let y = 0.5; y <= 3.5; y++) {
          placeBlock(-4, y, -3, netherBrickMat);
          placeBlock(-1, y, -3, netherBrickMat);
          placeBlock(2, y, -3, netherBrickMat);
        }
        for (let x = -4; x <= 2; x++) placeBlock(x, 4.2, -3, netherBrickMat, 1, 0.9, 1.8);
        // Side Blackstone Bastion Tower (SW)!
        placeBlock(-3.2, 1.8, 2.6, blackstoneMat, 2.6, 3.6, 2.6);
        placeBlock(-3.2, 3.8, 2.6, gildedBlackstoneMat, 2.8, 0.7, 2.8);
      } else if (biome === 'end') {
        buildBase(() => endStoneMat, endStoneMat);
        // Twin Towering Obsidian Pillars with Spinning Magenta End Crystals!
        [
          [-3.5, -3.5, 5.0],
          [3.5, -3.5, 4.2],
        ].forEach(([px, pz, ph]) => {
          placeBlock(px, ph / 2, pz, obsidianMat, 1.6, ph, 1.6);
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.55, 0),
            new THREE.MeshBasicMaterial({ color: 0xe879f9 })
          );
          crystal.position.set(px, ph + 1.0, pz);
          crystal.add(
            new THREE.Mesh(
              new THREE.BoxGeometry(0.88, 0.88, 0.88),
              new THREE.MeshBasicMaterial({ color: 0xf5d0fe, wireframe: true })
            )
          );
          island.add(crystal);
          extraSpinners.push(crystal);
        });
        // End City Purpur Skyscraper Tower (NE)!
        placeBlock(3.2, 2.0, 2.4, purpurMat, 2.4, 4.0, 2.4);
        placeBlock(3.2, 4.3, 2.4, purpurMat, 3.0, 0.8, 3.0);
        const endRodMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
        placeBlock(1.8, 3.2, 2.4, endRodMat, 0.16, 1.0, 0.16);
      }
    } else {
      // =========================================================================
      // 2. EXPANDED 11x11 DUNGEON & STRUCTURE 3D DIORAMAS (9 Iconic Dungeons!)
      // =========================================================================
      const dungeon = selection.id;
      if (dungeon === 'trial-chambers') {
        buildBase(
          (x, z) =>
            (Math.abs(x) + Math.abs(z)) % 2 === 0
              ? (x + z) % 3 === 0
                ? oxCopperMat
                : tuffMat
              : copperMat,
          tuffMat
        );
        // Grand Copper-and-Tuff Combat Hall with Twin Galleries & Glowing Copper Bulbs!
        for (let y = 0.5; y <= 4.5; y++) {
          placeBlock(-4, y, -4, y % 2 === 0 ? oxCopperMat : copperMat);
          placeBlock(4, y, -4, y % 2 === 0 ? copperMat : oxCopperMat);
          placeBlock(-4, y, 0, tuffMat);
          placeBlock(4, y, 0, tuffMat);
        }
        placeBlock(0, 4.8, -4, tuffMat, 9.2, 0.9, 1.6);
        const bulbMat = new THREE.MeshLambertMaterial({
          color: 0xfdba74,
          emissive: 0xf97316,
          emissiveIntensity: 0.75,
        });
        [-2.5, 0, 2.5].forEach((bx) => placeBlock(bx, 4.2, -3.2, bulbMat, 0.55, 0.55, 0.55));
        // Central Trial Spawner & Locked Trial Vault!
        addSpawnerCage(0, 0.65, -3.2, spawnerCageMat, 0x38bdf8);
        placeBlock(-2.4, 0.6, -3.2, copperMat, 1.1, 1.2, 1.1);
        placeBlock(2.4, 0.6, -3.2, oxCopperMat, 1.1, 1.2, 1.1);
      } else if (dungeon === 'nether-fortress') {
        buildBase(
          (x, z) => (Math.abs(x) >= 4 || z >= 4 ? lavaMat : netherBrickMat),
          netherBrickMat
        );
        for (let y = 0.5; y <= 4.5; y++) {
          placeBlock(-3, y, -3, netherBrickMat, 1.3, 1, 1.3);
          placeBlock(3, y, -3, netherBrickMat, 1.3, 1, 1.3);
          placeBlock(-3, y, 1, netherBrickMat, 1.1, 1, 1.1);
          placeBlock(3, y, 1, netherBrickMat, 1.1, 1, 1.1);
        }
        placeBlock(0, 4.8, -3, netherBrickMat, 7.6, 1.0, 2.0);
        // Elevated Blaze Spawner Staircase Platform!
        placeBlock(0, 0.7, -3, netherBrickMat, 2.4, 1.4, 2.0);
        addSpawnerCage(0, 2.0, -3, orangeSpawnerMat, 0xfacc15);
      } else if (dungeon === 'bastion-remnant') {
        buildBase(
          (x, z) => ((x + z) % 3 === 0 ? gildedBlackstoneMat : blackstoneMat),
          blackstoneMat
        );
        // Massive Ruined Blackstone Fortress Courtyard!
        placeBlock(-3.5, 2.4, -3.2, blackstoneMat, 2.6, 4.8, 2.6);
        placeBlock(3.5, 2.0, -3.2, blackstoneMat, 2.6, 4.0, 2.6);
        placeBlock(0, 4.4, -3.8, gildedBlackstoneMat, 6.2, 1.2, 1.4);
        // Colossal Gold Block Vault Mound!
        placeBlock(0, 0.6, -2.4, goldBlockMat, 3.0, 1.2, 2.0);
        placeBlock(0, 1.7, -2.4, goldBlockMat, 1.8, 1.0, 1.4);
      } else if (dungeon === 'ancient-city') {
        buildBase(
          (x, z) => (Math.abs(x) <= 0 ? blueWoolMat : (x + z) % 2 === 0 ? sculkMat : deepslateMat),
          deepslateMat
        );
        // Colossal Ancient City Warden Portal Frame!
        for (let y = 0.5; y <= 5.0; y++) {
          placeBlock(-3.5, y, -3.5, deepslateMat, 1.3, 1, 1.4);
          placeBlock(3.5, y, -3.5, deepslateMat, 1.3, 1, 1.4);
        }
        placeBlock(0, 5.4, -3.5, deepslateMat, 8.6, 1.2, 1.6);
        // Soul Lantern Pillars + Sculpted Sculk Shrieker!
        const soulMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
        [-2.8, 2.8].forEach((sx) => {
          placeBlock(sx, 0.9, 2.8, deepslateMat, 0.8, 1.8, 0.8);
          placeBlock(sx, 2.1, 2.8, soulMat, 0.45, 0.6, 0.45);
        });
        placeBlock(0, 0.35, -3.2, sculkMat, 1.4, 0.7, 1.2);
      } else if (dungeon === 'ocean-monument') {
        buildBase(
          (x, z) => (Math.abs(x) <= 1 && Math.abs(z) <= 1 ? goldBlockMat : prismarineMat),
          prismarineMat
        );
        for (let x = -4; x <= 4; x++) {
          for (let z = -4; z <= 4; z++) placeBlock(x, 0.28, z, waterMat, 1, 0.56, 1);
        }
        // Monument Stepped Prismarine Pyramid + Sea Lantern Colonnade!
        placeBlock(0, 1.2, -3.2, prismarineMat, 7.6, 2.4, 2.6);
        placeBlock(0, 3.0, -3.2, prismarineMat, 5.0, 1.4, 2.0);
        placeBlock(0, 4.1, -3.2, seaLanternMat, 2.2, 1.0, 1.4);
        [-3.2, 3.2].forEach((px) => placeBlock(px, 2.2, -1.6, seaLanternMat, 0.9, 3.2, 0.9));
      } else if (dungeon === 'woodland-mansion') {
        buildBase((x, z) => (Math.abs(x) <= 1 ? crimsonCarpetMat : darkOakMat), cobbleMat);
        // Grand 2-Story Dark Oak Woodland Mansion Facade with Lit Windows!
        placeBlock(0, 2.4, -3.6, darkOakMat, 8.6, 4.8, 1.6);
        placeBlock(-4.0, 2.5, -3.4, cobbleMat, 1.2, 5.0, 2.0);
        placeBlock(4.0, 2.5, -3.4, cobbleMat, 1.2, 5.0, 2.0);
        placeBlock(-2.0, 3.0, -2.75, windowGlowMat, 1.3, 1.2, 0.18);
        placeBlock(2.0, 3.0, -2.75, windowGlowMat, 1.3, 1.2, 0.18);
        placeBlock(0, 5.2, -3.6, cobbleMat, 9.4, 0.9, 2.4);
        // Jail Cell Bars on right side for captive Allay!
        placeBlock(3.4, 1.5, 1.8, cobwebMat, 1.8, 3.0, 1.8);
      } else if (dungeon === 'stronghold') {
        buildBase(
          (x, z) =>
            Math.abs(x) <= 1 && Math.abs(z) <= 1
              ? endPortalVoidMat
              : (x + z) % 3 === 0
                ? mossyMat
                : stoneMat,
          stoneMat
        );
        // End Portal Frame Ring with Glowing Eyes of Ender!
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        [
          [-1, -2],
          [0, -2],
          [1, -2],
          [-2, -1],
          [-2, 0],
          [-2, 1],
          [2, -1],
          [2, 0],
          [2, 1],
        ].forEach(([px, pz]) => {
          placeBlock(px, 0.35, pz, endPortalFrameMat, 0.92, 0.7, 0.92);
          placeBlock(px, 0.78, pz, eyeMat, 0.36, 0.16, 0.36);
        });
        // Stronghold Library Bookshelf Wing (Back-Left) + Silverfish Spawner!
        placeBlock(-3.6, 1.8, -3.6, bookshelfMat, 2.2, 3.6, 1.8);
        placeBlock(3.6, 1.8, -3.6, mossyMat, 2.2, 3.6, 1.8);
        addSpawnerCage(0, 1.35, -3.2, orangeSpawnerMat, 0x94a3b8);
      } else if (dungeon === 'end-city') {
        buildBase((x, z) => ((x + z) % 2 === 0 ? purpurMat : endStoneMat), endStoneMat);
        // Twin Purpur Skyscraper Towers + End Ship Floating Prow!
        placeBlock(-3.0, 2.4, -3.2, purpurMat, 2.4, 4.8, 2.4);
        placeBlock(-3.0, 5.1, -3.2, purpurMat, 3.2, 0.9, 3.2);
        placeBlock(3.0, 2.0, -3.2, purpurMat, 2.4, 4.0, 2.4);
        placeBlock(3.0, 4.3, -3.2, purpurMat, 3.2, 0.9, 3.2);
        placeBlock(0, 3.2, -3.2, endStoneMat, 4.0, 0.8, 1.6);
        const endRodMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
        placeBlock(-1.6, 2.6, -2.2, endRodMat, 0.16, 1.1, 0.16);
        placeBlock(1.6, 2.6, -2.2, endRodMat, 0.16, 1.1, 0.16);
      } else if (dungeon === 'monster-room') {
        buildBase((x, z) => ((x + z) % 2 === 0 ? mossyMat : cobbleMat), cobbleMat);
        // Classic Mossy Cobblestone Chamber Walls + Oak Mineshaft Tunnel!
        placeBlock(-3.4, 1.8, -3.4, mossyMat, 2.6, 3.6, 2.6);
        placeBlock(3.4, 1.8, -3.4, cobbleMat, 2.6, 3.6, 2.6);
        // Mineshaft Oak Arches & Cobwebs!
        placeBlock(3.2, 1.6, 1.6, oakLogMat, 0.45, 3.2, 0.45);
        placeBlock(3.2, 3.2, 0.0, oakPlanksMat, 0.55, 0.45, 3.8);
        placeBlock(2.4, 2.2, 1.2, cobwebMat, 1.1, 1.1, 1.1);
        // Flaming Mob Spawner + Wooden Loot Chests!
        addSpawnerCage(0, 0.6, -2.2, orangeSpawnerMat, 0xf97316);
        placeBlock(-2.6, 0.48, 1.0, oakPlanksMat, 0.95, 0.95, 0.95);
        placeBlock(-3.6, 0.48, 1.0, oakPlanksMat, 0.95, 0.95, 0.95);
      }
    }

    // =========================================================================
    // SPAWN LIVE ANIMATED 3D MOBS INHABITING THIS BIOME OR DUNGEON!
    // =========================================================================
    const updaters: UpdatableMob[] = [];

    const spawnMob = (
      mobId: string,
      x: number,
      y: number,
      z: number,
      rotY: number,
      scale = 0.88
    ) => {
      if (mobId === 'villager') {
        const r = createVillagerRig(scale, 'librarian');
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.35 }));
      } else if (mobId === 'iron-golem') {
        const r = createIronGolemRig(scale * 0.78);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        r.setPoppyVisible(true);
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.25, offeringPoppy: true }));
      } else if (mobId === 'pig') {
        const r = createPigRig(scale);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.4 }));
      } else if (mobId === 'cow') {
        const r = createCowRig(scale * 0.9);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.25, grazing: Math.sin(t * 0.8) > 0.4 }));
      } else if (mobId === 'cat') {
        const r = createCatRig(scale);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, sitting: true }));
      } else if (mobId === 'wolf') {
        const r = createWolfRig(scale);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        r.setTamed(true);
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.35 }));
      } else if (mobId === 'zombie' || mobId === 'husk' || mobId === 'drowned') {
        const zVar = mobId === 'zombie' ? 'normal' : mobId;
        const r = createZombieRig(scale, zVar);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => {
          const s = Math.sin(t * 4.2);
          r.leftLeg.rotation.x = s * 0.38;
          r.rightLeg.rotation.x = -s * 0.38;
          r.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(t * 2.1) * 0.06;
          r.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(t * 2.1) * 0.06;
          r.updateExpression({ elapsed: t, angry: 0.3 });
        });
      } else if (mobId === 'skeleton' || mobId === 'stray' || mobId === 'wither-skeleton' || mobId === 'bogged') {
        const v = mobId === 'skeleton' ? 'normal' : mobId === 'wither-skeleton' ? 'wither' : mobId;
        const r = createSkeletonRig(scale * (v === 'wither' ? 0.84 : 0.92), v);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.3, aiming: 0.55 }));
      } else if (mobId === 'creeper') {
        const r = createCreeperRig(scale * 0.9);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.3 }));
      } else if (mobId === 'enderman') {
        const r = createEndermanRig(scale * 0.8);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.25 }));
      } else {
        const entry = WIKI_MOB_MAP[mobId];
        if (!entry) return;
        const r = createWikiMobRig(entry.model, mobId);
        r.root.scale.setScalar(scale);
        r.root.position.set(x, y, z);
        r.root.rotation.y = rotY;
        island.add(r.root);
        updaters.push((t) => r.updatePose({ elapsed: t, walking: 0.45 }));
      }
    };

    if (selection.kind === 'biome') {
      const biome = selection.id;
      if (biome === 'plains-village') {
        spawnMob('villager', -0.4, 0, 1.4, 0.35, 0.95);
        spawnMob('iron-golem', 1.8, 0, 0.2, -0.45, 0.9);
        spawnMob('pig', -1.8, 0, 2.2, 0.7, 1.0);
        spawnMob('cow', 2.4, 0, 2.4, -0.6, 0.95);
      } else if (biome === 'forest-taiga') {
        spawnMob('wolf', -1.2, 0, 1.6, 0.4, 1.05);
        spawnMob('fox', 1.4, 0, 1.2, -0.6, 1.1);
        spawnMob('bee', 2.4, 1.1, 2.6, -0.5, 0.9);
      } else if (biome === 'jungle') {
        spawnMob('panda', 0.2, 0, 1.4, 0.25, 0.98);
        spawnMob('parrot', 2.4, 5.85, -2.4, 0.6, 1.2);
        spawnMob('ocelot', -1.8, 0, 2.0, 0.5, 1.05);
      } else if (biome === 'savanna-badlands') {
        spawnMob('armadillo', -1.2, 0, 2.0, 0.5, 1.2);
        spawnMob('llama', 1.2, 0, 1.2, -0.4, 0.95);
      } else if (biome === 'desert') {
        spawnMob('husk', -1.4, 0, 1.8, 0.45, 0.96);
        spawnMob('camel', 1.2, 0, 0.8, -0.5, 0.9);
      } else if (biome === 'ocean-river') {
        spawnMob('drowned', -1.6, 0.15, 1.8, 0.4, 0.92);
        spawnMob('guardian', 0.6, 1.4, 0.6, -0.35, 0.95);
        spawnMob('dolphin', 0.4, 0.65, 2.8, -1.0, 0.9);
      } else if (biome === 'snowy-tundra') {
        spawnMob('stray', -0.8, 0, 1.6, 0.35, 0.96);
        spawnMob('polar-bear', 1.8, 0, 0.8, -0.5, 0.9);
        spawnMob('snow-golem', 0.2, 0, -0.8, 0.1, 0.92);
      } else if (biome === 'swamp') {
        spawnMob('bogged', -1.6, 0, 1.8, 0.45, 0.92);
        spawnMob('witch', 0.5, 0, -0.8, -0.25, 0.92);
        spawnMob('frog', 2.0, 0.1, 2.0, -0.8, 1.2);
        spawnMob('slime', 0.2, 0, 2.8, 0.2, 0.8);
      } else if (biome === 'caves-deep-dark') {
        spawnMob('warden', -0.4, 0, 0.4, 0.25, 0.85);
        spawnMob('cave-spider', -2.2, 0, 1.4, 0.65, 1.0);
        spawnMob('axolotl', 2.4, -0.15, 2.6, -0.9, 1.0);
        spawnMob('glow-squid', 2.2, 1.25, -0.6, -0.4, 0.82);
      } else if (biome === 'nether') {
        spawnMob('wither-skeleton', -1.2, 0, 1.6, 0.45, 0.94);
        spawnMob('piglin', 0.6, 0, 2.0, -0.2, 0.92);
        spawnMob('blaze', 2.4, 0.8, -0.8, -0.6, 0.85);
        spawnMob('ghast', -0.2, 3.2, -0.4, 0.2, 0.78);
      } else if (biome === 'end') {
        spawnMob('enderman', -0.8, 0, 1.8, 0.35, 0.9);
        spawnMob('shulker', 3.2, 4.7, 2.4, -0.5, 0.85);
        spawnMob('ender-dragon', 0.2, 3.4, 0.0, 0.4, 0.8);
      }
    } else {
      const dungeon = selection.id;
      if (dungeon === 'trial-chambers') {
        spawnMob('breeze', 0.0, 0.35, 1.0, 0.15, 1.0);
        spawnMob('bogged', -2.0, 0, 1.8, 0.5, 0.92);
        spawnMob('stray', 2.0, 0, 1.8, -0.5, 0.92);
      } else if (dungeon === 'nether-fortress') {
        spawnMob('blaze', 0.0, 1.1, 0.8, 0.1, 0.96);
        spawnMob('wither-skeleton', -1.8, 0, 1.8, 0.45, 0.94);
        spawnMob('magma-cube', 1.8, 0, 1.8, -0.4, 0.84);
      } else if (dungeon === 'bastion-remnant') {
        spawnMob('piglin-brute', -0.2, 0, 1.4, 0.2, 0.98);
        spawnMob('piglin', 1.8, 0, 1.8, -0.45, 0.92);
        spawnMob('hoglin', -2.2, 0, 1.0, 0.65, 0.86);
      } else if (dungeon === 'ancient-city') {
        spawnMob('warden', 0.0, 0, 0.8, 0.1, 0.98);
      } else if (dungeon === 'ocean-monument') {
        spawnMob('elder-guardian', 0.0, 1.6, 0.8, 0.15, 0.9);
        spawnMob('guardian', -2.2, 0.9, 2.0, 0.55, 0.84);
        spawnMob('guardian', 2.2, 0.9, 2.0, -0.55, 0.84);
      } else if (dungeon === 'woodland-mansion') {
        spawnMob('evoker', -0.4, 0, 1.2, 0.15, 0.96);
        spawnMob('vindicator', 1.6, 0, 1.8, -0.45, 0.94);
        spawnMob('vex', -2.0, 1.6, 1.2, 0.5, 1.0);
        spawnMob('allay', 3.4, 1.6, 1.8, -0.4, 1.0);
      } else if (dungeon === 'stronghold') {
        spawnMob('silverfish', 0.0, 0.02, 2.8, 0.2, 1.25);
        spawnMob('skeleton', -2.4, 0, 2.4, 0.45, 0.92);
        spawnMob('enderman', 2.4, 0, 2.4, -0.45, 0.82);
      } else if (dungeon === 'end-city') {
        spawnMob('shulker', -3.0, 5.55, -3.2, 0.35, 0.88);
        spawnMob('shulker', 3.0, 4.75, -3.2, -0.35, 0.88);
        spawnMob('enderman', 0.0, 0, 1.8, 0.2, 0.9);
      } else if (dungeon === 'monster-room') {
        spawnMob('cave-spider', 1.8, 0, 1.8, -0.45, 1.05);
        spawnMob('zombie', -1.2, 0, 2.0, 0.35, 0.94);
        spawnMob('creeper', 0.4, 0, 0.8, -0.1, 0.92);
      }
    }

    // Drag to orbit 360°!
    let userYaw = 0.52;
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      userYaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 390;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      if (!dragging) userYaw += dt * 0.2;
      island.rotation.y = userYaw;
      island.position.y = Math.sin(t * 1.0) * 0.09;

      for (const sp of extraSpinners) {
        sp.rotation.y = t * 1.8;
        sp.rotation.x = Math.sin(t * 1.4) * 0.35;
      }
      for (const fn of updaters) fn(t);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [selection.kind, selection.id]);

  return (
    <div
      ref={mountRef}
      className="w-full h-[360px] sm:h-[420px] cursor-grab active:cursor-grabbing select-none"
      title="Drag to orbit this expanded 11x11 3D Habitat Diorama"
    />
  );
}
