import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';
import { getEndermanSkinTexture } from '../textures/mobFaceTextures';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export interface EndermanRig {
  root: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heldBlock: THREE.Mesh;
  sensesGroup: THREE.Group;
  setHurtFlash: (hurt: boolean) => void;
  setHeldBlockVisible: (visible: boolean) => void;
  setSensesVisible: (visible: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; angry?: number }) => void;
}

/**
 * Original 2.9-block-tall slender 3D Enderman Rig:
 * - Matte obsidian dark body with glowing magenta/violet eyes
 * - Unhinging screaming jaw when stared at!
 * - Optional held Grass Block in its long spindly arms
 */
export function createEndermanRig(scale = 1): EndermanRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinTex = getEndermanSkinTexture();
  const darkMat = new THREE.MeshLambertMaterial({ map: skinTex });
  const trimMat = new THREE.MeshLambertMaterial({ map: skinTex, color: 0xd8d0ea });
  const throatMat = new THREE.MeshBasicMaterial({ color: 0x3b0764 });
  const materials = [darkMat, trimMat];

  // Long slender legs (1.42 tall!)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.42, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.42, 0.14), darkMat);
    m.position.y = -0.71;
    pivot.add(m);
    return pivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  root.add(leftLeg, rightLeg);

  // Short narrow torso (y = 1.42 .. 2.20)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.24), trimMat);
  torso.position.y = 1.81;
  root.add(torso);

  // Head + Unhinging Screaming Jaw at y = 2.22 (top ~2.76m, overall ~2.9m)
  const head = new THREE.Group();
  head.position.set(0, 2.22, 0);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.5), darkMat);
  skull.position.y = 0.28;
  head.add(skull);

  // Glowing violet eyes with bright magenta centers
  const eyeOuterMat = new THREE.MeshBasicMaterial({ color: 0xf5d0fe });
  const eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0xc026d3 });
  const makeEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.24, 0.256);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.015), eyeOuterMat));
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.062, 0.022), eyeCoreMat);
    g.add(core);
    return g;
  };
  head.add(makeEye(-0.13), makeEye(0.13));

  // Glowing violet inner mouth cavity revealed when the jaw unhinges!
  const innerMouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.36), throatMat);
  innerMouth.position.set(0, 0.07, 0.04);
  innerMouth.visible = false;
  head.add(innerMouth);

  // Unhinging lower jaw (drops down dramatically when stared at!)
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.06, 0);
  const jawBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), darkMat);
  jaw.add(jawBlock);
  head.add(jaw);
  root.add(head);

  // Signature floating violet Ender particles orbiting the body
  const enderParticles: { mesh: THREE.Mesh; radius: number; speed: number; yBase: number; phase: number }[] = [];
  const particleMatA = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const particleMatB = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
  for (let i = 0; i < 6; i++) {
    const pMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.065, 0.065),
      i % 2 === 0 ? particleMatA : particleMatB
    );
    root.add(pMesh);
    enderParticles.push({
      mesh: pMesh,
      radius: 0.48 + (i % 3) * 0.16,
      speed: 1.1 + (i % 2) * 0.6,
      yBase: 0.75 + i * 0.34,
      phase: (i / 6) * Math.PI * 2,
    });
  }

  // Very long spindly Enderman arms (1.48 long!)
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.15, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.48, 0.13), darkMat);
    m.position.y = -0.74;
    pivot.add(m);
    return pivot;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  root.add(leftArm, rightArm);

  // Optional held Grass Block carried between hands
  const heldBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.46, 0.46),
    [
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassTop }),
      new THREE.MeshLambertMaterial({ map: tex.dirt }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
    ]
  );
  heldBlock.position.set(0, 1.12, 0.48);
  heldBlock.visible = true;
  root.add(heldBlock);

  // 64-block Stare Senses Overlay
  const sensesGroup = new THREE.Group();
  sensesGroup.visible = false;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.4, 32),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  const gazeBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.35, 4.5, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xe879f9, wireframe: true, transparent: true, opacity: 0.55 })
  );
  gazeBeam.rotation.x = Math.PI / 2;
  gazeBeam.position.set(0, 2.45, 2.4);
  sensesGroup.add(ring, gazeBeam);
  root.add(sensesGroup);

  const motion = createMobMotionState();

  return {
    root,
    head,
    jaw,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    heldBlock,
    sensesGroup,
    setHurtFlash(hurt: boolean) {
      for (const m of materials) {
        m.emissive.setHex(hurt ? 0xaa1111 : 0x000000);
        m.emissiveIntensity = hurt ? 0.85 : 0;
      }
    },
    setHeldBlockVisible(visible: boolean) {
      heldBlock.visible = visible;
    },
    setSensesVisible(visible: boolean) {
      sensesGroup.visible = visible;
    },
    updatePose({ elapsed, walking = 0, angry = 0 }) {
      const m = stepMobMotion(motion, elapsed, walking, angry, 6.2);
      const stride = m.stride * 0.48;
      leftLeg.rotation.x = stride;
      rightLeg.rotation.x = -stride;

      if (heldBlock.visible && m.action < 0.3) {
        leftArm.rotation.x = -0.58 + m.breath;
        rightArm.rotation.x = -0.58 + m.breath;
        leftArm.rotation.z = 0.12;
        rightArm.rotation.z = -0.12;
      } else {
        leftArm.rotation.x = -stride * 0.45 - m.action * 0.9;
        rightArm.rotation.x = stride * 0.45 - m.action * 0.9;
        leftArm.rotation.z = m.action * -0.15;
        rightArm.rotation.z = m.action * 0.15;
      }

      // Smooth screaming unhinged jaw, gentle eerie head tilt & orbiting Ender particles!
      jaw.position.y = 0.06 - m.action * 0.24;
      innerMouth.visible = m.action > 0.18;
      head.position.x = m.action > 0.2 ? Math.sin(elapsed * 52) * 0.045 * m.action : 0;
      head.position.y = 2.22 + m.action * 0.18 + m.bob * 0.65 + m.breath;
      head.rotation.z = Math.sin(elapsed * 1.1) * 0.06 * (1 - m.action * 0.6);

      // Orbiting violet Ender particles!
      for (const p of enderParticles) {
        const ang = elapsed * p.speed * (1 + m.action * 1.4) + p.phase;
        p.mesh.position.set(
          Math.cos(ang) * p.radius,
          p.yBase + Math.sin(elapsed * 2.2 + p.phase) * 0.22,
          Math.sin(ang) * p.radius
        );
        p.mesh.rotation.y = ang;
      }
    },
  };
}
