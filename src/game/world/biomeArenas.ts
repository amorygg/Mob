import * as THREE from 'three';
import { createVoxelGrid, VoxelGrid, BlockType } from './voxelMesher';
import { getVoxelTextures } from '../textures/voxelTextures';
import { VillageArena, DoorState, TorchMount } from './villageArena';

export type ArenaBiome =
  | 'village'
  | 'end'
  | 'nether'
  | 'desert'
  | 'snowy'
  | 'ocean'
  | 'swamp'
  | 'cave'
  | 'trial'
  | 'forest'
  | 'jungle';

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
    return (
      b1 === 'water' ||
      b1 === 'swampWater' ||
      (y < 2.05 && (b2 === 'water' || b2 === 'swampWater'))
    );
  };

  const toggleNearestDoor = (
    pos: THREE.Vector3,
    maxDist = 4.4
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
    zombieStart: new THREE.Vector3(8.6, 2.0, 26.4),
    playerStart: new THREE.Vector3(15.5, 2.0, 15.5),
    isShadedAt,
    isInWater,
    toggleNearestDoor,
    isWalkableCollision,
    getFloorHeight,
  };
}

function buildPerimeter(grid: VoxelGrid, size: number, wallBlock: BlockType, topCap?: BlockType) {
  for (let i = 0; i < size; i++) {
    for (let y = 2; y <= 3; y++) {
      grid.set(i, y, 0, wallBlock);
      grid.set(i, y, size - 1, wallBlock);
      grid.set(0, y, i, wallBlock);
      grid.set(size - 1, y, i, wallBlock);
    }
    if (topCap && i % 2 === 0) {
      grid.set(i, 4, 0, topCap);
      grid.set(i, 4, size - 1, topCap);
      grid.set(0, 4, i, topCap);
      grid.set(size - 1, 4, i, topCap);
    }
  }
}

function addWoodenDoor(
  doors: DoorState[],
  tex: ReturnType<typeof getVoxelTextures>,
  x: number,
  y: number,
  z: number,
  facingAxis: 'z' | 'x' = 'z'
) {
  const geo =
    facingAxis === 'z'
      ? new THREE.BoxGeometry(1.0, 2.0, 0.18)
      : new THREE.BoxGeometry(0.18, 2.0, 1.0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex.doorWood }));
  mesh.position.set(x + 0.5, y + 1.0, z + 0.5);
  doors.push({ x, y, z, hp: 4, maxHp: 4, broken: false, isIron: false, mesh });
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
          if (
            y === 3 &&
            ((z === 10 && (x === 13 || x === 17)) || (z === 4 && (x === 14 || x === 17)))
          ) {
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
 * Reusable enterable multi-block structure builder (houses, outposts, temple shrines, cabins)
 * with windows, pitched roof, and working Right-Click Wooden Door!
 */
function buildEnterableBuilding(
  grid: VoxelGrid,
  doors: DoorState[],
  tex: ReturnType<typeof getVoxelTextures>,
  opts: {
    x0: number;
    z0: number;
    w: number;
    d: number;
    h: number;
    floor: BlockType;
    corner: BlockType;
    wallLow: BlockType;
    wallHigh: BlockType;
    roof: BlockType;
    doorWall?: 'south' | 'north' | 'west' | 'east';
  }
) {
  const { x0, z0, w, d, h, floor, corner, wallLow, wallHigh, roof, doorWall = 'south' } = opts;
  const x1 = x0 + w - 1;
  const z1 = z0 + d - 1;
  const midX = Math.floor((x0 + x1) / 2);
  const midZ = Math.floor((z0 + z1) / 2);

  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      grid.set(x, 1, z, floor);
      // Clear interior air
      for (let y = 2; y <= h + 1; y++) grid.set(x, y, z, 'air');

      const isWall = x === x0 || x === x1 || z === z0 || z === z1;
      const isCorner = (x === x0 || x === x1) && (z === z0 || z === z1);
      if (isWall) {
        for (let y = 2; y <= h + 1; y++) {
          const isDoorOpening =
            (y === 2 || y === 3) &&
            ((doorWall === 'south' && z === z1 && x === midX) ||
              (doorWall === 'north' && z === z0 && x === midX) ||
              (doorWall === 'west' && x === x0 && z === midZ) ||
              (doorWall === 'east' && x === x1 && z === midZ));
          if (isDoorOpening) continue;

          // Windows on y=3
          const isWindow =
            y === 3 &&
            !isCorner &&
            ((z === z0 || z === z1) && (x === x0 + 2 || x === x1 - 2));
          if (isWindow) continue;

          grid.set(x, y, z, isCorner ? corner : y === 2 ? wallLow : wallHigh);
        }
      }
      grid.set(x, h + 2, z, roof);
    }
  }
  // Stepped second-tier pitched roof cap
  for (let z = z0 + 1; z <= z1 - 1; z++) {
    for (let x = x0 + 1; x <= x1 - 1; x++) {
      grid.set(x, h + 3, z, roof);
    }
  }

  if (doorWall === 'south') addWoodenDoor(doors, tex, midX, 2, z1, 'z');
  else if (doorWall === 'north') addWoodenDoor(doors, tex, midX, 2, z0, 'z');
  else if (doorWall === 'west') addWoodenDoor(doors, tex, x0, 2, midZ, 'x');
  else addWoodenDoor(doors, tex, x1, 2, midZ, 'x');
}

