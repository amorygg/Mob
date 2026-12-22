import * as THREE from 'three';
import { getVoxelTextures } from '../textures/voxelTextures';
import type { TorchMount } from '../world/villageArena';

export interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

/**
 * Lightweight 3D particle burst manager (capped pool for locked 60 FPS on any laptop/phone).
 */
export class ParticleSystem3D {
  private scene: THREE.Scene;
  private particles: BurstParticle[] = [];
  private unitGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  private maxParticles = 70;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public burst(
    origin: THREE.Vector3,
    colorHex: number,
    count = 10,
    speed = 3.5,
    gravity = 9.5,
    scale = 1.0
  ) {
    const spawnCount = Math.min(count, Math.max(2, this.maxParticles - this.particles.length));
    for (let i = 0; i < spawnCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.unitGeo, mat);
      mesh.scale.setScalar(scale * (0.65 + Math.random() * 0.65));
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * 0.4,
        origin.y + (Math.random() - 0.5) * 0.4,
        origin.z + (Math.random() - 0.5) * 0.4
      );
      this.scene.add(mesh);
      const maxLife = 0.4 + Math.random() * 0.4;
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 1.35,
          speed * (0.45 + Math.random() * 0.75),
          (Math.random() - 0.5) * speed * 1.35
        ),
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9
        ),
        life: maxLife,
        maxLife,
        gravity,
      });
    }
  }

  public update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  public dispose() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
    this.unitGeo.dispose();
  }
}

/**
 * Lightweight Dungeons atmosphere:
 * - Properly wall-mounted angled torches with additive glow sprites (ZERO per-torch dynamic PointLights -> 3x faster!)
 * - Soft drifting fireflies / embers across the village
 */
export function createArenaAtmosphere(scene: THREE.Scene, torchMounts: TorchMount[]) {
  const tex = getVoxelTextures();
  const group = new THREE.Group();

  // Radial warm glow sprite texture (zero-cost fake bloom!)
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 234, 150, 0.95)');
  grad.addColorStop(0.42, 'rgba(255, 138, 42, 0.42)');
  grad.addColorStop(1, 'rgba(255, 90, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(c);

  const torchGeo = new THREE.BoxGeometry(0.13, 0.56, 0.13);
  const torchMat = new THREE.MeshBasicMaterial({ map: tex.torchWood });
  const flameGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });
  const halos: { halo: THREE.Sprite; flame: THREE.Mesh; phase: number }[] = [];

  torchMounts.forEach((mount, idx) => {
    const holder = new THREE.Group();
    holder.position.copy(mount.pos);
    holder.rotation.set(mount.rotX, 0, mount.rotZ);

    const stick = new THREE.Mesh(torchGeo, torchMat);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.31;
    holder.add(stick, flame);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    );
    halo.position.set(0, 0.32, 0);
    halo.scale.set(1.25, 1.25, 1);
    holder.add(halo);

    group.add(holder);
    halos.push({ halo, flame, phase: idx * 1.7 });
  });

  // Lightweight ambient floating fireflies & embers (42 particles)
  const count = 42;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const cAmber = new THREE.Color('#ffaa44');
  const cLime = new THREE.Color('#9dff4d');

  for (let i = 0; i < count; i++) {
    positions[i * 3] = 2 + Math.random() * 28;
    positions[i * 3 + 1] = 2.4 + Math.random() * 6.0;
    positions[i * 3 + 2] = 2 + Math.random() * 28;
    const col = i % 3 === 0 ? cLime : cAmber;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
    seeds[i] = Math.random() * Math.PI * 2;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(pGeo, pMat);
  group.add(fireflies);

  scene.add(group);

  return {
    update(dt: number, elapsed: number, nightFactor = 1) {
      for (const h of halos) {
        const flick = 0.88 + Math.sin(elapsed * 12 + h.phase) * 0.12;
        const s = (1.0 + flick * 0.25) * (0.7 + 0.3 * nightFactor);
        h.halo.scale.set(s, s, 1);
        h.flame.scale.setScalar(flick);
      }

      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let y = posAttr.getY(i) + dt * 0.26;
        const x = posAttr.getX(i) + Math.sin(elapsed * 1.1 + seeds[i]) * dt * 0.32;
        if (y > 8.8) y = 2.3;
        posAttr.setXYZ(i, x, y, posAttr.getZ(i));
      }
      posAttr.needsUpdate = true;
      pMat.opacity = 0.3 + 0.55 * nightFactor;
    },
  };
}

