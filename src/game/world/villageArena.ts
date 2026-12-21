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
  isIron: boolean;
  mesh: THREE.Mesh;
}

export interface VillageArena {
  grid: VoxelGrid;
  size: number;
  doors: DoorState[];
  torchPositions: THREE.Vector3[];
  villagerSpawn: THREE.Vector3;
  zombieStart: THREE.Vector3;
  playerStart: THREE.Vector3;
  isShadedAt: (x: number, y: number, z: number) => boolean;
  isWalkableCollision: (x: number, y: number, z: number, radius?: number) => boolean;
}

/**
 * Shared 32x32 voxel village arena:
 * - Shade trees & cobblestone overhang tunnel for "Sun is Lava" stealth
 * - Water well (safe from sunlight!)
 * - Oak & Cobblestone Village Cottage with breakable Wooden Door + unbreakable Iron side door
 * - Perimeter cobble fence wall
 */
export function createVillageArena(): VillageArena {
  const size = 32;
  const height = 14;
  const grid = createVoxelGrid(size, height, size);
  const tex = getVoxelTextures();

  // Base terrain: dirt at y=0, grass at y=1
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      grid.set(x, 0, z, 'dirt');
      grid.set(x, 1, z, 'grass');
    }
  }

  // Dirt/cobble village path leading from south-west shade grove to the cottage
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

  // Helper to plant a shade tree (wide 5x5 leaf canopy for real shadow patches!)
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

  // Stepping-stone shade trees across the arena
  plantTree(7, 25, 4);
  plantTree(12, 22, 4);
  plantTree(9, 14, 4);
  plantTree(22, 22, 4);
  plantTree(24, 14, 4);
  plantTree(6, 7, 4);
  plantTree(25, 7, 4);

  // Cobblestone Shade Arch / Tunnel along the center-west path (x=13..18, z=18..20)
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

  // Village Water Well (x=21..24, z=17..20) — standing in water extinguishes fire!
  for (let z = 17; z <= 20; z++) {
    for (let x = 21; x <= 24; x++) {
      const isEdge = x === 21 || x === 24 || z === 17 || z === 20;
      if (isEdge) {
        grid.set(x, 2, z, 'cobble');
      } else {
        grid.set(x, 1, z, 'water');
      }
    }
  }
  // Well roof posts
  for (let y = 3; y <= 5; y++) {
    grid.set(21, y, 17, 'oakLog');
    grid.set(24, y, 17, 'oakLog');
    grid.set(21, y, 20, 'oakLog');
    grid.set(24, y, 20, 'oakLog');
  }
  for (let z = 17; z <= 20; z++) {
    for (let x = 21; x <= 24; x++) {
      grid.set(x, 6, z, 'cobble');
    }
  }

  // Village Cottage at north center (x=12..19, z=4..10)
  for (let z = 4; z <= 10; z++) {
    for (let x = 12; x <= 19; x++) {
      // Floor
      grid.set(x, 1, z, 'oakPlanks');
      const isWall = x === 12 || x === 19 || z === 4 || z === 10;
      const isCorner = (x === 12 || x === 19) && (z === 4 || z === 10);
      if (isWall) {
        for (let y = 2; y <= 5; y++) {
          // Front Wooden Doorway at x=15, z=10, y=2..3
          if (x === 15 && z === 10 && (y === 2 || y === 3)) continue;
          // Side Iron Doorway at x=19, z=7, y=2..3
          if (x === 19 && z === 7 && (y === 2 || y === 3)) continue;
          // Windows
          if (y === 3 && ((z === 10 && (x === 13 || x === 17)) || (z === 4 && (x === 14 || x === 17)))) {
            continue;
          }
          grid.set(x, y, z, isCorner ? 'oakLog' : y === 2 ? 'cobble' : 'oakPlanks');
        }
      }
      // Roof at y=6 (and overhang)
      grid.set(x, 6, z, 'cobble');
    }
  }
  // Cottage roof peak + porch overhang (gives shade right outside the door!)
  for (let z = 5; z <= 9; z++) {
    for (let x = 13; x <= 18; x++) {
      grid.set(x, 7, z, 'oakPlanks');
    }
  }
  for (let x = 13; x <= 18; x++) {
    grid.set(x, 5, 11, 'oakPlanks');
    grid.set(x, 5, 12, 'oakPlanks');
  }
  grid.set(13, 2, 12, 'oakLog');
  grid.set(13, 3, 12, 'oakLog');
  grid.set(13, 4, 12, 'oakLog');
  grid.set(18, 2, 12, 'oakLog');
  grid.set(18, 3, 12, 'oakLog');
  grid.set(18, 4, 12, 'oakLog');

  // Create interactive Door meshes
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
    mesh: ironDoorMesh,
  });

  // Torch posts
  const torchPositions = [
    new THREE.Vector3(14.5, 3.3, 12.5),
    new THREE.Vector3(17.5, 3.3, 12.5),
    new THREE.Vector3(15.5, 3.3, 7.5),
    new THREE.Vector3(13.5, 4.3, 20.5),
    new THREE.Vector3(18.5, 4.3, 20.5),
  ];

  // Check if entity at (x, y, z) has shade overhead or stands in water
  const isShadedAt = (x: number, y: number, z: number): boolean => {
    const gx = Math.floor(x);
    const gz = Math.floor(z);
    const gy = Math.floor(y);
    // Water extinguishes & blocks sunlight burn!
    if (grid.get(gx, 1, gz) === 'water' || grid.get(gx, gy, gz) === 'water') {
      return true;
    }
    for (let checkY = Math.max(2, gy + 1); checkY < height; checkY++) {
      if (grid.isOpaque(gx, checkY, gz)) {
        return true;
      }
    }
    return false;
  };

  // AABB check against solid blocks + intact doors
  const isWalkableCollision = (x: number, y: number, z: number, radius = 0.32): boolean => {
    const minX = Math.floor(x - radius);
    const maxX = Math.floor(x + radius);
    const minZ = Math.floor(z - radius);
    const maxZ = Math.floor(z + radius);
    const minY = Math.floor(y + 0.05);
    const maxY = Math.floor(y + 1.75);

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (grid.isSolid(bx, by, bz)) return true;
          for (const d of doors) {
            if (!d.broken && bx === d.x && bz === d.z && (by === d.y || by === d.y + 1)) {
              return true;
            }
          }
        }
      }
    }
    return false;
  };

  return {
    grid,
    size,
    doors,
    torchPositions,
    villagerSpawn: new THREE.Vector3(15.5, 2.0, 6.8),
    zombieStart: new THREE.Vector3(8.6, 2.0, 24.4),
    playerStart: new THREE.Vector3(15.5, 2.0, 15.5),
    isShadedAt,
    isWalkableCollision,
  };
}
