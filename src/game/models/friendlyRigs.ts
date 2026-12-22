import * as THREE from 'three';
import { getPixelShadedTexture } from '../textures/voxelTextures';

function createSensesRing(colorHex: number, eyeY: number, radius = 1.15) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.12, radius, 28),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, eyeY, 0.85);
  g.add(ring, cone);
  g.visible = false;
  return g;
}

// =========================================================================
// 1. IRON GOLEM RIG (2.7m Towering Village Guardian!)
// =========================================================================
export interface IronGolemRig {
  root: THREE.Group;
  setPoppyVisible: (on: boolean) => void;
  setDamageStage: (stage: 0 | 1 | 2 | 3) => void;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: {
    elapsed: number;
    walking?: number;
    attackSwing?: number;
    offeringPoppy?: boolean;
  }) => void;
}

export function createIronGolemRig(scale = 1): IronGolemRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const ironLight = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xd9d4cc, 'iron', 601) });
  const ironMid = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xbcb5aa, 'iron', 602) });
  const ironDark = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x8c8478, 'iron', 603) });
  const vineMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x4f7d3a, 'fur', 604) });
  const eyeMat = new THREE.MeshLambertMaterial({
    color: 0xd94632,
    emissive: 0x8f1d14,
    emissiveIntensity: 0.5,
  });
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x262320 });
  const flashMats = [ironLight, ironMid, ironDark];

  // Broad upper torso
  const torso = new THREE.Group();
  torso.position.set(0, 1.62, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.58), ironLight);
  chest.position.y = 0.24;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.38), ironDark);
  waist.position.y = -0.28;
  torso.add(chest, waist);

  // Mossy vines wrapped across chest & shoulder
  const vine1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.61), vineMat);
  vine1.position.set(-0.26, 0.24, 0);
  const vine2 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.61), vineMat);
  vine2.position.set(0.18, 0.08, 0);
  torso.add(vine1, vine2);

  // Cracks overlay (shows when damaged!)
  const cracksGroup = new THREE.Group();
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.62), crackMat);
  c1.position.set(0.15, 0.32, 0);
  c1.rotation.z = 0.45;
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.62), crackMat);
  c2.position.set(-0.18, 0.14, 0);
  c2.rotation.z = -0.6;
  const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.62), crackMat);
  c3.position.set(0.05, 0.42, 0);
  c3.rotation.z = -0.35;
  cracksGroup.add(c1, c2, c3);
  c1.visible = false;
  c2.visible = false;
  c3.visible = false;
  torso.add(cracksGroup);

  // Head (Villager brow + nose + glowing red eyes)
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.12);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), ironLight);
  skull.position.y = 0.26;
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.12), ironDark);
  brow.position.set(0, 0.36, 0.24);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), ironMid);
  nose.position.set(0, 0.14, 0.28);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.05), eyeMat);
  eyeL.position.set(-0.13, 0.27, 0.25);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.13;
  head.add(skull, brow, nose, eyeL, eyeR);
  torso.add(head);

  // Massive long arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.68, 0.48, 0);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.56, 0.32), ironMid);
    armMesh.position.y = -0.68;
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.34), ironLight);
    fist.position.y = -1.36;
    pivot.add(armMesh, fist);
    if (side === -1) {
      const armVine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.34), vineMat);
      armVine.position.y = -0.35;
      pivot.add(armVine);
    }
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Optional Red Poppy held in right hand!
  const poppyGroup = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.36, 0.05),
    new THREE.MeshLambertMaterial({ color: 0x2f7d32 })
  );
  stem.position.y = 0.18;
  const petal = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.16, 0.2),
    new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
  );
  petal.position.y = 0.38;
  poppyGroup.add(stem, petal);
  poppyGroup.position.set(0, -1.42, 0.22);
  poppyGroup.rotation.x = Math.PI * 0.42;
  poppyGroup.visible = false;
  rightArm.add(poppyGroup);

  torso.add(leftArm, rightArm);
  root.add(torso);

  // Thick iron legs
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.08, 0);
    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.36), ironMid);
    legMesh.position.y = -0.54;
    pivot.add(legMesh);
    return pivot;
  };
  const leftLeg = makeLeg(-0.26);
  const rightLeg = makeLeg(0.26);
  root.add(leftLeg, rightLeg);

  const senses = createSensesRing(0xe2e8f0, 2.35, 1.45);
  root.add(senses);

  return {
    root,
    setPoppyVisible(on: boolean) {
      poppyGroup.visible = on;
    },
    setDamageStage(stage: 0 | 1 | 2 | 3) {
      c1.visible = stage >= 1;
      c2.visible = stage >= 2;
      c3.visible = stage >= 3;
    },
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      flashMats.forEach((m) => m.emissive.setHex(on ? 0xaa2222 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, attackSwing = 0, offeringPoppy = false }) {
      const stride = Math.sin(elapsed * 4.2);
      leftLeg.rotation.x = stride * 0.42 * walking;
      rightLeg.rotation.x = -stride * 0.42 * walking;
      torso.position.y = 1.62 + Math.abs(stride) * 0.04 * walking;

      if (attackSwing > 0.01) {
        // Massive double-arm uppercut swing!
        const lift = -Math.PI * 0.85 * Math.sin(attackSwing * Math.PI);
        leftArm.rotation.x = lift;
        rightArm.rotation.x = lift;
      } else if (offeringPoppy) {
        poppyGroup.visible = true;
        leftArm.rotation.x = Math.sin(elapsed * 1.5) * 0.06;
        rightArm.rotation.x = -Math.PI * 0.44 + Math.sin(elapsed * 2.5) * 0.04;
      } else {
        leftArm.rotation.x = -stride * 0.46 * walking;
        rightArm.rotation.x = stride * 0.46 * walking;
      }
      head.rotation.y = Math.sin(elapsed * 1.1) * 0.14;
    },
  };
}

