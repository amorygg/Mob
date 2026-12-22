import * as THREE from 'three';
import { createVoxelGrid, VoxelGrid, BlockType } from './voxelMesher';
import { getVoxelTextures } from '../textures/voxelTextures';
import { createVillageArena, VillageArena, DoorState, TorchMount } from './villageArena';

export type ArenaBiome = 'village' | 'end' | 'nether' | 'desert' | 'snowy' | 'ocean' | 'swamp' | 'cave';

export interface BiomeArena extends VillageArena {
  biome: ArenaBiome;
  decorGroup: THREE.Group;
  updateDecor: (elapsed: number) => void;
}

function attachCollisionHelpers(
  grid: VoxelGrid,
  size: number,
  height: number,
  doors: DoorState[],
  torchMounts: TorchMount[],
  biome: ArenaBiome,
  decorGroup: THREE.Group,
  updateDecor: (elapsed: number) => void
): BiomeArena {
  const isShadedAt = (x: number, y: number, z: number): boolean => {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    const gy = Math.floor(y);
    const b1 = grid.get(gx, 1, gz);
    const b2 = grid.get(gx, gy, gz);
    if (b1 === 'water' || b2 === 'water' || b1 === 'swampWater' || b2 === 'swampWater') {
      return true;
    }
    for (let checkY = Math.max(2, gy + 1); checkY < height; checkY++) {
      if (grid.isOpaque(gx, checkY, gz)) return true;
    }
    return false;
  };

  const isInWater = (x: number, y: number, z: number): boolean => {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    const gy = Math.floor(y + 0.15);
    const b1 = grid.get(gx, gy, gz);
    const b2 = grid.get(gx, 1, gz);
    return b1 === 'water' || b1 === 'swampWater' || (y < 2.05 && (b2 === 'water' || b2 === 'swampWater'));
  };

  const toggleNearestDoor = (
    pos: THREE.Vector3,
    maxDist = 4.2
  ): 'opened' | 'closed' | 'iron_locked' | 'none' => {
    let best: DoorState | null = null;
    let bestD = Infinity;
    for (const d of doors) {
      if (d.broken) continue;
      const center = new THREE.Vector3(d.x + 0.5, d.y + 1.0, d.z + 0.5);
      const dist = pos.distanceTo(center);
      if (dist < maxDist && dist < bestD) {
        best = d;
        bestD = dist;
      }
    }
    if (!best) return 'none';
    if (best.isIron) return 'iron_locked';
    best.open = !best.open;
    best.mesh.rotation.y = best.open ? Math.PI * 0.48 : 0;
    best.mesh.position.set(
      best.open ? best.x + 0.12 : best.x + 0.5,
      best.y + 1.0,
      best.open ? best.z + 0.92 : best.z + 0.5
    );
    return best.open ? 'opened' : 'closed';
  };

  const isBlockedCell = (bx: number, by: number, bz: number): boolean => {
    if (grid.isSolid(bx, by, bz)) return true;
    for (const d of doors) {
      if (!d.broken && !d.open && bx === d.x && bz === d.z && (by === d.y || by === d.y + 1)) {
        return true;
      }
    }
    return false;
  };

  const isWalkableCollision = (x: number, y: number, z: number, radius = 0.3): boolean => {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    const minY = Math.floor(y + 0.12);
    const maxY = Math.floor(y + 1.72);

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (isBlockedCell(bx, by, bz)) return true;
        }
      }
    }
    return false;
  };

  const getFloorHeight = (x: number, currentY: number, z: number, radius = 0.28): number => {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    let highest = 1.0;

    const maxCheckY = Math.min(height - 1, Math.floor(currentY + 0.08));
    for (let bz = minZ; bz <= maxZ; bz++) {
      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = maxCheckY; by >= 0; by--) {
          if (isBlockedCell(bx, by, bz)) {
            highest = Math.max(highest, by + 1);
            break;
          }
        }
      }
    }
    return highest;
  };

  return {
    biome,
    grid,
    size,
    doors,
    torchMounts,
    decorGroup,
    updateDecor,
    villagerSpawn: new THREE.Vector3(15.5, 2.0, 6.8),
    zombieStart: new THREE.Vector3(8.6, 2.0, 24.4),
    playerStart: new THREE.Vector3(15.5, 2.0, 15.5),
    isShadedAt,
    isInWater,
    toggleNearestDoor,
    isWalkableCollision,
    getFloorHeight,
  };
}

