import * as THREE from 'three';

/**
 * Baked per-face Minecraft-style shading + corner AO mesh builder.
 * Gives crisp voxel look at 60 FPS with minimal draw calls.
 */

export type BlockType =
  | 'air'
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'cobble'
  | 'mossyCobble'
  | 'oakLog'
  | 'oakPlanks'
  | 'leaves'
  | 'water'
  | 'torch'
  | 'endStone'
  | 'obsidian'
  | 'purpur'
  | 'netherBrick'
  | 'netherrack'
  | 'lava'
  | 'sand'
  | 'sandstone'
  | 'cactus'
  | 'snow'
  | 'ice'
  | 'spruceLeaves'
  | 'prismarine'
  | 'seaLantern'
  | 'swampGrass'
  | 'swampWater'
  | 'redMushroom';

export interface VoxelGrid {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  get: (x: number, y: number, z: number) => BlockType;
  set: (x: number, y: number, z: number, type: BlockType) => void;
  isOpaque: (x: number, y: number, z: number) => boolean;
  isSolid: (x: number, y: number, z: number) => boolean;
}

export function createVoxelGrid(sizeX: number, sizeY: number, sizeZ: number): VoxelGrid {
  const data = new Array<BlockType>(sizeX * sizeY * sizeZ).fill('air');
  const idx = (x: number, y: number, z: number) => (y * sizeZ + z) * sizeX + x;

  const get = (x: number, y: number, z: number): BlockType => {
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) return 'air';
    return data[idx(x, y, z)];
  };

  const set = (x: number, y: number, z: number, type: BlockType) => {
    if (x < 0 || y < 0 || z < 0 || x >= sizeX || y >= sizeY || z >= sizeZ) return;
    data[idx(x, y, z)] = type;
  };

  const isOpaque = (x: number, y: number, z: number): boolean => {
    const b = get(x, y, z);
    return b !== 'air' && b !== 'water' && b !== 'swampWater' && b !== 'torch';
  };

  const isSolid = (x: number, y: number, z: number): boolean => {
    const b = get(x, y, z);
    return b !== 'air' && b !== 'water' && b !== 'swampWater' && b !== 'torch';
  };

  return { sizeX, sizeY, sizeZ, get, set, isOpaque, isSolid };
}

interface FaceDef {
  dir: [number, number, number];
  shade: number;
  corners: [number, number, number][];
  uvs: [number, number][];
  faceKey: 'top' | 'bottom' | 'side';
}

const FACES: FaceDef[] = [
  {
    // Top (+Y)
    dir: [0, 1, 0],
    shade: 1.0,
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'top',
  },
  {
    // Bottom (-Y)
    dir: [0, -1, 0],
    shade: 0.5,
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'bottom',
  },
  {
    // North (-Z)
    dir: [0, 0, -1],
    shade: 0.82,
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'side',
  },
  {
    // South (+Z)
    dir: [0, 0, 1],
    shade: 0.82,
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'side',
  },
  {
    // East (+X)
    dir: [1, 0, 0],
    shade: 0.66,
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'side',
  },
  {
    // West (-X)
    dir: [-1, 0, 0],
    shade: 0.66,
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    faceKey: 'side',
  },
];