// =========================================================================
// 2. PIG RIG (Pink 4-legged mount + toggleable Leather Saddle!)
// =========================================================================
export interface PigRig {
  root: THREE.Group;
  setSaddled: (on: boolean) => void;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; eating?: boolean }) => void;
}

export function createPigRig(scale = 1): PigRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const pinkMain = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xf4a4b4, 'skin', 611) });
  const pinkDark = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xd97d90, 'skin', 612) });
  const snoutMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xf7b8c4, 'skin', 613) });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x241a1d });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const saddleMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x854d27, 'cloth', 614) });
  const strapMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x4a2a14, 'cloth', 615) });
  const flashMats = [pinkMain, pinkDark, snoutMat];

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.94), pinkMain);
  body.position.set(0, 0.56, 0);
  root.add(body);

  // Curly little tail
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.12), pinkDark);
  tail.position.set(0, 0.64, -0.5);
  root.add(tail);

  // Toggleable Leather Saddle
  const saddleGroup = new THREE.Group();
  const saddlePad = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.5), saddleMat);
  saddlePad.position.set(0, 0.82, 0.02);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 0.12), strapMat);
  strap.position.set(0, 0.56, 0.02);
  saddleGroup.add(saddlePad, strap);
  saddleGroup.visible = false;
  root.add(saddleGroup);

  // Head + protruding snout + cute side-set eyes
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.48);
  const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), pinkMain);
  headBox.position.set(0, 0.04, 0.18);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.1), snoutMat);
  snout.position.set(0, -0.04, 0.44);
  const nL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.04), darkMat);
  nL.position.set(-0.06, -0.04, 0.49);
  const nR = nL.clone();
  nR.position.x = 0.06;

  // Classic Minecraft Pig eyes (white inside, black outside)
  const ewL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04), whiteMat);
  ewL.position.set(-0.13, 0.1, 0.42);
  const ebL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04), darkMat);
  ebL.position.set(-0.19, 0.1, 0.42);
  const ewR = ewL.clone();
  ewR.position.x = 0.13;
  const ebR = ebL.clone();
  ebR.position.x = 0.19;

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), pinkDark);
  earL.position.set(-0.24, 0.2, 0.12);
  const earR = earL.clone();
  earR.position.x = 0.24;

  head.add(headBox, snout, nL, nR, ewL, ebL, ewR, ebR, earL, earR);
  root.add(head);

  const makeLeg = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.34, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.2), pinkDark);
    m.position.y = -0.17;
    p.add(m);
    return p;
  };
  const legs = [
    makeLeg(-0.19, 0.32),
    makeLeg(0.19, 0.32),
    makeLeg(-0.19, -0.32),
    makeLeg(0.19, -0.32),
  ];
  legs.forEach((l) => root.add(l));

  const senses = createSensesRing(0xf9a8d4, 0.78, 1.0);
  root.add(senses);

  return {
    root,
    setSaddled(on: boolean) {
      saddleGroup.visible = on;
    },
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      flashMats.forEach((m) => m.emissive.setHex(on ? 0xaa1111 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, eating = false }) {
      const s = Math.sin(elapsed * 8.5) * 0.55 * walking;
      legs[0].rotation.x = s;
      legs[1].rotation.x = -s;
      legs[2].rotation.x = -s;
      legs[3].rotation.x = s;
      head.rotation.x = eating ? 0.52 + Math.sin(elapsed * 12) * 0.12 : Math.sin(elapsed * 2) * 0.05;
      head.rotation.y = eating ? 0 : Math.sin(elapsed * 1.5) * 0.16;
    },
  };
}

