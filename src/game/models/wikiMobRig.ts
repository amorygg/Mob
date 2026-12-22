import * as THREE from 'three';
import type { WikiModelConfig } from '../../data/mobs/wikiMobs';
import { getPixelShadedTexture } from '../textures/voxelTextures';
import {
  getWikiMobFaceTexture,
  getWikiMobBodyTexture,
} from '../textures/mobFaceTextures';
import { createMobMotionState, stepMobMotion } from './smoothMotion';

export interface WikiMobRig {
  root: THREE.Group;
  setSensesVisible: (on: boolean) => void;
  updatePose: (opts: { elapsed: number; walking?: number; action?: boolean }) => void;
}

function makeSenses(colorHex: number, eyeY: number, radius = 1.15) {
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
    new THREE.ConeGeometry(0.45, 1.25, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(0, Math.max(0.45, eyeY), 0.9);
  g.add(ring, cone);
  g.visible = false;
  return g;
}

function boxWithFrontFace(
  w: number,
  h: number,
  d: number,
  sideMat: THREE.Material,
  frontMat: THREE.Material,
  topMat?: THREE.Material,
  bottomMat?: THREE.Material
): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    sideMat,
    sideMat,
    topMat ?? sideMat,
    bottomMat ?? sideMat,
    frontMat,
    sideMat,
  ]);
}

/**
 * Upgraded procedural 3D Minecraft Wiki Mob rig builder:
 * Maps crisp 16x16 species-specific pixel face & body skins AND builds iconic 3D geometry
 * across all 62 Wiki mobs while staying ultra-lightweight (MeshLambertMaterial, 0 dynamic lights).
 */
