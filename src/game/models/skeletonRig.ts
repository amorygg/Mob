import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export type SkeletonVariant = 'normal' | 'stray' | 'wither' | 'bogged';

export interface SkeletonRig {
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  bowGroup: THREE.Group;
  fireGroup: THREE.Group;
  sensesGroup: THREE.Group;
  setHurtFlash: (hurt: boolean) => void;
  setBurning: (burning: boolean) => void;
  setSensesVisible: (visible: boolean) => void;
  updateFire: (elapsed: number) => void;
  updatePose: (opts: { elapsed: number; aiming?: number; walking?: number }) => void;
}

/**
 * Multi-jointed Slender 3D Skeleton Rig (fast MeshLambertMaterial + additive eye glow):
 * - Thin bony limbs (0.11 width), sculpted ribcage torso, hinged skull jaw
 * - Sculpted 3D Voxel Bow + Arrow in right hand that raises smoothly when aiming!
 * - 16-block scaled Archer Senses overlay
 */
export function createSkeletonRig(scale = 1, variant: SkeletonVariant = 'normal'): SkeletonRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  // Wither Skeletons tower at 2.4 blocks tall!
  const finalScale = variant === 'wither' ? scale * 1.22 : scale;
  root.scale.setScalar(finalScale);

  const boneTint =
    variant === 'wither'
      ? 0x31333b
      : variant === 'stray'
        ? 0x9ec5db
        : variant === 'bogged'
          ? 0x9db88a
          : 0xffffff;

  const materials: THREE.MeshLambertMaterial[] = [];
  const makeMat = (map: THREE.CanvasTexture, tint = boneTint) => {
    const m = new THREE.MeshLambertMaterial({ map, color: tint });
    materials.push(m);
    return m;
  };

  const boneMat = makeMat(tex.skeletonBone);
  const ribMat = makeMat(tex.skeletonRibs);
  const skullSideMat = makeMat(tex.skeletonSkullSide);
  const skullFaceMat = makeMat(tex.skeletonFace);

  const spine = new THREE.Group();
  spine.position.set(0, 0.78, 0);
  root.add(spine);

  // Ribcage torso (slender depth) + Stray's tattered icy cloak!
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.22), ribMat);
  torso.position.set(0, 0.36, 0);
  spine.add(torso);

  if (variant === 'stray') {
    const cloakMat = new THREE.MeshLambertMaterial({ color: 0x3b586e, transparent: true, opacity: 0.92 });
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.76, 0.28), cloakMat);
    cloak.position.set(0, 0.36, 0);
    spine.add(cloak);
  }

  // Skull pivoted at neck (y = 0.73 above spine = 1.51 world)
  const head = new THREE.Group();
  head.position.set(0, 0.73, 0);
  spine.add(head);

  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.5, 0.5),
    [skullSideMat, skullSideMat, skullSideMat, skullSideMat, skullFaceMat, skullSideMat]
  );
  headMesh.position.y = 0.25;
  head.add(headMesh);

  // Stray icy hood rim
  if (variant === 'stray') {
    const hoodMat = new THREE.MeshLambertMaterial({ color: 0x4b6e87 });
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), hoodMat);
    hoodTop.position.y = 0.48;
    const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.1), hoodMat);
    hoodBack.position.set(0, 0.26, -0.24);
    head.add(hoodTop, hoodBack);
  }

  // Bogged sprouting red & brown 3D mushrooms right on top of its mossy skull!
  if (variant === 'bogged') {
    const stemMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb8 });
    const redCapMat = new THREE.MeshLambertMaterial({ color: 0xc92a2a });
    const brownCapMat = new THREE.MeshLambertMaterial({ color: 0x7d5636 });
    const m1Stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), stemMat);
    m1Stem.position.set(-0.12, 0.56, 0.06);
    const m1Cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.22), redCapMat);
    m1Cap.position.set(-0.12, 0.66, 0.06);
    const m2Stem = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.07), stemMat);
    m2Stem.position.set(0.14, 0.55, -0.08);
    const m2Cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.18), brownCapMat);
    m2Cap.position.set(0.14, 0.62, -0.08);
    head.add(m1Stem, m1Cap, m2Stem, m2Cap);
  }

  // Variant glowing eyes
  const eyeCol =
    variant === 'wither'
      ? 0xcbd5e1
      : variant === 'stray'
        ? 0x7dd3fc
        : variant === 'bogged'
          ? 0xa3e635
          : 0xa6f4ff;
  const pupilMat = new THREE.MeshBasicMaterial({ color: eyeCol });
  const pupilGeo = new THREE.BoxGeometry(0.055, 0.055, 0.02);
  const lp = new THREE.Mesh(pupilGeo, pupilMat);
  lp.position.set(-0.125, 0.26, 0.255);
  const rp = new THREE.Mesh(pupilGeo, pupilMat);
  rp.position.set(0.125, 0.26, 0.255);
  head.add(lp, rp);

  // Hinged bony jaw
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.07, 0.14);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.14), boneMat);
  jawMesh.position.set(0, -0.02, 0.05);
  jaw.add(jawMesh);
  head.add(jaw);

  // Slender bony arms (Shoulder -> Upper Bone -> Elbow -> Forearm Bone)
  const makeBonyArm = (xPos: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xPos, 0.66, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.11), boneMat);
    upper.position.y = -0.16;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.1), boneMat);
    fore.position.y = -0.17;
    elbow.add(fore);
    shoulder.add(elbow);
    return { shoulder, elbow };
  };

  const leftArmRig = makeBonyArm(-0.31);
  const rightArmRig = makeBonyArm(0.31);
  spine.add(leftArmRig.shoulder, rightArmRig.shoulder);

  // Weapon in right forearm: Stone Sword for Wither Skeleton, Sculpted Bow for Skeleton / Stray / Bogged!
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.32, 0.12);
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
  if (variant === 'wither') {
    const stoneBladeMat = new THREE.MeshLambertMaterial({ color: 0x6f7580 });
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), stoneBladeMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.78), stoneBladeMat);
    blade.position.z = 0.42;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.2), woodMat);
    grip.position.z = -0.12;
    bowGroup.add(guard, blade, grip);
  } else {
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xd9e2ec });
    const bowTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.06), woodMat);
    bowTop.position.set(0, 0.18, 0.08);
    bowTop.rotation.x = 0.28;
    const bowBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.06), woodMat);
    bowBot.position.set(0, -0.18, 0.08);
    bowBot.rotation.x = -0.28;
    const bowString = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.68, 0.02), stringMat);
    bowString.position.set(0, 0, -0.02);
    const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.58), woodMat);
    arrowShaft.position.set(0, 0, 0.18);
    const tipColor = variant === 'stray' ? 0x38bdf8 : variant === 'bogged' ? 0x84cc16 : 0xe6f4ff;
    const arrowTip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: tipColor }));
    arrowTip.position.set(0, 0, 0.48);
    bowGroup.add(bowTop, bowBot, bowString, arrowShaft, arrowTip);
  }
  rightArmRig.elbow.add(bowGroup);

  // Slender bony legs (Hip -> Thigh -> Knee -> Shin)
  const makeBonyLeg = (xPos: number) => {
    const hip = new THREE.Group();
    hip.position.set(xPos, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.4, 0.11), boneMat);
    thigh.position.y = -0.2;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -0.39, 0);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), boneMat);
    shin.position.y = -0.2;
    knee.add(shin);
    hip.add(knee);
    return { hip, knee };
  };

  const leftLegRig = makeBonyLeg(-0.13);
  const rightLegRig = makeBonyLeg(0.13);
  root.add(leftLegRig.hip, rightLegRig.hip);

  // Fire overlay when burning in sunlight
  const fireGroup = new THREE.Group();
  fireGroup.visible = false;
  const flameColors = [0xff5e1a, 0xffa31a, 0xffe047];
  for (let i = 0; i < 8; i++) {
    const fMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.34, 0.15),
      new THREE.MeshBasicMaterial({ color: flameColors[i % 3], transparent: true, opacity: 0.9 })
    );
    const a = (i / 8) * Math.PI * 2;
    fMesh.position.set(Math.cos(a) * 0.28, 0.5 + (i % 3) * 0.45, Math.sin(a) * 0.28);
    fireGroup.add(fMesh);
  }
  root.add(fireGroup);

  // 16-Block Archer Senses Overlay
  const sensesGroup = new THREE.Group();
  sensesGroup.visible = false;
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 3.7, 32),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.06;
  const fleeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.65, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  fleeRing.rotation.x = -Math.PI / 2;
  fleeRing.position.y = 0.07;
  sensesGroup.add(outer, fleeRing);
  root.add(sensesGroup);

  const motion = createMobMotionState();

  return {
    root,
    spine,
    head,
    jaw,
    leftArm: leftArmRig.shoulder,
    leftForearm: leftArmRig.elbow,
    rightArm: rightArmRig.shoulder,
    rightForearm: rightArmRig.elbow,
    leftLeg: leftLegRig.hip,
    leftShin: leftLegRig.knee,
    rightLeg: rightLegRig.hip,
    rightShin: rightLegRig.knee,
    bowGroup,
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
    updatePose({ elapsed, aiming = 0.7, walking = 0 }) {
      const m = stepMobMotion(motion, elapsed, walking, aiming, 6.8);
      leftLegRig.hip.rotation.x = m.stride * 0.56;
      rightLegRig.hip.rotation.x = -m.stride * 0.56;
      leftLegRig.knee.rotation.x = Math.max(0, -m.stride) * 0.48;
      rightLegRig.knee.rotation.x = Math.max(0, m.stride) * 0.48;

      // Smoothly eased archer stance with organic shoulder breathing
      rightArmRig.shoulder.rotation.x = THREE.MathUtils.lerp(-0.18, -Math.PI * 0.48, m.action) + m.breath;
      rightArmRig.elbow.rotation.x = -0.15;
      leftArmRig.shoulder.rotation.x = THREE.MathUtils.lerp(-0.18, -Math.PI * 0.46, m.action) - m.breath;
      leftArmRig.shoulder.rotation.y = THREE.MathUtils.lerp(0, 0.42, m.action);
      leftArmRig.elbow.rotation.x = THREE.MathUtils.lerp(-0.15, -0.55, m.action);

      // Smooth torso bob, subtle stride lean & gentle head scan
      spine.position.y = 0.78 + m.bob + m.breath;
      spine.rotation.z = m.stride * 0.04;
      head.rotation.y = Math.sin(elapsed * 1.15) * 0.12 * (1 - m.action * 0.65);
      jaw.rotation.x = 0.06 + Math.abs(Math.sin(elapsed * 3.8)) * 0.1 * m.action;
    },
  };
}
