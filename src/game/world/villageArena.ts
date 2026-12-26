import * as THREE from 'three';
import { createVoxelGrid, VoxelGrid } from './voxelMesher';
import { getVoxelTextures } from '../textures/voxelTextures';

export interface DoorState {
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  open?: boolean;
  isIron: boolean;
  axis?: 'z' | 'x';
  mesh: THREE.Mesh;
}

export interface TorchMount {
  pos: THREE.Vector3;
  rotX: number;
  rotZ: number;
}

export interface VillageArena {
  grid: VoxelGrid;
  size: number;
  doors: DoorState[];
  torchMounts: TorchMount[];
  villagerSpawn: THREE.Vector3;
  zombieStart: THREE.Vector3;
  playerStart: THREE.Vector3;
  isShadedAt: (x: number, y: number, z: number) => boolean;
  isInWater: (x: number, y: number, z: number) => boolean;
  toggleNearestDoor: (
    pos: THREE.Vector3,
    maxDist?: number
  ) => 'opened' | 'closed' | 'iron_locked' | 'none';
  isWalkableCollision: (x: number, y: number, z: number, radius?: number, entityHeight?: number) => boolean;
  getFloorHeight: (x: number, currentY: number, z: number, radius?: number) => number;
  getCeilingHeight?: (x: number, currentY: number, z: number, entityHeight?: number, radius?: number) => number;
}

/**
 * Shared 32x32 voxel village arena:
 * - Shade trees & cobblestone overhang tunnel for "Sun is Lava" stealth
 * - Walk-in / jump-out Water Well with real floor-height collision (never gets stuck!)
 * - Oak & Cobblestone Village Cottage with breakable Wooden Door + unbreakable Iron side door
 * - Properly wall-mounted angled torches (zero floating torches!)
 */
