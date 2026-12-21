import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';

export interface ZombieRig {
  root: THREE.Group;
  head: THREE.Group;
  body: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  fireGroup: THREE.Group;
  sensesGroup: THREE.Group;
  setHurtFlash: (hurt: boolean) => void;
  setBurning: (burning: boolean) => void;
  setSensesVisible: (visible: boolean) => void;
  updateFire: (elapsed: number) => void;
}

/**
 * Builds an original blocky 3D Zombie rig (~1.95 blocks tall, pixel-art textures).
 * Articulated at shoulders, hips, and neck for peeking, walking, lunging & burning animations.
 */
export function createZombieRig(scale = 1): ZombieRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const materials: THREE.MeshLambertMaterial[] = [];

  const makeMat = (map: THREE.CanvasTexture) => {
    const m = new THREE.MeshLambertMaterial({ map });
    materials.push(m);
    return m;
  };

  // Head (0.5 x 0.5 x 0.5) pivoted at neck y = 1.45
  const head = new THREE.Group();
  head.position.set(0, 1.45, 0);
  const headSideMat = makeMat(tex.zombieHeadSide);
  const headTopMat = makeMat(tex.zombieHeadTop);
  const headFaceMat = makeMat(tex.zombieFace);
  const headMats = [
    headSideMat, // +x
    headSideMat, // -x
    headTopMat,  // +y
    headSideMat, // -y
    headFaceMat, // +z (front!)
    headSideMat, // -z
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), headMats);
  headMesh.position.y = 0.26;
  headMesh.castShadow = true;
  head.add(headMesh);
  root.add(head);

  // Body (0.5 x 0.72 x 0.28) centered around y = 1.09
  const shirtMat = makeMat(tex.zombieShirt);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), shirtMat);
  body.position.set(0, 1.09, 0);
  body.castShadow = true;
  root.add(body);

  // Arms pivoted at shoulder (y = 1.38)
  const armMat = makeMat(tex.zombieArm);
  const makeArm = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 1.38, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.22), armMat);
    mesh.position.y = -0.26;
    mesh.castShadow = true;
    pivot.add(mesh);
    // Classic Zombie outstretched posture!
    pivot.rotation.x = -Math.PI * 0.44;
    return pivot;
  };

  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  root.add(leftArm, rightArm);

  // Legs pivoted at hip (y = 0.73)
  const pantsMat = makeMat(tex.zombiePants);
  const makeLeg = (xPos: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xPos, 0.73, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.73, 0.24), pantsMat);
    mesh.position.y = -0.365;
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  root.add(leftLeg, rightLeg);

  // Voxel Fire flames overlay (hidden unless burning in sunlight)
  const fireGroup = new THREE.Group();
  fireGroup.visible = false;
  const flameColors = [0xff5e1a, 0xffa31a, 0xffe047];
  for (let i = 0; i < 8; i++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: flameColors[i % flameColors.length],
      transparent: true,
      opacity: 0.88,
    });
    const fMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.16), fMat);
    const angle = (i / 8) * Math.PI * 2;
    fMesh.position.set(Math.cos(angle) * 0.32, 0.5 + (i % 3) * 0.45, Math.sin(angle) * 0.32);
    fireGroup.add(fMesh);
  }
  root.add(fireGroup);

  // Mob Senses overlay (40-block scaled aggro ring + vision cone)
  const sensesGroup = new THREE.Group();
  sensesGroup.visible = false;

  const ringGeo = new THREE.RingGeometry(4.6, 4.85, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x9bff54,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  sensesGroup.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 1.55, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff5e5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.07;
  sensesGroup.add(innerRing);

  const coneGeo = new THREE.ConeGeometry(1.5, 4.2, 4, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xb4ff69,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, 1.55, 2.3);
  sensesGroup.add(cone);

  root.add(sensesGroup);

  return {
    root,
    head,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    fireGroup,
    sensesGroup,
    setHurtFlash(hurt: boolean) {
      for (const m of materials) {
        m.emissive.setHex(hurt ? 0xaa1111 : 0x000000);
        m.emissiveIntensity = hurt ? 0.85 : 0;
      }
    },
    setBurning(burning: boolean) {
      fireGroup.visible = burning;
    },
    setSensesVisible(visible: boolean) {
      sensesGroup.visible = visible;
    },
    updateFire(elapsed: number) {
      if (!fireGroup.visible) return;
      fireGroup.children.forEach((child, i) => {
        child.scale.y = 0.75 + Math.abs(Math.sin(elapsed * 14 + i * 1.4)) * 0.85;
        child.position.y = 0.4 + ((i * 0.27 + elapsed * 1.6) % 1.45);
      });
    },
  };
}