interface Bucket {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

export function buildVoxelMeshGroup(
  grid: VoxelGrid,
  textures: Record<string, THREE.CanvasTexture>,
  ambientBrightness = 1.0
): THREE.Group {
  const buckets = new Map<string, Bucket>();

  const getBucket = (texKey: string): Bucket => {
    let b = buckets.get(texKey);
    if (!b) {
      b = { positions: [], normals: [], uvs: [], colors: [], indices: [] };
      buckets.set(texKey, b);
    }
    return b;
  };

  const resolveTexKey = (block: BlockType, faceKey: 'top' | 'bottom' | 'side'): string => {
    switch (block) {
      case 'grass':
        return faceKey === 'top' ? 'grassTop' : faceKey === 'bottom' ? 'dirt' : 'grassSide';
      case 'oakLog':
        return faceKey === 'top' || faceKey === 'bottom' ? 'oakLogTop' : 'oakLog';
      case 'dirt':
        return 'dirt';
      case 'stone':
        return 'stone';
      case 'cobble':
        return 'cobble';
      case 'mossyCobble':
        return 'mossyCobble';
      case 'oakPlanks':
        return 'oakPlanks';
      case 'leaves':
        return 'leaves';
      case 'water':
        return 'water';
      case 'endStone':
        return 'endStone';
      case 'obsidian':
        return 'obsidian';
      case 'purpur':
        return 'purpur';
      case 'netherBrick':
        return 'netherBrick';
      case 'netherrack':
        return 'netherrack';
      case 'lava':
        return 'lava';
      case 'sand':
        return 'sand';
      case 'sandstone':
        return 'sandstone';
      case 'cactus':
        return 'cactus';
      case 'snow':
        return 'snow';
      case 'ice':
        return 'ice';
      case 'spruceLeaves':
        return 'spruceLeaves';
      case 'prismarine':
        return 'prismarine';
      case 'seaLantern':
        return 'seaLantern';
      case 'swampGrass':
        return 'swampGrass';
      case 'swampWater':
        return 'swampWater';
      case 'redMushroom':
        return 'redMushroom';
      default:
        return 'stone';
    }
  };

  // Compute simple corner AO for top/side faces
  const cornerAO = (
    x: number,
    y: number,
    z: number,
    dir: [number, number, number],
    c: [number, number, number]
  ): number => {
    const nx = x + dir[0];
    const ny = y + dir[1];
    const nz = z + dir[2];
    const ox = c[0] === 0 ? -1 : 1;
    const oy = c[1] === 0 ? -1 : 1;
    const oz = c[2] === 0 ? -1 : 1;

    let occ = 0;
    if (dir[1] !== 0) {
      if (grid.isOpaque(nx + ox, ny, nz)) occ++;
      if (grid.isOpaque(nx, ny, nz + oz)) occ++;
      if (grid.isOpaque(nx + ox, ny, nz + oz)) occ++;
    } else if (dir[0] !== 0) {
      if (grid.isOpaque(nx, ny + oy, nz)) occ++;
      if (grid.isOpaque(nx, ny, nz + oz)) occ++;
      if (grid.isOpaque(nx, ny + oy, nz + oz)) occ++;
    } else {
      if (grid.isOpaque(nx + ox, ny, nz)) occ++;
      if (grid.isOpaque(nx, ny + oy, nz)) occ++;
      if (grid.isOpaque(nx + ox, ny + oy, nz)) occ++;
    }
    return occ;
  };

  for (let y = 0; y < grid.sizeY; y++) {
    for (let z = 0; z < grid.sizeZ; z++) {
      for (let x = 0; x < grid.sizeX; x++) {
        const block = grid.get(x, y, z);
        if (block === 'air' || block === 'torch') continue;

        for (const face of FACES) {
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];

          const neighbor = grid.get(nx, ny, nz);
          const isLiquid = block === 'water' || block === 'swampWater';
          if (isLiquid) {
            if (neighbor === block || grid.isOpaque(nx, ny, nz)) continue;
          } else {
            if (grid.isOpaque(nx, ny, nz)) continue;
          }

          const texKey = resolveTexKey(block, face.faceKey);
          const bucket = getBucket(texKey);
          const baseVertex = bucket.positions.length / 3;
          const isEmissive = block === 'lava' || block === 'seaLantern';
          const isLiquidTopSurface = isLiquid && grid.get(x, y + 1, z) !== block;

          for (let v = 0; v < 4; v++) {
            const c = face.corners[v];
            const yOffset = isLiquidTopSurface && c[1] === 1 ? -0.15 : 0;
            bucket.positions.push(x + c[0], y + c[1] + yOffset, z + c[2]);
            bucket.normals.push(face.dir[0], face.dir[1], face.dir[2]);
            bucket.uvs.push(face.uvs[v][0], face.uvs[v][1]);

            const ao = isLiquid || isEmissive ? 0 : cornerAO(x, y, z, face.dir, c);
            const shade = isEmissive
              ? 1.0
              : Math.max(0.24, face.shade * (1 - ao * 0.14) * ambientBrightness);
            bucket.colors.push(shade, shade, shade);
          }

          bucket.indices.push(
            baseVertex,
            baseVertex + 1,
            baseVertex + 2,
            baseVertex,
            baseVertex + 2,
            baseVertex + 3
          );
        }
      }
    }
  }

  const group = new THREE.Group();
  for (const [texKey, b] of buckets.entries()) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(b.colors, 3));
    geom.setIndex(b.indices);

    const isWater = texKey === 'water' || texKey === 'swampWater';
    const mat = new THREE.MeshBasicMaterial({
      map: textures[texKey],
      vertexColors: true,
      transparent: isWater,
      opacity: isWater ? 0.44 : 1.0,
      side: isWater ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: !isWater,
    });
    const mesh = new THREE.Mesh(geom, mat);
    group.add(mesh);
  }

  return group;
}
