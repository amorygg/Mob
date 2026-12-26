import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Crosshair, Play, RotateCcw, Shield, BookOpen, Disc, Zap, Maximize2, Minimize2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { VillageArena } from '../game/world/villageArena';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { damp, dampAngle } from '../game/models/smoothMotion';
import type { SkeletonVariant } from '../game/models/skeletonRig';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { createCreeperRig } from '../game/models/creeperRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type GameStatus = 'ready' | 'playing' | 'won';

const VARIANT_META: Record<
  SkeletonVariant,
  { badge: string; title: string; subtitle: string; startBtn: string; accent: string; tipColor: number }
> = {
  normal: {
    badge: 'SKELETON POV · ARCHER',
    title: 'BECOME THE SKELETON',
    subtitle:
      "Step into the Skeleton's 1.74m bony eyes! Hold Left Click (or E) to draw your bow with sniper zoom, lead moving targets across the moonlit village, and snipe the green Creeper to drop a Music Disc!",
    startBtn: 'DRAW BOW & START',
    accent: '#99f0ff',
    tipColor: 0x99f0ff,
  },
  stray: {
    badge: 'STRAY POV · FROST ARCHER',
    title: 'BECOME THE STRAY',
    subtitle:
      'Hunt across the snowy tundra with glacial Arrows of Slowness! Hold Left Click (or E) to draw frost-tipped arrows that chill moving targets and drop a Music Disc from the Creeper!',
    startBtn: 'DRAW FROST BOW',
    accent: '#7dd3fc',
    tipColor: 0x38bdf8,
  },
  bogged: {
    badge: 'BOGGED POV · POISON ARCHER',
    title: 'BECOME THE BOGGED',
    subtitle:
      'Stalk the misty swamp with venomous Poison Arrows and faster bow draw! Snipe all 6 targets including the roaming Creeper with your toxic Swamp arrows!',
    startBtn: 'DRAW POISON BOW',
    accent: '#a3e635',
    tipColor: 0x84cc16,
  },
  wither: {
    badge: 'WITHER SKELETON POV · STONE SWORD',
    title: 'BECOME THE WITHER SKELETON',
    subtitle:
      'Tower at 2.12m eye height in the Nether Fortress! Wield a Stone Sword — Left Click or press E to unleash a dark Wither Slash & melee cleave that withers targets on impact!',
    startBtn: 'UNSHEATHE STONE SWORD',
    accent: '#c084fc',
    tipColor: 0xa855f7,
  },
};

