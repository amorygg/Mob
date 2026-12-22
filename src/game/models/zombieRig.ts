import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';

export interface ZombieRig {
  root: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  eyeGlowLight: THREE.PointLight;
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
export function createZombieRig(scale = 1): ZombieRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const materials: THREE.MeshStandardMaterial[] = [];

  const makeMat = (map: THREE.CanvasTexture, roughness = 0.82) => {
    const m = new THREE.MeshStandardMaterial({
      map,
      roughness,
      metalness: 0.06,
    });
    materials.push(m);
    return m;
  };

  // Spine pivot at pelvis (y = 0.74) so torso & head breathe/sway fluidly
  const spine = new THREE.Group();
  spine.position.set(0, 0.74, 0);
  root.add(spine);

  // Body (0.50 x 0.72 x 0.28) relative to spine
  const shirtMat = makeMat(tex.zombieShirt, 0.88);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), shirtMat);
  body.position.set(0, 0.36, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  spine.add(body);

  // Head pivoted at neck (y = 0.72 above spine = 1.46 world)
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0);
  spine.add(head);

  const headSideMat = makeMat(tex.zombieHeadSide, 0.78);
  const headTopMat = makeMat(tex.zombieHeadTop, 0.85);
  const headFaceMat = makeMat(tex.zombieFaceBase, 0.78);
  const headMats = [
    headSideMat,
    headSideMat,
    headTopMat,
    headSideMat,
    headFaceMat,
    headSideMat,
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), headMats);
  headMesh.position.y = 0.26;
  headMesh.castShadow = true;
  head.add(headMesh);

  // Glowing Dungeons Neon-Lime Pupils (slide smoothly inside eye sockets!)
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xa6ff52 });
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

  // Subtle green point light emanating from the Zombie's eyes in dark shadows!
  const eyeGlowLight = new THREE.PointLight(0x88ff44, 0.7, 2.8);
  eyeGlowLight.position.set(0, 0.27, 0.42);
  head.add(eyeGlowLight);

  // 3D Blinking Eyelids (scale Y from 0 -> 1 to blink!)
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x356131, roughness: 0.85 });
  const lidGeo = new THREE.BoxGeometry(0.135, 0.105, 0.025);
  const leftEyelid = new THREE.Mesh(lidGeo, lidMat);
  leftEyelid.position.set(-0.128, 0.32, 0.266);
  leftEyelid.scale.y = 0.01;
  const rightEyelid = new THREE.Mesh(lidGeo, lidMat);
  rightEyelid.position.set(0.128, 0.32, 0.266);
  rightEyelid.scale.y = 0.01;
  head.add(leftEyelid, rightEyelid);

  // 3D Expressive Eyebrows
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1c381c, roughness: 0.9 });
  const browGeo = new THREE.BoxGeometry(0.15, 0.045, 0.04);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.position.set(-0.13, 0.355, 0.272);
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.position.set(0.13, 0.355, 0.272);
  head.add(leftBrow, rightBrow);

  // 3D Hinged Lower Jaw (snaps open screaming during jumpscare!)
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.08, 0.16);
  const jawSkinMat = new THREE.MeshStandardMaterial({ color: 0x3a6b36, roughness: 0.82 });
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.14), jawSkinMat);
  jawMesh.position.set(0, -0.02, 0.05);
  jaw.add(jawMesh);
  // Lower jagged teeth on jaw
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xdfedd0, roughness: 0.5 });
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.03), toothMat);
  t1.position.set(-0.07, 0.04, 0.1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.03), toothMat);
  t2.position.set(0.07, 0.04, 0.1);
  jaw.add(t1, t2);
  head.add(jaw);

  // Multi-Jointed Arms (Shoulder -> Upper Arm -> Elbow -> Forearm)
  const upperArmMat = makeMat(tex.zombieArm, 0.85);
  const forearmMat = makeMat(tex.zombieForearm, 0.8);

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

  // Multi-Jointed Legs (Hip -> Thigh -> Knee -> Shin)
  const pantsMat = makeMat(tex.zombiePants, 0.88);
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

  return {
    root,
    spine,
    head,
    jaw,
    leftPupil,
    rightPupil,
    leftEyelid,
    rightEyelid,
    leftBrow,
    rightBrow,
    eyeGlowLight,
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

      // Eye bloom intensifies when angry/jumpscaring!
      eyeGlowLight.intensity = THREE.MathUtils.lerp(0.65, 2.6, angry);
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
