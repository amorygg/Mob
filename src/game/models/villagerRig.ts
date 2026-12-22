import * as THREE from 'three';
import {
  getVoxelTextures,
  getPixelShadedTexture,
  getVillagerProfessionRobeTexture,
} from '../textures/voxelTextures';
import { VILLAGER_PROFESSION_MAP, VillagerProfessionId } from '../../data/mobs/villagerTrades';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export interface VillagerRig {
  root: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  panicIcon: THREE.Mesh;
  tradeEmerald: THREE.Mesh;
  setTrading: (on: boolean) => void;
  setSensesVisible: (on: boolean) => void;
  setHurtFlash: (on: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; panic?: boolean }) => void;
}

/**
 * Upgraded classic-proportion blocky Villager rig:
 * - Authentic 8x10x8 tall Villager head with 16x16 pixel unibrow, white-sclera green eyes & shaded 2x4 nose
 * - Authentic 3-part angled crossed sleeves (left/right 45° sleeves + joined center cuff)
 * - 16x16 pixel-textured profession robes, stitched aprons, leather belt & emerald badge
 * - Pixel-shaded 3D headgear for all 14 Villager professions!
 */
export function createVillagerRig(scale = 1, profession?: VillagerProfessionId): VillagerRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const prof = profession ? VILLAGER_PROFESSION_MAP[profession] : null;
  const robeHex = prof ? prof.robeColor : 0x6b482d;
  const apronHex = prof ? prof.apronColor : 0x5c3c24;
  const hatHex = prof ? prof.hatColor : 0x5c3c24;

  const skinSideMat = new THREE.MeshLambertMaterial({ map: tex.villagerHeadSide });
  const faceMat = new THREE.MeshLambertMaterial({ map: tex.villagerFace });
  const noseMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(0xc2926e, 'skin', 311),
  });

  const robeFrontMat = prof
    ? new THREE.MeshLambertMaterial({
        map: getVillagerProfessionRobeTexture(robeHex, apronHex, profession !== 'nitwit'),
      })
    : new THREE.MeshLambertMaterial({ map: tex.villagerRobe });

  const robeClothMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(robeHex, 'cloth', 312),
  });
  const hatMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(hatHex, profession === 'armorer' ? 'iron' : 'cloth', 313),
  });
  const bootMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(0x3a2618, 'cloth', 314),
  });
  const goldMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(0xfacc15, 'iron', 315),
  });
  const whiteMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(0xf1f5f9, 'cloth', 316),
  });
  const darkMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(0x1f222a, 'iron', 317),
  });

  const allMats = [skinSideMat, faceMat, noseMat, robeFrontMat, robeClothMat, hatMat];

  // ============== AUTHENTIC 8x10x8 TALL VILLAGER HEAD ==============
  const head = new THREE.Group();
  head.position.set(0, 1.44, 0);
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.625, 0.5),
    [skinSideMat, skinSideMat, skinSideMat, skinSideMat, faceMat, skinSideMat]
  );
  headMesh.position.y = 0.3125;
  head.add(headMesh);

  // Iconic 2x4x2 hanging Villager nose right beneath the eyes!
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.25, 0.14), noseMat);
  nose.position.set(0, 0.15, 0.29);
  head.add(nose);

  // ============== DETAILED 3D PROFESSION HEADGEAR ==============
  if (profession === 'librarian') {
    const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), hatMat);
    bookCover.position.set(0, 0.65, 0);
    const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.58), whiteMat);
    bookPages.position.set(0, 0.64, 0);
    const bookGold = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.14), goldMat);
    bookGold.position.set(0, 0.73, 0);
    // Gold reading spectacles over eyes
    const specL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.04), goldMat);
    specL.position.set(-0.13, 0.29, 0.26);
    const specR = specL.clone();
    specR.position.x = 0.13;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.04), goldMat);
    bridge.position.set(0, 0.3, 0.26);
    head.add(bookCover, bookPages, bookGold, specL, specR, bridge);
  } else if (profession === 'farmer') {
    // Wide pixel-textured golden Straw Sunhat + red ribbon!
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.92), hatMat);
    brim.position.set(0, 0.56, 0);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hatMat);
    crown.position.set(0, 0.68, 0);
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.07, 0.58),
      new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xb91c1c, 'cloth', 320) })
    );
    ribbon.position.set(0, 0.61, 0);
    head.add(brim, crown, ribbon);
  } else if (profession === 'armorer') {
    // Riveted dark iron welding mask propped across brow
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), darkMat);
    band.position.set(0, 0.54, 0);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.12), hatMat);
    mask.position.set(0, 0.5, 0.25);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.14), darkMat);
    slit.position.set(0, 0.5, 0.26);
    head.add(band, mask, slit);
  } else if (profession === 'fletcher') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), hatMat);
    cap.position.set(0, 0.62, 0);
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.08), whiteMat);
    feather.position.set(0.28, 0.72, -0.04);
    feather.rotation.z = -0.35;
    head.add(cap, feather);
  } else if (profession === 'weaponsmith') {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.05), darkMat);
    patch.position.set(-0.13, 0.29, 0.26);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.06, 0.53), darkMat);
    strap.position.set(0, 0.35, 0);
    head.add(patch, strap);
  } else if (profession === 'cartographer') {
    const monocleRim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.05), goldMat);
    monocleRim.position.set(0.13, 0.29, 0.26);
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.09, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    lens.position.set(0.13, 0.29, 0.265);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.52), goldMat);
    band.position.set(0, 0.33, 0);
    head.add(monocleRim, lens, band);
  } else if (profession === 'butcher') {
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.53, 0.11, 0.53), hatMat);
    headband.position.set(0, 0.5, 0);
    head.add(headband);
  } else if (profession === 'fisherman') {
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.78), hatMat);
    brim.position.set(0, 0.56, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.54), hatMat);
    top.position.set(0, 0.67, 0);
    head.add(brim, top);
  } else if (profession === 'shepherd') {
    const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hatMat);
    woolCap.position.set(0, 0.62, 0);
    head.add(woolCap);
  } else if (profession === 'cleric') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.54), robeClothMat);
    hood.position.set(0, 0.62, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.55), goldMat);
    trim.position.set(0, 0.56, 0);
    head.add(hood, trim);
  }

  root.add(head);

  // ============== LAYERED ROBE TORSO (Pixel Apron + Belt) ==============
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.86, 0.36),
    [robeClothMat, robeClothMat, robeClothMat, robeClothMat, robeFrontMat, robeClothMat]
  );
  body.position.set(0, 1.02, 0);
  root.add(body);

  // Outer lower robe coat skirt (gives the classic layered Villager silhouette!)
  const coatSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.39), robeClothMat);
  coatSkirt.position.set(0, 0.52, 0);
  root.add(coatSkirt);

  // ============== AUTHENTIC 3-PART ANGLED CROSSED SLEEVES ==============
  const armsGroup = new THREE.Group();
  armsGroup.position.set(0, 1.32, 0.04);

  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), robeClothMat);
  leftSleeve.position.set(-0.34, -0.14, 0.08);
  leftSleeve.rotation.x = -0.78;
  leftSleeve.rotation.z = -0.1;

  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), robeClothMat);
  rightSleeve.position.set(0.34, -0.14, 0.08);
  rightSleeve.rotation.x = -0.78;
  rightSleeve.rotation.z = 0.1;

  const joinedCuffs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.24), robeClothMat);
  joinedCuffs.position.set(0, -0.26, 0.25);

  armsGroup.add(leftSleeve, rightSleeve, joinedCuffs);
  root.add(armsGroup);

  // ============== LEGS + DARK PIXEL BOOTS ==============
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.62, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.48, 0.24), robeClothMat);
    mesh.position.y = -0.24;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.26), bootMat);
    boot.position.y = -0.54;
    pivot.add(mesh, boot);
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
  panicIcon.position.set(0, 2.42, 0);
  panicIcon.visible = false;
  root.add(panicIcon);

  // Floating green trade emerald
  const tradeEmerald = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshLambertMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 })
  );
  tradeEmerald.position.set(0, 1.18, 0.58);
  tradeEmerald.visible = false;
  root.add(tradeEmerald);

  // Senses overlay (16-block gossip & danger detection ring)
  const senses = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.18, 28),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 1.35, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    })
  );
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, 1.66, 0.9);
  senses.add(ring, cone);
  senses.visible = false;
  root.add(senses);

  const motion = createMobMotionState();

  return {
    root,
    head,
    leftLeg,
    rightLeg,
    panicIcon,
    tradeEmerald,
    setTrading(on: boolean) {
      tradeEmerald.visible = on;
    },
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    setHurtFlash(on: boolean) {
      allMats.forEach((m) => m.emissive.setHex(on ? 0xaa1111 : 0x000000));
    },
    updatePose({ elapsed, walking = 0, panic = false }) {
      const m = stepMobMotion(motion, elapsed, panic ? 1 : walking, panic ? 1 : 0, panic ? 10.5 : 5.8);
      const amp = 0.48 + m.action * 0.24;
      leftLeg.rotation.x = m.stride * amp;
      rightLeg.rotation.x = -m.stride * amp;
      armsGroup.position.y = 1.32 + m.bob * 0.75 + m.breath;
      head.rotation.y = THREE.MathUtils.lerp(
        Math.sin(elapsed * 1.25) * 0.14,
        Math.sin(elapsed * 8.5) * 0.4,
        m.action
      );
      head.rotation.z = Math.sin(elapsed * 12) * 0.1 * m.action + m.stride * 0.03;
      panicIcon.visible = panic;
      if (panic) {
        panicIcon.position.y = 2.4 + Math.abs(Math.sin(elapsed * 8.5)) * 0.18;
      }
      if (tradeEmerald.visible) {
        tradeEmerald.rotation.y = elapsed * 2.8;
        tradeEmerald.position.y = 1.18 + Math.sin(elapsed * 3.8) * 0.07;
      }
    },
  };
}
