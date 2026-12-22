import * as THREE from 'three';
import type { WikiModelConfig } from '../../data/mobs/wikiMobs';
import { getPixelShadedTexture } from '../textures/voxelTextures';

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

/**
 * Lightweight, articulated procedural 3D blocky rig builder covering every Minecraft Wiki mob archetype!
 */
export function createWikiMobRig(cfg: WikiModelConfig): WikiMobRig {
  const root = new THREE.Group();
  const sc = cfg.scale ?? 1.0;

  const texStyle =
    cfg.archetype === 'quadruped' || cfg.archetype === 'aquatic'
      ? 'fur'
      : cfg.archetype === 'biped'
        ? 'cloth'
        : 'stone';

  const primaryMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.primary, texStyle, 801),
  });
  const secondaryMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.secondary, texStyle, 802),
  });
  const accentMat = new THREE.MeshLambertMaterial({
    map: getPixelShadedTexture(cfg.accent, 'stone', 803),
    emissive: cfg.accent,
    emissiveIntensity: 0.18,
  });
  const eyeMat = new THREE.MeshLambertMaterial({
    color: cfg.eye,
    emissive: cfg.eye,
    emissiveIntensity: 0.35,
  });

  const modelGroup = new THREE.Group();
  modelGroup.scale.setScalar(sc);
  root.add(modelGroup);

  const animParts: {
    legs?: THREE.Group[];
    arms?: THREE.Group[];
    wings?: [THREE.Group, THREE.Group];
    head?: THREE.Group;
    tail?: THREE.Group;
    shellLid?: THREE.Group;
    orbit?: THREE.Group;
    tentacles?: THREE.Group[];
    spikes?: THREE.Mesh[];
    bodyBounce?: THREE.Group;
  } = {};

  const arch = cfg.archetype;

  if (arch === 'quadruped') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 1.02), primaryMat);
    body.position.set(0, 0.72, 0);
    modelGroup.add(body);

    if (cfg.feature === 'wool') {
      const coat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.08), primaryMat);
      coat.position.set(0, 0.74, 0);
      modelGroup.add(coat);
    } else if (cfg.feature === 'shell') {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 1.1), secondaryMat);
      shell.position.set(0, 0.86, 0);
      modelGroup.add(shell);
    } else if (cfg.feature === 'hump') {
      const hump = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.54), secondaryMat);
      hump.position.set(0, 1.12, -0.05);
      modelGroup.add(hump);
    } else if (cfg.feature === 'mushrooms') {
      const stemMat = new THREE.MeshLambertMaterial({ color: 0xebe6df });
      [
        [-0.14, 1.05, 0.2],
        [0.14, 1.05, -0.22],
      ].forEach(([mx, my, mz]) => {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), stemMat);
        stem.position.set(mx, my + 0.08, mz);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), accentMat);
        cap.position.set(mx, my + 0.22, mz);
        modelGroup.add(stem, cap);
      });
    }

    const head = new THREE.Group();
    const isTall = cfg.feature === 'tall' || cfg.feature === 'hump';
    if (isTall) {
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.32), primaryMat);
      neck.position.set(0, 1.12, 0.48);
      neck.rotation.x = 0.28;
      modelGroup.add(neck);
      head.position.set(0, 1.48, 0.62);
    } else {
      head.position.set(0, 0.88, 0.56);
    }

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), secondaryMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.24), primaryMat);
    snout.position.set(0, -0.06, 0.3);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    eyeL.position.set(-0.14, 0.06, 0.23);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.14;
    head.add(skull, snout, eyeL, eyeR);

    if (cfg.feature === 'horns') {
      const hL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), accentMat);
      hL.position.set(-0.22, 0.32, 0.04);
      hL.rotation.z = 0.25;
      const hR = hL.clone();
      hR.position.x = 0.22;
      hR.rotation.z = -0.25;
      head.add(hL, hR);
    } else if (cfg.feature === 'ears') {
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.08), accentMat);
      eL.position.set(-0.18, 0.3, 0);
      const eR = eL.clone();
      eR.position.x = 0.18;
      head.add(eL, eR);
    }

    modelGroup.add(head);
    animParts.head = head;

    const legH = isTall ? 0.66 : 0.48;
    const makeLeg = (x: number, z: number) => {
      const p = new THREE.Group();
      p.position.set(x, legH, z);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, legH, 0.2), secondaryMat);
      m.position.y = -legH / 2;
      p.add(m);
      return p;
    };
    const legs = [
      makeLeg(-0.2, 0.36),
      makeLeg(0.2, 0.36),
      makeLeg(-0.2, -0.36),
      makeLeg(0.2, -0.36),
    ];
    legs.forEach((l) => modelGroup.add(l));
    animParts.legs = legs;
  } else if (arch === 'biped') {
    const isSculk = cfg.feature === 'sculk';
    const bodyW = isSculk ? 0.84 : 0.52;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 0.78, 0.34), primaryMat);
    body.position.set(0, 1.06, 0);
    modelGroup.add(body);

    if (isSculk) {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.37), accentMat);
      core.position.set(0, 1.08, 0);
      modelGroup.add(core);
    }

    const head = new THREE.Group();
    head.position.set(0, 1.48, 0);
    const skull = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      cfg.feature === 'pumpkin' ? secondaryMat : secondaryMat
    );
    skull.position.y = 0.25;
    head.add(skull);

    if (!isSculk) {
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.04), eyeMat);
      eyeL.position.set(-0.12, 0.27, 0.25);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.12;
      head.add(eyeL, eyeR);
    }

    if (cfg.feature === 'hat') {
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), secondaryMat);
      brim.position.y = 0.52;
      const cone1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.48), primaryMat);
      cone1.position.y = 0.66;
      const cone2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), primaryMat);
      cone2.position.set(0, 0.88, -0.05);
      head.add(brim, cone1, cone2);
    } else if (cfg.feature === 'sculk') {
      const aL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.1), accentMat);
      aL.position.set(-0.34, 0.44, 0);
      aL.rotation.z = 0.32;
      const aR = aL.clone();
      aR.position.x = 0.34;
      aR.rotation.z = -0.32;
      head.add(aL, aR);
    }
    modelGroup.add(head);
    animParts.head = head;

    const makeArm = (side: -1 | 1) => {
      const p = new THREE.Group();
      p.position.set(side * (bodyW / 2 + 0.14), 1.38, 0);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, isSculk ? 1.05 : 0.74, 0.24),
        primaryMat
      );
      m.position.y = isSculk ? -0.48 : -0.32;
      p.add(m);
      if (side === 1 && (cfg.feature === 'axe' || cfg.feature === 'crossbow')) {
        const wep = new THREE.Mesh(
          cfg.feature === 'axe'
            ? new THREE.BoxGeometry(0.08, 0.56, 0.26)
            : new THREE.BoxGeometry(0.46, 0.1, 0.46),
          accentMat
        );
        wep.position.set(0, -0.66, 0.24);
        p.add(wep);
      }
      return p;
    };
    const arms = [makeArm(-1), makeArm(1)];
    arms.forEach((a) => modelGroup.add(a));
    animParts.arms = arms;

    const makeLeg = (x: number) => {
      const p = new THREE.Group();
      p.position.set(x, 0.68, 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), secondaryMat);
      m.position.y = -0.34;
      p.add(m);
      return p;
    };
    const legs = [makeLeg(-0.15), makeLeg(0.15)];
    legs.forEach((l) => modelGroup.add(l));
    animParts.legs = legs;
  } else if (arch === 'arachnid') {
    const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), primaryMat);
    thorax.position.set(0, 0.48, 0.12);
    const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.86), secondaryMat);
    abdomen.position.set(0, 0.54, -0.58);
    const head = new THREE.Group();
    head.position.set(0, 0.48, 0.52);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.44), primaryMat);
    head.add(skull);
    [-0.14, -0.05, 0.05, 0.14].forEach((ex, i) => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
      eye.position.set(ex, i % 2 === 0 ? 0.06 : -0.02, 0.22);
      head.add(eye);
    });
    modelGroup.add(thorax, abdomen, head);
    animParts.head = head;

    const legs: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const zOff = 0.28 - i * 0.22;
      ([-1, 1] as const).forEach((side) => {
        const p = new THREE.Group();
        p.position.set(side * 0.3, 0.48, zOff);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.11, 0.11), primaryMat);
        seg.position.set(side * 0.4, -0.14, 0);
        seg.rotation.z = side * -0.45;
        p.add(seg);
        modelGroup.add(p);
        legs.push(p);
      });
    }
    animParts.legs = legs;
  } else if (arch === 'floating') {
    const core = new THREE.Group();
    core.position.set(0, 1.1, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), primaryMat);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.05), eyeMat);
    eyeL.position.set(-0.18, 0.08, 0.4);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.18;
    core.add(body, eyeL, eyeR);

    if (cfg.feature === 'wings') {
      const wL = new THREE.Group();
      wL.position.set(-0.4, 0.16, 0);
      const wmL = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.44), secondaryMat);
      wmL.position.x = -0.41;
      wL.add(wmL);
      const wR = new THREE.Group();
      wR.position.set(0.4, 0.16, 0);
      const wmR = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.44), secondaryMat);
      wmR.position.x = 0.41;
      wR.add(wmR);
      core.add(wL, wR);
      animParts.wings = [wL, wR];
    } else if (cfg.feature === 'tentacles') {
      const tList: THREE.Group[] = [];
      for (let i = 0; i < 6; i++) {
        const tp = new THREE.Group();
        tp.position.set(-0.28 + (i % 3) * 0.28, -0.38, i < 3 ? 0.18 : -0.18);
        const tm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.12), secondaryMat);
        tm.position.y = -0.32;
        tp.add(tm);
        core.add(tp);
        tList.push(tp);
      }
      animParts.tentacles = tList;
    } else if (cfg.feature === 'rods' || cfg.feature === 'wind') {
      const orbit = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const rod = new THREE.Mesh(
          cfg.feature === 'rods'
            ? new THREE.BoxGeometry(0.1, 0.56, 0.1)
            : new THREE.BoxGeometry(0.32, 0.14, 0.14),
          accentMat
        );
        rod.position.set(Math.cos(ang) * 0.68, -0.25 + (i % 2) * 0.25, Math.sin(ang) * 0.68);
        orbit.add(rod);
      }
      core.add(orbit);
      animParts.orbit = orbit;
    }
    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'aquatic') {
    const core = new THREE.Group();
    core.position.set(0, 0.85, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.96), primaryMat);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.22), secondaryMat);
    finL.position.set(-0.32, -0.06, 0.12);
    const finR = finL.clone();
    finR.position.x = 0.32;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), eyeMat);
    eyeL.position.set(-0.2, 0.04, 0.38);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.2;
    core.add(body, finL, finR, eyeL, eyeR);

    if (cfg.feature === 'gills') {
      const gL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.06), accentMat);
      gL.position.set(-0.3, 0.06, 0.28);
      const gR = gL.clone();
      gR.position.x = 0.3;
      core.add(gL, gR);
    }

    const tail = new THREE.Group();
    tail.position.set(0, 0, -0.48);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.42), secondaryMat);
    tailFin.position.z = -0.2;
    tail.add(tailFin);
    core.add(tail);
    modelGroup.add(core);
    animParts.bodyBounce = core;
    animParts.tail = tail;
  } else if (arch === 'cube') {
    const bounce = new THREE.Group();
    bounce.position.set(0, 0.56, 0);
    const outer = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.0, 1.0),
      new THREE.MeshLambertMaterial({
        color: cfg.primary,
        transparent: true,
        opacity: 0.78,
      })
    );
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), secondaryMat);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.06), eyeMat);
    eyeL.position.set(-0.2, 0.12, 0.5);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.2;
    bounce.add(outer, inner, eyeL, eyeR);
    modelGroup.add(bounce);
    animParts.bodyBounce = bounce;
  } else if (arch === 'guardian') {
    const core = new THREE.Group();
    core.position.set(0, 1.0, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.86), primaryMat);
    const eyeWhite = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    eyeWhite.position.set(0, 0.04, 0.43);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), eyeMat);
    pupil.position.set(0, 0.04, 0.45);
    core.add(body, eyeWhite, pupil);

    const spikes: THREE.Mesh[] = [];
    [
      [0.48, 0.35, 0],
      [-0.48, 0.35, 0],
      [0.48, -0.35, 0],
      [-0.48, -0.35, 0],
      [0, 0.48, 0.25],
      [0, -0.48, 0.25],
    ].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.14), secondaryMat);
      sp.position.set(sx, sy, sz);
      sp.lookAt(sx * 3, sy * 3, sz * 3);
      core.add(sp);
      spikes.push(sp);
    });

    const tail = new THREE.Group();
    tail.position.set(0, 0, -0.44);
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.62), primaryMat);
    tMesh.position.z = -0.3;
    tail.add(tMesh);
    core.add(tail);

    modelGroup.add(core);
    animParts.bodyBounce = core;
    animParts.tail = tail;
    animParts.spikes = spikes;
  } else if (arch === 'shulker') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.96), secondaryMat);
    base.position.y = 0.23;
    const innerHead = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), accentMat);
    innerHead.position.y = 0.56;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), eyeMat);
    eyeL.position.set(-0.14, 0.6, 0.29);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.14;
    const lid = new THREE.Group();
    lid.position.y = 0.72;
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.52, 0.98), primaryMat);
    lid.add(lidMesh);
    modelGroup.add(base, innerHead, eyeL, eyeR, lid);
    animParts.shellLid = lid;
  } else if (arch === 'boss-wither') {
    const core = new THREE.Group();
    core.position.set(0, 1.3, 0);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.15, 0.24), primaryMat);
    const ribs = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.26), secondaryMat);
    ribs.position.y = 0.34;
    const ribs2 = ribs.clone();
    ribs2.position.y = 0.05;
    const ribs3 = ribs.clone();
    ribs3.scale.x = 0.7;
    ribs3.position.y = -0.25;
    core.add(spine, ribs, ribs2, ribs3);

    [-0.56, 0, 0.56].forEach((hx, idx) => {
      const s = idx === 1 ? 0.46 : 0.34;
      const sk = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), primaryMat);
      sk.position.set(hx, idx === 1 ? 0.76 : 0.62, 0.04);
      const e1 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.22, s * 0.18, 0.05), eyeMat);
      e1.position.set(hx - s * 0.22, sk.position.y, s / 2 + 0.04);
      const e2 = e1.clone();
      e2.position.x = hx + s * 0.22;
      core.add(sk, e1, e2);
    });
    modelGroup.add(core);
    animParts.bodyBounce = core;
  } else if (arch === 'dragon') {
    const core = new THREE.Group();
    core.position.set(0, 1.25, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.48), primaryMat);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.1), secondaryMat);
    crest.position.set(0, 0.4, 0);
    core.add(body, crest);

    const head = new THREE.Group();
    head.position.set(0, 0.16, 0.96);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.54), primaryMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.48), secondaryMat);
    snout.position.set(0, -0.06, 0.44);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), eyeMat);
    eyeL.position.set(-0.14, 0.08, 0.28);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.14;
    head.add(skull, snout, eyeL, eyeR);
    core.add(head);
    animParts.head = head;

    const wL = new THREE.Group();
    wL.position.set(-0.38, 0.2, 0.1);
    const wmL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.85), secondaryMat);
    wmL.position.x = -0.72;
    wL.add(wmL);
    const wR = new THREE.Group();
    wR.position.set(0.38, 0.2, 0.1);
    const wmR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.85), secondaryMat);
    wmR.position.x = 0.72;
    wR.add(wmR);
    core.add(wL, wR);
    animParts.wings = [wL, wR];

    const tail = new THREE.Group();
    tail.position.set(0, 0, -0.78);
    const tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.05), secondaryMat);
    tSeg.position.z = -0.52;
    tail.add(tSeg);
    core.add(tail);
    animParts.tail = tail;

    modelGroup.add(core);
    animParts.bodyBounce = core;
  }

  const senses = makeSenses(cfg.accent, 1.15 * sc, 1.15);
  root.add(senses);

  return {
    root,
    setSensesVisible(on: boolean) {
      senses.visible = on;
    },
    updatePose({ elapsed, walking = 0, action = false }) {
      const speed = action ? 1.8 : 1.0;
      const t = elapsed * speed;

      if (animParts.legs) {
        const stride = Math.sin(t * 7.5) * (action ? 0.65 : 0.45 * walking);
        animParts.legs.forEach((leg, i) => {
          leg.rotation.x = i % 2 === 0 ? stride : -stride;
        });
      }
      if (animParts.arms) {
        const sw = action
          ? -Math.PI * 0.55 + Math.sin(t * 10) * 0.35
          : Math.sin(t * 5) * 0.38 * walking;
        animParts.arms[0].rotation.x = sw;
        animParts.arms[1].rotation.x = action ? sw : -sw;
      }
      if (animParts.wings) {
        const flap = Math.sin(t * (action ? 14 : 8)) * 0.58;
        animParts.wings[0].rotation.z = flap;
        animParts.wings[1].rotation.z = -flap;
      }
      if (animParts.tail) {
        animParts.tail.rotation.y = Math.sin(t * 6.5) * 0.38;
      }
      if (animParts.head) {
        animParts.head.rotation.y = Math.sin(t * 1.6) * 0.2;
      }
      if (animParts.orbit) {
        animParts.orbit.rotation.y = t * (action ? 5.5 : 2.2);
      }
      if (animParts.tentacles) {
        animParts.tentacles.forEach((tp, idx) => {
          tp.rotation.x = Math.sin(t * 4.5 + idx) * 0.34;
        });
      }
      if (animParts.shellLid) {
        animParts.shellLid.position.y = action ? 1.12 : 0.72 + Math.sin(t * 2) * 0.08;
        animParts.shellLid.rotation.y = action ? t * 2.5 : 0;
      }
      if (animParts.bodyBounce) {
        const baseY = arch === 'cube' ? 0.56 : arch === 'aquatic' ? 0.85 : 1.15;
        animParts.bodyBounce.position.y =
          baseY + Math.abs(Math.sin(t * (action ? 7 : 3))) * (action ? 0.38 : 0.14);
      }
    },
  };
}