function buildWatchtower(
  grid: VoxelGrid,
  x0: number,
  z0: number,
  h: number,
  pillar: BlockType,
  deck: BlockType
) {
  for (let z = z0; z <= z0 + 4; z++) {
    for (let x = x0; x <= x0 + 4; x++) {
      const isCorner = (x === x0 || x === x0 + 4) && (z === z0 || z === z0 + 4);
      const isEdge = x === x0 || x === x0 + 4 || z === z0 || z === z0 + 4;
      if (isCorner) {
        for (let y = 2; y <= h; y++) grid.set(x, y, z, pillar);
      }
      grid.set(x, h, z, deck);
      if (isEdge && (x + z) % 2 === 0) {
        grid.set(x, h + 1, z, pillar);
      }
    }
  }
}

/**
 * Creates an expanded 44x44 playable 3D Biome / Dungeon Arena packed with
 * multiple enterable buildings, watchtowers, temples, arches, swimming pools & landmarks!
 */
export function createBiomeArena(biome: ArenaBiome): BiomeArena {
  const size = 44;
  const height = 16;
  const grid = createVoxelGrid(size, height, size);
  const tex = getVoxelTextures();
  const decorGroup = new THREE.Group();
  const crystals: THREE.Mesh[] = [];
  let doors: DoorState[] = [];
  let torchMounts: TorchMount[] = [];

  if (biome === 'village') {
    // ================= EXPANDED 44x44 PLAINS VILLAGE =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'dirt');
        grid.set(x, 1, z, 'grass');
      }
    }
    // Wide cobblestone village crossroads
    for (let z = 6; z <= 38; z++) {
      grid.set(15, 1, z, 'cobble');
      grid.set(16, 1, z, 'cobble');
      grid.set(27, 1, z, 'cobble');
      grid.set(28, 1, z, 'cobble');
    }
    for (let x = 5; x <= 38; x++) {
      grid.set(x, 1, 15, 'cobble');
      grid.set(x, 1, 16, 'cobble');
      grid.set(x, 1, 29, 'cobble');
      grid.set(x, 1, 30, 'cobble');
    }
    buildPerimeter(grid, size, 'cobble', 'oakLog');

    // Main North Sanctuary Cottage (Right-Click Wooden Door + Iron side door)
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'cobble', 'oakPlanks', 'cobble');
    doors = buildStandardDoors(tex);

    // 2nd Enterable Building: East Village Library House!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 31,
      z0: 6,
      w: 8,
      d: 7,
      h: 4,
      floor: 'oakPlanks',
      corner: 'oakLog',
      wallLow: 'cobble',
      wallHigh: 'oakPlanks',
      roof: 'oakLog',
      doorWall: 'south',
    });

    // 3rd Enterable Building: South-West Blacksmith Forge & Shelter!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 4,
      z0: 32,
      w: 8,
      d: 7,
      h: 4,
      floor: 'cobble',
      corner: 'cobble',
      wallLow: 'mossyCobble',
      wallHigh: 'stone',
      roof: 'cobble',
      doorWall: 'north',
    });

    // 4th Structure: South-East Village Watchtower!
    buildWatchtower(grid, 33, 33, 8, 'cobble', 'oakPlanks');

    // Walk-in Village Water Fountain Pool (centered at x=21..24, z=20..23)
    for (let z = 20; z <= 23; z++) {
      for (let x = 21; x <= 24; x++) {
        grid.set(x, 0, z, 'cobble');
        grid.set(x, 1, z, 'water');
      }
    }

    // Lush Oak Trees scattered across village green
    [
      [6, 8],
      [6, 22],
      [23, 8],
      [37, 21],
      [21, 36],
    ].forEach(([tx, tz]) => {
      for (let y = 2; y <= 5; y++) grid.set(tx, y, tz, 'oakLog');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.set(tx + dx, 6, tz + dz, 'leaves');
          grid.set(tx + dx, 7, tz + dz, 'leaves');
        }
      }
      grid.set(tx, 8, tz, 'leaves');
    });

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(35.0, 3.6, 13.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(8.0, 3.6, 31.9), rotX: -0.34, rotZ: 0 },
      { pos: new THREE.Vector3(35.5, 9.6, 35.5), rotX: 0, rotZ: 0 },
    ];
  } else if (biome === 'end') {
    // ================= EXPANDED 44x44 THE END CITADEL =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'endStone');
        grid.set(x, 1, z, 'endStone');
      }
    }
    buildPerimeter(grid, size, 'obsidian', 'purpur');

    for (let z = 5; z <= 38; z++) {
      grid.set(15, 1, z, 'purpur');
      grid.set(16, 1, z, 'purpur');
      grid.set(28, 1, z, 'purpur');
    }
    for (let x = 5; x <= 38; x++) {
      grid.set(x, 1, 15, 'purpur');
      grid.set(x, 1, 16, 'purpur');
      grid.set(x, 1, 28, 'purpur');
    }

    // 6 Towering Obsidian Pillars topped with spinning End Crystals!
    const pillarSpots = [
      [8, 8, 9],
      [23, 8, 11],
      [8, 22, 8],
      [23, 22, 10],
      [36, 12, 11],
      [36, 32, 10],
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
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
      crystal.position.set(px + 0.5, ph + 2.1, pz + 0.5);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), crystalFrameMat);
      crystal.add(frame);
      decorGroup.add(crystal);
      crystals.push(crystal);
    });

    // Enterable End City Purpur Sanctuary House!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 30,
      z0: 18,
      w: 8,
      d: 8,
      h: 5,
      floor: 'endStone',
      corner: 'obsidian',
      wallLow: 'purpur',
      wallHigh: 'purpur',
      roof: 'purpur',
      doorWall: 'west',
    });

    // End City Grand Archway + South Purpur Keep Tower
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 6; y++) {
        grid.set(13, y, z, 'purpur');
        grid.set(18, y, z, 'purpur');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 7, z, 'purpur');
    }
    buildWatchtower(grid, 13, 33, 9, 'purpur', 'endStone');

    // Water Pool Hazard (for Enderman water mechanics)
    for (let z = 17; z <= 20; z++) {
      for (let x = 21; x <= 24; x++) {
        grid.set(x, 1, z, 'water');
      }
    }

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 4.2, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 4.2, 21.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'nether') {
    // ================= EXPANDED 44x44 NETHER FORTRESS & BASTION =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const isLavaTrench = (x >= 2 && x <= 5) || (x >= 38 && x <= 41) || (z >= 36 && z <= 40 && x >= 10 && x <= 32);
        grid.set(x, 0, z, 'netherrack');
        grid.set(x, 1, z, isLavaTrench ? 'lava' : 'netherBrick');
      }
    }
    buildPerimeter(grid, size, 'netherBrick', 'obsidian');

    // North Fortress Sanctuary + Doors
    buildSanctuary(grid, 'netherBrick', 'obsidian', 'netherBrick', 'netherrack', 'netherBrick');
    doors = buildStandardDoors(tex);

    // 2nd Building: East Bastion Remnant Blackstone Vault (with Right-Click Wooden Door!)
    buildEnterableBuilding(grid, doors, tex, {
      x0: 27,
      z0: 14,
      w: 9,
      d: 9,
      h: 5,
      floor: 'obsidian',
      corner: 'obsidian',
      wallLow: 'obsidian',
      wallHigh: 'netherBrick',
      roof: 'obsidian',
      doorWall: 'west',
    });

    // 3rd Structure: Twin Fortress Arched Bridge & Blaze Platform!
    for (const az of [18, 25, 31]) {
      for (let y = 2; y <= 6; y++) {
        grid.set(12, y, az, 'netherBrick');
        grid.set(19, y, az, 'netherBrick');
      }
      for (let x = 12; x <= 19; x++) grid.set(x, 7, az, 'netherBrick');
    }
    buildWatchtower(grid, 7, 28, 7, 'netherBrick', 'netherrack');

    torchMounts = [
      { pos: new THREE.Vector3(12.5, 4.0, 19.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(19.5, 4.0, 19.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(26.9, 4.0, 18.5), rotX: 0, rotZ: -0.34 },
    ];
  } else if (biome === 'desert') {
    // ================= EXPANDED 44x44 DESERT PYRAMID & OASIS =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'sandstone');
        const inOasis = x >= 27 && x <= 36 && z >= 26 && z <= 35;
        grid.set(x, 1, z, inOasis ? 'water' : 'sand');
      }
    }
    buildPerimeter(grid, size, 'sandstone');

    // North Desert Temple Sanctuary
    buildSanctuary(grid, 'sandstone', 'sandstone', 'sandstone', 'sand', 'sandstone');
    doors = buildStandardDoors(tex);

    // Grand Stepped Desert Pyramid Temple (x=26..38, z=6..18) with Enterable Door!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 27,
      z0: 7,
      w: 11,
      d: 11,
      h: 5,
      floor: 'sandstone',
      corner: 'sandstone',
      wallLow: 'sandstone',
      wallHigh: 'sandstone',
      roof: 'sandstone',
      doorWall: 'west',
    });
    // Pyramid stepped cap + twin towers
    for (let step = 0; step < 3; step++) {
      for (let z = 9 + step; z <= 15 - step; z++) {
        for (let x = 29 + step; x <= 35 - step; x++) {
          grid.set(x, 9 + step, z, 'sandstone');
        }
      }
    }
    buildWatchtower(grid, 5, 29, 7, 'sandstone', 'sand');

    // Cacti & Desert Oasis Palm Trees
    [
      [7, 14],
      [9, 24],
      [22, 22],
      [22, 34],
      [39, 22],
    ].forEach(([cx, cz]) => {
      for (let y = 2; y <= 5; y++) grid.set(cx, y, cz, 'cactus');
    });
    // Oasis palms
    [
      [26, 26],
      [37, 34],
    ].forEach(([px, pz]) => {
      for (let y = 2; y <= 6; y++) grid.set(px, y, pz, 'oakLog');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) grid.set(px + dx, 7, pz + dz, 'leaves');
      }
    });

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(26.9, 4.2, 12.5), rotX: 0, rotZ: -0.34 },
    ];
  } else if (biome === 'snowy') {
    // ================= EXPANDED 44x44 SNOWY PEAKS, IGLOO & ICE SPIKES =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'stone');
        const inFrozenPool = x >= 27 && x <= 35 && z >= 26 && z <= 34;
        const inIce = (x >= 20 && x <= 25 && z >= 18 && z <= 23);
        grid.set(x, 1, z, inFrozenPool ? 'water' : inIce ? 'ice' : 'snow');
      }
    }
    buildPerimeter(grid, size, 'ice', 'snow');

    // North Timber Snow Lodge
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'snow', 'oakPlanks', 'snow');
    doors = buildStandardDoors(tex);

    // 2nd Building: East Snowy Igloo Shelter with Wooden Door!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 29,
      z0: 8,
      w: 8,
      d: 8,
      h: 4,
      floor: 'snow',
      corner: 'ice',
      wallLow: 'snow',
      wallHigh: 'snow',
      roof: 'snow',
      doorWall: 'west',
    });

    // 3rd Building: South-West Mountain Watchtower!
    buildWatchtower(grid, 5, 31, 8, 'oakLog', 'snow');

    // Towering Glacial Ice Spikes Cathedral
    [
      [7, 18, 9],
      [9, 25, 11],
      [38, 22, 10],
      [21, 35, 9],
    ].forEach(([ix, iz, ih]) => {
      for (let y = 2; y <= ih; y++) {
        grid.set(ix, y, iz, 'ice');
        if (y < ih - 2) {
          grid.set(ix + 1, y, iz, 'ice');
          grid.set(ix, y, iz + 1, 'ice');
        }
      }
    });

    // Snow-dusted Spruce Pines
    [
      [23, 12],
      [12, 34],
      [37, 36],
    ].forEach(([tx, tz]) => {
      for (let y = 2; y <= 6; y++) grid.set(tx, y, tz, 'oakLog');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.set(tx + dx, 5, tz + dz, 'spruceLeaves');
          grid.set(tx + dx, 6, tz + dz, 'spruceLeaves');
        }
      }
      grid.set(tx, 7, tz, 'snow');
    });

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(28.9, 3.6, 12.0), rotX: 0, rotZ: -0.34 },
    ];
  } else if (biome === 'ocean') {
    // ================= EXPANDED 44x44 OCEAN MONUMENT & SHIPWRECK =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const isPier =
          (x >= 11 && x <= 21 && z >= 3 && z <= 13) ||
          (x >= 14 && x <= 17 && z >= 14 && z <= 35) ||
          (x >= 17 && x <= 33 && z >= 18 && z <= 21);
        grid.set(x, 0, z, 'sand');
        grid.set(x, 1, z, isPier ? 'prismarine' : 'water');
      }
    }
    buildPerimeter(grid, size, 'prismarine', 'seaLantern');

    // North Prismarine Lighthouse Sanctuary
    buildSanctuary(grid, 'prismarine', 'seaLantern', 'prismarine', 'prismarine', 'prismarine');
    doors = buildStandardDoors(tex);

    // 2nd Building: East Grand Prismarine Ocean Monument Temple!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 28,
      z0: 14,
      w: 10,
      d: 10,
      h: 5,
      floor: 'prismarine',
      corner: 'seaLantern',
      wallLow: 'prismarine',
      wallHigh: 'prismarine',
      roof: 'prismarine',
      doorWall: 'west',
    });

    // 3rd Structure: South-West Wooden Shipwreck Cabin!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 4,
      z0: 28,
      w: 8,
      d: 9,
      h: 4,
      floor: 'oakPlanks',
      corner: 'oakLog',
      wallLow: 'oakPlanks',
      wallHigh: 'oakPlanks',
      roof: 'oakLog',
      doorWall: 'east',
    });

    // Glowing Sea Lantern Ocean Pillars
    [
      [7, 16],
      [25, 32],
      [36, 32],
    ].forEach(([px, pz]) => {
      for (let y = 2; y <= 6; y++) grid.set(px, y, pz, y === 6 ? 'seaLantern' : 'prismarine');
    });

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
    ];
  } else if (biome === 'cave') {
    // ================= EXPANDED 44x44 SUBTERRANEAN CAVERN, LUSH POOL & ANCIENT CITY =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'stone');
        const inLushPool = x >= 4 && x <= 11 && z >= 16 && z <= 25;
        const inLavaPocket = x >= 34 && x <= 39 && z >= 28 && z <= 35;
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

        const isWall = x === 0 || x === size - 1 || z === 0 || z === size - 1;
        if (isWall) {
          for (let y = 2; y <= 12; y++) grid.set(x, y, z, y % 3 === 0 ? 'cobble' : 'stone');
        }
        // Cavern Stone Ceiling at y=12 + Hanging Stalactites!
        grid.set(x, 12, z, (x + z) % 4 === 0 ? 'cobble' : 'stone');
        if ((x * 7 + z * 13) % 21 === 0 && x > 3 && x < size - 4 && z > 3 && z < size - 4) {
          grid.set(x, 11, z, 'stone');
          if ((x + z) % 2 === 0) grid.set(x, 10, z, 'cobble');
        }
      }
    }

    // 1st Building: North Stone & Oak Refuge Cabin (with Right-Click Wooden Door!)
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'cobble', 'mossyCobble', 'stone');
    doors = buildStandardDoors(tex);

    // 2nd Building: East Deep Dark Ancient City Portal Arch & Warden Shrine!
    for (let y = 2; y <= 9; y++) {
      grid.set(29, y, 10, 'obsidian');
      grid.set(30, y, 10, 'obsidian');
      grid.set(37, y, 10, 'obsidian');
      grid.set(38, y, 10, 'obsidian');
    }
    for (let x = 29; x <= 38; x++) {
      grid.set(x, 9, 10, 'obsidian');
      grid.set(x, 10, 10, 'obsidian');
      grid.set(x, 1, 12, 'prismarine'); // Glowing teal sculk accent!
    }

    // 3rd Building: South Underground Miner's Outpost Cabin (with Wooden Door!)
    buildEnterableBuilding(grid, doors, tex, {
      x0: 15,
      z0: 32,
      w: 8,
      d: 7,
      h: 4,
      floor: 'oakPlanks',
      corner: 'oakLog',
      wallLow: 'cobble',
      wallHigh: 'oakPlanks',
      roof: 'cobble',
      doorWall: 'north',
    });

    // Mineshaft Timber Support Arches down central cavern
    for (const mz of [14, 20, 26]) {
      for (let y = 2; y <= 5; y++) {
        grid.set(13, y, mz, 'oakLog');
        grid.set(18, y, mz, 'oakLog');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 6, mz, 'oakPlanks');
    }

    // Amethyst Geode Corner (Purpur crystal cluster at SW)
    for (let y = 2; y <= 5; y++) {
      grid.set(6, y, 34, 'purpur');
      grid.set(8, y - 1, 35, 'purpur');
      grid.set(7, y, 36, 'purpur');
    }

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.8, 15.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 15.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(13.5, 3.8, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(13.5, 3.8, 27.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.8, 27.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(19.0, 3.6, 31.9), rotX: -0.34, rotZ: 0 },
    ];
  } else if (biome === 'trial') {
    // ================= NEW 44x44 TRIAL CHAMBERS COMBAT ARENA =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'stone');
        const isCopperStrip = (x + z) % 4 === 0 || x === 15 || x === 16 || z === 18 || z === 19;
        grid.set(x, 1, z, isCopperStrip ? 'prismarine' : 'cobble');
        const isWall = x === 0 || x === size - 1 || z === 0 || z === size - 1;
        if (isWall) {
          for (let y = 2; y <= 11; y++) {
            grid.set(x, y, z, y % 3 === 0 ? 'prismarine' : 'stone');
          }
        }
        grid.set(x, 11, z, (x + z) % 3 === 0 ? 'prismarine' : 'stone');
      }
    }

    // North Trial Armory Room + Doors
    buildSanctuary(grid, 'prismarine', 'seaLantern', 'cobble', 'prismarine', 'stone');
    doors = buildStandardDoors(tex);

    // East Trial Vault Chamber (Enterable Wooden Door!)
    buildEnterableBuilding(grid, doors, tex, {
      x0: 29,
      z0: 15,
      w: 9,
      d: 9,
      h: 5,
      floor: 'prismarine',
      corner: 'seaLantern',
      wallLow: 'stone',
      wallHigh: 'prismarine',
      roof: 'stone',
      doorWall: 'west',
    });

    // Twin Elevated Combat Balconies & Jump Pillars (perfect for Breeze Wind Charges!)
    buildWatchtower(grid, 6, 20, 6, 'prismarine', 'seaLantern');
    buildWatchtower(grid, 18, 30, 6, 'prismarine', 'seaLantern');

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(28.9, 4.0, 19.5), rotX: 0, rotZ: -0.34 },
    ];
  } else if (biome === 'forest' || biome === 'jungle') {
    // ================= NEW 44x44 FOREST / JUNGLE BIOME ARENA =================
    const isJungle = biome === 'jungle';
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'dirt');
        const inPond = x >= 27 && x <= 35 && z >= 26 && z <= 34;
        grid.set(x, 1, z, inPond ? 'water' : 'grass');
      }
    }
    buildPerimeter(grid, size, isJungle ? 'mossyCobble' : 'oakLog', 'leaves');

    // North Woodland Cabin / Jungle Outpost
    buildSanctuary(
      grid,
      'oakPlanks',
      'oakLog',
      isJungle ? 'mossyCobble' : 'oakLog',
      isJungle ? 'cobble' : 'oakPlanks',
      isJungle ? 'mossyCobble' : 'oakLog'
    );
    doors = buildStandardDoors(tex);

    // 2nd Building: Woodland Mansion Wing / Stepped Jungle Temple!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 28,
      z0: 7,
      w: 10,
      d: 9,
      h: 5,
      floor: isJungle ? 'mossyCobble' : 'oakPlanks',
      corner: isJungle ? 'cobble' : 'oakLog',
      wallLow: isJungle ? 'mossyCobble' : 'cobble',
      wallHigh: isJungle ? 'mossyCobble' : 'oakPlanks',
      roof: isJungle ? 'mossyCobble' : 'oakLog',
      doorWall: 'west',
    });

    // Dense Tall Trees across the forest/jungle!
    [
      [6, 14],
      [9, 24],
      [7, 34],
      [21, 24],
      [18, 35],
      [37, 21],
    ].forEach(([tx, tz]) => {
      const th = isJungle ? 8 : 6;
      for (let y = 2; y <= th; y++) grid.set(tx, y, tz, 'oakLog');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.set(tx + dx, th, tz + dz, isJungle ? 'leaves' : 'spruceLeaves');
          grid.set(tx + dx, th + 1, tz + dz, isJungle ? 'leaves' : 'spruceLeaves');
        }
      }
    });

    torchMounts = [
      { pos: new THREE.Vector3(15.5, 3.6, 11.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(27.9, 4.0, 11.5), rotX: 0, rotZ: -0.34 },
    ];
  } else {
    // ================= EXPANDED 44x44 SWAMP BOG, WITCH HUT & MUSHROOM GROVE =================
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        grid.set(x, 0, z, 'dirt');
        const inBogPond =
          (x >= 4 && x <= 11 && z >= 17 && z <= 25) ||
          (x >= 24 && x <= 35 && z >= 22 && z <= 32);
        grid.set(x, 1, z, inBogPond ? 'swampWater' : 'swampGrass');
      }
    }
    for (let z = 10; z <= 36; z++) {
      grid.set(15, 1, z, 'mossyCobble');
      grid.set(16, 1, z, 'mossyCobble');
    }
    buildPerimeter(grid, size, 'mossyCobble');

    // North Swamp Witch Hut Sanctuary
    buildSanctuary(grid, 'oakPlanks', 'oakLog', 'oakLog', 'oakPlanks', 'mossyCobble');
    doors = buildStandardDoors(tex);

    // 2nd Building: East Elevated Alchemist Witch Cabin!
    buildEnterableBuilding(grid, doors, tex, {
      x0: 29,
      z0: 7,
      w: 8,
      d: 7,
      h: 4,
      floor: 'oakPlanks',
      corner: 'oakLog',
      wallLow: 'mossyCobble',
      wallHigh: 'oakPlanks',
      roof: 'oakLog',
      doorWall: 'west',
    });

    // Mossy Swamp Archway
    for (let z = 18; z <= 20; z++) {
      for (let y = 2; y <= 5; y++) {
        grid.set(13, y, z, 'mossyCobble');
        grid.set(18, y, z, 'mossyCobble');
      }
      for (let x = 13; x <= 18; x++) grid.set(x, 6, z, 'oakPlanks');
    }

    // Giant Red Spotted Mushrooms across the bog!
    [
      [8, 13],
      [23, 13],
      [10, 32],
      [22, 35],
      [37, 20],
    ].forEach(([mx, mz]) => {
      for (let y = 2; y <= 5; y++) grid.set(mx, y, mz, 'snow');
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          grid.set(mx + dx, 6, mz + dz, 'redMushroom');
        }
      }
    });

    torchMounts = [
      { pos: new THREE.Vector3(13.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(18.5, 3.6, 21.1), rotX: 0.34, rotZ: 0 },
      { pos: new THREE.Vector3(28.9, 3.6, 10.5), rotX: 0, rotZ: -0.34 },
    ];
  }

  const updateDecor = (elapsed: number) => {
    crystals.forEach((cr, idx) => {
      cr.rotation.y = elapsed * 1.6 + idx;
      cr.rotation.x = Math.sin(elapsed * 2 + idx) * 0.4;
      cr.position.y += Math.sin(elapsed * 2.5 + idx) * 0.004;
    });
  };

  return attachCollisionHelpers(
    grid,
    size,
    height,
    doors,
    torchMounts,
    biome,
    decorGroup,
    updateDecor
  );
}