export function createVillageArena(): VillageArena {
  const size = 32;
  const height = 14;
  const grid = createVoxelGrid(size, height, size);
  const tex = getVoxelTextures();

  // Base terrain: dirt at y=0, grass at y=1 (top surface at y=2.0)
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      grid.set(x, 0, z, 'dirt');
      grid.set(x, 1, z, 'grass');
    }
  }

  // Cobble village paths
  for (let z = 5; z <= 23; z++) {
    grid.set(15, 1, z, 'cobble');
    grid.set(16, 1, z, 'cobble');
  }
  for (let x = 8; x <= 23; x++) {
    grid.set(x, 1, 15, 'cobble');
    grid.set(x, 1, 16, 'cobble');
  }

  // Perimeter low cobblestone wall (y=2..3)
  for (let i = 0; i < size; i++) {
    grid.set(i, 2, 0, 'cobble');
    grid.set(i, 3, 0, 'cobble');
    grid.set(i, 2, size - 1, 'cobble');
    grid.set(i, 3, size - 1, 'cobble');
    grid.set(0, 2, i, 'cobble');
    grid.set(0, 3, i, 'cobble');
    grid.set(size - 1, 2, i, 'cobble');
    grid.set(size - 1, 3, i, 'cobble');
  }

  // Shade tree helper (wide 5x5 leaf canopy)
  const plantTree = (tx: number, tz: number, trunkH = 4) => {
    for (let y = 2; y < 2 + trunkH; y++) {
      grid.set(tx, y, tz, 'oakLog');
    }
    const topY = 2 + trunkH;
    for (let dy = -1; dy <= 1; dy++) {
      const r = dy === 1 ? 1 : 2;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && dy === 0) continue;
          const bx = tx + dx;
          const bz = tz + dz;
          const by = topY + dy;
          if (grid.get(bx, by, bz) === 'air') {
            grid.set(bx, by, bz, 'leaves');
          }
        }
      }
    }
  };

  plantTree(7, 25, 4);
  plantTree(12, 22, 4);
  plantTree(9, 14, 4);
  plantTree(22, 22, 4);
  plantTree(24, 14, 4);
  plantTree(6, 7, 4);
  plantTree(25, 7, 4);

  // Cobblestone Shade Archway (x=13..18, z=18..20)
  for (let z = 18; z <= 20; z++) {
    grid.set(13, 2, z, 'cobble');
    grid.set(13, 3, z, 'cobble');
    grid.set(13, 4, z, 'cobble');
    grid.set(18, 2, z, 'cobble');
    grid.set(18, 3, z, 'cobble');
    grid.set(18, 4, z, 'cobble');
    for (let x = 13; x <= 18; x++) {
      grid.set(x, 5, z, 'oakPlanks');
    }
  }

  // Village Water Well (x=21..24, z=17..20)
  // Leave a clean walk-in entrance on the west edge (x=21, z=18..19) so players & zombies walk in/out freely without ever getting stuck!
  for (let z = 17; z <= 20; z++) {
    for (let x = 21; x <= 24; x++) {
      const isCorner = (x === 21 || x === 24) && (z === 17 || z === 20);
      const isEdge = x === 21 || x === 24 || z === 17 || z === 20;
      const isEntrance = x === 21 && (z === 18 || z === 19);
      if (isEntrance) {
        // Flush cobble step right into the water!
        grid.set(x, 1, z, 'cobble');
      } else if (isEdge) {
        grid.set(x, 2, z, 'cobble');
      } else {
        grid.set(x, 1, z, 'water');
      }
      if (isCorner) {
        for (let y = 3; y <= 5; y++) {
          grid.set(x, y, z, 'oakLog');
        }
      }
    }
  }
  // Well shade roof at y=6
  for (let z = 17; z <= 20; z++) {
    for (let x = 21; x <= 24; x++) {
      grid.set(x, 6, z, 'cobble');
    }
  }

  // Village Cottage at north center (x=12..19, z=4..10)
  for (let z = 4; z <= 10; z++) {
    for (let x = 12; x <= 19; x++) {
      grid.set(x, 1, z, 'oakPlanks');
      const isWall = x === 12 || x === 19 || z === 4 || z === 10;
      const isCorner = (x === 12 || x === 19) && (z === 4 || z === 10);
      if (isWall) {
        for (let y = 2; y <= 5; y++) {
          if (x === 15 && z === 10 && (y === 2 || y === 3)) continue;
          if (x === 19 && z === 7 && (y === 2 || y === 3)) continue;
          if (y === 3 && ((z === 10 && (x === 13 || x === 17)) || (z === 4 && (x === 14 || x === 17)))) {
            continue;
          }
          grid.set(x, y, z, isCorner ? 'oakLog' : y === 2 ? 'cobble' : 'oakPlanks');
        }
      }
      grid.set(x, 6, z, 'cobble');
    }
  }
  for (let z = 5; z <= 9; z++) {
    for (let x = 13; x <= 18; x++) {
      grid.set(x, 7, z, 'oakPlanks');
    }
  }
  // Porch overhang & pillars at x=13, z=12 and x=18, z=12
  for (let x = 13; x <= 18; x++) {
    grid.set(x, 5, 11, 'oakPlanks');
    grid.set(x, 5, 12, 'oakPlanks');
  }
  for (let y = 2; y <= 4; y++) {
    grid.set(13, y, 12, 'oakLog');
    grid.set(18, y, 12, 'oakLog');
  }

  // Interactive Doors
  const doors: DoorState[] = [];

  const woodDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 2.0, 0.18),
    new THREE.MeshLambertMaterial({ map: tex.doorWood })
  );
  woodDoorMesh.position.set(15.5, 3.0, 10.5);
  doors.push({
    x: 15,
    y: 2,
    z: 10,
    hp: 4,
    maxHp: 4,
    broken: false,
    isIron: false,
    axis: 'z',
    mesh: woodDoorMesh,
  });

  const ironDoorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.0, 1.0),
    new THREE.MeshLambertMaterial({ map: tex.doorIron })
  );
  ironDoorMesh.position.set(19.5, 3.0, 7.5);
  doors.push({
    x: 19,
    y: 2,
    z: 7,
    hp: 999,
    maxHp: 999,
    broken: false,
    isIron: true,
    axis: 'x',
    mesh: ironDoorMesh,
  });

  // Properly wall-mounted torches (flush against solid logs & cobblestone walls — ZERO floating!)
  const torchMounts: TorchMount[] = [];
  const addCheckedTorch = (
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

  // Front faces of the 2 cottage porch oak pillars (x=13, z=12 and x=18, z=12 -> south face)
  addCheckedTorch(13, 3, 12, 'south');
  addCheckedTorch(18, 3, 12, 'south');
  // Inside cottage mounted on north interior wall (z=4 -> south inner face)
  addCheckedTorch(15, 3, 4, 'south');
  // Front faces of the cobblestone archway pillars (x=13 & x=18, z=20 -> south face)
  addCheckedTorch(13, 3, 20, 'south');
  addCheckedTorch(18, 3, 20, 'south');
  // Mounted on the west pillar of the Water Well (x=21, z=17 -> west face)
  addCheckedTorch(21, 3, 17, 'west');

  const isShadedAt = (x: number, y: number, z: number): boolean => {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    const gy = Math.floor(y);
    if (grid.get(gx, 1, gz) === 'water' || grid.get(gx, gy, gz) === 'water') {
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

    // If closing the door while standing inside its voxel, gently nudge player out so they NEVER get trapped or lifted!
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

  // Exact voxel floor height:
  // A solid block at `by` has top surface `by + 1`, so only blocks with `by <= floor(currentY + 0.06) - 1`
  // AND open air immediately above (`!isBlockedCell(bx, by + 1, bz)`) count as valid floors.
  // This makes it mathematically IMPOSSIBLE for doorway frames or walls to lift you onto the roof!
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

  // Ceiling height check prevents jumping through doorway lintels & roofs!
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
    grid,
    size,
    doors,
    torchMounts,
    villagerSpawn: new THREE.Vector3(15.5, 2.0, 6.8),
    zombieStart: new THREE.Vector3(8.6, 2.0, 24.4),
    playerStart: new THREE.Vector3(15.5, 2.0, 15.5),
    isShadedAt,
    isInWater,
    toggleNearestDoor,
    isWalkableCollision,
    getFloorHeight,
    getCeilingHeight,
  };
}
