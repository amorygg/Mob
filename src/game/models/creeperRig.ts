import * as THREE from 'three';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export interface CreeperRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
  chargedShell: THREE.Mesh;
  sensesGroup: THREE.Group;
  setHurtFlash: (hurt: boolean) => void;
  setCharged: (charged: boolean) => void;
  setSensesVisible: (visible: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; fuse?: number }) => void;
}

function makeCreeperTexture(kind: 'face' | 'body' | 'foot'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  let seed = kind === 'face' ? 501 : kind === 'body' ? 502 : 503;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pal = ['#399e32', '#47b33f', '#2f8529', '#56c44d', '#287323', '#7bd973', '#a3e69c'];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = rand();
      const idx = r > 0.88 ? 6 : r > 0.72 ? 5 : Math.floor(rand() * 5);
      ctx.fillStyle = pal[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (kind === 'face') {
    // Classic high-contrast blocky Creeper frown
    ctx.fillStyle = '#091209';
    ctx.fillRect(2, 4, 4, 4);
    ctx.fillRect(10, 4, 4, 4);
    ctx.fillRect(6, 7, 4, 4);
    ctx.fillRect(4, 9, 2, 6);
    ctx.fillRect(10, 9, 2, 6);
    ctx.fillRect(6, 10, 4, 3);
    // Subtle dark pixel depth around eyes
    ctx.fillStyle = '#1b3d18';
    ctx.fillRect(2, 3, 4, 1);
    ctx.fillRect(10, 3, 4, 1);
  } else if (kind === 'foot') {
    // Classic dark Creeper toe-claw stripes along the bottom of each foot!
    ctx.fillStyle = '#122411';
    ctx.fillRect(0, 12, 4, 4);
    ctx.fillRect(6, 12, 4, 4);
    ctx.fillRect(12, 12, 4, 4);
    ctx.fillStyle = '#1f421d';
    ctx.fillRect(4, 13, 2, 3);
    ctx.fillRect(10, 13, 2, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cachedBodyTex: THREE.CanvasTexture | null = null;
let cachedFaceTex: THREE.CanvasTexture | null = null;
let cachedFootTex: THREE.CanvasTexture | null = null;

/**
 * Original 4-legged blocky 3D Creeper Rig with swelling fuse flash & Charged Lightning Aura!
 */
export function createCreeperRig(scale = 1): CreeperRig {
  if (!cachedBodyTex) cachedBodyTex = makeCreeperTexture('body');
  if (!cachedFaceTex) cachedFaceTex = makeCreeperTexture('face');
  if (!cachedFootTex) cachedFootTex = makeCreeperTexture('foot');

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyMat = new THREE.MeshLambertMaterial({ map: cachedBodyTex });
  const faceMat = new THREE.MeshLambertMaterial({ map: cachedFaceTex });
  const footMat = new THREE.MeshLambertMaterial({ map: cachedFootTex });
  const materials = [bodyMat, faceMat, footMat];

  // Tall blocky torso (0.48 x 0.78 x 0.30)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.3), bodyMat);
  torso.position.y = 0.82;
  bodyGroup.add(torso);

  // Box Head pivoted at neck y = 1.21
  const head = new THREE.Group();
  head.position.set(0, 1.21, 0);
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.52, 0.52),
    [bodyMat, bodyMat, bodyMat, bodyMat, faceMat, bodyMat]
  );
  headMesh.position.y = 0.26;
  head.add(headMesh);
  bodyGroup.add(head);

  // 4 Stubby Blocky Legs (front-left, front-right, back-left, back-right)
  const legs: THREE.Group[] = [];
  const legCoords: [number, number][] = [
    [-0.14, 0.22],
    [0.14, 0.22],
    [-0.14, -0.22],
    [0.14, -0.22],
  ];
  for (const [lx, lz] of legCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.44, lz);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.44, 0.24),
      [footMat, footMat, bodyMat, bodyMat, footMat, footMat]
    );
    mesh.position.y = -0.22;
    pivot.add(mesh);
    bodyGroup.add(pivot);
    legs.push(pivot);
  }

  // Charged Creeper Electric Cyan Aura Shell!
  const chargedShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 1.88, 0.76),
    new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.78,
    })
  );
  chargedShell.position.y = 0.94;
  chargedShell.visible = false;
  root.add(chargedShell);

  // Mob Senses (Blast radius 3-block red ring + 16-block scaled green ring)
  const sensesGroup = new THREE.Group();
  sensesGroup.visible = false;
  const blastRing = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 3.05, 32),
    new THREE.MeshBasicMaterial({ color: 0xff4d4d, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  blastRing.rotation.x = -Math.PI / 2;
  blastRing.position.y = 0.06;
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 4.6, 32),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.05;
  sensesGroup.add(blastRing, outerRing);
  root.add(sensesGroup);

  let isHurt = false;
  const motion = createMobMotionState();

  return {
    root,
    bodyGroup,
    head,
    legs,
    chargedShell,
    sensesGroup,
    setHurtFlash(hurt: boolean) {
      isHurt = hurt;
      for (const m of materials) {
        m.emissive.setHex(hurt ? 0xaa1111 : 0x000000);
        m.emissiveIntensity = hurt ? 0.85 : 0;
      }
    },
    setCharged(charged: boolean) {
      chargedShell.visible = charged;
    },
    setSensesVisible(visible: boolean) {
      sensesGroup.visible = visible;
    },
    updatePose({ elapsed, walking = 0, fuse = 0 }) {
      const m = stepMobMotion(motion, elapsed, walking, fuse, 7.6);
      const stride = m.stride * 0.54;
      legs[0].rotation.x = stride;
      legs[1].rotation.x = -stride;
      legs[2].rotation.x = -stride;
      legs[3].rotation.x = stride;

      // Smooth stalking torso sway & head tilt
      bodyGroup.position.y = m.bob * 0.85;
      bodyGroup.rotation.z = m.stride * 0.045;
      head.rotation.y = Math.sin(elapsed * 1.35) * 0.14 * (1 - fuse * 0.7);
      head.rotation.x = m.breath * 1.4;

      // Iconic Creeper swelling & white-flash countdown!
      if (fuse > 0.01) {
        const swell = 1 + fuse * 0.32 + Math.sin(elapsed * 32) * 0.04 * fuse;
        bodyGroup.scale.set(swell, 1 - fuse * 0.08, swell);
        const flashWhite = Math.sin(elapsed * (18 + fuse * 28)) > 0;
        if (!isHurt) {
          for (const mat of materials) {
            mat.emissive.setHex(flashWhite ? 0xffffff : 0x000000);
            mat.emissiveIntensity = flashWhite ? 0.85 : 0;
          }
        }
      } else {
        bodyGroup.scale.set(1, 1 + m.breath, 1);
        if (!isHurt) {
          for (const mat of materials) {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }

      if (chargedShell.visible) {
        chargedShell.rotation.y = elapsed * 0.8;
        chargedShell.scale.setScalar(1 + Math.sin(elapsed * 9) * 0.04);
      }
    },
  };
}