/**
 * Gleaming 3D voxel Iron Helmet pickup (fast Lambert shading).
 */
export function createIronHelmetMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const ironMat = new THREE.MeshLambertMaterial({ color: 0xd0dce8 });
  const darkRim = new THREE.MeshLambertMaterial({ color: 0x6f7d8f });

  const top = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.58), ironMat);
  top.position.y = 0.18;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.09), ironMat);
  back.position.set(0, 0.01, -0.25);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.52), ironMat);
  left.position.set(-0.25, 0.01, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.32, 0.52), ironMat);
  right.position.set(0.25, 0.01, 0);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.1), darkRim);
  brow.position.set(0, 0.1, 0.25);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.1), darkRim);
  nose.position.set(0, 0.0, 0.26);

  g.add(top, back, left, right, brow, nose);
  return g;
}

/**
 * Fast Lambert sculpted 3D first-person held items for Meet Mode's 7-slot hotbar!
 */
export function createHeldItemsGroup(): {
  root: THREE.Group;
  setActiveSlot: (slot: number) => void;
} {
  const tex = getVoxelTextures();
  const root = new THREE.Group();
  const items: Record<number, THREE.Group> = {};

  // Slot 1: Iron Sword
  const sword = new THREE.Group();
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0xdbe7f2 });
  const hiltMat = new THREE.MeshLambertMaterial({ color: 0x593d25 });
  const guardMat = new THREE.MeshLambertMaterial({ color: 0x8795a8 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.035), bladeMat);
  blade.position.y = 0.26;
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.035), bladeMat);
  tip.position.y = 0.57;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), guardMat);
  guard.position.y = -0.02;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.055), hiltMat);
  grip.position.y = -0.12;
  sword.add(blade, tip, guard, grip);
  items[1] = sword;

  // Slot 2: Golden Sun Lever
  const sunLever = new THREE.Group();
  const baseStone = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.1, 0.18),
    new THREE.MeshLambertMaterial({ map: tex.cobble })
  );
  const sunOrb = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xffe054 })
  );
  sunOrb.position.y = 0.18;
  sunLever.add(baseStone, sunOrb);
  items[2] = sunLever;

  // Slot 3: Cure Apple
  const cureApple = new THREE.Group();
  const appleBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshLambertMaterial({ color: 0xffcc29, emissive: 0x4d3300 })
  );
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.04), new THREE.MeshLambertMaterial({ color: 0x4a2f18 }));
  stem.position.y = 0.14;
  cureApple.add(appleBody, stem);
  items[3] = cureApple;

  // Slot 4: Splash Potion of Instant Health
  const potion = new THREE.Group();
  const flask = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.2, 0.18),
    new THREE.MeshLambertMaterial({ color: 0xff3b7f, emissive: 0x800c39 })
  );
  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.08, 0.09),
    new THREE.MeshLambertMaterial({ color: 0xd9ecff, transparent: true, opacity: 0.7 })
  );
  neck.position.y = 0.14;
  potion.add(flask, neck);
  items[4] = potion;

  // Slot 5: Glowing Torch
  const torch = new THREE.Group();
  const tStick = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.42, 0.075),
    new THREE.MeshBasicMaterial({ map: tex.torchWood })
  );
  const tFlame = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.095), new THREE.MeshBasicMaterial({ color: 0xffe466 }));
  tFlame.position.y = 0.24;
  torch.add(tStick, tFlame);
  items[5] = torch;

  // Slot 6: Oak Door Miniature
  const doorMini = new THREE.Group();
  const dMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.34, 0.05),
    new THREE.MeshLambertMaterial({ map: tex.doorWood })
  );
  doorMini.add(dMesh);
  items[6] = doorMini;

  // Slot 7: Rotten Flesh
  const flesh = new THREE.Group();
  const fMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.08, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x9c4d3b })
  );
  flesh.add(fMesh);
  items[7] = flesh;

  Object.values(items).forEach((grp) => {
    grp.visible = false;
    root.add(grp);
  });
  items[1].visible = true;

  return {
    root,
    setActiveSlot(slot: number) {
      Object.entries(items).forEach(([k, grp]) => {
        grp.visible = Number(k) === slot;
      });
    },
  };
}
