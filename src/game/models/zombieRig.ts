import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';
import { createIronHelmetMesh } from '../engine/arenaEffects';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export type ZombieVariant = 'normal' | 'baby' | 'helmet' | 'drowned' | 'husk' | 'zombie-villager';

export interface ZombieRig {
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  helmetMesh: THREE.Group | null;
  jaw: THREE.Group;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  body: THREE.Mesh;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  fireGroup: THREE.Group;
  sensesGroup: THREE.Group;
  setHurtFlash: (hurt: boolean) => void;
  setBurning: (burning: boolean) => void;
  setSensesVisible: (visible: boolean) => void;
  updateFire: (elapsed: number) => void;
  updatePose: (opts: { elapsed: number; walking?: number; attacking?: number }) => void;
  updateExpression: (opts: {
    elapsed: number;
    lookX?: number;
    lookY?: number;
    angry?: number;     // 0..1 furrows eyebrows + boosts neon eye bloom
    jawOpen?: number;   // 0..1 opens hinged lower jaw (jumpscare!)
    blinkForce?: boolean;
  }) => void;
}

/**
 * Fresh-Animations-inspired Multi-Jointed Minecraft Dungeons Zombie Rig:
 * - Spine breathing pivot with squash & stretch
 * - Articulated Upper Arm -> Elbow -> Forearm + gripping hand
 * - Articulated Thigh -> Knee -> Shin
 * - Expressive 3D face: blinking eyelids, movable eyebrows, glowing cursor-tracking
 *   neon-lime pupils with bloom glow, and a hinged lower jaw for jumpscares!
 */
