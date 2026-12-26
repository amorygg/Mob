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
    const bFeet = grid.get(gx, Math.floor(y + 0.15), gz);
    const bBody = grid.get(gx, Math.floor(y + 0.75), gz);
    const b1 = grid.get(gx, 1, gz);
    return (
      bFeet === 'water' ||
      bFeet === 'swampWater' ||
      bBody === 'water' ||
      bBody === 'swampWater' ||
      (y < 2.05 && (b1 === 'water' || b1 === 'swampWater'))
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

    const axis = best.axis ?? 'z';
    if (axis === 'x') {
      best.mesh.rotation.y = best.open ? -Math.PI * 0.48 : 0;
      best.mesh.position.set(
        best.open ? best.x + 0.92 : best.x + 0.5,
        best.y + 1.0,
        best.open ? best.z + 0.12 : best.z + 0.5
      );
    } else {
      best.mesh.rotation.y = best.open ? Math.PI * 0.48 : 0;
      best.mesh.position.set(
        best.open ? best.x + 0.12 : best.x + 0.5,
        best.y + 1.0,
        best.open ? best.z + 0.92 : best.z + 0.5
      );
    }

    // Safely nudge player out of door cell when closing so closing a door NEVER traps or launches player!
    if (!best.open) {
      const dx = pos.x - (best.x + 0.5);
      const dz = pos.z - (best.z + 0.5);
      if (Math.abs(dx) < 0.72 && Math.abs(dz) < 0.72) {
        if (axis === 'z') {
          pos.z = best.z + 0.5 + (dz >= 0 ? 0.82 : -0.82);
        } else {
          pos.x = best.x + 0.5 + (dx >= 0 ? 0.82 : -0.82);
        }
      }
    }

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

  // Smooth horizontal body collision + HARD WORLD BORDER (cannot leave map at any height!)
  const isWalkableCollision = (
    x: number,
    y: number,
    z: number,
    radius = 0.24,
    entityHeight = 1.72
  ): boolean => {
    if (
      x - radius < 1.02 ||
      x + radius > size - 1.02 ||
      z - radius < 1.02 ||
      z + radius > size - 1.02
    ) {
      return true;
    }

    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    const minY = Math.floor(y + 0.12);
    const maxY = Math.floor(y + Math.min(entityHeight, 1.82));

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (isBlockedCell(bx, by, bz)) return true;
        }
      }
    }
    return false;
  };

  // Fixed voxel floor height: only blocks strictly below currentY (by + 1 <= currentY + 0.06)
  // AND with open headroom above count as floors — eliminates the doorway wall-elevator roof bug!
  const getFloorHeight = (x: number, currentY: number, z: number, radius = 0.22): number => {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    let highest = 1.0;

    const maxFloorBlockY = Math.min(height - 1, Math.floor(currentY + 0.06) - 1);
    for (let bz = minZ; bz <= maxZ; bz++) {
      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = maxFloorBlockY; by >= 0; by--) {
          if (isBlockedCell(bx, by, bz)) {
            if (!isBlockedCell(bx, by + 1, bz)) {
              highest = Math.max(highest, by + 1);
            }
            break;
          }
        }
      }
    }
    return highest;
  };

  const getCeilingHeight = (
    x: number,
    currentY: number,
    z: number,
    entityHeight = 1.72,
    radius = 0.22
  ): number => {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    const startY = Math.max(0, Math.floor(currentY + Math.min(entityHeight, 1.82)));
    let lowest = Infinity;

    for (let bz = minZ; bz <= maxZ; bz++) {
      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = startY; by < height; by++) {
          if (isBlockedCell(bx, by, bz)) {
            lowest = Math.min(lowest, by);
            break;
          }
        }
      }
    }
    return lowest;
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
    zombieStart: new THREE.Vector3(8.6, biome === 'ocean' ? 3.2 : 2.0, 26.4),
    playerStart: new THREE.Vector3(15.5, biome === 'ocean' ? 3.2 : 2.0, biome === 'ocean' ? 18.5 : 15.5),
    isShadedAt,
    isInWater,
    toggleNearestDoor,
    isWalkableCollision,
    getFloorHeight,
    getCeilingHeight,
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
  doors.push({ x, y, z, hp: 4, maxHp: 4, broken: false, isIron: false, axis: facingAxis, mesh });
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
    { x: 15, y: 2, z: 10, hp: 4, maxHp: 4, broken: false, isIron: false, axis: 'z', mesh: woodDoorMesh },
    { x: 19, y: 2, z: 7, hp: 999, maxHp: 999, broken: false, isIron: true, axis: 'x', mesh: ironDoorMesh },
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
  const crystals: { mesh: THREE.Mesh; baseY: number }[] = [];
  let doors: DoorState[] = [];
  const torchMounts: TorchMount[] = [];

  /**
   * Mathematically verified torch placer: ONLY mounts a torch if the target backing voxel (wx,wy,wz)
   * is a solid opaque block AND the adjacent air cell on `face` is open air (never inside a window or door!).
   * Uses exact right-handed tilt signs so the wooden base always embeds cleanly into the solid wall/floor.
   */
  const mountTorch = (
    wx: number,
    wy: number,
    wz: number,
    face: 'south' | 'north' | 'west' | 'east' | 'top'
  ) => {
    if (!grid.isOpaque(wx, wy, wz)) return;
    const dx = face === 'east' ? 1 : face === 'west' ? -1 : 0;
    const dy = face === 'top' ? 1 : 0;
    const dz = face === 'south' ? 1 : face === 'north' ? -1 : 0;
    const ax = wx + dx;
    const ay = wy + dy;
    const az = wz + dz;
    if (grid.get(ax, ay, az) !== 'air') return;
    if (doors.some((d) => d.x === ax && d.z === az && (ay === d.y || ay === d.y + 1))) return;

    if (face === 'south') {
      torchMounts.push({ pos: new THREE.Vector3(wx + 0.5, wy + 0.6, wz + 1.07), rotX: 0.34, rotZ: 0 });
    } else if (face === 'north') {
      torchMounts.push({ pos: new THREE.Vector3(wx + 0.5, wy + 0.6, wz - 0.07), rotX: -0.34, rotZ: 0 });
    } else if (face === 'west') {
      torchMounts.push({ pos: new THREE.Vector3(wx - 0.07, wy + 0.6, wz + 0.5), rotX: 0, rotZ: 0.34 });
    } else if (face === 'east') {
      torchMounts.push({ pos: new THREE.Vector3(wx + 1.07, wy + 0.6, wz + 0.5), rotX: 0, rotZ: -0.34 });
    } else {
      torchMounts.push({ pos: new THREE.Vector3(wx + 0.5, wy + 1.28, wz + 0.5), rotX: 0, rotZ: 0 });
    }
  };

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

    // Verified solid-wall flanking torches (NEVER inside windows, doors, or air!)
    mountTorch(14, 3, 10, 'south');
    mountTorch(16, 3, 10, 'south');
    mountTorch(32, 3, 12, 'south');
    mountTorch(37, 3, 12, 'south');
    mountTorch(5, 3, 32, 'north');
    mountTorch(10, 3, 32, 'north');
    mountTorch(35, 8, 35, 'top');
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
      const crystalBaseY = ph + 2.05;
      crystal.position.set(px + 0.5, crystalBaseY, pz + 0.5);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), crystalFrameMat);
      crystal.add(frame);
      decorGroup.add(crystal);
      crystals.push({ mesh: crystal, baseY: crystalBaseY });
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

    mountTorch(13, 4, 20, 'south');
    mountTorch(18, 4, 20, 'south');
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

    mountTorch(12, 4, 18, 'south');
    mountTorch(19, 4, 18, 'south');
    mountTorch(27, 3, 16, 'west');
    mountTorch(27, 3, 20, 'west');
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

    mountTorch(14, 3, 10, 'south');
    mountTorch(16, 3, 10, 'south');
    mountTorch(27, 3, 10, 'west');
    mountTorch(27, 3, 14, 'west');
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

    mountTorch(14, 3, 10, 'south');
    mountTorch(16, 3, 10, 'south');
    mountTorch(29, 3, 9, 'west');
    mountTorch(29, 3, 13, 'west');
  } else if (biome === 'ocean') {
    // ================= EXPANDED 44x44 DEEP UNDERWATER OCEAN MONUMENT & SHIPWRECK =================
    // Sandy seafloor (y=0) with sunken prismarine monument mosaic & 5-block deep crystal-clear ocean water (y=1..5)!
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const isMosaic = (x + z) % 7 === 0 && x > 4 && x < size - 5 && z > 4 && z < size - 5;
        grid.set(x, 0, z, isMosaic ? 'prismarine' : 'sand');
      }
    }
    // Perimeter prismarine & sea-lantern reef walls rising to water surface (y=1..6)
    for (let i = 0; i < size; i++) {
      for (let y = 1; y <= 5; y++) {
        const blk: BlockType = y === 5 && i % 3 === 0 ? 'seaLantern' : 'prismarine';
        grid.set(i, y, 0, blk);
        grid.set(i, y, size - 1, blk);
        grid.set(0, y, i, blk);
        grid.set(size - 1, y, i, blk);
      }
      if (i % 4 === 0) {
        grid.set(i, 6, 0, 'seaLantern');
        grid.set(i, 6, size - 1, 'seaLantern');
        grid.set(0, 6, i, 'seaLantern');
        grid.set(size - 1, 6, i, 'seaLantern');
      }
    }

    // Sunken North Prismarine Sanctuary (underwater monument room with door!)
    buildSanctuary(grid, 'prismarine', 'seaLantern', 'prismarine', 'prismarine', 'prismarine');
    doors = buildStandardDoors(tex);

    // 2nd Structure: Sunken East Grand Prismarine Ocean Monument Temple!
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

    // 3rd Structure: Sunken South-West Wooden Shipwreck resting on the ocean seabed!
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

    // Glowing Sea Lantern Ocean Monument Pillars & Tall Underwater Kelp Forest!
    [
      [7, 16, 6],
      [23, 25, 6],
      [25, 34, 7],
      [36, 32, 6],
      [15, 29, 5],
    ].forEach(([px, pz, ph]) => {
      for (let y = 1; y <= ph; y++) {
        grid.set(px, y, pz, y === ph || y === 3 ? 'seaLantern' : 'prismarine');
      }
    });
    // Swaying underwater kelp stalks (leaves columns rising cleanly from sandy seabed!)
    [
      [6, 10],
      [9, 20],
      [12, 34],
      [20, 15],
      [21, 36],
      [33, 9],
      [38, 27],
      [26, 20],
    ].forEach(([kx, kz], idx) => {
      const kh = 3 + (idx % 3);
      for (let y = 1; y <= kh; y++) {
        if (grid.get(kx, y, kz) === 'air') grid.set(kx, y, kz, 'leaves');
      }
    });

    // Fill the ENTIRE ocean basin with 5-block deep crystal-clear water (y=1..5) around all ruins!
    for (let y = 1; y <= 5; y++) {
      for (let z = 1; z < size - 1; z++) {
        for (let x = 1; x < size - 1; x++) {
          if (grid.get(x, y, z) === 'air') {
            grid.set(x, y, z, 'water');
          }
        }
      }
    }

    // Zero torches underwater — glowing Sea Lanterns illuminate the deep ocean!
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

    mountTorch(13, 3, 14, 'south');
    mountTorch(18, 3, 14, 'south');
    mountTorch(13, 3, 20, 'south');
    mountTorch(18, 3, 20, 'south');
    mountTorch(13, 3, 26, 'south');
    mountTorch(18, 3, 26, 'south');
    mountTorch(16, 3, 32, 'north');
    mountTorch(21, 3, 32, 'north');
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

    mountTorch(14, 3, 10, 'south');
    mountTorch(16, 3, 10, 'south');
    mountTorch(29, 3, 17, 'west');
    mountTorch(29, 3, 21, 'west');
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

    mountTorch(14, 3, 10, 'south');
    mountTorch(16, 3, 10, 'south');
    mountTorch(28, 3, 9, 'west');
    mountTorch(28, 3, 13, 'west');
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

    mountTorch(13, 3, 20, 'south');
    mountTorch(18, 3, 20, 'south');
    mountTorch(29, 3, 8, 'west');
    mountTorch(29, 3, 12, 'west');
  }

  const updateDecor = (elapsed: number) => {
    crystals.forEach(({ mesh, baseY }, idx) => {
      mesh.rotation.y = elapsed * 1.6 + idx;
      mesh.rotation.x = Math.sin(elapsed * 2 + idx) * 0.4;
      mesh.position.y = baseY + Math.sin(elapsed * 2.5 + idx) * 0.16;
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