// =========================================================================
// 3. COW RIG (Spotted brown/white livestock with horns & udder!)
// =========================================================================
export interface CowRig {
  root: THREE.Group;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; grazing?: boolean }) => void;
}

export function createCowRig(scale = 1): CowRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const brownMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x5c3d28, 'fur', 621) });
  const whiteMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xebe6df, 'fur', 622) });
  const hornMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x9e9589, 'stone', 623) });
  const snoutMat = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xc8b8a8, 'skin', 624) });
  const udderMat = new THREE.MeshLambertMaterial({ color: 0xe6a1b0 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1512 });
  const flashMats = [brownMat, whiteMat, snoutMat];

  // Torso with spotted patches
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 1.08), brownMat);
  body.position.set(0, 0.92, 0);
  const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.36), whiteMat);
  spot1.position.set(0, 1.0, 0.14);
  const spot2 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.32), whiteMat);
  spot2.position.set(0, 0.84, -0.32);
  const udder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.3), udderMat);
  udder.position.set(0, 0.56, -0.26);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), brownMat);
  tail.position.set(0, 0.9, -0.58);
  tail.rotation.x = 0.22;
  root.add(body, spot1, spot2, udder, tail);

  // Head + Horns + Snout
  const head = new THREE.Group();
  head.position.set(0, 1.16, 0.54);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.38), brownMat);
  skull.position.set(0, 0.04, 0.18);
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.4), whiteMat);
  blaze.position.set(0, 0.1, 0.18);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.12), snoutMat);
  snout.position.set(0, -0.08, 0.39);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), darkMat);
  eyeL.position.set(-0.18, 0.1, 0.38);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), hornMat);
  hornL.position.set(-0.26, 0.32, 0.14);
  const hornR = hornL.clone();
  hornR.position.x = 0.26;
  head.add(skull, blaze, snout, eyeL, eyeR, hornL, hornR);
  root.add(head);

  const makeLeg = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.64, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.64, 0.22), brownMat);
    m.position.y = -0.32;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.23), whiteMat);
    hoof.position.y = -0.58;
    p.add(m, hoof);
    return p;
  };
  const legs = [
    makeLeg(-0.22, 0.36),
    makeLeg(0.22, 0.36),
    makeLeg(-0.22, -0.36),
    makeLeg(0.22, -0.36),
  ];
  legs.forEach((l) => root.add(l));

  const senses = createSensesRing(0xd6b48c, 1.25, 1.15);
  root.add(senses);

  return {
    root,
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      flashMats.forEach((m) => m.emissive.setHex(on ? 0xaa1111 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, grazing = false }) {
      const s = Math.sin(elapsed * 5.6) * 0.44 * walking;
      legs[0].rotation.x = s;
      legs[1].rotation.x = -s;
      legs[2].rotation.x = -s;
      legs[3].rotation.x = s;
      head.rotation.x = grazing ? 0.68 + Math.sin(elapsed * 8) * 0.1 : Math.sin(elapsed * 1.4) * 0.05;
      head.rotation.y = grazing ? 0 : Math.sin(elapsed * 1.1) * 0.16;
      tail.rotation.z = Math.sin(elapsed * 3.5) * 0.25;
    },
  };
}

