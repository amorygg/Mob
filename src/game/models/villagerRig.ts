import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';

export interface VillagerRig {
  root: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  panicIcon: THREE.Mesh;
}

/**
 * Builds an original blocky Villager NPC rig for POV & Meet modes.
 */
export function createVillagerRig(scale = 1): VillagerRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xc99c77 });
  const faceMat = new THREE.MeshLambertMaterial({ map: tex.villagerFace });
  const robeMat = new THREE.MeshLambertMaterial({ map: tex.villagerRobe });

  // Tall villager head
  const head = new THREE.Group();
  head.position.set(0, 1.42, 0);
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.56, 0.48),
    [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]
  );
  headMesh.position.y = 0.28;
  head.add(headMesh);

  // Cute blocky nose sticking out
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.14), skinMat);
  nose.position.set(0, 0.18, 0.28);
  head.add(nose);
  root.add(head);

  // Robe body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.82, 0.34), robeMat);
  body.position.set(0, 1.02, 0);
  root.add(body);

  // Folded arms block across chest
  const foldedArms = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.28), robeMat);
  foldedArms.position.set(0, 1.15, 0.16);
  root.add(foldedArms);

  // Legs
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.65, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.24), robeMat);
    mesh.position.y = -0.325;
    pivot.add(mesh);
    return pivot;
  };
  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  root.add(leftLeg, rightLeg);

  // Floating exclamation indicator when scared
  const panicIcon = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.38, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xffd23f })
  );
  panicIcon.position.set(0, 2.35, 0);
  panicIcon.visible = false;
  root.add(panicIcon);

  return { root, head, leftLeg, rightLeg, panicIcon };
}
