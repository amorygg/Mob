import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';
import { VILLAGER_PROFESSION_MAP, VillagerProfessionId } from '../../data/mobs/villagerTrades';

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
 * Original blocky Villager rig supporting all 14 Minecraft profession variants
 * (distinct 3D hats, aprons, monocles, eyepatches, book hats, straw hats, etc.)!
 */
export function createVillagerRig(scale = 1, profession?: VillagerProfessionId): VillagerRig {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const prof = profession ? VILLAGER_PROFESSION_MAP[profession] : null;

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xc99c77 });
  const faceMat = new THREE.MeshLambertMaterial({ map: tex.villagerFace });
  const robeMat = prof
    ? new THREE.MeshLambertMaterial({ color: prof.robeColor })
    : new THREE.MeshLambertMaterial({ map: tex.villagerRobe });
  const apronMat = new THREE.MeshLambertMaterial({ color: prof ? prof.apronColor : 0x5c3e26 });
  const hatMat = new THREE.MeshLambertMaterial({ color: prof ? prof.hatColor : 0x5c3e26 });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x181b22 });

  const allMats = [skinMat, faceMat, robeMat, apronMat, hatMat];

  // Tall villager head
  const head = new THREE.Group();
  head.position.set(0, 1.42, 0);
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.56, 0.48),
    [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat]
  );
  headMesh.position.y = 0.28;
  head.add(headMesh);

  // Iconic blocky nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.14), skinMat);
  nose.position.set(0, 0.18, 0.28);
  head.add(nose);

  // ============== PROFESSION-SPECIFIC 3D HEADGEAR ==============
  if (profession === 'librarian') {
    // Iconic red-and-gold Book Hat perched on head!
    const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), hatMat);
    bookCover.position.set(0, 0.58, 0);
    const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.56), whiteMat);
    bookPages.position.set(0, 0.57, 0);
    const bookGold = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.14), goldMat);
    bookGold.position.set(0, 0.65, 0);
    // Tiny reading spectacles
    const specL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.04), goldMat);
    specL.position.set(-0.12, 0.3, 0.25);
    const specR = specL.clone();
    specR.position.x = 0.12;
    head.add(bookCover, bookPages, bookGold, specL, specR);
  } else if (profession === 'farmer') {
    // Classic wide golden Straw Sunhat!
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.86), hatMat);
    brim.position.set(0, 0.52, 0);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), hatMat);
    crown.position.set(0, 0.62, 0);
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.06, 0.56),
      new THREE.MeshLambertMaterial({ color: 0xb91c1c })
    );
    ribbon.position.set(0, 0.56, 0);
    head.add(brim, crown, ribbon);
  } else if (profession === 'armorer') {
    // Iron welding visor / face mask propped on brow!
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.12), hatMat);
    mask.position.set(0, 0.48, 0.24);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.14), darkMat);
    slit.position.set(0, 0.48, 0.25);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.52), apronMat);
    band.position.set(0, 0.52, 0);
    head.add(mask, slit, band);
  } else if (profession === 'fletcher') {
    // Green feathered archer cap!
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.52), hatMat);
    cap.position.set(0, 0.56, 0);
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.08), whiteMat);
    feather.position.set(0.26, 0.66, -0.04);
    feather.rotation.z = -0.35;
    head.add(cap, feather);
  } else if (profession === 'weaponsmith') {
    // Blacksmith eye-patch + strap!
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.05), darkMat);
    patch.position.set(-0.12, 0.3, 0.25);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.05, 0.51), darkMat);
    strap.position.set(0, 0.34, 0);
    head.add(patch, strap);
  } else if (profession === 'cartographer') {
    // Golden Monocle Lens over right eye!
    const monocleRim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.05), goldMat);
    monocleRim.position.set(0.12, 0.3, 0.25);
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.08, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    );
    lens.position.set(0.12, 0.3, 0.255);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), goldMat);
    band.position.set(0, 0.33, 0);
    head.add(monocleRim, lens, band);
  } else if (profession === 'butcher') {
    // Red butcher headband!
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.11, 0.51), hatMat);
    headband.position.set(0, 0.47, 0);
    head.add(headband);
  } else if (profession === 'fisherman') {
    // Brown wide fishing bucket hat!
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.74), hatMat);
    brim.position.set(0, 0.52, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.52), hatMat);
    top.position.set(0, 0.62, 0);
    head.add(brim, top);
  } else if (profession === 'shepherd') {
    // Cozy white wool cap!
    const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.54), hatMat);
    woolCap.position.set(0, 0.56, 0);
    head.add(woolCap);
  } else if (profession === 'cleric') {
    // Purple gold-trimmed hood collar!
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.07, 0.51), goldMat);
    trim.position.set(0, 0.54, 0);
    head.add(trim);
  }

  root.add(head);

  // Robe body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.82, 0.34), robeMat);
  body.position.set(0, 1.02, 0);
  root.add(body);

  // Profession apron / sash + golden belt badge!
  if (prof) {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.37), apronMat);
    apron.position.set(0, 0.96, 0);
    root.add(apron);

    if (profession !== 'nitwit') {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.38), darkMat);
      belt.position.set(0, 0.88, 0);
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.06),
        new THREE.MeshLambertMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.4 })
      );
      badge.position.set(0.14, 0.88, 0.19);
      root.add(belt, badge);
    }
  }

  // Folded arms across chest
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

  // Floating green trade emerald
  const tradeEmerald = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshLambertMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 })
  );
  tradeEmerald.position.set(0, 1.25, 0.56);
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
  cone.position.set(0, 1.62, 0.9);
  senses.add(ring, cone);
  senses.visible = false;
  root.add(senses);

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
      const freq = panic ? 12 : 6.2;
      const amp = panic ? 0.72 : 0.48 * walking;
      const stride = Math.sin(elapsed * freq);
      leftLeg.rotation.x = stride * amp;
      rightLeg.rotation.x = -stride * amp;
      head.rotation.y = panic
        ? Math.sin(elapsed * 9) * 0.42
        : Math.sin(elapsed * 1.4) * 0.14;
      head.rotation.z = panic ? Math.sin(elapsed * 14) * 0.12 : 0;
      panicIcon.visible = panic;
      if (panic) {
        panicIcon.position.y = 2.32 + Math.abs(Math.sin(elapsed * 9)) * 0.18;
      }
      if (tradeEmerald.visible) {
        tradeEmerald.rotation.y = elapsed * 2.8;
        tradeEmerald.position.y = 1.24 + Math.sin(elapsed * 4) * 0.07;
      }
    },
  };
}