export function SkeletonPovPage({ variant = 'normal' }: { variant?: SkeletonVariant }) {
  const meta = VARIANT_META[variant];
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [drawPower, setDrawPower] = useState(0);
  const [hits, setHits] = useState(0);
  const [totalTargets] = useState(6);
  const [arrowsFired, setArrowsFired] = useState(0);
  const [discDropped, setDiscDropped] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [banner, setBanner] = useState(
    variant === 'wither'
      ? 'Left Click or E to cleave with your Stone Sword & fire dark Wither Slashes! Clear all 6 targets!'
      : 'Hold LEFT CLICK or E to draw your Bow, release to snipe all 6 targets! Snipe the Creeper for a Music Disc!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<GameStatus>('ready');
  const apiRef = useRef<{ lockPointer: () => void; quickFire: () => void }>({
    lockPointer: () => {},
    quickFire: () => {},
  });

  useEffect(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setHits(0);
    setArrowsFired(0);
    setDiscDropped(false);
    setElapsedSec(0);
    setDrawPower(0);
    setBanner(
      variant === 'wither'
        ? 'Left Click or E to cleave with your Stone Sword & fire dark Wither Slashes! Clear all 6 targets!'
        : 'Hold LEFT CLICK or E to draw your Bow, release to snipe all 6 targets! Snipe the Creeper for a Music Disc!'
    );
  }, [variant]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const startGame = useCallback(() => {
    soundEngine.playBoneRattle();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartGame = useCallback(() => {
    setHits(0);
    setArrowsFired(0);
    setDiscDropped(false);
    setElapsedSec(0);
    setDrawPower(0);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
    soundEngine.playBoneRattle();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 920;
    const h = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const sky = new THREE.Color(
      variant === 'wither'
        ? '#260c0e'
        : variant === 'stray'
          ? '#182b42'
          : variant === 'bogged'
            ? '#16241b'
            : '#090d1b'
    );
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), 0.032);

    const camera = new THREE.PerspectiveCamera(73, w / h, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x6e8cc7, 0x161426, 0.72));
    const moonDir = new THREE.DirectionalLight(0xa3c8ff, 0.85);
    moonDir.position.set(16, 26, 12);
    scene.add(moonDir);

    const arenaBiome: ArenaBiome =
      variant === 'stray'
        ? 'snowy'
        : variant === 'wither'
          ? 'nether'
          : variant === 'bogged'
            ? 'swamp'
            : 'village';
    const arena: VillageArena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.72));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // First-person BONY ARM + VARIANT WEAPON (Stone Sword for Wither Skeleton, Sculpted Bow for Archers!)
    const isWither = variant === 'wither';
    const boneColor = isWither ? 0x2a252a : variant === 'stray' ? 0xbdd9ec : variant === 'bogged' ? 0x9db488 : 0xffffff;
    const tipColor = VARIANT_META[variant].tipColor;

    const bowRig = new THREE.Group();
    bowRig.position.set(0.42, -0.32, -0.62);
    const boneArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.48),
      new THREE.MeshLambertMaterial({ map: tex.skeletonBone, color: boneColor })
    );
    boneArm.position.set(0.06, -0.08, 0.14);
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x805632 });
    const fpArrow = new THREE.Group();

    if (isWither) {
      // Authentic Wither Skeleton Stone Sword in first-person!
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.62, 0.045),
        new THREE.MeshLambertMaterial({ color: 0x6e737b, emissive: 0x241033, emissiveIntensity: 0.35 })
      );
      blade.position.set(-0.02, 0.28, -0.14);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.065), new THREE.MeshLambertMaterial({ color: 0x454952 }));
      guard.position.set(-0.02, -0.02, -0.14);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.17, 0.055), woodMat);
      grip.position.set(-0.02, -0.13, -0.14);
      bowRig.add(boneArm, blade, guard, grip);
    } else {
      const bowTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), woodMat);
      bowTop.position.set(0, 0.17, -0.1);
      bowTop.rotation.x = -0.32;
      const bowBot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), woodMat);
      bowBot.position.set(0, -0.17, -0.1);
      bowBot.rotation.x = 0.32;
      const bowStr = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.64, 0.015), new THREE.MeshBasicMaterial({ color: 0xe6edf5 }));
      bowStr.position.set(0, 0, -0.02);

      const fpShaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.56), woodMat);
      const fpTip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.085), new THREE.MeshBasicMaterial({ color: tipColor }));
      fpTip.position.z = -0.3;
      fpArrow.add(fpShaft, fpTip);
      fpArrow.position.set(0, 0, -0.18);
      bowRig.add(boneArm, bowTop, bowBot, bowStr, fpArrow);
    }

    camera.add(bowRig);
    scene.add(camera);

    // Build 6 Archery/Combat Targets (5 animated Villagers + 1 REAL 3D Creeper Bonus Target!)
    interface TargetActor {
      mesh: THREE.Group;
      villagerRig?: ReturnType<typeof createVillagerRig>;
      creeperRig?: ReturnType<typeof createCreeperRig>;
      basePos: THREE.Vector3;
      pos: THREE.Vector3;
      yaw: number;
      patrolAxis: 'x' | 'z';
      patrolRange: number;
      speed: number;
      alive: boolean;
      isCreeper: boolean;
      seed: number;
    }

    const targets: TargetActor[] = [];
    const targetConfigs: { x: number; z: number; axis: 'x' | 'z'; range: number; speed: number; isCreeper?: boolean }[] = [
      { x: 10.5, z: 16.0, axis: 'x', range: 2.2, speed: 1.4 },
      { x: 20.5, z: 15.0, axis: 'z', range: 2.0, speed: 1.5 },
      { x: 15.5, z: 13.2, axis: 'x', range: 2.5, speed: 1.8 },
      { x: 8.5, z: 10.0, axis: 'z', range: 2.0, speed: 1.3 },
      { x: 23.5, z: 10.0, axis: 'z', range: 2.2, speed: 1.6 },
      { x: 15.5, z: 16.5, axis: 'x', range: 3.2, speed: 1.9, isCreeper: true },
    ];

    targetConfigs.forEach((cfg, idx) => {
      const grp = new THREE.Group();
      let villagerRig: ReturnType<typeof createVillagerRig> | undefined;
      let creeperRig: ReturnType<typeof createCreeperRig> | undefined;
      if (cfg.isCreeper) {
        // Real authentic 3D Creeper Rig (snipe it to unlock Music Disc fact!)
        creeperRig = createCreeperRig(1.0);
        grp.add(creeperRig.root);
        const discHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.05, 6, 16),
          new THREE.MeshBasicMaterial({ color: 0x4ade80 })
        );
        discHalo.rotation.x = Math.PI / 2;
        discHalo.position.y = 2.15;
        grp.add(discHalo);
      } else {
        villagerRig = createVillagerRig(1.0);
        grp.add(villagerRig.root);
        const halo = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.26, 0.26),
          new THREE.MeshBasicMaterial({ color: 0xff5252 })
        );
        halo.position.y = 2.38;
        grp.add(halo);
      }

      const floorY = arena.getFloorHeight(cfg.x, 2.5, cfg.z);
      const bp = new THREE.Vector3(cfg.x, floorY, cfg.z);
      grp.position.copy(bp);
      scene.add(grp);
      targets.push({
        mesh: grp,
        villagerRig,
        creeperRig,
        basePos: bp,
        pos: bp.clone(),
        yaw: 0,
        patrolAxis: cfg.axis,
        patrolRange: cfg.range,
        speed: cfg.speed,
        alive: true,
        isCreeper: Boolean(cfg.isCreeper),
        seed: idx * 1.4,
      });
    });

    // Live 3D Physics Arrows / Wither Slashes
    interface ArrowProj {
      mesh: THREE.Group;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      stuck: boolean;
      life: number;
      isWitherWave: boolean;
    }
    const arrows: ArrowProj[] = [];
    let swordSwing = 0;

    const recordTargetElim = (t: TargetActor, center: THREE.Vector3) => {
      t.alive = false;
      t.mesh.visible = false;
      hitCount++;
      setHits(hitCount);
      soundEngine.playCureChime();
      particles.burst(center, t.isCreeper ? 0x4ade80 : tipColor, 18, 4.6);

      if (t.isCreeper) {
        setDiscDropped(true);
        unlockFact('skeleton-disc');
        unlockAchievement('music-disc-sniper', 'Music Disc Sniper', 'Sniped a Creeper as a Skeleton!');
        setBanner('💿 BULLSEYE! Taking down the Creeper dropped a rare Music Disc!');
      } else if (variant === 'stray') {
        setBanner(`❄️ FROST ARROW HIT! Target chilled (${hitCount}/${totalTargets})!`);
      } else if (variant === 'bogged') {
        setBanner(`☠️ POISON ARROW HIT! Target withered (${hitCount}/${totalTargets})!`);
      } else if (variant === 'wither') {
        setBanner(`⚔️ WITHER CLEAVE! Target afflicted (${hitCount}/${totalTargets})!`);
      } else {
        setBanner(`🎯 DIRECT HIT! ${hitCount}/${totalTargets} targets cleared!`);
      }

      if (hitCount >= totalTargets) {
        soundEngine.playWin();
        setStatus('won');
        statusRef.current = 'won';
        unlockFact('skeleton-strafe');
        if (document.pointerLockElement) document.exitPointerLock();
      }
    };

    const fireArrow = (charge: number) => {
      const power = 0.35 + charge * 0.65;
      setArrowsFired((n) => n + 1);

      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const startPos = camera.position.clone().addScaledVector(dir, 0.72);

      if (isWither) {
        swordSwing = 1.0;
        soundEngine.playSwordSwing();
        // Immediate wide melee cleave in front of Wither Skeleton
        for (const t of targets) {
          if (!t.alive) continue;
          const center = t.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
          if (pos.distanceTo(t.pos) < 4.4) {
            recordTargetElim(t, center);
          }
        }
        // Plus a dark Wither Slash arc so distant fortress targets are reachable too!
        const slashGrp = new THREE.Group();
        const arc = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.14, 0.22),
          new THREE.MeshBasicMaterial({ color: 0xa855f7 })
        );
        const core = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.08, 0.28),
          new THREE.MeshBasicMaterial({ color: 0x1e1328 })
        );
        slashGrp.add(arc, core);
        slashGrp.position.copy(startPos);
        slashGrp.lookAt(startPos.clone().add(dir));
        scene.add(slashGrp);
        arrows.push({
          mesh: slashGrp,
          pos: startPos,
          vel: dir.multiplyScalar(22),
          stuck: false,
          life: 2.2,
          isWitherWave: true,
        });
        return;
      }

      soundEngine.playBowTwang(power);
      const arrowGrp = new THREE.Group();
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.65), woodMat);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.095), new THREE.MeshBasicMaterial({ color: tipColor }));
      tip.position.z = -0.34;
      arrowGrp.add(sh, tip);
      arrowGrp.position.copy(startPos);
      arrowGrp.lookAt(startPos.clone().add(dir));
      scene.add(arrowGrp);

      arrows.push({
        mesh: arrowGrp,
        pos: startPos,
        vel: dir.multiplyScalar(14 + power * 24),
        stuck: false,
        life: 6.0,
        isWitherWave: false,
      });
    };

    // Player Skeleton Physics (Wither Skeleton = 2.12m eye height, others = 1.74m!)
    const eyeHeight = isWither ? 2.12 : 1.74;
    const pos = new THREE.Vector3(15.5, 2.0, 25.5);
    const vel = new THREE.Vector3();
    let onGround = true;
    let smoothFov = 73;
    let drawing = false;
    let curDraw = 0;
    let hitCount = 0;
    let elapsedTotal = 0;
    let hudAccum = 0;
    let wasInWater = false;

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.02,
      isPlaying: () => statusRef.current === 'playing',
      onRightClick: () => {
        const res = arena.toggleNearestDoor(pos, 4.4);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setBanner(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        }
      },
      onLeftClick: () => {
        if (isWither) {
          fireArrow(1);
        } else {
          drawing = true;
        }
      },
      onLeftRelease: () => {
        if (!isWither && drawing && statusRef.current === 'playing') {
          fireArrow(curDraw);
          drawing = false;
          curDraw = 0;
          setDrawPower(0);
        }
      },
      onKeyDown: (e) => {
        if (e.code === 'KeyE' && statusRef.current === 'playing') {
          if (isWither) fireArrow(1);
          else drawing = true;
        }
      },
      onKeyUp: (e) => {
        if (!isWither && e.code === 'KeyE' && drawing && statusRef.current === 'playing') {
          fireArrow(curDraw);
          drawing = false;
          curDraw = 0;
          setDrawPower(0);
        }
      },
    });

    apiRef.current = {
      lockPointer: () => look.lockPointer(),
      quickFire: () => {
        if (statusRef.current === 'playing') fireArrow(0.85);
      },
    };

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 920;
      const nh = container.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      atmosphere.update(dt, elapsed, 0.9);
      particles.update(dt);

      if (statusRef.current === 'playing') {
        elapsedTotal += dt;
        look.update(dt);

        // Bow draw charge & sniper FOV zoom (Bogged draws faster!)
        if (!isWither && drawing) {
          curDraw = Math.min(1, curDraw + dt * (variant === 'bogged' ? 1.7 : 1.35));
        }
        const targetFov = !isWither && drawing ? 73 - curDraw * 15 : 73;
        smoothFov = damp(smoothFov, targetFov, 10, dt);
        if (Math.abs(camera.fov - smoothFov) > 0.05) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Smooth Skeleton strafing movement!
        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) wish.add(right);
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) wish.sub(right);

        const sprinting = Boolean(look.keys['ShiftLeft'] || look.keys['ShiftRight']);
        const baseSpd = isWither ? 5.6 : 4.8;
        const speed = !isWither && drawing ? 3.2 : sprinting ? baseSpd + 2.0 : baseSpd;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(speed);
          vel.x = damp(vel.x, wish.x, 14, dt);
          vel.z = damp(vel.z, wish.z, 14, dt);
        } else {
          vel.x = damp(vel.x, 0, 12, dt);
          vel.z = damp(vel.z, 0, 12, dt);
        }

        const nx = pos.x + vel.x * dt;
        if (!arena.isWalkableCollision(nx, pos.y, pos.z)) pos.x = nx;
        const nz = pos.z + vel.z * dt;
        if (!arena.isWalkableCollision(pos.x, pos.y, nz)) pos.z = nz;

        const phys = stepPlayerVerticalPhysics(
          arena,
          pos,
          vel,
          dt,
          Boolean(look.keys['Space']),
          onGround,
          wasInWater,
          { jumpVel: 7.9, entityHeight: eyeHeight + 0.16 }
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Smoothly move & turn patrolling Targets!
        for (const t of targets) {
          if (!t.alive) continue;
          const off = Math.sin(elapsed * t.speed + t.seed) * t.patrolRange;
          const tx = t.basePos.x + (t.patrolAxis === 'x' ? off : 0);
          const tz = t.basePos.z + (t.patrolAxis === 'z' ? off : 0);
          const ty = arena.getFloorHeight(tx, t.pos.y + 0.3, tz);
          t.pos.set(tx, damp(t.pos.y, ty, 14, dt), tz);
          t.mesh.position.copy(t.pos);
          t.yaw = dampAngle(t.yaw, Math.atan2(pos.x - t.pos.x, pos.z - t.pos.z), 6.5, dt);
          t.mesh.rotation.y = t.yaw;
          t.villagerRig?.updatePose({ elapsed, walking: 0.85, panic: false });
          t.creeperRig?.updatePose({ elapsed, walking: 0.9, fuse: 0 });
        }

        // Update 3D physics Arrows & Wither Slashes
        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.life -= dt;
          if (!a.stuck) {
            if (!a.isWitherWave) a.vel.y -= 14.5 * dt;
            a.pos.addScaledVector(a.vel, dt);
            a.mesh.position.copy(a.pos);
            a.mesh.lookAt(a.pos.clone().add(a.vel));

            if (arena.grid.isSolid(Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z)) || a.pos.y <= 1.2) {
              if (a.isWitherWave) {
                a.life = 0;
              } else {
                a.stuck = true;
              }
              soundEngine.playHit();
              particles.burst(a.pos, tipColor, 6, 2.6);
            } else {
              for (const t of targets) {
                if (!t.alive) continue;
                const center = t.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
                if (a.pos.distanceTo(center) < (a.isWitherWave ? 1.25 : 0.98)) {
                  a.life = 0;
                  recordTargetElim(t, center);
                  break;
                }
              }
            }
          }

          if (a.life <= 0) {
            scene.remove(a.mesh);
            arrows.splice(i, 1);
          }
        }

        hudAccum += dt;
        if (hudAccum >= 0.08) {
          hudAccum = 0;
          setDrawPower(Math.round(curDraw * 100));
          setElapsedSec(Math.floor(elapsedTotal));
        }
      }

      // Apply Eye Height (2.12m Wither Skeleton, 1.74m Archers)
      camera.position.set(pos.x, pos.y + eyeHeight, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;

      // Animate first-person Stone Sword cleave or Bow pullback!
      if (isWither) {
        swordSwing = Math.max(0, swordSwing - dt * 5.2);
        const swingArc = Math.sin(swordSwing * Math.PI);
        bowRig.position.set(0.42 - swingArc * 0.24, -0.32 + Math.sin(elapsed * 2.4) * 0.014, -0.62 - swingArc * 0.2);
        bowRig.rotation.set(-swingArc * 1.1, swingArc * 0.55, swingArc * 0.35);
      } else {
        fpArrow.position.z = -0.18 + curDraw * 0.24;
        bowRig.position.x = 0.42 - curDraw * 0.14;
        bowRig.position.y = -0.32 + curDraw * 0.08 + Math.sin(elapsed * 2.5) * 0.012;
        bowRig.rotation.set(0, 0, 0);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      particles.dispose();
      look.dispose();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [variant, runKey, totalTargets, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className="px-2 py-0.5 bg-[#1a2b42] border font-pixel-ui text-[10px] shrink-0"
              style={{ borderColor: meta.accent, color: meta.accent }}
            >
              {meta.badge}
            </span>
            <span className="text-xs sm:text-sm text-[#e2ecf8] truncate" title={banner}>
              {banner}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button onClick={restartGame} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        <div
          ref={viewportRef}
          className={
            isFullscreen
              ? 'relative w-screen h-screen bg-[#060812] overflow-hidden'
              : 'relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden'
          }
        >
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {/* Crosshair + Bow Draw Charge Arc */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-5 h-5 relative opacity-90">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#99f0ff] -translate-y-1/2 shadow" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#99f0ff] -translate-x-1/2 shadow" />
              </div>
              {drawPower > 0 && (
                <div className="w-24 h-2 bg-black/75 border border-[#7dd3fc] overflow-hidden">
                  <div
                    className={`h-full ${drawPower >= 95 ? 'bg-[#9dff4d]' : 'bg-[#7dd3fc]'}`}
                    style={{ width: `${drawPower}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Top HUD */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between gap-2">
            <div className="bg-[#090b14]/84 border border-[#7dd3fc]/40 px-3 py-2 font-pixel-ui text-xs space-y-1">
              <div className="text-[#99f0ff] flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5" /> TARGETS: {hits} / {totalTargets}
              </div>
              <div className="text-[#9eb4d6]">
                {variant === 'wither' ? 'SLASHES' : 'ARROWS'}: {arrowsFired}
              </div>
              {discDropped && (
                <div className="text-[#9dff4d] flex items-center gap-1 text-[10px]">
                  <Disc className="w-3.5 h-3.5" /> MUSIC DISC UNLOCKED!
                </div>
              )}
            </div>
            <div className="bg-[#090b14]/84 border border-[#7dd3fc]/40 px-3 py-2 font-pixel-ui text-xs text-[#ffd866]">
              TIME: {elapsedSec}s
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-2">
            <button onClick={() => apiRef.current.quickFire()} className="mc-btn mc-btn-green px-4 py-1.5 text-xs">
              <Zap className="w-3.5 h-3.5" /> {variant === 'wither' ? 'Wither Sword Slash' : 'Quick Fire Arrow'}
            </button>
          </div>

          <button
            onClick={toggleFullscreen}
            className="absolute bottom-3 right-3 z-20 mc-btn mc-btn-stone px-2.5 py-1.5 text-[10px]"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg" style={{ color: meta.accent }}>
                      {meta.title}
                    </div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">{meta.subtitle}</p>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> {meta.startBtn}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#9dff4d]">SHARPSHOOTER CLEAR!</div>
                    <p className="text-base text-[#d6ebd1]">
                      Cleared all <b>{totalTargets}</b> targets in <b>{elapsedSec}s</b> using{' '}
                      <b>{arrowsFired}</b> arrows!
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Beat Your Time
                      </button>
                      <Link to="/mob/skeleton/meet" className="mc-btn mc-btn-amber px-4 py-2.5 text-xs">
                        <Shield className="w-4 h-4" /> Meet Skeleton (Shield!)
                      </Link>
                      <Link to="/mob/skeleton" className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
                        <BookOpen className="w-4 h-4" /> Mob Book
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
