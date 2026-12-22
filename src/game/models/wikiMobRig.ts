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
        isPanda || isPolarBear || isMooshroom || isGoat ? primaryMat : secondaryMat;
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

      const body = boxWithFrontFace(bodyW, bodyH, isSculk ? 0.46 : 0.34, primaryMat, bodyTexMat);
      body.position.set(0, bodyY, 0);
      modelGroup.add(body);

      if (isIllagerOrTrader) {
        // Long Villager/Illager robe coat over legs!
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.38), primaryMat);
        skirt.position.set(0, 0.54, 0);
        modelGroup.add(skirt);
      }

      if (isSculk) {
        // Glowing pulsing Warden soul-heart ribcage!
        const heart = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.48), accentMat);
        heart.position.set(0, bodyY + 0.02, 0.01);
        modelGroup.add(heart);
        animParts.wardenHeart = heart;
      }

      // Head
      const head = new THREE.Group();
      head.position.set(0, bodyY + bodyH / 2 + 0.02, 0);
      const headH = isIllagerOrTrader ? 0.6 : isCreaking ? 0.62 : 0.5;
      const headW = isSculk ? 0.62 : isCreaking ? 0.44 : 0.5;
      const headSideMat = isIllagerOrTrader || isPiglin ? primaryMat : secondaryMat;
      const skull = boxWithFrontFace(headW, headH, 0.5, headSideMat, faceMat);
      skull.position.y = headH / 2;
      head.add(skull);

      if (isIllagerOrTrader) {
        // Iconic hanging Villager/Illager 3D nose!
        const noseColor = mobId === 'wandering-trader' ? 0xc99c77 : 0x879199;
        const nose = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.22, 0.12),
          new THREE.MeshLambertMaterial({ color: noseColor })
        );
        nose.position.set(0, 0.14, 0.29);
        head.add(nose);
        if (mobId === 'witch') {
          const wart = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, 0.05, 0.05),
            new THREE.MeshLambertMaterial({ color: 0x3f6212 })
          );
          wart.position.set(0.04, 0.1, 0.35);
          head.add(wart);
        }
      }

      if (isPiglin) {
        // Authentic Minecraft Piglin: protruding 3D snout with nostrils + ivory tusks + floppy side ears!
        const snoutGroup = new THREE.Group();
        snoutGroup.position.set(0, 0.15, 0.27);
        const snoutBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.17, 0.08),
          new THREE.MeshLambertMaterial({ color: mobId === 'piglin-brute' ? 0xd99b7e : 0xe8a88a })
        );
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
          const em = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.2), primaryMat);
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
          const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), primaryMat);
          hoodTop.position.y = headH + 0.02;
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), secondaryMat);
          trim.position.y = headH - 0.04;
          head.add(hoodTop, trim);
        } else {
          const brim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), secondaryMat);
          brim.position.y = headH + 0.02;
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), accentMat);
          band.position.y = headH + 0.1;
          const cone1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), secondaryMat);
          cone1.position.y = headH + 0.22;
          const cone2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.26), secondaryMat);
          cone2.position.set(0, headH + 0.42, -0.06);
          head.add(brim, band, cone1, cone2);
        }
      } else if (isSculk) {
        // Sculpted ribbed glowing Warden sculk antlers!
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

      // Arms (+ Weapons!)
      const makeArm = (side: -1 | 1) => {
        const p = new THREE.Group();
        p.position.set(side * (bodyW / 2 + 0.14), bodyY + bodyH / 2 - 0.08, 0);
        const armH = isSculk ? 1.12 : isCreaking ? 1.08 : 0.74;
        const armW = isSculk ? 0.28 : isCreaking ? 0.16 : 0.22;
        const m = new THREE.Mesh(new THREE.BoxGeometry(armW, armH, armW), primaryMat);
        m.position.y = -(armH / 2) + 0.06;
        p.add(m);
        if (side === 1 && (cfg.feature === 'axe' || cfg.feature === 'crossbow' || mobId === 'zombified-piglin')) {
          const handleMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
          const metalMat =
            mobId === 'piglin-brute' || mobId === 'zombified-piglin'
              ? new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.2 })
              : new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

          const wepGroup = new THREE.Group();
          wepGroup.position.set(0, -0.62, 0.14);

          if (cfg.feature === 'axe') {
            // Sculpted 3D Minecraft Axe (wooden handle + metal axe head!)
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), handleMat);
            handle.position.set(0, 0.1, 0.16);
            handle.rotation.x = Math.PI * 0.38;
            const headBlade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.22), metalMat);
            headBlade.position.set(0, 0.18, 0.34);
            wepGroup.add(handle, headBlade);
          } else if (mobId === 'zombified-piglin') {
            // Sculpted 3D Minecraft Golden Sword!
            const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.18), handleMat);
            const guard = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.06), metalMat);
            guard.position.z = 0.1;
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.56), metalMat);
            blade.position.z = 0.4;
            wepGroup.add(grip, guard, blade);
          } else {
            // Sculpted T-shaped 3D Minecraft Crossbow with loaded arrow!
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

      // Legs
      const legH = isCreaking ? 0.82 : 0.68;
      const legs = [-0.15, 0.15].map((x) => {
        const p = new THREE.Group();
        p.position.set(x, legH, 0);
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(isSculk ? 0.3 : isCreaking ? 0.16 : 0.24, legH, 0.24),
          secondaryMat
        );
        m.position.y = -legH / 2;
        p.add(m);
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
    } else {
      const bw = isAxolotl ? 0.5 : isDolphin ? 0.5 : 0.34;
      const bh = isAxolotl ? 0.32 : isDolphin ? 0.46 : 0.36;
      const bd = isDolphin ? 1.24 : 0.94;
      const body = boxWithFrontFace(bw, bh, bd, bodyTexMat, faceMat);
      core.add(body);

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
    const core = new THREE.Group();
    core.position.set(0, 1.32, 0);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.18, 0.24), primaryMat);
    const ribs = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.26), secondaryMat);
    ribs.position.y = 0.34;
    const ribs2 = ribs.clone();
    ribs2.position.y = 0.05;
    const ribs3 = ribs.clone();
    ribs3.scale.x = 0.72;
    ribs3.position.y = -0.25;
    core.add(spine, ribs, ribs2, ribs3);

    [-0.58, 0, 0.58].forEach((hx, idx) => {
      const s = idx === 1 ? 0.5 : 0.36;
      const sk = boxWithFrontFace(s, s, s, primaryMat, faceMat);
      sk.position.set(hx, idx === 1 ? 0.78 : 0.64, 0.04);
      core.add(sk);
    });
    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'dragon') {
    const core = new THREE.Group();
    core.position.set(0, 1.25, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.48), bodyTexMat);
    core.add(body);

    // 4 dorsal dragon spine plates along back!
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.22), secondaryMat);
      sp.position.set(0, 0.4, 0.45 - i * 0.32);
      core.add(sp);
    }

    // Articulated neck + horned Ender Dragon head + moving lower jaw!
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.56), primaryMat);
    neck.position.set(0, 0.14, 0.92);
    core.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 0.18, 1.28);
    const skull = boxWithFrontFace(0.5, 0.44, 0.54, primaryMat, faceMat);
    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.48), secondaryMat);
    upperSnout.position.set(0, -0.02, 0.46);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.14, 0.24);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.44), secondaryMat);
    lowerJaw.position.z = 0.2;
    jaw.add(lowerJaw);
    // Dragon horns
    [-0.18, 0.18].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.26), secondaryMat);
      horn.position.set(hx, 0.26, -0.1);
      horn.rotation.x = -0.3;
      head.add(horn);
    });
    head.add(skull, upperSnout, jaw);
    core.add(head);
    animParts.head = head;
    animParts.jaw = jaw;

    // Wide ridged bat-like Ender Dragon wings!
    const makeWing = (side: -1 | 1) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.38, 0.22, 0.12);
      const bone = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.12, 0.16), secondaryMat);
      bone.position.set(side * 0.78, 0, 0.32);
      const membrane = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 0.92), primaryMat);
      membrane.position.set(side * 0.76, -0.02, -0.1);
      wg.add(bone, membrane);
      return wg;
    };
    const wL = makeWing(-1);
    const wR = makeWing(1);
    core.add(wL, wR);
    animParts.wings = [wL, wR];

    // Spiked dragon tail
    const tail = new THREE.Group();
    tail.position.set(0, 0, -0.78);
    const tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.15), secondaryMat);
    tSeg.position.z = -0.56;
    const tSpike = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.7), primaryMat);
    tSpike.position.set(0, 0.2, -0.52);
    tail.add(tSeg, tSpike);
    core.add(tail);
    animParts.tail = tail;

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
          mobId === 'breeze'
            ? 1.38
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