// =========================================================================
// 4. CAT RIG (Sleek Orange-Tabby Village Cat with Sit/Walk/Tame Collar!)
// =========================================================================
export interface CatRig {
  root: THREE.Group;
  setTamed: (on: boolean) => void;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; sitting?: boolean }) => void;
}

export function createCatRig(scale = 1): CatRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const furOrange = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xeb8c34, 'fur', 631) });
  const furStripe = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xb85b18, 'fur', 632) });
  const furCream = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xfef3c7, 'fur', 633) });
  const greenEye = new THREE.MeshLambertMaterial({
    color: 0x4ade80,
    emissive: 0x15803d,
    emissiveIntensity: 0.35,
  });
  const noseMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
  const collarMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  const flashMats = [furOrange, furStripe, furCream];

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.36, 0);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.72), furOrange);
  const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.1), furStripe);
  stripe1.position.set(0, 0.06, 0.14);
  const stripe2 = stripe1.clone();
  stripe2.position.z = -0.14;
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.64), furCream);
  belly.position.y = -0.11;
  torsoGroup.add(body, stripe1, stripe2, belly);

  // Red tamed collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.28, 0.09), collarMat);
  collar.position.set(0, 0.02, 0.32);
  collar.visible = false;
  torsoGroup.add(collar);

  // Head + pointy ears + green eyes
  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.42);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.28), furOrange);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.1), furCream);
  muzzle.position.set(0, -0.05, 0.16);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), noseMat);
  nose.position.set(0, -0.02, 0.21);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.04), greenEye);
  eyeL.position.set(-0.08, 0.03, 0.14);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), furStripe);
  earL.position.set(-0.1, 0.16, 0.02);
  const earR = earL.clone();
  earR.position.x = 0.1;
  head.add(skull, muzzle, nose, eyeL, eyeR, earL, earR);
  torsoGroup.add(head);

  // Long articulated swishing tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, -0.35);
  const tailSeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.48), furStripe);
  tailSeg.position.set(0, 0, -0.22);
  tailPivot.add(tailSeg);
  torsoGroup.add(tailPivot);

  root.add(torsoGroup);

  const makeLeg = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.26, z);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), furOrange);
    leg.position.y = -0.13;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.12), furCream);
    paw.position.set(0, -0.23, 0.02);
    p.add(leg, paw);
    return p;
  };
  const legs = [
    makeLeg(-0.09, 0.24),
    makeLeg(0.09, 0.24),
    makeLeg(-0.09, -0.24),
    makeLeg(0.09, -0.24),
  ];
  legs.forEach((l) => root.add(l));

  const senses = createSensesRing(0xfb923c, 0.56, 0.9);
  root.add(senses);

  return {
    root,
    setTamed(on: boolean) {
      collar.visible = on;
    },
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      flashMats.forEach((m) => m.emissive.setHex(on ? 0xaa1111 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, sitting = false }) {
      if (sitting) {
        torsoGroup.rotation.x = -0.58;
        torsoGroup.position.y = 0.42;
        legs[0].rotation.x = -0.15;
        legs[1].rotation.x = -0.15;
        legs[2].rotation.x = -1.25;
        legs[3].rotation.x = -1.25;
        tailPivot.rotation.x = 0.25;
        tailPivot.rotation.y = Math.sin(elapsed * 3.0) * 0.45;
      } else {
        torsoGroup.rotation.x = 0;
        torsoGroup.position.y = 0.36;
        const s = Math.sin(elapsed * 9.5) * 0.6 * walking;
        legs[0].rotation.x = s;
        legs[1].rotation.x = -s;
        legs[2].rotation.x = -s;
        legs[3].rotation.x = s;
        tailPivot.rotation.x = 0.65 + Math.sin(elapsed * 4.5) * 0.16;
        tailPivot.rotation.y = Math.sin(elapsed * 3.2) * 0.3;
      }
      head.rotation.y = Math.sin(elapsed * 1.8) * 0.22;
    },
  };
}