export function createWikiMobRig(cfg: WikiModelConfig, mobId = 'generic'): WikiMobRig {
  const root = new THREE.Group();
  const sc = cfg.scale ?? 1.0;

  const texStyle =
    cfg.archetype === 'quadruped' || cfg.archetype === 'aquatic'
      ? 'fur'
      : cfg.archetype === 'biped'
        ? 'cloth'
        : 'stone';

  const isLuminous =
    mobId === 'glow-squid' ||
    mobId === 'blaze' ||
    mobId === 'allay' ||
    mobId === 'breeze' ||
    mobId === 'warden';

  const primaryMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.primary, texStyle, 801),
    emissive: mobId === 'glow-squid' || mobId === 'allay' ? cfg.primary : 0x000000,
    emissiveIntensity: mobId === 'glow-squid' || mobId === 'allay' ? 0.28 : 0,
  });
  const secondaryMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.secondary, texStyle, 802),
  });
  const bodyTexMat = new THREE.MeshLambertMaterial({
    map: getWikiMobBodyTexture(mobId, cfg),
    emissive: mobId === 'glow-squid' || mobId === 'allay' ? cfg.primary : 0x000000,
    emissiveIntensity: mobId === 'glow-squid' || mobId === 'allay' ? 0.22 : 0,
  });
  const faceMat = new THREE.MeshLambertMaterial({
    map: getWikiMobFaceTexture(mobId, cfg),
    emissive: isLuminous ? cfg.accent : 0x000000,
    emissiveIntensity: mobId === 'glow-squid' ? 0.35 : mobId === 'allay' ? 0.3 : 0.08,
  });
  const accentMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.accent, 'stone', 803),
    emissive: cfg.accent,
    emissiveIntensity: isLuminous || mobId === 'magma-cube' ? 0.45 : 0.16,
  });
  const eyeMat = new THREE.MeshLambertMaterial({
    color: cfg.eye,
    emissive: cfg.eye,
    emissiveIntensity: 0.4,
  });

  const modelGroup = new THREE.Group();
  modelGroup.scale.setScalar(sc);
  root.add(modelGroup);

  const animParts: {
    legs?: THREE.Group[];
    arms?: THREE.Group[];
    wings?: [THREE.Group, THREE.Group];
    wingTips?: [THREE.Group, THREE.Group];
    head?: THREE.Group;
    tail?: THREE.Group;
    tailTip?: THREE.Group;
    shellLid?: THREE.Group;
    orbit?: THREE.Group;
    orbitInner?: THREE.Group;
    tentacles?: THREE.Group[];
    spikes?: THREE.Mesh[];
    bodyBounce?: THREE.Group;
    ears?: [THREE.Group, THREE.Group];
    wardenHeart?: THREE.Mesh;
    magmaSlices?: THREE.Mesh[];
    segments?: THREE.Group[];
    jaw?: THREE.Group;
  } = {};

  const arch = cfg.archetype;

  // =========================================================================
  // SPECIALIZED STANDALONE SILHOUETTES (Bee, Chicken, Parrot, Strider, Breeze, Magma Cube, Silverfish/Endermite)
  // =========================================================================
  if (mobId === 'bee') {
    const core = new THREE.Group();
    core.position.set(0, 1.05, 0);
    // Chunky horizontal yellow/black striped bee body!
    const body = boxWithFrontFace(0.66, 0.58, 0.88, bodyTexMat, faceMat, bodyTexMat, secondaryMat);
    core.add(body);

    // 2 cute forward dark antennas
    const antMat = new THREE.MeshLambertMaterial({ color: 0x1c140e });
    [-0.16, 0.16].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.24), antMat);
      ant.position.set(ax, 0.14, 0.54);
      core.add(ant);
    });

    // Translucent fluttering white wings on top!
    const wingMat = new THREE.MeshLambertMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
    });
    const wL = new THREE.Group();
    wL.position.set(-0.22, 0.3, 0.04);
    const wmL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.42), wingMat);
    wmL.position.x = -0.34;
    wL.add(wmL);
    const wR = new THREE.Group();
    wR.position.set(0.22, 0.3, 0.04);
    const wmR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.42), wingMat);
    wmR.position.x = 0.34;
    wR.add(wmR);
    core.add(wL, wR);
    animParts.wings = [wL, wR];

    // 6 tiny dark dangling bee legs
    [-0.2, 0.2].forEach((lx) => {
      [-0.22, 0.0, 0.22].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), antMat);
        leg.position.set(lx, -0.36, lz);
        core.add(leg);
      });
    });

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'chicken' || mobId === 'parrot') {
    const isParrot = mobId === 'parrot';
    const bodyH = isParrot ? 0.56 : 0.48;
    const bodyL = isParrot ? 0.42 : 0.68;
    const bodyY = isParrot ? 0.56 : 0.54;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, bodyH, bodyL), bodyTexMat);
    torso.position.set(0, bodyY, 0);
    if (isParrot) torso.rotation.x = 0.22;
    modelGroup.add(torso);

    // Head with crisp face + protruding 3D beak + wattle/crest!
    const head = new THREE.Group();
    head.position.set(0, bodyY + (isParrot ? 0.34 : 0.24), isParrot ? 0.14 : 0.32);
    const skull = boxWithFrontFace(0.32, 0.36, 0.3, primaryMat, faceMat);
    skull.position.y = 0.16;
    const beakMat = new THREE.MeshLambertMaterial({ color: isParrot ? 0x334155 : 0xf59e0b });
    const beak = new THREE.Mesh(
      new THREE.BoxGeometry(isParrot ? 0.12 : 0.22, isParrot ? 0.14 : 0.1, isParrot ? 0.18 : 0.18),
      beakMat
    );
    beak.position.set(0, 0.13, 0.22);
    head.add(skull, beak);

    if (!isParrot) {
      // Iconic red dangling chicken wattle
      const wattle = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.12, 0.09),
        new THREE.MeshLambertMaterial({ color: 0xdc2626 })
      );
      wattle.position.set(0, 0.03, 0.19);
      head.add(wattle);
    } else {
      // Tropical Parrot feathered crest!
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), accentMat);
      crest.position.set(0, 0.42, -0.02);
      head.add(crest);
    }
    modelGroup.add(head);
    animParts.head = head;

    // Folded flapping side wings
    const wL = new THREE.Group();
    wL.position.set(-0.24, bodyY + 0.14, 0);
    const wmL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, bodyL * 0.8), secondaryMat);
    wmL.position.set(-0.04, -0.12, 0);
    wL.add(wmL);
    const wR = new THREE.Group();
    wR.position.set(0.24, bodyY + 0.14, 0);
    const wmR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, bodyL * 0.8), secondaryMat);
    wmR.position.set(0.04, -0.12, 0);
    wR.add(wmR);
    modelGroup.add(wL, wR);
    animParts.wings = [wL, wR];

    // Tail feathers for Parrot
    if (isParrot) {
      const tail = new THREE.Group();
      tail.position.set(0, bodyY - 0.16, -0.2);
      const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.08), secondaryMat);
      tMesh.position.set(0, -0.16, -0.06);
      tMesh.rotation.x = 0.4;
      tail.add(tMesh);
      modelGroup.add(tail);
      animParts.tail = tail;
    }

    // 2 thin standing bird legs + splayed feet!
    const footMat = new THREE.MeshLambertMaterial({ color: isParrot ? 0x64748b : 0xf59e0b });
    const legs = [-0.12, 0.12].map((lx) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.3, 0);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.055), footMat);
      shin.position.y = -0.14;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.18), footMat);
      foot.position.set(0, -0.28, 0.05);
      p.add(shin, foot);
      modelGroup.add(p);
      return p;
    });
    animParts.legs = legs;
  } else if (mobId === 'strider') {
    // Authentic Minecraft Strider: giant blocky head-body perched on 2 tall lava legs + side bristles!
    const headBody = new THREE.Group();
    headBody.position.set(0, 1.05, 0);
    const cube = boxWithFrontFace(0.88, 0.78, 0.88, bodyTexMat, faceMat, primaryMat, secondaryMat);
    headBody.add(cube);

    // 3 stringy grey-white bristles jutting out each side!
    const bristleMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    [-1, 1].forEach((side) => {
      [-0.18, 0.04, 0.24].forEach((by, i) => {
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.64), bristleMat);
        br.position.set(side * 0.56, by, -0.04);
        br.rotation.z = side * (-0.35 - i * 0.12);
        headBody.add(br);
      });
    });
    modelGroup.add(headBody);
    animParts.head = headBody;

    // 2 tall lava-walking legs
    const legs = [-0.22, 0.22].map((lx) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.68, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), secondaryMat);
      m.position.y = -0.34;
      p.add(m);
      modelGroup.add(p);
      return p;
    });
    animParts.legs = legs;
  } else if (mobId === 'phantom') {
    // Authentic Minecraft Phantom: exposed bone ribcage torso, separate pale-topped skull head
    // with blazing neon-green eyes, dual-jointed arched membrane wings + 2-segment undulating whip tail!
    const core = new THREE.Group();
    core.position.set(0, 1.25, 0);

    const boneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xd4ccb4, 'stone', 819),
    });
    const wingMembraneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x2a3b61, 'cloth', 820),
    });

    // Sleek ribbed Phantom body
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.24, 0.88),
      [primaryMat, primaryMat, bodyTexMat, boneMat, primaryMat, primaryMat]
    );
    core.add(torso);

    // Separate angled Phantom Head projecting forward with glowing neon-green eyes!
    const head = new THREE.Group();
    head.position.set(0, -0.02, 0.62);
    const skull = boxWithFrontFace(0.52, 0.28, 0.44, primaryMat, faceMat, boneMat, secondaryMat);
    head.add(skull);
    core.add(head);
    animParts.head = head;

    // Dual-jointed sweeping Phantom Wings (Inner Wing + Outer Wing Tip with pale bone leading edge!)
    const makePhantomWing = (side: -1 | 1) => {
      const inner = new THREE.Group();
      inner.position.set(side * 0.28, 0.04, 0.08);
      const innerMem = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.72), wingMembraneMat);
      innerMem.position.set(side * 0.34, 0, -0.04);
      const innerBone = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.1), boneMat);
      innerBone.position.set(side * 0.35, 0.01, 0.31);
      inner.add(innerMem, innerBone);

      const tip = new THREE.Group();
      tip.position.set(side * 0.68, 0, 0);
      const tipMem = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.045, 0.56), primaryMat);
      tipMem.position.set(side * 0.43, 0, -0.08);
      const tipBone = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.08), boneMat);
      tipBone.position.set(side * 0.43, 0.01, 0.19);
      tip.add(tipMem, tipBone);
      inner.add(tip);
      return { inner, tip };
    };
    const wL = makePhantomWing(-1);
    const wR = makePhantomWing(1);
    core.add(wL.inner, wR.inner);
    animParts.wings = [wL.inner, wR.inner];
    animParts.wingTips = [wL.tip, wR.tip];

    // 2-segment undulating bony Phantom whip tail!
    const tail = new THREE.Group();
    tail.position.set(0, 0.02, -0.44);
    const tSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.54), bodyTexMat);
    tSeg1.position.z = -0.27;
    const tailTip = new THREE.Group();
    tailTip.position.set(0, 0, -0.54);
    const tSeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.48), boneMat);
    tSeg2.position.z = -0.24;
    tailTip.add(tSeg2);
    tail.add(tSeg1, tailTip);
    core.add(tail);
    animParts.tail = tail;
    animParts.tailTip = tailTip;

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'bat') {
    // Authentic Minecraft Cave Bat: tiny fuzzy body, pointy bat ears & arched notched wings!
    const core = new THREE.Group();
    core.position.set(0, 1.25, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.24), primaryMat);
    const head = new THREE.Group();
    head.position.set(0, 0.3, 0.04);
    const skull = boxWithFrontFace(0.34, 0.3, 0.3, primaryMat, faceMat);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.06), secondaryMat);
    earL.position.set(-0.12, 0.21, 0);
    const earR = earL.clone();
    earR.position.x = 0.12;
    head.add(skull, earL, earR);
    core.add(body, head);
    animParts.head = head;

    const wL = new THREE.Group();
    wL.position.set(-0.16, 0.1, -0.02);
    const wmL = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.04), secondaryMat);
    wmL.position.x = -0.37;
    wL.add(wmL);
    const wR = new THREE.Group();
    wR.position.set(0.16, 0.1, -0.02);
    const wmR = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.04), secondaryMat);
    wmR.position.x = 0.37;
    wR.add(wmR);
    core.add(wL, wR);
    animParts.wings = [wL, wR];

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'breeze') {
    // Authentic Minecraft Breeze: hooded floating head + spinning tapered tornado vortex rings!
    const core = new THREE.Group();
    core.position.set(0, 1.38, 0);
    const head = boxWithFrontFace(0.56, 0.56, 0.56, primaryMat, faceMat, secondaryMat, secondaryMat);
    core.add(head);

    // Swirling wind-cloak hood brow
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.62), secondaryMat);
    hood.position.y = 0.22;
    core.add(hood);

    // 3 stacked tapered tornado rings beneath!
    const tornado = new THREE.Group();
    tornado.position.y = -0.32;
    const windMat = new THREE.MeshLambertMaterial({
      color: 0xe0e7ff,
      emissive: 0x818cf8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
    });
    [
      { y: -0.1, r: 0.58, h: 0.22 },
      { y: -0.4, r: 0.42, h: 0.22 },
      { y: -0.68, r: 0.24, h: 0.2 },
    ].forEach((tier, idx) => {
      const ring = new THREE.Mesh(new THREE.BoxGeometry(tier.r * 1.4, tier.h, tier.r * 1.4), windMat);
      ring.position.y = tier.y;
      ring.rotation.y = idx * 0.55;
      tornado.add(ring);
    });
    core.add(tornado);
    animParts.orbit = tornado;

    // Outer floating wind-charge rods
    const outerWind = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), accentMat);
      rod.position.set(Math.cos(ang) * 0.66, -0.32, Math.sin(ang) * 0.66);
      outerWind.add(rod);
    }
    core.add(outerWind);
    animParts.orbitInner = outerWind;

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'blaze') {
    // Authentic Minecraft Blaze: compact floating golden-amber fiery head + smoky ember core
    // + Breeze-style tapered 3-ring vortex of 12 glowing spinning Blaze Rods!
    const core = new THREE.Group();
    core.position.set(0, 1.42, 0);

    const headMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xeab308, 'stone', 871),
      emissive: 0xca8a04,
      emissiveIntensity: 0.28,
    });
    const head = boxWithFrontFace(0.5, 0.5, 0.5, headMat, faceMat, headMat, headMat);
    core.add(head);

    // Tapered dark-smoke & molten-ember central tornado column underneath the head!
    const smokeMat = new THREE.MeshLambertMaterial({
      color: 0x291a14,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.86,
    });
    const emberCoreMat = new THREE.MeshLambertMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
    });
    [
      { y: -0.34, w: 0.34, h: 0.24 },
      { y: -0.6, w: 0.24, h: 0.26 },
      { y: -0.84, w: 0.14, h: 0.22 },
    ].forEach((tier, idx) => {
      const smoke = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.w), smokeMat);
      smoke.position.y = tier.y;
      smoke.rotation.y = idx * 0.45;
      core.add(smoke);
    });
    const innerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), emberCoreMat);
    innerGlow.position.y = -0.54;
    core.add(innerGlow);

    // 3 Tapered Counter-Rotating Rings of 12 Glowing Blaze Rods (exact Minecraft Blaze vortex!)
    const rodMat = new THREE.MeshLambertMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
    });
    const rodTipMat = new THREE.MeshLambertMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.6,
    });
    const makeRod = () => {
      const rg = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.11), rodMat);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), rodTipMat);
      cap.position.y = -0.22;
      rg.add(shaft, cap);
      return rg;
    };

    const outerSpin = new THREE.Group();
    // Upper ring (4 rods, widest radius)
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.35;
      const rod = makeRod();
      rod.position.set(Math.cos(ang) * 0.62, -0.06, Math.sin(ang) * 0.62);
      outerSpin.add(rod);
    }
    // Lower ring (4 rods, tightest bottom taper)
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.8;
      const rod = makeRod();
      rod.scale.set(0.88, 0.82, 0.88);
      rod.position.set(Math.cos(ang) * 0.32, -0.78, Math.sin(ang) * 0.32);
      outerSpin.add(rod);
    }
    core.add(outerSpin);
    animParts.orbit = outerSpin;

    // Middle ring (4 rods, counter-rotating!)
    const midSpin = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const rod = makeRod();
      rod.scale.set(0.94, 0.92, 0.94);
      rod.position.set(Math.cos(ang) * 0.48, -0.44, Math.sin(ang) * 0.48);
      midSpin.add(rod);
    }
    core.add(midSpin);
    animParts.orbitInner = midSpin;

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'pufferfish') {
    // Authentic Minecraft Puffed Pufferfish: opaque golden-yellow cube body, cream belly,
    // fluttering pectoral fins, and 20 crisp 3D cream-gold spikes on ALL sides!
    const core = new THREE.Group();
    core.position.set(0, 0.88, 0);

    const puffTopMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xeab308, 'skin', 872),
    });
    const puffSideMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xf5c842, 'skin', 873),
    });
    const puffBellyMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xfef3c7, 'skin', 874),
    });
    const spikeMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
    const finMat = new THREE.MeshLambertMaterial({ color: 0xfde68a });

    const body = boxWithFrontFace(0.62, 0.62, 0.62, puffSideMat, faceMat, puffTopMat, puffBellyMat);
    core.add(body);

    // Fluttering side fins
    const finL = new THREE.Group();
    finL.position.set(-0.31, 0.02, 0.04);
    const fmL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), finMat);
    fmL.position.x = -0.09;
    finL.add(fmL);
    const finR = new THREE.Group();
    finR.position.set(0.31, 0.02, 0.04);
    const fmR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), finMat);
    fmR.position.x = 0.09;
    finR.add(fmR);
    core.add(finL, finR);
    animParts.wings = [finL, finR];

    // 20 Sharp 3D Pufferfish Spikes jutting out from top, bottom, left, right & back!
    const spikes: THREE.Mesh[] = [];
    const addSpike = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      len = 0.2
    ) => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, len, 0.06), spikeMat);
      sp.position.set(x, y, z);
      sp.rotation.set(rx, ry, rz);
      core.add(sp);
      spikes.push(sp);
    };

    // Top 4 spikes
    [
      [-0.18, 0.37, 0.16, 0.22, 0, 0.22],
      [0.18, 0.37, 0.16, 0.22, 0, -0.22],
      [-0.18, 0.37, -0.18, -0.22, 0, 0.22],
      [0.18, 0.37, -0.18, -0.22, 0, -0.22],
    ].forEach(([x, y, z, rx, ry, rz]) => addSpike(x, y, z, rx, ry, rz, 0.22));
    // Bottom 4 spikes
    [
      [-0.18, -0.37, 0.16, -0.22, 0, -0.22],
      [0.18, -0.37, 0.16, -0.22, 0, 0.22],
      [-0.18, -0.37, -0.18, 0.22, 0, -0.22],
      [0.18, -0.37, -0.18, 0.22, 0, 0.22],
    ].forEach(([x, y, z, rx, ry, rz]) => addSpike(x, y, z, rx, ry, rz, 0.2));
    // Left & Right 8 spikes
    ([-1, 1] as const).forEach((s) => {
      addSpike(s * 0.37, 0.18, 0.18, 0, 0, -s * Math.PI * 0.45, 0.22);
      addSpike(s * 0.37, -0.16, 0.18, 0, 0, -s * Math.PI * 0.55, 0.22);
      addSpike(s * 0.37, 0.18, -0.18, 0, 0, -s * Math.PI * 0.45, 0.22);
      addSpike(s * 0.37, -0.16, -0.18, 0, 0, -s * Math.PI * 0.55, 0.22);
    });
    // Back 4 spikes
    [
      [-0.18, 0.16, -0.37],
      [0.18, 0.16, -0.37],
      [-0.18, -0.16, -0.37],
      [0.18, -0.16, -0.37],
    ].forEach(([x, y, z]) => addSpike(x, y, z, -Math.PI * 0.5, 0, 0, 0.2));

    animParts.spikes = spikes;
    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (mobId === 'hoglin') {
    // Authentic Minecraft Hoglin: massive barrel-chested Nether Boar, thick cream bristly dorsal mane,
    // HUGE wide shield-like downward-tilted boar head, sweeping outward+upward curved ivory tusks,
    // wide floppy ears, and 4 thick stocky hooved legs!
    const hideMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xc27762, 'fur', 875),
    });
    const darkHideMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x8a4c3d, 'fur', 876),
    });
    const maneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xeae0d0, 'fur', 877),
    });
    const tuskMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const hoofMat = new THREE.MeshLambertMaterial({ color: 0x3b231d });

    // Massive broad boar torso + muscular shoulders
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.68, 1.32), hideMat);
    torso.position.set(0, 0.88, -0.04);
    modelGroup.add(torso);

    // Iconic thick pale bristly dorsal mane crest along neck & back!
    const mane1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 1.12), maneMat);
    mane1.position.set(0, 1.32, 0.08);
    const mane2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.52), maneMat);
    mane2.position.set(0, 1.46, 0.3);
    modelGroup.add(mane1, mane2);

    // Wide downward-tilted Shield Boar Head (outer pivot for animParts.head so tilt NEVER resets!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.02, 0.62);
    const headTilt = new THREE.Group();
    headTilt.rotation.x = 0.64; // authentic angled Minecraft Hoglin shield-head slope!

    const skull = boxWithFrontFace(0.86, 0.34, 0.82, hideMat, faceMat, darkHideMat, hideMat);
    skull.position.set(0, 0.02, 0.3);
    headTilt.add(skull);

    // Sweeping Curved White Ivory Tusks jutting OUTWARD from snout sides & curving UPWARD!
    ([-1, 1] as const).forEach((side) => {
      const tuskOut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.1), tuskMat);
      tuskOut.position.set(side * 0.48, -0.02, 0.56);
      const tuskUp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), tuskMat);
      tuskUp.position.set(side * 0.54, 0.16, 0.56);
      tuskUp.rotation.z = side * -0.18;
      headTilt.add(tuskOut, tuskUp);
    });

    // Wide floppy boar ears
    const makeHogEar = (side: -1 | 1) => {
      const ep = new THREE.Group();
      ep.position.set(side * 0.44, 0.12, 0.14);
      const em = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.22), darkHideMat);
      em.position.x = side * 0.14;
      em.rotation.z = side * -0.42;
      ep.add(em);
      return ep;
    };
    const eL = makeHogEar(-1);
    const eR = makeHogEar(1);
    headTilt.add(eL, eR);
    animParts.ears = [eL, eR];

    headPivot.add(headTilt);
    modelGroup.add(headPivot);
    animParts.head = headPivot;

    // Stubby tufted boar tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.94, -0.7);
    const tStem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.1), darkHideMat);
    tStem.position.set(0, -0.14, -0.06);
    tStem.rotation.x = 0.32;
    const tTuft = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.13), maneMat);
    tTuft.position.set(0, -0.3, -0.12);
    tail.add(tStem, tTuft);
    modelGroup.add(tail);
    animParts.tail = tail;

    // 4 Thick Stocky Boar Legs + dark split hooves!
    const legs: THREE.Group[] = [];
    [0.44, -0.46].forEach((z) => {
      [-0.32, 0.32].forEach((x) => {
        const p = new THREE.Group();
        p.position.set(x, 0.62, z);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.26), hideMat);
        leg.position.y = -0.25;
        const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.13, 0.27), hoofMat);
        hoof.position.y = -0.56;
        p.add(leg, hoof);
        modelGroup.add(p);
        legs.push(p);
      });
    });
    animParts.legs = legs;
  } else if (mobId === 'frog') {
    // Authentic Minecraft Temperate Frog: ONE unified flat squat orange-ochre body (NO separate yellow box head!),
    // cream throat underneath, 2 prominent 3D bulging top eyes, and 4 splayed webbed amphibian legs!
    const frogSkinMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xd07428, 'skin', 878),
    });
    const frogTopMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xc2651f, 'skin', 879),
    });
    const frogBellyMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xf2e3b8, 'skin', 880),
    });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.2, 0);

    const torso = boxWithFrontFace(0.62, 0.26, 0.66, frogSkinMat, faceMat, frogTopMat, frogBellyMat);
    bodyGroup.add(torso);

    // Bulging 3D Frog Eyes perched cleanly on front top corners!
    ([-0.18, 0.18] as const).forEach((ex) => {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.17), frogTopMat);
      lid.position.set(ex, 0.18, 0.16);
      const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), whiteMat);
      sclera.position.set(ex, 0.18, 0.24);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.045), eyeMat);
      pupil.position.set(ex, 0.18, 0.246);
      bodyGroup.add(lid, sclera, pupil);
    });
    modelGroup.add(bodyGroup);

    // 4 Authentic Splayed Frog Legs + Flat Webbed Feet!
    const legs: THREE.Group[] = [];
    // Front legs
    ([-1, 1] as const).forEach((s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.3, 0.18, 0.22);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), frogSkinMat);
      arm.position.set(s * 0.05, -0.09, 0.02);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.22), frogTopMat);
      foot.position.set(s * 0.09, -0.16, 0.07);
      p.add(arm, foot);
      modelGroup.add(p);
      legs.push(p);
    });
    // Hind folded amphibian legs
    ([-1, 1] as const).forEach((s) => {
      const p = new THREE.Group();
      p.position.set(s * 0.32, 0.18, -0.2);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.26), frogTopMat);
      thigh.position.set(s * 0.06, -0.06, -0.02);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), frogTopMat);
      foot.position.set(s * 0.12, -0.16, 0.02);
      p.add(thigh, foot);
      modelGroup.add(p);
      legs.push(p);
    });
    animParts.legs = legs;
  } else if (mobId === 'panda') {
    // Authentic Minecraft Panda: PURE CRISP WHITE body (NO black stripe along back!),
    // ONE clean black shoulder/chest saddle band, broad white head + round black corner ears, 4 chunky black legs!
    const whiteFurMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xf1f3f5, 'fur', 881),
    });
    const blackFurMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x1b1d22, 'fur', 882),
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.06), whiteFurMat);
    torso.position.set(0, 0.68, 0);
    // Single crisp black shoulder/chest band (exact Minecraft Panda markings!)
    const shoulderBand = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.34), blackFurMat);
    shoulderBand.position.set(0, 0.68, 0.26);
    const stubTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.12), whiteFurMat);
    stubTail.position.set(0, 0.72, -0.56);
    modelGroup.add(torso, shoulderBand, stubTail);

    const head = new THREE.Group();
    head.position.set(0, 0.74, 0.62);
    const skull = boxWithFrontFace(0.62, 0.48, 0.46, whiteFurMat, faceMat, whiteFurMat, whiteFurMat);
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), blackFurMat);
    eL.position.set(-0.26, 0.27, -0.02);
    const eR = eL.clone();
    eR.position.x = 0.26;
    head.add(skull, eL, eR);
    modelGroup.add(head);
    animParts.head = head;

    const legs: THREE.Group[] = [];
    [0.34, -0.34].forEach((z) => {
      [-0.24, 0.24].forEach((x) => {
        const p = new THREE.Group();
        p.position.set(x, 0.46, z);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.24), blackFurMat);
        leg.position.y = -0.23;
        p.add(leg);
        modelGroup.add(p);
        legs.push(p);
      });
    });
    animParts.legs = legs;
  } else if (mobId === 'ocelot') {
    // Authentic Minecraft Ocelot: sleek narrow Cat silhouette, pure golden-yellow spotted fur on HEAD & BODY
    // (NO dark brown Lion mane!), small triangular golden cat ears, tiny muzzle, slender legs & long thin curved tail!
    const goldFurMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xeab543, 'fur', 883),
    });
    const creamMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
    const pinkNoseMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.25, 0.74), bodyTexMat);
    torso.position.set(0, 0.42, 0);
    modelGroup.add(torso);

    const head = new THREE.Group();
    head.position.set(0, 0.48, 0.42);
    // Pure golden-yellow on ALL head sides — matches real Minecraft Ocelot (not a Lion!)
    const skull = boxWithFrontFace(0.28, 0.22, 0.26, goldFurMat, faceMat, goldFurMat, creamMat);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.085, 0.07), creamMat);
    muzzle.position.set(0, -0.055, 0.155);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.03), pinkNoseMat);
    nose.position.set(0, -0.035, 0.195);
    // Small cute triangular Minecraft Cat/Ocelot ears!
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 0.07), goldFurMat);
    eL.position.set(-0.095, 0.14, 0.01);
    const eR = eL.clone();
    eR.position.x = 0.095;
    head.add(skull, muzzle, nose, eL, eR);
    modelGroup.add(head);
    animParts.head = head;

    // Long slender 2-segment spotted Ocelot tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.46, -0.37);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.36), bodyTexMat);
    t1.position.set(0, -0.04, -0.18);
    t1.rotation.x = -0.24;
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.32), goldFurMat);
    t2.position.set(0, -0.1, -0.46);
    t2.rotation.x = -0.12;
    tail.add(t1, t2);
    modelGroup.add(tail);
    animParts.tail = tail;

    // 4 Slender Agile Cat Legs
    const legs: THREE.Group[] = [];
    [0.25, -0.25].forEach((z) => {
      [-0.095, 0.095].forEach((x) => {
        const p = new THREE.Group();
        p.position.set(x, 0.34, z);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.095), goldFurMat);
        leg.position.y = -0.14;
        const paw = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.06, 0.105), creamMat);
        paw.position.y = -0.31;
        p.add(leg, paw);
        modelGroup.add(p);
        legs.push(p);
      });
    });
    animParts.legs = legs;
  } else if (mobId === 'rabbit') {
    // Authentic Minecraft Brown Rabbit: matching warm brown fur on BOTH head & body (NO white head!),
    // tall upright brown ears with pink inner lining, tucked front paws, long hind rabbit feet & fluffy cotton tail!
    const furMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x9c7248, 'fur', 884),
    });
    const innerEarMat = new THREE.MeshLambertMaterial({ color: 0xe8b4b8 });
    const tailWhiteMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0xf3f4f6, 'fur', 885),
    });
    const noseMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.5), furMat);
    torso.position.set(0, 0.28, -0.02);
    torso.rotation.x = -0.16;
    const cottonTail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.12), tailWhiteMat);
    cottonTail.position.set(0, 0.28, -0.3);
    modelGroup.add(torso, cottonTail);

    const head = new THREE.Group();
    head.position.set(0, 0.44, 0.24);
    const skull = boxWithFrontFace(0.28, 0.25, 0.28, furMat, faceMat, furMat, furMat);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.03), noseMat);
    nose.position.set(0, -0.03, 0.15);
    // Tall upright Rabbit Ears with subtle pale pink inner lining!
    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.055), furMat);
      ear.position.set(s * 0.085, 0.28, -0.02);
      ear.rotation.z = s * -0.1;
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.02), innerEarMat);
      inner.position.set(s * 0.085, 0.27, 0.005);
      inner.rotation.z = s * -0.1;
      head.add(ear, inner);
    });
    head.add(skull, nose);
    modelGroup.add(head);
    animParts.head = head;

    const legs: THREE.Group[] = [];
    // Front tucked paws
    ([-0.11, 0.11] as const).forEach((x) => {
      const p = new THREE.Group();
      p.position.set(x, 0.22, 0.16);
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.085), furMat);
      paw.position.y = -0.11;
      p.add(paw);
      modelGroup.add(p);
      legs.push(p);
    });
    // Hind haunches + long flat rabbit hind feet!
    ([-0.16, 0.16] as const).forEach((x) => {
      const p = new THREE.Group();
      p.position.set(x, 0.22, -0.14);
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.22), furMat);
      haunch.position.set(0, -0.06, -0.02);
      const hindFoot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.28), furMat);
      hindFoot.position.set(0, -0.185, 0.04);
      p.add(haunch, hindFoot);
      modelGroup.add(p);
      legs.push(p);
    });
    animParts.legs = legs;
  } else if (mobId === 'magma-cube') {
    // Authentic accordion-splitting 4-slice Magma Cube with blazing molten core!
    const bounce = new THREE.Group();
    bounce.position.set(0, 0.52, 0);
    const moltenCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.62, 0.62),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    bounce.add(moltenCore);

    const slices: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const sl = boxWithFrontFace(
        0.96,
        0.22,
        0.96,
        bodyTexMat,
        i === 2 ? faceMat : bodyTexMat,
        primaryMat,
        accentMat
      );
      sl.position.y = -0.34 + i * 0.23;
      bounce.add(sl);
      slices.push(sl);
    }
    modelGroup.add(bounce);
    animParts.bodyBounce = bounce;
    animParts.magmaSlices = slices;
  } else if (mobId === 'silverfish' || mobId === 'endermite') {
    // Authentic segmented wriggling Silverfish / Endermite insect body!
    const segs: THREE.Group[] = [];
    const dims: [number, number, number, number][] = [
      [0.34, 0.24, 0.26, 0.36],
      [0.44, 0.3, 0.32, 0.08],
      [0.36, 0.24, 0.3, -0.22],
      [0.22, 0.16, 0.28, -0.48],
    ];
    dims.forEach(([w, h, d, z], idx) => {
      const g = new THREE.Group();
      g.position.set(0, h / 2, z);
      const m =
        idx === 0
          ? boxWithFrontFace(w, h, d, primaryMat, faceMat)
          : new THREE.Mesh(new THREE.BoxGeometry(w, h, d), idx % 2 === 0 ? bodyTexMat : secondaryMat);
      g.add(m);
      if (idx === 1 || idx === 2) {
        const bristle = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.1, 0.08), accentMat);
        g.add(bristle);
      }
      modelGroup.add(g);
      segs.push(g);
    });
    animParts.segments = segs;
  } else if (arch === 'quadruped') {
    const isSheep = mobId === 'sheep';
    const isMooshroom = mobId === 'mooshroom';
    const isPanda = mobId === 'panda';
    const isPolarBear = mobId === 'polar-bear';
    const isFox = mobId === 'fox';
    const isOcelot = mobId === 'ocelot';
    const isRabbit = mobId === 'rabbit';
    const isFrog = mobId === 'frog';
    const isTurtle = mobId === 'turtle';
    const isArmadillo = mobId === 'armadillo';
    const isSniffer = mobId === 'sniffer';
    const isGoat = mobId === 'goat';
    const isRavager = mobId === 'ravager';
    const isHoglin = mobId === 'hoglin';
    const isEquine =
      mobId === 'horse' ||
      mobId === 'donkey' ||
      mobId === 'mule' ||
      mobId === 'skeleton-horse' ||
      mobId === 'llama' ||
      mobId === 'camel';

    // Real Minecraft Sheep — standalone faithful proportions (fluffy white wool coat,
    // bare tan head peeking out of wool hood with ZERO snout box, wool-cuffed bare tan legs!)
    if (isSheep) {
      const skinMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0xd9c2ad, 'skin', 841),
      });
      const woolMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0xf3f5f8, 'fur', 842),
      });

      // Plump fluffy wool torso
      const woolBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 1.02), woolMat);
      woolBody.position.set(0, 0.78, 0);
      modelGroup.add(woolBody);

      // Head: bare tan blocky head framed by recessed 3D outer wool hood (NO protruding snout!)
      const head = new THREE.Group();
      head.position.set(0, 0.96, 0.56);
      const bareHead = boxWithFrontFace(0.38, 0.38, 0.46, skinMat, faceMat, skinMat, skinMat);
      bareHead.position.set(0, 0, 0.14);
      const woolHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.42), woolMat);
      woolHood.position.set(0, 0.02, 0.08);
      head.add(bareHead, woolHood);
      modelGroup.add(head);
      animParts.head = head;

      // 4 Authentic Minecraft Sheep legs: white wool upper cuff + slender bare tan lower leg!
      const legs: THREE.Group[] = [];
      [0.34, -0.34].forEach((z) => {
        [-0.2, 0.2].forEach((x) => {
          const p = new THREE.Group();
          p.position.set(x, 0.52, z);
          const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), woolMat);
          cuff.position.y = -0.12;
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.17), skinMat);
          leg.position.y = -0.37;
          p.add(cuff, leg);
          modelGroup.add(p);
          legs.push(p);
        });
      });
      animParts.legs = legs;
    } else if (
      mobId === 'horse' ||
      mobId === 'donkey' ||
      mobId === 'mule' ||
      mobId === 'skeleton-horse'
    ) {
      // Authentic Minecraft Equine (Horse, Donkey, Mule, Skeleton Horse) —
      // Real Minecraft Horse proportions: long 10x10x22px torso, DEEP forward-angled neck (preserved inside
      // child neckTilt so animParts.head NEVER resets it vertical!), downward-sloping matching-color Horse skull
      // & tapered muzzle with SIDE-SET eyes (NOT a Llama!), slender tall legs with hooves, flowing tail,
      // and hollow dark-interior 3D arched ribcage for Skeleton Horse!
      const isSkel = mobId === 'skeleton-horse';
      const isLongEar = mobId === 'donkey' || mobId === 'mule';
      const boneMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0xe2e4dc, 'stone', 851),
      });
      const boneShadeMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0xc7ccd1, 'stone', 852),
      });
      const hollowMat = new THREE.MeshLambertMaterial({ color: 0x1a1e24 });
      const hoofMat = new THREE.MeshLambertMaterial({ color: isSkel ? 0x64748b : 0x261a14 });
      const sideEyeMat = new THREE.MeshLambertMaterial({ color: isSkel ? 0x0f1216 : 0x161210 });
      const eyeGlintMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

      if (isSkel) {
        // Hollow recessed dark core framed by crisp bleached-ivory spine, 6 arched 3D rib pairs,
        // collar arch & pelvis (NO solid grey chest cube!)
        const hollowCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 1.06), hollowMat);
        hollowCore.position.set(0, 0.94, 0);
        const spineBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.32), boneMat);
        spineBar.position.set(0, 1.18, 0);
        const sternum = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.02), boneShadeMat);
        sternum.position.set(0, 0.72, 0.06);
        const shoulderArch = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.16), boneMat);
        shoulderArch.position.set(0, 1.08, 0.56);
        const pelvisBone = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.22), boneMat);
        pelvisBone.position.set(0, 1.02, -0.56);
        modelGroup.add(hollowCore, spineBar, sternum, shoulderArch, pelvisBone);

        // 6 sculpted curved ivory ribs wrapping both flanks!
        for (let i = 0; i < 6; i++) {
          const rz = 0.44 - i * 0.17;
          const ribH = 0.44 - i * 0.015;
          ([-1, 1] as const).forEach((side) => {
            const ribSide = new THREE.Mesh(new THREE.BoxGeometry(0.065, ribH, 0.075), boneMat);
            ribSide.position.set(side * 0.26, 0.96, rz);
            const ribTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.075), boneMat);
            ribTop.position.set(side * 0.14, 1.16, rz);
            const ribBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.07), boneShadeMat);
            ribBot.position.set(side * 0.13, 0.74, rz);
            modelGroup.add(ribSide, ribTop, ribBot);
          });
        }
      } else {
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 1.36), primaryMat);
        torso.position.set(0, 0.96, 0);
        modelGroup.add(torso);
      }

      // Outer neckPivot receives gentle animParts.head nod/look while child neckTilt keeps the
      // TRUE forward-leaning Minecraft Horse neck & downward-sloping Horse head permanently intact!
      const neckPivot = new THREE.Group();
      neckPivot.position.set(0, 1.04, 0.54);

      const neckTilt = new THREE.Group();
      neckTilt.rotation.x = 0.46; // authentic forward-leaning Minecraft Horse neck!

      if (isSkel) {
        // Deep sculpted cervical spine + bone neck struts (NOT a thin llama pole!)
        const neckSpine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.28), boneMat);
        neckSpine.position.set(0, 0.34, 0);
        neckTilt.add(neckSpine);
        for (let v = 0; v < 4; v++) {
          const vert = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.34), boneShadeMat);
          vert.position.set(0, 0.12 + v * 0.16, -0.02);
          neckTilt.add(vert);
        }
      } else {
        // Real Minecraft Horse neck is DEEP front-to-back (4x12x7px proportions)!
        const neckMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.7, 0.4), primaryMat);
        neckMesh.position.set(0, 0.34, 0);
        const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.12), secondaryMat);
        mane.position.set(0, 0.36, -0.22);
        neckTilt.add(neckMesh, mane);
      }

      // Authentic Downward-Sloping Minecraft Horse Head + Tapered Matching Muzzle + SIDE-SET Eyes!
      const head = new THREE.Group();
      head.position.set(0, 0.68, 0.08);
      head.rotation.x = 0.48; // slopes cleanly downward from neck like a real Minecraft Horse!

      const headMat = isSkel ? boneMat : primaryMat;
      const muzzleMat = isSkel ? boneMat : primaryMat;
      const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.4), headMat);
      cranium.position.set(0, 0.04, 0.06);

      // Matching-color tapered Horse muzzle (NO contrasting dark grey llama nose!)
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.21, 0.34), muzzleMat);
      muzzle.position.set(0, -0.03, 0.38);

      // Subtle white forehead blaze strip on Horse
      if (mobId === 'horse') {
        const blazeStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.16, 0.03),
          new THREE.MeshLambertMaterial({ color: 0xf5f5f4 })
        );
        blazeStrip.position.set(0, 0.09, 0.255);
        head.add(blazeStrip);
      }

      // Authentic SIDE-SET Equine Eyes on LEFT & RIGHT flanks of skull (exact Minecraft Horse!)
      ([-1, 1] as const).forEach((side) => {
        const eyeBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, isSkel ? 0.11 : 0.08, isSkel ? 0.12 : 0.09),
          sideEyeMat
        );
        eyeBox.position.set(side * 0.15, 0.08, 0.11);
        head.add(eyeBox);
        if (!isSkel) {
          const glint = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.03, 0.03), eyeGlintMat);
          glint.position.set(side * 0.151, 0.1, 0.135);
          head.add(glint);
        }
      });

      // Crisp dark nostrils at tip of snout (+ bone lower jaw on Skeleton Horse)
      const nosMat = new THREE.MeshLambertMaterial({ color: isSkel ? 0x14171c : 0x261a14 });
      const nL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), nosMat);
      nL.position.set(-0.065, 0.01, 0.55);
      const nR = nL.clone();
      nR.position.x = 0.065;
      head.add(nL, nR);

      if (isSkel) {
        const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.32), boneShadeMat);
        jaw.position.set(0, -0.17, 0.34);
        head.add(jaw);
      }

      // Pointed Horse (or long Donkey/Mule) Ears angled slightly back!
      const earH = isLongEar ? 0.36 : 0.19;
      const earMat = isSkel ? boneMat : secondaryMat;
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.075, earH, 0.075), earMat);
      eL.position.set(-0.1, 0.21 + earH / 2 - 0.04, -0.08);
      eL.rotation.x = -0.22;
      const eR = eL.clone();
      eR.position.x = 0.1;
      head.add(cranium, muzzle, eL, eR);

      neckTilt.add(head);
      neckPivot.add(neckTilt);
      modelGroup.add(neckPivot);
      animParts.head = neckPivot;

      // Flowing angled Horse Tail
      const tail = new THREE.Group();
      tail.position.set(0, 1.08, -0.68);
      const tMesh = new THREE.Mesh(
        new THREE.BoxGeometry(isSkel ? 0.08 : 0.14, 0.62, isSkel ? 0.08 : 0.14),
        isSkel ? boneMat : secondaryMat
      );
      tMesh.position.set(0, -0.28, -0.1);
      tMesh.rotation.x = 0.36;
      tail.add(tMesh);
      modelGroup.add(tail);
      animParts.tail = tail;

      // 4 Tall Slender Horse Legs + Hooves!
      const legs: THREE.Group[] = [];
      [0.48, -0.48].forEach((z) => {
        [-0.21, 0.21].forEach((x) => {
          const p = new THREE.Group();
          p.position.set(x, 0.74, z);
          const upper = new THREE.Mesh(
            new THREE.BoxGeometry(isSkel ? 0.11 : 0.16, 0.62, isSkel ? 0.11 : 0.16),
            isSkel ? boneMat : primaryMat
          );
          upper.position.y = -0.31;
          const hoof = new THREE.Mesh(
            new THREE.BoxGeometry(isSkel ? 0.12 : 0.17, 0.12, isSkel ? 0.12 : 0.17),
            hoofMat
          );
          hoof.position.y = -0.68;
          p.add(upper, hoof);
          modelGroup.add(p);
          legs.push(p);
        });
      });
      animParts.legs = legs;
    } else if (mobId === 'camel') {
      // Authentic Minecraft Camel: long U-curved desert neck, sleepy head, side-flapping ears & central hump!
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 1.24), primaryMat);
      torso.position.set(0, 1.02, 0);
      const hump = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.58), secondaryMat);
      hump.position.set(0, 1.44, -0.02);
      modelGroup.add(torso, hump);

      // Iconic Low Sweeping U-Curved Camel Neck!
      const neckLow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.44), primaryMat);
      neckLow.position.set(0, 0.94, 0.78);
      const neckUp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.74, 0.26), primaryMat);
      neckUp.position.set(0, 1.26, 0.92);
      modelGroup.add(neckLow, neckUp);

      const head = new THREE.Group();
      head.position.set(0, 1.66, 0.96);
      const skull = boxWithFrontFace(0.36, 0.34, 0.44, primaryMat, faceMat);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), secondaryMat);
      muzzle.position.set(0, -0.04, 0.36);
      // Small side-flapping Camel ears!
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.1), secondaryMat);
      eL.position.set(-0.24, 0.12, -0.06);
      const eR = eL.clone();
      eR.position.x = 0.24;
      head.add(skull, muzzle, eL, eR);
      modelGroup.add(head);
      animParts.head = head;

      const tail = new THREE.Group();
      tail.position.set(0, 1.04, -0.62);
      const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.09), secondaryMat);
      tMesh.position.set(0, -0.2, -0.04);
      tail.add(tMesh);
      modelGroup.add(tail);
      animParts.tail = tail;

      const legs: THREE.Group[] = [];
      [0.44, -0.44].forEach((z) => {
        [-0.22, 0.22].forEach((x) => {
          const p = new THREE.Group();
          p.position.set(x, 0.78, z);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), primaryMat);
          m.position.y = -0.39;
          p.add(m);
          modelGroup.add(p);
          legs.push(p);
        });
      });
      animParts.legs = legs;
    } else {
      const bodyW = isFrog
        ? 0.72
        : isSniffer
          ? 0.92
          : isRavager
            ? 0.86
            : isFox || isOcelot
              ? 0.44
              : isRabbit
                ? 0.42
                : 0.66;
      const bodyH = isFrog ? 0.36 : isTurtle ? 0.28 : isFox || isOcelot ? 0.38 : isRavager ? 0.74 : 0.54;
      const bodyL = isFox || isOcelot ? 0.88 : isRabbit ? 0.58 : isSniffer ? 1.24 : 1.02;
      const bodyY = isFrog ? 0.32 : isTurtle ? 0.28 : isFox || isOcelot ? 0.48 : isRabbit ? 0.36 : 0.76;

      const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), bodyTexMat);
      body.position.set(0, bodyY, 0);
      modelGroup.add(body);

      // Species torso overlays
      if (cfg.feature === 'shell') {
        const shell = new THREE.Mesh(
          new THREE.BoxGeometry(bodyW + 0.16, isTurtle ? 0.24 : 0.36, bodyL + 0.1),
          bodyTexMat
        );
        shell.position.set(0, bodyY + (isTurtle ? 0.14 : 0.12), 0);
        modelGroup.add(shell);
      } else if (cfg.feature === 'hump') {
        const hump = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.54), secondaryMat);
        hump.position.set(0, bodyY + 0.42, -0.05);
        modelGroup.add(hump);
      } else if (isMooshroom) {
        // Pink udder underneath + red spotted mushrooms on back (real Minecraft Mooshroom!)
        const udder = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.12, 0.28),
          new THREE.MeshLambertMaterial({ color: 0xe6a1b0 })
        );
        udder.position.set(0, bodyY - bodyH / 2 - 0.05, -0.24);
        modelGroup.add(udder);
        const stemMat = new THREE.MeshLambertMaterial({ color: 0xebe6df });
        [
          [-0.14, bodyY + 0.28, 0.2],
          [0.14, bodyY + 0.28, -0.22],
        ].forEach(([mx, my, mz]) => {
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), stemMat);
          stem.position.set(mx, my + 0.1, mz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), accentMat);
          cap.position.set(mx, my + 0.24, mz);
          modelGroup.add(stem, cap);
        });
      } else if (isPanda) {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(bodyW + 0.04, bodyH + 0.04, 0.34),
          secondaryMat
        );
        band.position.set(0, bodyY, 0.26);
        modelGroup.add(band);
      } else if (mobId === 'llama') {
        const carpet = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.42, 0.52), accentMat);
        carpet.position.set(0, bodyY + 0.08, -0.02);
        modelGroup.add(carpet);
      } else if (isSniffer) {
        const moss = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.22, bodyL + 0.06), secondaryMat);
        moss.position.set(0, bodyY + 0.28, 0);
        modelGroup.add(moss);
      } else if (isHoglin) {
        // Bristly pale dorsal mane along Hoglin's back!
        const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.88), accentMat);
        mane.position.set(0, bodyY + bodyH / 2 + 0.1, 0.04);
        modelGroup.add(mane);
      }

      // Head + neck
      const head = new THREE.Group();
      const isTall = cfg.feature === 'tall' || cfg.feature === 'hump' || isEquine;
      if (isTall) {
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), primaryMat);
        neck.position.set(0, bodyY + 0.42, 0.46);
        neck.rotation.x = mobId === 'llama' ? 0.04 : 0.28;
        modelGroup.add(neck);
        if (mobId === 'horse' || mobId === 'donkey' || mobId === 'mule') {
          const mane = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.12), secondaryMat);
          mane.position.set(0, bodyY + 0.46, 0.29);
          mane.rotation.x = 0.28;
          modelGroup.add(mane);
        }
        head.position.set(0, bodyY + 0.78, mobId === 'llama' ? 0.52 : 0.62);
      } else {
        head.position.set(0, bodyY + (isFrog ? 0.12 : isRavager ? 0.22 : 0.16), bodyL / 2 + 0.08);
      }

      const headW = isFrog
        ? 0.68
        : isPanda
          ? 0.54
          : isRavager
            ? 0.62
            : isHoglin
              ? 0.6
              : isFox || isOcelot
                ? 0.36
                : isRabbit
                  ? 0.32
                  : isGoat
                    ? 0.38
                    : 0.46;
      const headH = isFrog
        ? 0.3
        : isPanda
          ? 0.48
          : isRavager
            ? 0.64
            : isHoglin
              ? 0.46
              : isFox || isOcelot
                ? 0.3
                : isRabbit
                  ? 0.3
                  : 0.44;
      const headD = isFrog ? 0.52 : isEquine ? 0.44 : isGoat ? 0.52 : 0.42;

      const headSideMat =
        isPanda || isPolarBear || isMooshroom || isGoat || isTurtle ? primaryMat : secondaryMat;
      const skull = boxWithFrontFace(headW, headH, headD, headSideMat, faceMat);
      if (isHoglin) skull.rotation.x = 0.42;
      head.add(skull);

      // ONLY give protruding snouts to mobs that actually have one in real Minecraft —
      // positioned cleanly BELOW the eyes so they NEVER cover the face!
      if (isEquine) {
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), primaryMat);
        snout.position.set(0, -0.1, headD / 2 + 0.12);
        head.add(snout);
      } else if (isFox || isOcelot) {
        const snout = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.11, 0.16),
          isOcelot ? new THREE.MeshLambertMaterial({ color: 0xfef3c7 }) : primaryMat
        );
        snout.position.set(0, -0.09, headD / 2 + 0.07);
        const tip = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.05, 0.04),
          new THREE.MeshLambertMaterial({ color: isOcelot ? 0xf472b6 : 0x18181b })
        );
        tip.position.set(0, -0.07, headD / 2 + 0.16);
        head.add(snout, tip);
      } else if (isPolarBear) {
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), primaryMat);
        snout.position.set(0, -0.1, headD / 2 + 0.07);
        const nose = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.06, 0.04),
          new THREE.MeshLambertMaterial({ color: 0x18181b })
        );
        nose.position.set(0, -0.06, headD / 2 + 0.16);
        head.add(snout, nose);
      } else if (isSniffer) {
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.16), accentMat);
        snout.position.set(0, -0.1, headD / 2 + 0.07);
        head.add(snout);
      } else if (isGoat) {
        // Goat chin goatee beard!
        const beard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), secondaryMat);
        beard.position.set(0, -headH / 2 - 0.06, headD / 2 - 0.06);
        head.add(beard);
      } else if (isFrog) {
        // Bulging top-set 3D Frog eyes!
        [-0.22, 0.22].forEach((ex) => {
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.16), primaryMat);
          bulb.position.set(ex, 0.2, 0.12);
          const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), eyeMat);
          pupil.position.set(ex, 0.21, 0.19);
          head.add(bulb, pupil);
        });
      }

      // Horns, Tusks, or Ears!
      if (cfg.feature === 'horns' || isMooshroom) {
        const hornW = isMooshroom ? 0.065 : isGoat ? 0.065 : 0.1;
        const hornH = isMooshroom ? 0.16 : isGoat ? 0.32 : isHoglin ? 0.36 : 0.38;
        const hornMat = isMooshroom
          ? new THREE.MeshLambertMaterial({ color: 0x9e9589 })
          : accentMat;
        const hL = new THREE.Mesh(new THREE.BoxGeometry(hornW, hornH, hornW), hornMat);
        if (isHoglin) {
          hL.position.set(-0.3, -0.04, 0.24);
          hL.rotation.set(0.45, 0, 0.55);
        } else if (isRavager) {
          hL.position.set(-0.32, 0.22, 0.18);
          hL.rotation.set(0.75, 0, 0.22);
        } else if (isGoat) {
          hL.position.set(-0.1, 0.34, -0.02);
          hL.rotation.x = -0.15;
        } else {
          hL.position.set(-0.24, 0.24, 0.04);
          hL.rotation.z = 0.12;
        }
        const hR = hL.clone();
        hR.position.x = -hL.position.x;
        hR.rotation.z = -hL.rotation.z;
        head.add(hL, hR);
      } else if (cfg.feature === 'ears' || isEquine) {
        const earH = isRabbit
          ? 0.42
          : mobId === 'donkey' || mobId === 'mule' || mobId === 'llama'
            ? 0.34
            : isPanda || isPolarBear
              ? 0.13
              : isSniffer
                ? 0.34
                : 0.2;
        const earW = isPanda || isPolarBear ? 0.15 : isSniffer ? 0.1 : 0.1;
        const earMat = isPanda || isFox ? secondaryMat : primaryMat;
        const eL = new THREE.Mesh(new THREE.BoxGeometry(earW, earH, 0.08), earMat);
        eL.position.set(
          -(headW / 2 - (isSniffer ? -0.04 : 0.04)),
          isSniffer ? -0.02 : headH / 2 + earH / 2 - 0.04,
          isSniffer ? 0.04 : -0.02
        );
        if (isSniffer) eL.rotation.z = 0.22;
        const eR = eL.clone();
        eR.position.x = -eL.position.x;
        if (isSniffer) eR.rotation.z = -0.22;
        head.add(eL, eR);
      }

      modelGroup.add(head);
      animParts.head = head;

      // Articulated Tails for Fox, Ocelot, Rabbit, Equine, Mooshroom!
      if (isFox || isOcelot) {
        const tail = new THREE.Group();
        tail.position.set(0, bodyY + 0.02, -(bodyL / 2));
        const tMesh = new THREE.Mesh(
          new THREE.BoxGeometry(isFox ? 0.22 : 0.1, isFox ? 0.22 : 0.1, 0.56),
          primaryMat
        );
        tMesh.position.set(0, 0, -0.26);
        tail.add(tMesh);
        if (isFox) {
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.23, 0.18), secondaryMat);
          tip.position.set(0, 0, -0.5);
          tail.add(tip);
        }
        modelGroup.add(tail);
        animParts.tail = tail;
      } else if (isRabbit) {
        const puff = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), secondaryMat);
        puff.position.set(0, bodyY + 0.02, -(bodyL / 2 + 0.06));
        modelGroup.add(puff);
      } else if (isEquine || isMooshroom) {
        const tail = new THREE.Group();
        tail.position.set(0, bodyY + 0.14, -(bodyL / 2));
        const tMesh = new THREE.Mesh(
          new THREE.BoxGeometry(isMooshroom ? 0.08 : 0.14, isMooshroom ? 0.36 : 0.5, 0.12),
          isMooshroom ? primaryMat : secondaryMat
        );
        tMesh.position.set(0, -0.2, -0.05);
        tMesh.rotation.x = 0.24;
        tail.add(tMesh);
        modelGroup.add(tail);
        animParts.tail = tail;
      }

      // Legs (or Turtle Flippers / 6 Sniffer Legs!)
      if (isTurtle) {
        const legs = [
          [-0.44, 0.3],
          [0.44, 0.3],
          [-0.42, -0.34],
          [0.42, -0.34],
        ].map(([x, z]) => {
          const p = new THREE.Group();
          p.position.set(x, 0.2, z);
          const f = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.22), primaryMat);
          f.position.x = x < 0 ? -0.14 : 0.14;
          p.add(f);
          modelGroup.add(p);
          return p;
        });
        animParts.legs = legs;
      } else {
        const legH = isTall
          ? 0.68
          : isFrog
            ? 0.24
            : isFox || isOcelot
              ? 0.34
              : isRabbit
                ? 0.26
                : 0.5;
        const legW = isFox || isOcelot || isRabbit ? 0.12 : isSniffer || isRavager ? 0.24 : 0.2;
        const legMat = isPanda || isFox || isEquine ? secondaryMat : primaryMat;
        const zPositions = isSniffer ? [0.42, 0.0, -0.42] : [bodyL * 0.34, -bodyL * 0.34];
        const legs: THREE.Group[] = [];
        zPositions.forEach((z) => {
          [-bodyW * 0.32, bodyW * 0.32].forEach((x) => {
            const p = new THREE.Group();
            p.position.set(x, legH, z);
            const m = new THREE.Mesh(new THREE.BoxGeometry(legW, legH, legW), legMat);
            m.position.y = -legH / 2;
            p.add(m);
            modelGroup.add(p);
            legs.push(p);
          });
        });
        animParts.legs = legs;
      }
    }
  } else if (arch === 'biped') {
    const isSculk = cfg.feature === 'sculk';
    const isIllagerOrTrader =
      mobId === 'pillager' ||
      mobId === 'vindicator' ||
      mobId === 'evoker' ||
      mobId === 'witch' ||
      mobId === 'wandering-trader';
    const isPiglin =
      mobId === 'piglin' || mobId === 'piglin-brute' || mobId === 'zombified-piglin';
    const isSnowGolem = mobId === 'snow-golem';
    const isCreaking = mobId === 'creaking';

    if (isSnowGolem) {
      // Authentic stacked Snow Golem with lower snow block + middle snow block + Pumpkin head + stick arms!
      const baseSnow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.72), primaryMat);
      baseSnow.position.y = 0.34;
      const midSnow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.6, 0.58), bodyTexMat);
      midSnow.position.y = 0.96;
      modelGroup.add(baseSnow, midSnow);

      const head = new THREE.Group();
      head.position.set(0, 1.26, 0);
      const pumpkin = boxWithFrontFace(0.54, 0.54, 0.54, secondaryMat, faceMat, secondaryMat, secondaryMat);
      pumpkin.position.y = 0.27;
      head.add(pumpkin);
      modelGroup.add(head);
      animParts.head = head;

      // Thin wooden stick arms
      const stickMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
      const arms = ([-1, 1] as const).map((side) => {
        const p = new THREE.Group();
        p.position.set(side * 0.3, 1.12, 0);
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.08), stickMat);
        stick.position.set(side * 0.26, -0.04, 0);
        stick.rotation.z = side * -0.25;
        p.add(stick);
        modelGroup.add(p);
        return p;
      });
      animParts.arms = arms;
    } else {
      const bodyW = isSculk ? 0.88 : isCreaking ? 0.44 : 0.52;
      const bodyH = isSculk ? 0.86 : isCreaking ? 0.94 : 0.78;
      const bodyY = isCreaking ? 1.22 : 1.06;

      const isTraderOrWitch = mobId === 'wandering-trader' || mobId === 'witch';
      const usesCrossedArms = isTraderOrWitch || mobId === 'evoker';
      const villagerSkinMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0xc99c77, 'skin', 860),
      });
      const illagerSkinMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0x8f969c, 'skin', 861),
      });
      const bootMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(0x3b2618, 'cloth', 862),
      });
      const piglinSkinMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(
          mobId === 'zombified-piglin' ? 0xd6969d : 0xe8a88a,
          'skin',
          863
        ),
      });
      const piglinTunicMat = new THREE.MeshLambertMaterial({
        map: getPixelShadedTexture(
          mobId === 'piglin-brute'
            ? 0x242028
            : mobId === 'zombified-piglin'
              ? 0x62432c
              : 0x4e2d1a,
          'cloth',
          864
        ),
      });
      const goldBracerMat = new THREE.MeshLambertMaterial({
        color: 0xfacc15,
        emissive: 0x854d0e,
        emissiveIntensity: 0.22,
      });

      const body = boxWithFrontFace(
        bodyW,
        bodyH,
        isSculk ? 0.46 : 0.34,
        isIllagerOrTrader || isPiglin ? bodyTexMat : primaryMat,
        bodyTexMat
      );
      body.position.set(0, bodyY, 0);
      modelGroup.add(body);

      if (isIllagerOrTrader) {
        // Long layered Villager/Illager robe skirt (matches real Minecraft robe!)
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.37), bodyTexMat);
        skirt.position.set(0, 0.58, 0);
        modelGroup.add(skirt);
      }

      if (isSculk) {
        const heart = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.48), accentMat);
        heart.position.set(0, bodyY + 0.02, 0.01);
        modelGroup.add(heart);
        animParts.wardenHeart = heart;
      }

      // Head
      const head = new THREE.Group();
      head.position.set(0, bodyY + bodyH / 2 + 0.02, 0);
      const headH = isIllagerOrTrader ? 0.62 : isCreaking ? 0.62 : 0.5;
      const headW = isSculk ? 0.62 : isCreaking ? 0.44 : 0.5;
      const headSideMat = isTraderOrWitch
        ? villagerSkinMat
        : isIllagerOrTrader
          ? illagerSkinMat
          : isPiglin
            ? piglinSkinMat
            : secondaryMat;
      const skull = boxWithFrontFace(headW, headH, 0.5, headSideMat, faceMat);
      skull.position.y = headH / 2;
      head.add(skull);

      if (isIllagerOrTrader) {
        // Authentic hanging Villager/Illager 3D nose!
        const nose = new THREE.Mesh(
          new THREE.BoxGeometry(0.125, 0.25, 0.13),
          isTraderOrWitch ? villagerSkinMat : illagerSkinMat
        );
        nose.position.set(0, 0.13, 0.29);
        head.add(nose);
        if (mobId === 'witch') {
          const wart = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, 0.05, 0.05),
            new THREE.MeshLambertMaterial({ color: 0x3f6212 })
          );
          wart.position.set(0.04, 0.09, 0.35);
          head.add(wart);
        }
      }

      if (isPiglin) {
        // Authentic Minecraft Piglin: protruding 3D snout with nostrils + ivory tusks + floppy peach-pink ears!
        const snoutGroup = new THREE.Group();
        snoutGroup.position.set(0, 0.15, 0.27);
        const snoutBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.08), piglinSkinMat);
        const nosMat = new THREE.MeshLambertMaterial({ color: 0x4a231c });
        const nL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.03), nosMat);
        nL.position.set(-0.06, 0, 0.04);
        const nR = nL.clone();
        nR.position.x = 0.06;
        const tuskMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
        const tL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.045), tuskMat);
        tL.position.set(-0.13, -0.04, 0.02);
        const tR = tL.clone();
        tR.position.x = 0.13;
        snoutGroup.add(snoutBox, nL, nR, tL, tR);
        head.add(snoutGroup);

        const makeEar = (side: -1 | 1) => {
          const ep = new THREE.Group();
          ep.position.set(side * 0.26, 0.36, 0);
          const em = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.2), piglinSkinMat);
          em.position.y = -0.12;
          em.rotation.z = side * 0.38;
          ep.add(em);
          return ep;
        };
        const earL = makeEar(-1);
        const earR = makeEar(1);
        head.add(earL, earR);
        animParts.ears = [earL, earR];
      }

      if (cfg.feature === 'hat') {
        if (mobId === 'wandering-trader') {
          // Authentic Minecraft Wandering Trader Blue Hood wrapping top, sides & back with Gold trim!
          const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), primaryMat);
          hoodTop.position.set(0, headH + 0.03, -0.02);
          const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, headH + 0.04, 0.12), primaryMat);
          hoodBack.position.set(0, headH / 2, -0.25);
          const hoodSideL = new THREE.Mesh(new THREE.BoxGeometry(0.09, headH + 0.02, 0.44), primaryMat);
          hoodSideL.position.set(-0.26, headH / 2, -0.06);
          const hoodSideR = hoodSideL.clone();
          hoodSideR.position.x = 0.26;
          const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), secondaryMat);
          goldTrim.position.set(0, headH - 0.02, -0.01);
          head.add(hoodTop, hoodBack, hoodSideL, hoodSideR, goldTrim);
        } else {
          // Crooked multi-tier Witch Hat with emerald buckle band!
          const brim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), secondaryMat);
          brim.position.y = headH + 0.02;
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), accentMat);
          band.position.y = headH + 0.1;
          const cone1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.44), secondaryMat);
          cone1.position.set(0, headH + 0.24, -0.03);
          cone1.rotation.x = -0.1;
          const cone2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), secondaryMat);
          cone2.position.set(0, headH + 0.44, -0.1);
          cone2.rotation.x = -0.22;
          head.add(brim, band, cone1, cone2);
        }
      } else if (isSculk) {
        ([-1, 1] as const).forEach((side) => {
          const antler = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.1), accentMat);
          antler.position.set(side * 0.4, 0.42, 0);
          antler.rotation.z = side * -0.25;
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), primaryMat);
          rib.position.set(side * 0.39, 0.42, 0);
          head.add(antler, rib);
        });
      }
      modelGroup.add(head);
      animParts.head = head;

      // Arms: Authentic 3-Part Villager Crossed Sleeves for Wandering Trader, Witch & Evoker!
      if (usesCrossedArms) {
        const crossed = new THREE.Group();
        crossed.position.set(0, 1.32, 0.04);
        const sleeveGeo = new THREE.BoxGeometry(0.22, 0.46, 0.22);
        const sL = new THREE.Mesh(sleeveGeo, primaryMat);
        sL.position.set(-0.35, -0.14, 0.14);
        sL.rotation.x = -Math.PI * 0.25;
        const sR = new THREE.Mesh(sleeveGeo, primaryMat);
        sR.position.set(0.35, -0.14, 0.14);
        sR.rotation.x = -Math.PI * 0.25;
        const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.23, 0.23), primaryMat);
        cuff.position.set(0, -0.28, 0.27);
        crossed.add(sL, sR, cuff);
        if (mobId === 'wandering-trader' || mobId === 'evoker') {
          const cuffTrim = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, 0.06, 0.25),
            new THREE.MeshLambertMaterial({ color: 0xfacc15 })
          );
          cuffTrim.position.set(0, -0.28, 0.27);
          crossed.add(cuffTrim);
        }
        modelGroup.add(crossed);
      } else {
        const makeArm = (side: -1 | 1) => {
          const p = new THREE.Group();
          p.position.set(side * (bodyW / 2 + 0.14), bodyY + bodyH / 2 - 0.08, 0);
          const armH = isSculk ? 1.12 : isCreaking ? 1.08 : 0.74;
          const armW = isSculk ? 0.28 : isCreaking ? 0.16 : 0.22;
          const armBaseMat = isPiglin ? piglinSkinMat : primaryMat;
          const m = new THREE.Mesh(new THREE.BoxGeometry(armW, armH, armW), armBaseMat);
          m.position.y = -(armH / 2) + 0.06;
          p.add(m);
          if (isPiglin) {
            if (mobId === 'piglin' || mobId === 'piglin-brute') {
              const sleeve = new THREE.Mesh(
                new THREE.BoxGeometry(armW + 0.02, 0.3, armW + 0.02),
                piglinTunicMat
              );
              sleeve.position.y = -0.08;
              p.add(sleeve);
            }
            if (mobId === 'piglin-brute' && side === -1) {
              // Iconic Piglin Brute gleaming golden forearm bracer!
              const bracer = new THREE.Mesh(
                new THREE.BoxGeometry(armW + 0.03, 0.22, armW + 0.03),
                goldBracerMat
              );
              bracer.position.y = -0.42;
              p.add(bracer);
            } else if (mobId === 'zombified-piglin') {
              // Rotten green moss patch on Zombified Piglin forearm
              const rotPatch = new THREE.Mesh(
                new THREE.BoxGeometry(armW + 0.015, 0.2, armW + 0.015),
                new THREE.MeshLambertMaterial({ color: 0x5c7a38 })
              );
              rotPatch.position.y = side === 1 ? -0.34 : -0.18;
              p.add(rotPatch);
            }
          }
          if (side === 1 && (cfg.feature === 'axe' || cfg.feature === 'crossbow' || mobId === 'zombified-piglin')) {
            const handleMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
            const metalMat =
              mobId === 'piglin-brute' || mobId === 'zombified-piglin'
                ? new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.2 })
                : new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

            const wepGroup = new THREE.Group();
            wepGroup.position.set(0, -0.62, 0.14);

            if (cfg.feature === 'axe') {
              const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), handleMat);
              handle.position.set(0, 0.1, 0.16);
              handle.rotation.x = Math.PI * 0.38;
              const headBlade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.22), metalMat);
              headBlade.position.set(0, 0.18, 0.34);
              wepGroup.add(handle, headBlade);
            } else if (mobId === 'zombified-piglin') {
              const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.18), handleMat);
              const guard = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.06), metalMat);
              guard.position.z = 0.1;
              const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.56), metalMat);
              blade.position.z = 0.4;
              wepGroup.add(grip, guard, blade);
            } else {
              const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.44), handleMat);
              stock.position.z = 0.18;
              const bowBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.07), handleMat);
              bowBar.position.z = 0.32;
              const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.46), metalMat);
              bolt.position.set(0, 0.05, 0.26);
              wepGroup.add(stock, bowBar, bolt);
            }
            p.add(wepGroup);
          }
          return p;
        };
        const arms = [makeArm(-1), makeArm(1)];
        arms.forEach((a) => modelGroup.add(a));
        animParts.arms = arms;
      }

      // Legs (Authentic dark leather/charcoal pants for Piglins, dark boots for Villagers/Illagers — NO yellow/neon legs!)
      const legH = isCreaking ? 0.82 : 0.68;
      const legMat = isIllagerOrTrader
        ? bootMat
        : mobId === 'zombified-piglin'
          ? piglinSkinMat
          : isPiglin
            ? piglinTunicMat
            : secondaryMat;
      const legs = [-0.15, 0.15].map((x) => {
        const p = new THREE.Group();
        p.position.set(x, legH, 0);
        const legW = isSculk ? 0.3 : isCreaking ? 0.16 : 0.23;
        const m = new THREE.Mesh(new THREE.BoxGeometry(legW, legH, 0.23), legMat);
        m.position.y = -legH / 2;
        p.add(m);
        if (mobId === 'zombified-piglin') {
          // Tattered brown leather loincloth wrap at top of legs + rotten green shin cuff
          const clothTop = new THREE.Mesh(new THREE.BoxGeometry(legW + 0.02, 0.24, 0.25), piglinTunicMat);
          clothTop.position.y = -0.12;
          p.add(clothTop);
        } else if (mobId === 'piglin' || mobId === 'piglin-brute') {
          const boot = new THREE.Mesh(new THREE.BoxGeometry(legW + 0.015, 0.18, 0.245), bootMat);
          boot.position.y = -legH + 0.09;
          p.add(boot);
        }
        modelGroup.add(p);
        return p;
      });
      animParts.legs = legs;
    }
  } else if (arch === 'arachnid') {
    const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), primaryMat);
    thorax.position.set(0, 0.48, 0.12);
    const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.88), bodyTexMat);
    abdomen.position.set(0, 0.56, -0.58);
    const head = new THREE.Group();
    head.position.set(0, 0.48, 0.54);
    const skull = boxWithFrontFace(0.5, 0.44, 0.46, primaryMat, faceMat);
    head.add(skull);
    modelGroup.add(thorax, abdomen, head);
    animParts.head = head;

    // 8 jointed spider legs
    const legs: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const zOff = 0.28 - i * 0.22;
      ([-1, 1] as const).forEach((side) => {
        const p = new THREE.Group();
        p.position.set(side * 0.3, 0.48, zOff);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.11), primaryMat);
        upper.position.set(side * 0.22, 0.06, 0);
        upper.rotation.z = side * 0.32;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.1), secondaryMat);
        lower.position.set(side * 0.52, -0.18, 0);
        lower.rotation.z = side * -0.78;
        p.add(upper, lower);
        modelGroup.add(p);
        legs.push(p);
      });
    }
    animParts.legs = legs;
  } else if (arch === 'floating') {
    const isGhast = mobId === 'ghast';
    const isSquid = mobId === 'squid' || mobId === 'glow-squid';
    const isPhantom = mobId === 'phantom';
    const isBlaze = mobId === 'blaze';
    const isSpirit = mobId === 'allay' || mobId === 'vex';

    const core = new THREE.Group();
    core.position.set(0, isGhast ? 1.35 : 1.1, 0);

    const bw = isGhast ? 1.05 : isPhantom ? 0.52 : isSquid ? 0.58 : isSpirit ? 0.42 : 0.68;
    const bh = isGhast ? 1.05 : isPhantom ? 0.26 : isSquid ? 0.78 : isSpirit ? 0.42 : 0.68;
    const bd = isGhast ? 1.05 : isPhantom ? 0.88 : isSquid ? 0.58 : isSpirit ? 0.42 : 0.68;

    const body = boxWithFrontFace(bw, bh, bd, bodyTexMat, faceMat);
    core.add(body);

    if (isSpirit) {
      // Cute floating Allay / Vex little spirit torso & outstretched arms!
      const spiritBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.22), primaryMat);
      spiritBody.position.y = -0.38;
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.12), secondaryMat);
      armL.position.set(-0.2, -0.32, 0.12);
      armL.rotation.x = -0.6;
      const armR = armL.clone();
      armR.position.x = 0.2;
      core.add(spiritBody, armL, armR);
      if (mobId === 'vex') {
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.08), accentMat);
        sword.position.set(0.2, -0.32, 0.32);
        sword.rotation.x = Math.PI * 0.45;
        core.add(sword);
      }
    }

    if (cfg.feature === 'wings') {
      const wingSpan = isPhantom ? 1.18 : 0.78;
      const wingMat = isSpirit
        ? new THREE.MeshLambertMaterial({ color: cfg.accent, transparent: true, opacity: 0.7 })
        : secondaryMat;
      const wL = new THREE.Group();
      wL.position.set(-bw / 2, isSpirit ? -0.22 : 0.08, isSpirit ? -0.14 : 0);
      const wmL = new THREE.Mesh(new THREE.BoxGeometry(wingSpan, 0.06, isPhantom ? 0.64 : 0.42), wingMat);
      wmL.position.x = -wingSpan / 2;
      wL.add(wmL);
      const wR = new THREE.Group();
      wR.position.set(bw / 2, isSpirit ? -0.22 : 0.08, isSpirit ? -0.14 : 0);
      const wmR = new THREE.Mesh(new THREE.BoxGeometry(wingSpan, 0.06, isPhantom ? 0.64 : 0.42), wingMat);
      wmR.position.x = wingSpan / 2;
      wR.add(wmR);
      core.add(wL, wR);
      animParts.wings = [wL, wR];

      if (isPhantom) {
        const tail = new THREE.Group();
        tail.position.set(0, 0, -bd / 2);
        const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.68), secondaryMat);
        tMesh.position.z = -0.34;
        tail.add(tMesh);
        core.add(tail);
        animParts.tail = tail;
      }
    } else if (cfg.feature === 'tentacles') {
      const tList: THREE.Group[] = [];
      if (isGhast) {
        // Authentic 9 dangling Ghast tentacles in a 3x3 grid!
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const tp = new THREE.Group();
            tp.position.set(-0.34 + c * 0.34, -bh / 2, -0.34 + r * 0.34);
            const len = 0.62 + ((r + c) % 3) * 0.14;
            const tm = new THREE.Mesh(new THREE.BoxGeometry(0.13, len, 0.13), secondaryMat);
            tm.position.y = -len / 2;
            tp.add(tm);
            core.add(tp);
            tList.push(tp);
          }
        }
      } else {
        // 8 radial Squid / Glow Squid tentacles!
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const tp = new THREE.Group();
          tp.position.set(Math.cos(ang) * 0.22, -bh / 2, Math.sin(ang) * 0.22);
          const tm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.66, 0.1), secondaryMat);
          tm.position.y = -0.33;
          tp.add(tm);
          core.add(tp);
          tList.push(tp);
        }
      }
      animParts.tentacles = tList;
    } else if (isBlaze || cfg.feature === 'rods') {
      // 2 counter-rotating rings of 4 blazing golden Blaze Rods (8 total)!
      const orbit = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const rod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), accentMat);
        rod.position.set(Math.cos(ang) * 0.68, -0.12, Math.sin(ang) * 0.68);
        orbit.add(rod);
      }
      const orbitInner = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const rod = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), accentMat);
        rod.position.set(Math.cos(ang) * 0.44, -0.52, Math.sin(ang) * 0.44);
        orbitInner.add(rod);
      }
      core.add(orbit, orbitInner);
      animParts.orbit = orbit;
      animParts.orbitInner = orbitInner;
    }

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'aquatic') {
    const isAxolotl = mobId === 'axolotl';
    const isDolphin = mobId === 'dolphin';
    const isPuffer = mobId === 'pufferfish';

    const core = new THREE.Group();
    core.position.set(0, 0.85, 0);

    if (isPuffer) {
      const body = boxWithFrontFace(0.68, 0.68, 0.68, bodyTexMat, faceMat);
      core.add(body);
      [-0.38, 0.38].forEach((sx) => {
        [-0.2, 0.2].forEach((sy) => {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), accentMat);
          sp.position.set(sx, sy, 0);
          core.add(sp);
        });
      });
    } else if (mobId === 'tadpole') {
      // Tiny authentic oval Tadpole + thin long translucent wiggling tail!
      const body = boxWithFrontFace(0.28, 0.22, 0.34, bodyTexMat, faceMat);
      core.add(body);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.17);
      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.54), secondaryMat);
      tailFin.position.z = -0.27;
      tail.add(tailFin);
      core.add(tail);
      animParts.tail = tail;
    } else {
      const isSlimFish = mobId === 'cod' || mobId === 'salmon' || mobId === 'tropical-fish';
      const bw = isAxolotl ? 0.5 : isDolphin ? 0.5 : isSlimFish ? 0.18 : 0.34;
      const bh = isAxolotl ? 0.32 : isDolphin ? 0.46 : isSlimFish ? 0.34 : 0.36;
      const bd = isDolphin ? 1.24 : isSlimFish ? 0.82 : 0.94;
      const body = boxWithFrontFace(bw, bh, bd, bodyTexMat, faceMat);
      core.add(body);

      if (isSlimFish) {
        const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.46), secondaryMat);
        dorsal.position.set(0, bh / 2 + 0.08, -0.04);
        core.add(dorsal);
      }

      if (isDolphin) {
        // Dolphin rostrum snout + dorsal fin!
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.38), primaryMat);
        snout.position.set(0, -0.06, bd / 2 + 0.18);
        const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.28), accentMat);
        dorsal.position.set(0, bh / 2 + 0.14, 0.05);
        dorsal.rotation.x = -0.35;
        core.add(snout, dorsal);
      }

      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.24), secondaryMat);
      finL.position.set(-(bw / 2 + 0.14), -0.08, 0.14);
      const finR = finL.clone();
      finR.position.x = bw / 2 + 0.14;
      core.add(finL, finR);

      if (isAxolotl) {
        // 6 feathery branching pink Axolotl gills (3 per side) + 4 cute amphibian feet!
        ([-1, 1] as const).forEach((side) => {
          [-0.1, 0.02, 0.14].forEach((gy, gi) => {
            const frond = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.06), accentMat);
            frond.position.set(side * (bw / 2 + 0.12), gy, 0.3);
            frond.rotation.z = side * (gi - 1) * 0.35;
            core.add(frond);
          });
        });
        const topGill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), accentMat);
        topGill.position.set(0, bh / 2 + 0.08, 0.3);
        core.add(topGill);
      }

      const tail = new THREE.Group();
      tail.position.set(0, 0, -bd / 2);
      const tailFin = new THREE.Mesh(
        isDolphin ? new THREE.BoxGeometry(0.56, 0.08, 0.36) : new THREE.BoxGeometry(0.08, 0.38, 0.48),
        secondaryMat
      );
      tailFin.position.z = -0.24;
      tail.add(tailFin);
      core.add(tail);
      animParts.tail = tail;
    }

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'cube') {
    // Classic translucent Slime cube showing crisp inner eyes & mouth!
    const bounce = new THREE.Group();
    bounce.position.set(0, 0.54, 0);
    const outer = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.0, 1.0),
      new THREE.MeshLambertMaterial({
        color: cfg.primary,
        transparent: true,
        opacity: 0.62,
      })
    );
    const inner = boxWithFrontFace(0.72, 0.72, 0.72, secondaryMat, faceMat);
    bounce.add(outer, inner);
    modelGroup.add(bounce);
    animParts.bodyBounce = bounce;
  } else if (arch === 'guardian') {
    const core = new THREE.Group();
    core.position.set(0, 1.0, 0);
    const body = boxWithFrontFace(0.88, 0.88, 0.88, bodyTexMat, faceMat);
    core.add(body);

    const spikes: THREE.Mesh[] = [];
    [
      [0.48, 0.35, 0],
      [-0.48, 0.35, 0],
      [0.48, -0.35, 0],
      [-0.48, -0.35, 0],
      [0, 0.48, 0.25],
      [0, -0.48, 0.25],
      [0.35, 0, 0.44],
      [-0.35, 0, 0.44],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.13), secondaryMat);
      sp.position.set(sx, sy, sz);
      sp.lookAt(sx * 3, sy * 3, sz * 3);
      core.add(sp);
      spikes.push(sp);
    });

    const tail = new THREE.Group();
    tail.position.set(0, 0, -0.44);
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.56), primaryMat);
    tMesh.position.z = -0.28;
    const tFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.32), secondaryMat);
    tFin.position.z = -0.62;
    tail.add(tMesh, tFin);
    core.add(tail);

    modelGroup.add(core);
    animParts.bodyBounce = core;
    animParts.tail = tail;
    animParts.spikes = spikes;
  } else if (arch === 'shulker') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.96), bodyTexMat);
    base.position.y = 0.23;
    const innerHead = boxWithFrontFace(0.56, 0.56, 0.56, accentMat, faceMat);
    innerHead.position.y = 0.56;
    const lid = new THREE.Group();
    lid.position.y = 0.72;
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.52, 0.98), bodyTexMat);
    lid.add(lidMesh);
    modelGroup.add(base, innerHead, lid);
    animParts.shellLid = lid;
  } else if (arch === 'boss-wither') {
    // Authentic Terrifying Minecraft Wither Boss:
    // Charred T-shoulder crossbar supporting 3 menacing glowing-white-eyed skulls,
    // 3 sculpted charcoal-bone rib hoops wrapping a curved 3-segment skeletal tail!
    const core = new THREE.Group();
    core.position.set(0, 1.38, 0);
    const charMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x1e1e26, 'stone', 870),
    });
    const ribBoneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x313440, 'stone', 871),
    });

    // Heavy T-shaped Shoulder Crossbar (the 2 side skulls perch right on its outer ends!)
    const shoulderBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 0.24), charMat);
    shoulderBar.position.set(0, 0.46, 0);
    core.add(shoulderBar);

    // 3-segment curved tapered skeletal spine & tail!
    const spineUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.22), charMat);
    spineUpper.position.set(0, 0.14, 0);
    const spineMid = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.2), charMat);
    spineMid.position.set(0, -0.32, -0.06);
    spineMid.rotation.x = 0.26;
    const tail = new THREE.Group();
    tail.position.set(0, -0.5, -0.12);
    const tailBone = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.16), ribBoneMat);
    tailBone.position.set(0, -0.22, -0.08);
    tailBone.rotation.x = 0.45;
    tail.add(tailBone);
    core.add(spineUpper, spineMid, tail);
    animParts.tail = tail;

    // 3 Sculpted Curved Ribcage Hoops wrapping around the spine!
    [
      { y: 0.24, w: 0.86 },
      { y: -0.02, w: 0.78 },
      { y: -0.26, w: 0.64 },
    ].forEach(({ y, w }) => {
      const frontRib = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.1), ribBoneMat);
      frontRib.position.set(0, y, 0.14);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.24), ribBoneMat);
      sideL.position.set(-w / 2 + 0.04, y, 0.04);
      const sideR = sideL.clone();
      sideR.position.x = w / 2 - 0.04;
      core.add(frontRib, sideL, sideR);
    });

    // 3 Menacing Wither Skulls (Giant center boss skull + 2 angled side skulls on crossbar!)
    const centerSkull = boxWithFrontFace(0.54, 0.54, 0.54, charMat, faceMat);
    centerSkull.position.set(0, 0.84, 0.06);
    const leftSkull = boxWithFrontFace(0.38, 0.38, 0.38, charMat, faceMat);
    leftSkull.position.set(-0.62, 0.74, 0.04);
    leftSkull.rotation.y = -0.18;
    const rightSkull = boxWithFrontFace(0.38, 0.38, 0.38, charMat, faceMat);
    rightSkull.position.set(0.62, 0.74, 0.04);
    rightSkull.rotation.y = 0.18;
    core.add(centerSkull, leftSkull, rightSkull);

    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'dragon') {
    // Authentic Majestic Minecraft Ender Dragon:
    // Crisp obsidian scales + lighter slate-grey dorsal spine plates & wing bones,
    // 4-segment S-curved neck, blazing glowing neon-magenta eyes ABOVE scaly snout + moving jaw,
    // huge dual-jointed ribbed bat wings (inner + outer tip phase lag), 4 clawed legs & 5-segment spiked tail!
    const core = new THREE.Group();
    core.position.set(0, 1.38, 0);

    const scaleMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x201c2e, 'stone', 880),
    });
    const spinePlateMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x69637d, 'stone', 881),
    });
    const wingBoneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x524c66, 'stone', 882),
    });
    const membraneMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(0x2c2440, 'cloth', 883),
    });
    const glowingMagenta = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    const glowingWhite = new THREE.MeshBasicMaterial({ color: 0xfdf4ff });

    // Sculpted Dragon Torso + 4 Slate-Grey Dorsal Spine Plates
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 1.56), scaleMat);
    core.add(body);
    for (let i = 0; i < 4; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.26), spinePlateMat);
      plate.position.set(0, 0.4, 0.5 - i * 0.34);
      core.add(plate);
    }

    // 4 Folded Clawed Dragon Legs tucked underneath!
    [
      [-0.38, -0.36, 0.45],
      [0.38, -0.36, 0.45],
      [-0.4, -0.36, -0.45],
      [0.4, -0.36, -0.45],
    ].forEach(([lx, ly, lz]) => {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.36), scaleMat);
      thigh.position.set(lx, ly, lz);
      thigh.rotation.x = 0.55;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.32), spinePlateMat);
      foot.position.set(lx, ly - 0.18, lz - 0.14);
      core.add(thigh, foot);
    });

    // Articulated 3-Segment S-Curved Neck with Dorsal Spine Plates!
    [
      [0, 0.08, 0.94],
      [0, 0.18, 1.24],
      [0, 0.24, 1.54],
    ].forEach(([nx, ny, nz]) => {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), scaleMat);
      seg.position.set(nx, ny, nz);
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.18), spinePlateMat);
      sp.position.set(nx, ny + 0.22, nz);
      core.add(seg, sp);
    });

    // Iconic Horned Ender Dragon Head with BLAZING Magenta Eyes cleanly ABOVE snout!
    const head = new THREE.Group();
    head.position.set(0, 0.24, 1.9);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.54), scaleMat);
    // Blazing glowing 3D magenta eyes perched prominently on front brow ABOVE the snout!
    ([-1, 1] as const).forEach((side) => {
      const eyeOuter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.04), glowingWhite);
      eyeOuter.position.set(side * 0.15, 0.1, 0.27);
      const eyeCore = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), glowingMagenta);
      eyeCore.position.set(side * 0.15, 0.1, 0.275);
      head.add(eyeOuter, eyeCore);
    });
    // Long Upper Snout with Nostril Ridges
    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.52), scaleMat);
    upperSnout.position.set(0, -0.04, 0.48);
    ([-1, 1] as const).forEach((side) => {
      const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.12), spinePlateMat);
      nostril.position.set(side * 0.11, 0.06, 0.64);
      head.add(nostril);
    });
    // Hinged Lower Jaw
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.14, 0.22);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.48), wingBoneMat);
    lowerJaw.position.z = 0.22;
    jaw.add(lowerJaw);
    // Swept-back Slate-Grey Dragon Horns
    ([-1, 1] as const).forEach((side) => {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.34), spinePlateMat);
      horn.position.set(side * 0.18, 0.26, -0.14);
      horn.rotation.x = -0.25;
      head.add(horn);
    });
    head.add(skull, upperSnout, jaw);
    core.add(head);
    animParts.head = head;
    animParts.jaw = jaw;

    // Huge Sweeping Dual-Jointed Bat-Like Dragon Wings (Inner + Outer Tip with Wing Ribs!)
    const makeDragonWing = (side: -1 | 1) => {
      const inner = new THREE.Group();
      inner.position.set(side * 0.38, 0.24, 0.18);
      const armBone = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.16), wingBoneMat);
      armBone.position.set(side * 0.58, 0, 0.28);
      const innerMem = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.04, 0.96), membraneMat);
      innerMem.position.set(side * 0.56, -0.02, -0.14);
      inner.add(armBone, innerMem);

      const tip = new THREE.Group();
      tip.position.set(side * 1.12, 0, 0.2);
      const tipBone = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.12), wingBoneMat);
      tipBone.position.set(side * 0.62, 0, 0.04);
      const tipMem = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.035, 0.86), membraneMat);
      tipMem.position.set(side * 0.6, -0.02, -0.34);
      const fingerRib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.88), spinePlateMat);
      fingerRib.position.set(side * 0.55, 0.01, -0.34);
      tip.add(tipBone, tipMem, fingerRib);
      inner.add(tip);
      return { inner, tip };
    };
    const dwL = makeDragonWing(-1);
    const dwR = makeDragonWing(1);
    core.add(dwL.inner, dwR.inner);
    animParts.wings = [dwL.inner, dwR.inner];
    animParts.wingTips = [dwL.tip, dwR.tip];

    // Long 5-Segment Undulating Spiked Dragon Tail!
    const tail = new THREE.Group();
    tail.position.set(0, 0.02, -0.8);
    for (let i = 0; i < 3; i++) {
      const s = 0.32 - i * 0.04;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(s, s, 0.36), scaleMat);
      seg.position.z = -0.2 - i * 0.36;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.2), spinePlateMat);
      sp.position.set(0, s / 2 + 0.06, -0.2 - i * 0.36);
      tail.add(seg, sp);
    }
    const tailTip = new THREE.Group();
    tailTip.position.set(0, 0, -1.24);
    for (let i = 0; i < 2; i++) {
      const s = 0.2 - i * 0.04;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(s, s, 0.34), scaleMat);
      seg.position.z = -0.18 - i * 0.34;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.18), spinePlateMat);
      sp.position.set(0, s / 2 + 0.05, -0.18 - i * 0.34);
      tailTip.add(seg, sp);
    }
    tail.add(tailTip);
    core.add(tail);
    animParts.tail = tail;
    animParts.tailTip = tailTip;

    modelGroup.add(core);
    animParts.bodyBounce = core;
  }

  const senses = makeSenses(cfg.accent, 1.15 * sc, 1.15);
  root.add(senses);

  const motion = createMobMotionState();

  return {
    root,
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    updatePose({ elapsed, walking = 0, action = false }) {
      const m = stepMobMotion(motion, elapsed, walking, action ? 1 : 0, 6.4);
      const t = elapsed * (1 + m.action * 0.55);

      // Gentle smooth stride body lean & vertical micro-bob for grounded mobs
      if (!animParts.bodyBounce) {
        modelGroup.position.y = m.bob * 0.85 * sc;
        modelGroup.rotation.z = m.stride * 0.032;
      }

      if (animParts.legs) {
        const stride = m.stride * (0.48 + m.action * 0.2);
        animParts.legs.forEach((leg, i) => {
          leg.rotation.x = i % 2 === 0 ? stride : -stride;
        });
      }
      if (animParts.arms) {
        const walkSw = m.stride * 0.42;
        const actSw = -Math.PI * 0.52 + Math.sin(t * 8.5) * 0.28;
        animParts.arms[0].rotation.x = THREE.MathUtils.lerp(walkSw, actSw, m.action) + m.breath;
        animParts.arms[1].rotation.x = THREE.MathUtils.lerp(-walkSw, actSw, m.action) - m.breath;
      }
      if (animParts.wings) {
        const isFastBug = mobId === 'bee' || mobId === 'allay' || mobId === 'vex' || mobId === 'bat';
        const flapFreq = isFastBug ? 20 + m.action * 8 : mobId === 'phantom' ? 4.8 + m.action * 2.5 : 7.5 + m.action * 5;
        const flapAmp = isFastBug ? 0.72 : mobId === 'phantom' ? 0.44 : 0.52;
        const flap = Math.sin(elapsed * flapFreq) * flapAmp;
        animParts.wings[0].rotation.z = flap;
        animParts.wings[1].rotation.z = -flap;
        if (animParts.wingTips) {
          // Graceful outer wing-tip phase lag for Phantom!
          const tipFlap = Math.sin(elapsed * flapFreq - 0.85) * 0.46;
          animParts.wingTips[0].rotation.z = tipFlap;
          animParts.wingTips[1].rotation.z = -tipFlap;
        }
      }
      if (animParts.tail) {
        if (mobId === 'phantom') {
          animParts.tail.rotation.x = Math.sin(elapsed * 4.8 - 0.6) * 0.22;
          if (animParts.tailTip) {
            animParts.tailTip.rotation.x = Math.sin(elapsed * 4.8 - 1.4) * 0.28;
          }
        } else {
          animParts.tail.rotation.y = Math.sin(elapsed * (5.2 + m.walk * 2.4)) * (0.28 + m.walk * 0.14);
        }
      }
      if (animParts.head) {
        animParts.head.rotation.y = Math.sin(elapsed * 1.35) * 0.18;
        animParts.head.rotation.x = m.breath * 1.4;
      }
      if (animParts.ears) {
        const bob = Math.sin(m.phase * 0.85) * 0.14;
        animParts.ears[0].rotation.z = bob;
        animParts.ears[1].rotation.z = -bob;
      }
      if (animParts.jaw) {
        animParts.jaw.rotation.x =
          THREE.MathUtils.lerp(0.08, 0.36, m.action) + Math.sin(elapsed * 2.4) * 0.06;
      }
      if (animParts.wardenHeart) {
        const pulse = 1 + Math.sin(elapsed * (3.2 + m.action * 5.0)) * 0.085;
        animParts.wardenHeart.scale.set(pulse, pulse, 1);
      }
      if (animParts.orbit) {
        animParts.orbit.rotation.y = elapsed * (2.4 + m.action * 2.6);
      }
      if (animParts.orbitInner) {
        animParts.orbitInner.rotation.y = -elapsed * (3.4 + m.action * 3.0);
      }
      if (animParts.tentacles) {
        animParts.tentacles.forEach((tp, idx) => {
          tp.rotation.x = Math.sin(elapsed * 3.6 + idx * 0.7) * 0.32;
        });
      }
      if (animParts.spikes) {
        const ext = THREE.MathUtils.lerp(1.0 + Math.sin(elapsed * 3.2) * 0.08, 1.26, m.action);
        animParts.spikes.forEach((sp) => sp.scale.set(1, ext, 1));
      }
      if (animParts.shellLid) {
        animParts.shellLid.position.y = THREE.MathUtils.lerp(
          0.72 + Math.sin(elapsed * 2) * 0.08,
          1.12,
          m.action
        );
        animParts.shellLid.rotation.y = m.action * elapsed * 2.2;
      }
      if (animParts.magmaSlices) {
        const hop = Math.abs(Math.sin(elapsed * (2.6 + m.action * 2.2)));
        const spread = hop * (0.1 + m.action * 0.14);
        animParts.magmaSlices.forEach((sl, idx) => {
          sl.position.y = -0.34 + idx * (0.23 + spread);
        });
      }
      if (animParts.segments) {
        animParts.segments.forEach((seg, idx) => {
          seg.position.x = Math.sin(elapsed * (7.5 + m.action * 4.5) - idx * 0.9) * 0.085;
        });
      }
      if (animParts.bodyBounce) {
        const baseY =
          mobId === 'breeze' || mobId === 'blaze'
            ? 1.42
            : mobId === 'pufferfish'
              ? 0.88
              : mobId === 'ghast'
                ? 1.35
                : arch === 'cube'
                  ? 0.54
                  : arch === 'aquatic'
                    ? 0.85
                    : 1.12;
        animParts.bodyBounce.position.y =
          baseY + Math.sin(elapsed * (2.6 + m.action * 2.8)) * (0.12 + m.action * 0.16);
      }
    },
  };
}