function buildPerimeter(grid: VoxelGrid, size: number, wallBlock: BlockType) {
  for (let i = 0; i < size; i++) {
    grid.set(i, 2, 0, wallBlock);
    grid.set(i, 3, 0, wallBlock);
    grid.set(i, 2, size - 1, wallBlock);
    grid.set(i, 3, size - 1, wallBlock);
    grid.set(0, 2, i, wallBlock);
    grid.set(0, 3, i, wallBlock);
    grid.set(size - 1, 2, i, wallBlock);
    grid.set(size - 1, 3, i, wallBlock);
  }
}

function buildStandardDoors(tex: ReturnType<typeof getVoxelTextures>): DoorState[] {
  const woodDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.0, 0.18),
    new THREE.MeshLambertMaterial({ map: tex.doorWood })
  );
  woodDoorMesh.position.set(15.5, 3.0, 10.5);

  const ironDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.0, 1.0),
    new THREE.MeshLambertMaterial({ map: tex.doorIron })
  );
  ironDoorMesh.position.set(19.5, 3.0, 7.5);

  return [
    { x: 15, y: 2, z: 10, hp: 4, maxHp: 4, broken: false, isIron: false, mesh: woodDoorMesh },
    { x: 19, y: 2, z: 7, hp: 999, maxHp: 999, broken: false, isIron: true, mesh: ironDoorMesh },
  ];
}

function buildSanctuary(
  grid: VoxelGrid,
  floorBlock: BlockType,
  cornerBlock: BlockType,
  wallLow: BlockType,
  wallHigh: BlockType,
  roofBlock: BlockType
) {
  for (let z = 4; z <= 10; z++) {
    for (let x = 12; x <= 19; x++) {
      grid.set(x, 1, z, floorBlock);
      const isWall = x === 12 || x === 19 || z === 4 || z === 10;
      const isCorner = (x === 12 || x === 19) && (z === 4 || z === 10);
      if (isWall) {
        for (let y = 2; y <= 5; y++) {
          if (x === 15 && z === 10 && (y === 2 || y === 3)) continue;
          if (x === 19 && z === 7 && (y === 2 || y === 3)) continue;
          if (y === 3 && ((z === 10 && (x === 13 || x === 17)) || (z === 4 && (x === 14 || x === 17)))) {
            continue;
          }
          grid.set(x, y, z, isCorner ? cornerBlock : y === 2 ? wallLow : wallHigh);
        }
      }
      grid.set(x, 6, z, roofBlock);
    }
  }
  for (let z = 5; z <= 9; z++) {
    for (let x = 13; x <= 18; x++) {
      grid.set(x, 7, z, roofBlock);
    }
  }
}

/**
 * Creates a full 32x32 playable 3D Biome Arena matched to the mob's home biome!
 */
