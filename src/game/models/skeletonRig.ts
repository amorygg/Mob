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

  // Variant eyes: real Minecraft Skeleton has hollow dark sockets (no cyan dots!),
  // while Stray has icy glowing pale eyes and Bogged has mossy green eyes!
  if (variant === 'stray' || variant === 'bogged') {
    const eyeCol = variant === 'stray' ? 0xdbeafe : 0xa3e635;
    const pupilMat = new THREE.MeshBasicMaterial({ color: eyeCol });
    const pupilGeo = new THREE.BoxGeometry(0.08, 0.05, 0.02);
    const lp = new THREE.Mesh(pupilGeo, pupilMat);
    lp.position.set(-0.125, 0.255, 0.254);
    const rp = new THREE.Mesh(pupilGeo, pupilMat);
    rp.position.set(0.125, 0.255, 0.254);
    head.add(lp, rp);
  }

  // Subtle internal jaw group (kept clean inside skull silhouette for real Minecraft 8x8x8 head!)
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.05, 0.08);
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

  // Weapon held properly in right hand!
  // Because shoulder rotates -90° around X when aiming forward, rotating bowGroup +90° around X
  // aligns local +Y straight UP (vertical Bow!) and local +Z straight FORWARD (Arrow aiming at target!).
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.34, 0.04);
  bowGroup.rotation.x = Math.PI * 0.5;
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7a5230 });
  const woodDarkMat = new THREE.MeshLambertMaterial({ color: 0x4d321c });

  if (variant === 'wither') {
    // Classic Minecraft Stone Sword held forward & angled upright!
    const stoneBladeMat = new THREE.MeshLambertMaterial({ color: 0x7c828d });
    const stoneEdgeMat = new THREE.MeshLambertMaterial({ color: 0x565b63 });
    const swordHolder = new THREE.Group();
    swordHolder.rotation.x = 0.45;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.055), woodMat);
    grip.position.y = -0.04;
    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), stoneEdgeMat);
    pommel.position.y = -0.15;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.26), stoneEdgeMat);
    guard.position.y = 0.08;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.11), stoneBladeMat);
    blade.position.y = 0.46;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.07), stoneBladeMat);
    tip.position.y = 0.85;
    swordHolder.add(grip, pommel, guard, blade, tip);
    bowGroup.add(swordHolder);
  } else {
    // Authentic Curved Blocky Minecraft Bow (vertical!) + Nocked Arrow pointing straight forward (+Z)!
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.07), woodDarkMat);
    grip.position.set(0, 0, 0.12);

    const bowTopMid = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.06), woodMat);
    bowTopMid.position.set(0, 0.19, 0.09);
    bowTopMid.rotation.x = -0.32;

    const bowTopTip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.055), woodDarkMat);
    bowTopTip.position.set(0, 0.35, -0.01);
    bowTopTip.rotation.x = -0.68;

    const bowBotMid = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.06), woodMat);
    bowBotMid.position.set(0, -0.19, 0.09);
    bowBotMid.rotation.x = 0.32;

    const bowBotTip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.055), woodDarkMat);
    bowBotTip.position.set(0, -0.35, -0.01);
    bowBotTip.rotation.x = 0.68;

    // Drawn taut bowstring (pulled slightly back into a V!)
    const strTop = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.44, 0.018), stringMat);
    strTop.position.set(0, 0.21, -0.12);
    strTop.rotation.x = 0.18;
    const strBot = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.44, 0.018), stringMat);
    strBot.position.set(0, -0.21, -0.12);
    strBot.rotation.x = -0.18;

    // Nocked Arrow pointing straight forward along +Z!
    const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.64), woodMat);
    arrowShaft.position.set(0, 0, 0.16);
    const tipColor = variant === 'stray' ? 0x38bdf8 : variant === 'bogged' ? 0x84cc16 : 0xe2e8f0;
    const arrowTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.065, 0.09),
      new THREE.MeshBasicMaterial({ color: tipColor })
    );
    arrowTip.position.set(0, 0, 0.49);
    const fletch = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.075, 0.08),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    fletch.position.set(0, 0, -0.14);

    bowGroup.add(
      grip,
      bowTopMid,
      bowTopTip,
      bowBotMid,
      bowBotTip,
      strTop,
      strBot,
      arrowShaft,
      arrowTip,
      fletch
    );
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

      // Smoothly eased archer stance (or Wither Skeleton sword stance!)
      if (variant === 'wither') {
        rightArmRig.shoulder.rotation.x = THREE.MathUtils.lerp(-0.25, -Math.PI * 0.42, m.action) + m.breath;
        rightArmRig.elbow.rotation.x = -0.12;
        leftArmRig.shoulder.rotation.x = m.stride * 0.42;
        leftArmRig.shoulder.rotation.y = 0;
        leftArmRig.elbow.rotation.x = -0.1;
      } else {
        // Real Minecraft Skeleton Bow Aim: right arm extends straight forward holding vertical bow,
        // left arm pulls bowstring straight back!
        rightArmRig.shoulder.rotation.x = THREE.MathUtils.lerp(-0.28, -Math.PI * 0.5, m.action) + m.breath;
        rightArmRig.shoulder.rotation.y = THREE.MathUtils.lerp(0, -0.08, m.action);
        rightArmRig.elbow.rotation.x = -0.04;
        leftArmRig.shoulder.rotation.x = THREE.MathUtils.lerp(-0.22, -Math.PI * 0.47, m.action) - m.breath;
        leftArmRig.shoulder.rotation.y = THREE.MathUtils.lerp(0, 0.52, m.action);
        leftArmRig.elbow.rotation.x = THREE.MathUtils.lerp(-0.1, -0.22, m.action);
      }

      // Smooth torso bob, subtle stride lean & gentle head scan
      spine.position.y = 0.78 + m.bob + m.breath;
      spine.rotation.z = m.stride * 0.04;
      head.rotation.y = Math.sin(elapsed * 1.15) * 0.12 * (1 - m.action * 0.65);
      jaw.rotation.x = 0.06 + Math.abs(Math.sin(elapsed * 3.8)) * 0.1 * m.action;
    },
  };
}