// =========================================================================
// 5. WOLF RIG (Pale-grey Pack Hunter — Tamed Collar, Angry Eyes, Health Tail!)
// =========================================================================
export interface WolfRig {
  root: THREE.Group;
  setTamed: (on: boolean) => void;
  setAngry: (on: boolean) => void;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: {
    elapsed: number;
    walking?: number;
    sitting?: boolean;
    healthRatio?: number;
  }) => void;
}

export function createWolfRig(scale = 1): WolfRig {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const furLight = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xd8dee6, 'fur', 641) });
  const furDark = new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0x9aa4b2, 'fur', 642) });
  const noseMat = new THREE.MeshLambertMaterial({ color: 0x1e2229 });
  const eyeMat = new THREE.MeshLambertMaterial({ color: 0x161b24 });
  const collarMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  const flashMats = [furLight, furDark];

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.5, 0);

  // Fluffy mane + hind body
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.38), furLight);
  mane.position.set(0, 0.04, 0.22);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.56), furDark);
  body.position.set(0, 0, -0.18);
  torsoGroup.add(mane, body);

  // Toggleable red tamed collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.1), collarMat);
  collar.position.set(0, 0.04, 0.39);
  collar.visible = false;
  torsoGroup.add(collar);

  // Head + Snout + Pointy Ears + Toggleable Angry Eyes
  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.48);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.34), furLight);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), furLight);
  snout.position.set(0, -0.06, 0.25);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.05), noseMat);
  nose.position.set(0, -0.02, 0.36);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.04, 0.17);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.1;
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.07), furDark);
  earL.position.set(-0.13, 0.24, 0.02);
  const earR = earL.clone();
  earR.position.x = 0.13;
  head.add(skull, snout, nose, eyeL, eyeR, earL, earR);
  torsoGroup.add(head);

  // Tail (pitch angle indicates health!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.06, -0.46);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.46), furLight);
  tailMesh.position.set(0, 0, -0.2);
  tailPivot.add(tailMesh);
  torsoGroup.add(tailPivot);

  root.add(torsoGroup);

  const makeLeg = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.36, z);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.13), furLight);
    m.position.y = -0.18;
    p.add(m);
    return p;
  };
  const legs = [
    makeLeg(-0.13, 0.26),
    makeLeg(0.13, 0.26),
    makeLeg(-0.13, -0.28),
    makeLeg(0.13, -0.28),
  ];
  legs.forEach((l) => root.add(l));

  const senses = createSensesRing(0xcbd5e1, 0.68, 1.05);
  root.add(senses);

  return {
    root,
    setTamed(on: boolean) {
      collar.visible = on;
    },
    setAngry(on: boolean) {
      eyeMat.color.setHex(on ? 0xff2222 : 0x161b24);
      eyeMat.emissive.setHex(on ? 0xaa0000 : 0x000000);
    },
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      flashMats.forEach((m) => m.emissive.setHex(on ? 0xaa1111 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, sitting = false, healthRatio = 1 }) {
      const clampedHp = THREE.MathUtils.clamp(healthRatio, 0, 1);
      // High tail = full HP, drooping tail = low HP!
      tailPivot.rotation.x = -0.55 + clampedHp * 1.15;
      tailPivot.rotation.y = Math.sin(elapsed * 7.5) * 0.32;

      if (sitting) {
        torsoGroup.rotation.x = -0.52;
        torsoGroup.position.y = 0.54;
        legs[0].rotation.x = -0.1;
        legs[1].rotation.x = -0.1;
        legs[2].rotation.x = -1.2;
        legs[3].rotation.x = -1.2;
      } else {
        torsoGroup.rotation.x = 0;
        torsoGroup.position.y = 0.5;
        const s = Math.sin(elapsed * 9.0) * 0.62 * walking;
        legs[0].rotation.x = s;
        legs[1].rotation.x = -s;
        legs[2].rotation.x = -s;
        legs[3].rotation.x = s;
      }
      head.rotation.z = Math.sin(elapsed * 1.6) * 0.14;
    },
  };
}