export function createZombieRig(scale = 1, variant: ZombieVariant = 'normal'): ZombieRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  const finalScale = variant === 'baby' ? scale * 0.56 : scale;
  root.scale.setScalar(finalScale);

  const materials: THREE.MeshLambertMaterial[] = [];

  // Variant color tinting for authentic Drowned (aqua), Husk (desert tan), Zombie Villager (mossy brown)
  const skinTint =
    variant === 'drowned'
      ? 0x62d9d0
      : variant === 'husk'
        ? 0xd9bf86
        : variant === 'zombie-villager'
          ? 0x8db87c
          : 0xffffff;
  const outfitTint =
    variant === 'drowned'
      ? 0x3b8c88
      : variant === 'husk'
        ? 0xb89b6a
        : variant === 'zombie-villager'
          ? 0x8f6b47
          : 0xffffff;

  const makeMat = (map: THREE.CanvasTexture, tint = 0xffffff) => {
    const m = new THREE.MeshLambertMaterial({ map, color: tint });
    materials.push(m);
    return m;
  };

  // Spine pivot at pelvis (y = 0.74) so torso & head breathe/sway fluidly
  const spine = new THREE.Group();
  spine.position.set(0, 0.74, 0);
  root.add(spine);

  // Body (0.50 x 0.72 x 0.28) relative to spine
  const shirtMat = makeMat(variant === 'zombie-villager' ? tex.villagerRobe : tex.zombieShirt, outfitTint);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), shirtMat);
  body.position.set(0, 0.36, 0);
  spine.add(body);

  // Head pivoted at neck (y = 0.72 above spine = 1.46 world)
  // Baby Zombies have the iconic oversized head; Zombie Villagers have tall brow + villager nose!
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  if (variant === 'baby') {
    head.scale.setScalar(1.38);
  } else if (variant === 'husk') {
    root.scale.setScalar(scale * 1.05);
  }
  spine.add(head);

  let helmetMesh: THREE.Group | null = null;
  if (variant === 'helmet') {
    helmetMesh = createIronHelmetMesh(1.04);
    helmetMesh.position.set(0, 0.34, 0);
    head.add(helmetMesh);
  }

  const headSideMat = makeMat(tex.zombieHeadSide, skinTint);
  const headTopMat = makeMat(tex.zombieHeadTop, skinTint);
  const headFaceMat = makeMat(tex.zombieFaceBase, skinTint);
  const headMats = [
    headSideMat,
    headSideMat,
    headTopMat,
    headSideMat,
    headFaceMat,
    headSideMat,
  ];
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, variant === 'zombie-villager' ? 0.6 : 0.52, 0.52),
    headMats
  );
  headMesh.position.y = variant === 'zombie-villager' ? 0.3 : 0.26;
  headMesh.castShadow = true;
  head.add(headMesh);

  if (variant === 'zombie-villager') {
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.14), headSideMat);
    nose.position.set(0, 0.2, 0.31);
    head.add(nose);
  }

  // Glowing Pupils (aqua for Drowned, amber for Husk, red-orange for Zombie Villager, neon-lime for Zombie!)
  const pupilColor =
    variant === 'drowned'
      ? 0x42fff2
      : variant === 'husk'
        ? 0xffcf5c
        : variant === 'zombie-villager'
          ? 0xff6b4a
          : 0xa6ff52;
  const pupilMat = new THREE.MeshBasicMaterial({ color: pupilColor });
  const pupilGeo = new THREE.BoxGeometry(0.065, 0.055, 0.02);
  const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
  leftPupil.position.set(-0.125, 0.27, 0.262);
  const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
  rightPupil.position.set(0.125, 0.27, 0.262);

  // Soft additive eye bloom halos
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const hctx = haloCanvas.getContext('2d')!;
  const hgrad = hctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  hgrad.addColorStop(0, 'rgba(170, 255, 90, 0.95)');
  hgrad.addColorStop(0.4, 'rgba(110, 255, 60, 0.38)');
  hgrad.addColorStop(1, 'rgba(90, 255, 40, 0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const leftHalo = new THREE.Sprite(haloMat);
  leftHalo.scale.set(0.24, 0.24, 1);
  leftPupil.add(leftHalo);
  const rightHalo = new THREE.Sprite(haloMat);
  rightHalo.scale.set(0.24, 0.24, 1);
  rightPupil.add(rightHalo);
  head.add(leftPupil, rightPupil);

  // 3D Blinking Eyelids (fast Lambert)
  const lidMat = new THREE.MeshLambertMaterial({ color: 0x356131 });
  const lidGeo = new THREE.BoxGeometry(0.135, 0.105, 0.025);
  const leftEyelid = new THREE.Mesh(lidGeo, lidMat);
  leftEyelid.position.set(-0.128, 0.32, 0.266);
  leftEyelid.scale.y = 0.01;
  const rightEyelid = new THREE.Mesh(lidGeo, lidMat);
  rightEyelid.position.set(0.128, 0.32, 0.266);
  rightEyelid.scale.y = 0.01;
  head.add(leftEyelid, rightEyelid);

  // 3D Expressive Eyebrows
  const browMat = new THREE.MeshLambertMaterial({ color: 0x1c381c });
  const browGeo = new THREE.BoxGeometry(0.15, 0.045, 0.04);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-0.13, 0.355, 0.272);
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.13, 0.355, 0.272);
  head.add(leftBrow, rightBrow);

  // 3D Hinged Lower Jaw
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.08, 0.16);
  const jawSkinMat = new THREE.MeshLambertMaterial({ color: 0x3a6b36 });
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.14), jawSkinMat);
  jawMesh.position.set(0, -0.02, 0.05);
  jaw.add(jawMesh);
  const toothMat = new THREE.MeshLambertMaterial({ color: 0xdfedd0 });
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.03), toothMat);
  t1.position.set(-0.07, 0.04, 0.1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.03), toothMat);
  t2.position.set(0.07, 0.04, 0.1);
  jaw.add(t1, t2);
  head.add(jaw);

  // Multi-Jointed Arms (Shoulder -> Upper Arm -> Elbow -> Forearm)
  const upperArmMat = makeMat(tex.zombieArm, outfitTint);
  const forearmMat = makeMat(tex.zombieForearm, skinTint);

  const makeJointedArm = (xPos: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xPos, 0.65, 0);

    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), upperArmMat);
    upperMesh.position.y = -0.15;
    upperMesh.castShadow = true;
    shoulder.add(upperMesh);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.32, 0);
    const foreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.2), forearmMat);
    foreMesh.position.y = -0.18;
    foreMesh.castShadow = true;
    elbow.add(foreMesh);

    // Subtle elbow bend (organic zombie reach!)
    elbow.rotation.x = -0.26;
    shoulder.add(elbow);
    shoulder.rotation.x = -Math.PI * 0.4;
    return { shoulder, elbow };
  };

  const leftArmRig = makeJointedArm(-0.37);
  const rightArmRig = makeJointedArm(0.37);
  spine.add(leftArmRig.shoulder, rightArmRig.shoulder);

  // Drowned signature 3D Aqua Trident in right hand!
  if (variant === 'drowned') {
    const trident = new THREE.Group();
    const shaftMat = new THREE.MeshLambertMaterial({ color: 0x3ad1c9 });
    const prongMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.45), shaftMat);
    shaft.position.z = 0.25;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.07), shaftMat);
    cross.position.z = 0.96;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.28), prongMat);
    p1.position.set(-0.14, 0, 1.12);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.34), prongMat);
    p2.position.set(0, 0, 1.16);
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.28), prongMat);
    p3.position.set(0.14, 0, 1.12);
    trident.add(shaft, cross, p1, p2, p3);
    trident.position.set(0, -0.34, 0.1);
    trident.rotation.x = Math.PI * 0.48;
    rightArmRig.elbow.add(trident);
  }

  // Multi-Jointed Legs (Hip -> Thigh -> Knee -> Shin)
  const pantsMat = makeMat(tex.zombiePants, outfitTint);
  const makeJointedLeg = (xPos: number) => {
    const hip = new THREE.Group();
    hip.position.set(xPos, 0.74, 0);

    const thighMesh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.38, 0.24), pantsMat);
    thighMesh.position.y = -0.19;
    thighMesh.castShadow = true;
    hip.add(thighMesh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.37, 0);
    const shinMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.23), pantsMat);
    shinMesh.position.y = -0.19;
    shinMesh.castShadow = true;
    knee.add(shinMesh);

    hip.add(knee);
    return { hip, knee };
  };

  const leftLegRig = makeJointedLeg(-0.13);
  const rightLegRig = makeJointedLeg(0.13);
  root.add(leftLegRig.hip, rightLegRig.hip);

  // Voxel Fire flames overlay (hidden unless burning in sunlight)
  const fireGroup = new THREE.Group();
  fireGroup.visible = false;
  const flameColors = [0xff5e1a, 0xffa31a, 0xffe047];
  for (let i = 0; i < 10; i++) {
    const fMat = new THREE.MeshBasicMaterial({
      color: flameColors[i % flameColors.length],
      transparent: true,
      opacity: 0.9,
    });
    const fMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.15), fMat);
    const angle = (i / 10) * Math.PI * 2;
    fMesh.position.set(Math.cos(angle) * 0.32, 0.5 + (i % 3) * 0.45, Math.sin(angle) * 0.32);
    fireGroup.add(fMesh);
  }
  root.add(fireGroup);

  // Mob Senses overlay (40-block scaled aggro ring + vision cone)
  const sensesGroup = new THREE.Group();
  sensesGroup.visible = false;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 4.85, 32),
    new THREE.MeshBasicMaterial({
      color: 0x9bff54,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    })
  );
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

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 4.2, 4, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xb4ff69,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    })
  );
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, 1.55, 2.3);
  sensesGroup.add(cone);

  root.add(sensesGroup);

  const motion = createMobMotionState();

  return {
    root,
    spine,
    head,
    helmetMesh,
    jaw,
    leftPupil,
    rightPupil,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    body,
    leftArm: leftArmRig.shoulder,
    leftForearm: leftArmRig.elbow,
    rightArm: rightArmRig.shoulder,
    rightForearm: rightArmRig.elbow,
    leftLeg: leftLegRig.hip,
    leftShin: leftLegRig.knee,
    rightLeg: rightLegRig.hip,
    rightShin: rightLegRig.knee,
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
    updatePose({ elapsed, walking = 0, attacking = 0 }) {
      const strideSpeed = variant === 'baby' ? 11.5 : 6.8;
      const m = stepMobMotion(motion, elapsed, walking, attacking, strideSpeed);
      leftLegRig.hip.rotation.x = m.stride * 0.58;
      rightLegRig.hip.rotation.x = -m.stride * 0.58;
      leftLegRig.knee.rotation.x = Math.max(0, -m.stride) * 0.48;
      rightLegRig.knee.rotation.x = Math.max(0, m.stride) * 0.48;

      const reach = -Math.PI * 0.44 - m.action * 0.35;
      leftArmRig.shoulder.rotation.x = reach + m.stride * 0.14 + m.breath;
      rightArmRig.shoulder.rotation.x = reach - m.stride * 0.14 - m.breath;
      leftArmRig.elbow.rotation.x = -0.32 - m.action * 0.18;
      rightArmRig.elbow.rotation.x = -0.32 - m.action * 0.18;

      spine.position.y = 0.74 + m.bob * 0.75 + m.breath;
      spine.rotation.z = m.stride * 0.045;
      spine.rotation.x = 0.06 * m.walk + 0.12 * m.action;
    },
    updateExpression({ elapsed, lookX = 0, lookY = 0, angry = 0, jawOpen = 0, blinkForce = false }) {
      // Natural periodic blink (~150ms every 3.4s)
      const blinkCycle = elapsed % 3.4;
      const isBlinking = blinkForce || (blinkCycle > 3.22 && blinkCycle < 3.36 && angry < 0.7);
      const targetLid = isBlinking ? 1.0 : 0.01;
      leftEyelid.scale.y += (targetLid - leftEyelid.scale.y) * 0.35;
      rightEyelid.scale.y += (targetLid - rightEyelid.scale.y) * 0.35;
      leftEyelid.position.y = 0.32 - leftEyelid.scale.y * 0.05;
      rightEyelid.position.y = 0.32 - rightEyelid.scale.y * 0.05;

      // Pupils track cursor smoothly inside socket bounds
      const px = THREE.MathUtils.clamp(lookX * 0.032, -0.032, 0.032);
      const py = THREE.MathUtils.clamp(-lookY * 0.02, -0.02, 0.02);
      leftPupil.position.x = -0.125 + px;
      rightPupil.position.x = 0.125 + px;
      leftPupil.position.y = 0.27 + py;
      rightPupil.position.y = 0.27 + py;

      // Angry brow furrow + curious idle raise
      const idleBrow = Math.sin(elapsed * 1.8) * 0.01;
      leftBrow.rotation.z = THREE.MathUtils.lerp(0.08, -0.34, angry);
      rightBrow.rotation.z = THREE.MathUtils.lerp(-0.08, 0.34, angry);
      leftBrow.position.y = THREE.MathUtils.lerp(0.355 + idleBrow, 0.335, angry);
      rightBrow.position.y = THREE.MathUtils.lerp(0.355 - idleBrow * 0.6, 0.335, angry);

      // Eye bloom halo intensifies when angry/jumpscaring (zero dynamic PointLight cost!)
      const haloScale = THREE.MathUtils.lerp(0.22, 0.42, angry);
      leftHalo.scale.set(haloScale, haloScale, 1);
      rightHalo.scale.set(haloScale, haloScale, 1);

      // Hinged jaw drops open with slight quiver during jumpscare!
      const jawQuiver = jawOpen > 0.2 ? Math.sin(elapsed * 45) * 0.08 : 0;
      jaw.rotation.x = jawOpen * 0.68 + jawQuiver;
      jaw.position.y = 0.08 - jawOpen * 0.04;

      // Subtle fluid breathing squash & stretch on spine
      const breathe = Math.sin(elapsed * 2.8);
      spine.scale.y = 1 + breathe * 0.022;
      spine.scale.x = 1 - breathe * 0.014;
      spine.scale.z = 1 - breathe * 0.014;
    },
  };
}