export function createBiomeArena(biome: ArenaBiome): BiomeArena {
  if (biome === 'village') {
    const v = createVillageArena();
    return {
      ...v,
      biome: 'village',
      decorGroup: new THREE.Group(),
      updateDecor: () => {},
    };
  }

  const size = 32;
  const height = 14;
  const grid = createVoxelGrid(size, height, size);
  const tex = getVoxelTextures();
  const decorGroup = new THREE.Group();
  const crystals: THREE.Mesh[] = [];
  let doors: DoorState[] = [];
  let torchMounts: TorchMount[] = [];

  if (biome === 'end') {
    // ================= THE END ISLAND =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'endStone');
        grid.set(x, 1, z, 'endStone');
      }
    }
    buildPerimeter(grid, size, 'obsidian');

    // Purpur walkway cross
    for (let z = 5; z <= 25; z++) {
      grid.set(15, 1, z, 'purpur');
      grid.set(16, 1, z, 'purpur');
    }
    for (let x = 6; x <= 25; x++) {
      grid.set(x, 1, 15, 'purpur');
      grid.set(x, 1, 16, 'purpur');
    }

    // 4 Towering Obsidian Pillars topped with pulsing End Crystals!
    const pillarSpots = [
      [8, 8, 9],
      [23, 8, 10],
      [8, 22, 8],
      [23, 22, 9],
    ];
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0xf0abfc });
    const crystalFrameMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, wireframe: true });

    pillarSpots.forEach(([px, pz, ph]) => {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let y = 2; y <= ph; y++) {
            grid.set(px + dx, y, pz + dz, 'obsidian');
          }
        }
      }
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
      crystal.position.set(px + 0.5, ph + 2.1, pz + 0.5);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), crystalFrameMat);
      crystal.add(frame);
      decorGroup.add(crystal);
      crystals.push(crystal);
    });

    // Purpur End City Archway (x=13..18, z=18..20)
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 5; y++) {
        grid.set(13, y, z, 'purpur');
        grid.set(18, y, z, 'purpur');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 6, z, 'purpur');
    }

    // Small Water Pool Hazard (so Enderman water weakness still works!)
    for (let z = 17; z <= 20; z++) {
      for (let x = 21; x <= 24; x++) {
        const isEdge = x === 21 || x === 24 || z === 17 || z === 20;
        const isEntrance = x === 21 && (z === 18 || z === 19);
        if (isEntrance) grid.set(x, 1, z, 'obsidian');
        else if (isEdge) grid.set(x, 2, z, 'obsidian');
        else grid.set(x, 1, z, 'water');
      }
    }

    // Chorus Purpur stalks
    [
      [5, 14, 5],
      [26, 14, 6],
      [15, 6, 6],
    ].forEach(([cx, cz, ch]) => {
      for (let y = 2; y < 2 + ch; y++) grid.set(cx, y, cz, 'purpur');
      grid.set(cx + 1, 2 + ch - 1, cz, 'purpur');
      grid.set(cx - 1, 2 + ch - 2, cz, 'purpur');
    });

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 4.2, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 4.2, 21.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'nether') {
    // ================= NETHER FORTRESS & LAVA BRIDGE =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const isLavaTrench = (x >= 2 && x <= 5) || (x >= 26 && x <= 29);
        grid.set(x, 0, z, 'netherrack');
        grid.set(x, 1, z, isLavaTrench ? 'lava' : 'netherBrick');
      }
    }
    buildPerimeter(grid, size, 'netherBrick');

    // Fortress Sanctuary Keep (north center)
    buildSanctuary(grid, 'netherBrick', 'netherBrick', 'netherBrick', 'netherBrick', 'netherBrick');
    doors = buildStandardDoors(tex);

    // Classic 2-block high Nether Fortress Arches!
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 4; y++) {
        grid.set(13, y, z, 'netherBrick');
        grid.set(18, y, z, 'netherBrick');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 5, z, 'netherBrick');
    }

    // Netherrack crag pillars for cover
    [
      [9, 13],
      [22, 13],
      [9, 23],
      [22, 23],
    ].forEach(([nx, nz]) => {
      for (let y = 2; y <= 5; y++) grid.set(nx, y, nz, 'netherrack');
      grid.set(nx, 6, nz, 'netherBrick');
    });

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(15.5, 3.6, 5.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'desert') {
    // ================= DESERT OASIS & SANDSTONE TEMPLE =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'sandstone');
        grid.set(x, 1, z, 'sand');
      }
    }
    for (let z = 5; z <= 24; z++) {
      grid.set(15, 1, z, 'sandstone');
      grid.set(16, 1, z, 'sandstone');
    }
    buildPerimeter(grid, size, 'sandstone');

    // Desert Sandstone Temple Sanctuary (x=12..19, z=4..10)
    buildSanctuary(grid, 'sandstone', 'sandstone', 'sandstone', 'sandstone', 'sandstone');
    doors = buildStandardDoors(tex);

    // Sandstone Archway
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 4; y++) {
        grid.set(13, y, z, 'sandstone');
        grid.set(18, y, z, 'sandstone');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 5, z, 'sandstone');
    }

    // Desert Oasis Water Pool (x=21..24, z=17..20)
    for (let z = 17; z <= 20; z++) {
      for (let x = 21; x <= 24; x++) {
        const isEdge = x === 21 || x === 24 || z === 17 || z === 20;
        const isEntrance = x === 21 && (z === 18 || z === 19);
        if (isEntrance) grid.set(x, 1, z, 'sandstone');
        else if (isEdge) grid.set(x, 2, z, 'sandstone');
        else grid.set(x, 1, z, 'water');
      }
    }

    // Tall Green Cacti
    [
      [7, 24, 3],
      [10, 14, 4],
      [23, 24, 3],
      [25, 12, 4],
      [6, 8, 3],
    ].forEach(([cx, cz, ch]) => {
      for (let y = 2; y < 2 + ch; y++) grid.set(cx, y, cz, 'cactus');
    });

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(15.5, 3.6, 5.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'snowy') {
    // ================= SNOWY TUNDRA & ICE SPIKES =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'stone');
        grid.set(x, 1, z, 'snow');
      }
    }
    buildPerimeter(grid, size, 'ice');

    // Cozy Snow Igloo Sanctuary
    buildSanctuary(grid, 'snow', 'ice', 'snow', 'snow', 'snow');
    doors = buildStandardDoors(tex);

    // Packed Ice Spikes!
    [
      [7, 23, 7],
      [24, 22, 8],
      [8, 13, 6],
      [24, 12, 7],
      [15, 25, 6],
    ].forEach(([ix, iz, ih]) => {
      for (let y = 2; y <= ih; y++) {
        grid.set(ix, y, iz, 'ice');
        if (y <= ih - 3) {
          grid.set(ix + 1, y, iz, 'ice');
          grid.set(ix, y, iz + 1, 'ice');
        }
      }
    });

    // Snowy Spruce Trees
    const plantSpruce = (tx: number, tz: number) => {
      for (let y = 2; y <= 5; y++) grid.set(tx, y, tz, 'oakLog');
      for (let dy = 0; dy <= 2; dy++) {
        const r = dy === 2 ? 1 : 2;
        for (let dz = -r; dz <= r; dz++) {
          for (let dx = -r; dx <= r; dx++) {
            if (grid.get(tx + dx, 5 + dy, tz + dz) === 'air') {
              grid.set(tx + dx, 5 + dy, tz + dz, 'spruceLeaves');
            }
          }
        }
      }
    };
    plantSpruce(11, 20);
    plantSpruce(21, 18);

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 5.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(12.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'ocean') {
    // ================= OCEAN RUINS & WOODEN PIER =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'prismarine');
        const isDock =
          (x >= 13 && x <= 18 && z >= 10 && z <= 27) ||
          (z >= 14 && z <= 17 && x >= 6 && x <= 25) ||
          (x >= 11 && x <= 20 && z >= 3 && z <= 11);
        grid.set(x, 1, z, isDock ? 'oakPlanks' : 'water');
      }
    }
    buildPerimeter(grid, size, 'prismarine');

    // Prismarine Ocean Ruins Sanctuary
    buildSanctuary(grid, 'prismarine', 'seaLantern', 'prismarine', 'prismarine', 'prismarine');
    doors = buildStandardDoors(tex);

    // Prismarine Archway + Glowing Sea Lanterns
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 4; y++) {
        grid.set(13, y, z, y === 4 ? 'seaLantern' : 'prismarine');
        grid.set(18, y, z, y === 4 ? 'seaLantern' : 'prismarine');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 5, z, 'prismarine');
    }

    // Ruin pillars rising from the water
    [
      [8, 22],
      [23, 22],
      [8, 12],
      [23, 12],
    ].forEach(([rx, rz]) => {
      for (let y = 2; y <= 5; y++) grid.set(rx, y, rz, y === 5 ? 'seaLantern' : 'prismarine');
    });

    torchMounts = [];
  } else if (biome === 'cave') {
    // ================= UNDERGROUND CAVE (LUSH POOL + MINESHAFT + DEEP DARK) =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const inLushPool = x >= 4 && x <= 11 && z >= 16 && z <= 23;
        const inLavaPocket = x >= 23 && x <= 28 && z >= 18 && z <= 24;
        grid.set(x, 0, z, inLushPool && (x === 7 || x === 8) && z === 19 ? 'seaLantern' : 'stone');
        grid.set(
          x,
          1,
          z,
          inLushPool
            ? 'water'
            : inLavaPocket
              ? 'lava'
              : (x + z) % 5 === 0
                ? 'mossyCobble'
                : 'stone'
        );

        // Full cavern walls & roofed stone ceiling (y=9..10)
        const isWall = x === 0 || x === size - 1 || z === 0 || z === size - 1;
        if (isWall) {
          for (let y = 2; y <= 10; y++) {
            grid.set(x, y, z, y % 3 === 0 ? 'cobble' : 'stone');
          }
        }
        grid.set(x, 10, z, (x + z) % 4 === 0 ? 'cobble' : 'stone');
        // Natural hanging stone stalactites
        if ((x * 7 + z * 13) % 19 === 0 && x > 2 && x < size - 3 && z > 2 && z < size - 3) {
          grid.set(x, 9, z, 'stone');
          if ((x + z) % 2 === 0) grid.set(x, 8, z, 'cobble');
        }
      }
    }

    // Underground Stone & Oak Refuge Cabin (with Right-Click Wooden Door!)
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'cobble', 'mossyCobble', 'stone');
    doors = buildStandardDoors(tex);

    // Mineshaft wooden support arches along the central tunnel
    for (const mz of [14, 19, 24]) {
      for (let y = 2; y <= 5; y++) {
        grid.set(13, y, mz, 'oakLog');
        grid.set(18, y, mz, 'oakLog');
      }
      for (let x = 13; x <= 18; x++) {
        grid.set(x, 6, mz, 'oakPlanks');
      }
    }

    // Lush mossy overhang & Deep Dark Obsidian/Sculk monolith corner
    for (let x = 4; x <= 11; x++) {
      grid.set(x, 8, 17, 'leaves');
      grid.set(x, 8, 22, 'leaves');
    }
    for (let y = 2; y <= 6; y++) {
      grid.set(25, y, 12, 'obsidian');
      grid.set(26, y, 12, 'obsidian');
    }

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.8, 15.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 15.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(13.5, 3.8, 20.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 20.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(13.5, 3.8, 25.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 25.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(15.5, 3.6, 5.1), rotX: 0.34, rotZ: 0 },
    ];
  } else {
    // ================= SWAMP BOG & WITCH HUT =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'dirt');
        const inBogPond =
          ((x >= 4 && x <= 10 && z >= 17 && z <= 22) ||
            (x >= 21 && x <= 27 && z >= 17 && z <= 22)) &&
          !(x === 7 && z === 19) &&
          !(x === 24 && z === 19);
        grid.set(x, 1, z, inBogPond ? 'swampWater' : 'swampGrass');
      }
    }
    for (let z = 10; z <= 24; z++) {
      grid.set(15, 1, z, 'mossyCobble');
      grid.set(16, 1, z, 'mossyCobble');
    }
    buildPerimeter(grid, size, 'mossyCobble');

    // Wooden Witch Hut Sanctuary
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'oakLog', 'oakPlanks', 'mossyCobble');
    doors = buildStandardDoors(tex);

    // Mossy Swamp Archway
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 4; y++) {
        grid.set(13, y, z, 'mossyCobble');
        grid.set(18, y, z, 'mossyCobble');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 5, z, 'oakPlanks');
    }

    // Giant Red Mushrooms!
    [
      [8, 13],
      [23, 13],
      [11, 24],
      [21, 24],
    ].forEach(([mx, mz]) => {
      for (let y = 2; y <= 4; y++) grid.set(mx, y, mz, 'snow');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.set(mx + dx, 5, mz + dz, 'redMushroom');
        }
      }
    });

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(15.5, 3.6, 5.1), rotX: 0.34, rotZ: 0 },
    ];
  }

  const updateDecor = (elapsed: number) => {
    crystals.forEach((cr, idx) => {
      cr.rotation.y = elapsed * 1.6 + idx;
      cr.rotation.x = Math.sin(elapsed * 2 + idx) * 0.4;
      cr.position.y += Math.sin(elapsed * 2.5 + idx) * 0.004;
    });
  };

  return attachCollisionHelpers(grid, size, height, doors, torchMounts, biome, decorGroup, updateDecor);
}
