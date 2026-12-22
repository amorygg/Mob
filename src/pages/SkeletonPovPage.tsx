import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Crosshair, Play, RotateCcw, Shield, BookOpen, Disc, Zap } from 'lucide-react';
import { Layout } from '../components/Layout';
import { VillageArena } from '../game/world/villageArena';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import type { SkeletonVariant } from '../game/models/skeletonRig';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type GameStatus = 'ready' | 'playing' | 'won';

export function SkeletonPovPage({ variant = 'normal' }: { variant?: SkeletonVariant }) {
  const mountRef = useRef<HTMLDivElement>(null);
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
    'Hold LEFT CLICK or E to draw your Bow, release to snipe all 6 targets! Snipe the green Creeper for a Music Disc!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<GameStatus>('ready');
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef<{ lockPointer: () => void; quickFire: () => void }>({
    lockPointer: () => {},
    quickFire: () => {},
  });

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

    // First-person BONY SKELETON ARM + SCULPTED BOW & PULLING ARROW attached to camera!
    const bowRig = new THREE.Group();
    bowRig.position.set(0.42, -0.32, -0.62);
    const boneArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.48),
      new THREE.MeshLambertMaterial({ map: tex.skeletonBone })
    );
    boneArm.position.set(0.06, -0.08, 0.14);
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x805632 });
    const bowTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), woodMat);
    bowTop.position.set(0, 0.17, -0.1);
    bowTop.rotation.x = -0.32;
    const bowBot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), woodMat);
    bowBot.position.set(0, -0.17, -0.1);
    bowBot.rotation.x = 0.32;
    const bowStr = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.64, 0.015), new THREE.MeshBasicMaterial({ color: 0xe6edf5 }));
    bowStr.position.set(0, 0, -0.02);

    const fpArrow = new THREE.Group();
    const fpShaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.56), woodMat);
    const fpTip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.08), new THREE.MeshBasicMaterial({ color: 0x99f0ff }));
    fpTip.position.z = -0.3;
    fpArrow.add(fpShaft, fpTip);
    fpArrow.position.set(0, 0, -0.18);

    bowRig.add(boneArm, bowTop, bowBot, bowStr, fpArrow);
    camera.add(bowRig);
    scene.add(camera);

    // Build 6 Archery Targets across the village (5 patrol targets + 1 Green Creeper Bonus Target!)
    interface TargetActor {
      mesh: THREE.Group;
      basePos: THREE.Vector3;
      pos: THREE.Vector3;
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
      if (cfg.isCreeper) {
        // Stylized Green Creeper Silhouette Target (snipe it to unlock Music Disc fact!)
        const cMat = new THREE.MeshLambertMaterial({ color: 0x3ea838 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.32), cMat);
        body.position.y = 0.95;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), cMat);
        head.position.y = 1.66;
        const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.03), new THREE.MeshBasicMaterial({ color: 0x0b120b }));
        eyeL.position.set(-0.11, 1.72, 0.27);
        const eyeR = eyeL.clone();
        eyeR.position.x = 0.11;
        const feet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.5, 0.56), cMat);
        feet.position.y = 0.25;
        grp.add(body, head, eyeL, eyeR, feet);
      } else {
        const vRig = createVillagerRig(1.0);
        grp.add(vRig.root);
        // Red bullseye halo above target
        const halo = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.28, 0.28),
          new THREE.MeshBasicMaterial({ color: 0xff5252 })
        );
        halo.position.y = 2.35;
        grp.add(halo);
      }

      const bp = new THREE.Vector3(cfg.x, 2.0, cfg.z);
      grp.position.copy(bp);
      scene.add(grp);
      targets.push({
        mesh: grp,
        basePos: bp,
        pos: bp.clone(),
        patrolAxis: cfg.axis,
        patrolRange: cfg.range,
        speed: cfg.speed,
        alive: true,
        isCreeper: Boolean(cfg.isCreeper),
        seed: idx * 1.4,
      });
    });

    // Live 3D Physics Arrows
    interface ArrowProj {
      mesh: THREE.Group;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      stuck: boolean;
      life: number;
    }
    const arrows: ArrowProj[] = [];

    const fireArrow = (charge: number) => {
      const power = 0.35 + charge * 0.65;
      soundEngine.playBowTwang(power);
      setArrowsFired((n) => n + 1);

      const arrowGrp = new THREE.Group();
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.65), woodMat);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.09), new THREE.MeshBasicMaterial({ color: 0x99f0ff }));
      tip.position.z = -0.34;
      arrowGrp.add(sh, tip);

      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const startPos = camera.position.clone().addScaledVector(dir, 0.65);
      arrowGrp.position.copy(startPos);
      arrowGrp.lookAt(startPos.clone().add(dir));
      scene.add(arrowGrp);

      arrows.push({
        mesh: arrowGrp,
        pos: startPos,
        vel: dir.multiplyScalar(14 + power * 24),
        stuck: false,
        life: 6.0,
      });
    };

    // Player Skeleton Physics (eyeHeight = 1.74!)
    const pos = new THREE.Vector3(15.5, 2.0, 25.5);
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = 0; // looking north toward village targets (-Z)
    let targetPitch = -0.02;
    let smoothYaw = targetYaw;
    let smoothPitch = targetPitch;
    let smoothFov = 73;
    let drawing = false;
    let curDraw = 0;
    let hitCount = 0;
    let elapsedTotal = 0;
    let hudAccum = 0;

    apiRef.current = {
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Drag fallback
        }
      },
      quickFire: () => {
        if (statusRef.current === 'playing') fireArrow(0.85);
      },
    };

    let isDragging = false;
    let wasInWater = false;
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (e.button === 2) {
        const res = arena.toggleNearestDoor(pos, 4.4);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setBanner(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        }
        return;
      }
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) drawing = true;
      } else {
        isDragging = true;
        apiRef.current.lockPointer();
      }
    };
    const onMouseUp = () => {
      isDragging = false;
      if (drawing && statusRef.current === 'playing') {
        fireArrow(curDraw);
        drawing = false;
        curDraw = 0;
        setDrawPower(0);
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement || isDragging) {
        targetYaw -= e.movementX * 0.0024;
        targetPitch = THREE.MathUtils.clamp(targetPitch - e.movementY * 0.0022, -1.15, 1.15);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE' && statusRef.current === 'playing') drawing = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'KeyE' && drawing && statusRef.current === 'playing') {
        fireArrow(curDraw);
        drawing = false;
        curDraw = 0;
        setDrawPower(0);
      }
    };
    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 920;
      const nh = container.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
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
        smoothYaw += (targetYaw - smoothYaw) * Math.min(1, dt * 24);
        smoothPitch += (targetPitch - smoothPitch) * Math.min(1, dt * 24);

        // Bow draw charge & sniper FOV zoom!
        if (drawing) {
          curDraw = Math.min(1, curDraw + dt * 1.35);
        }
        const targetFov = drawing ? 73 - curDraw * 15 : 73;
        smoothFov += (targetFov - smoothFov) * Math.min(1, dt * 10);
        if (Math.abs(camera.fov - smoothFov) > 0.05) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Smooth Skeleton strafing movement!
        const forward = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
        const right = new THREE.Vector3(Math.cos(smoothYaw), 0, -Math.sin(smoothYaw));
        const wish = new THREE.Vector3();
        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) wish.add(forward);
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) wish.sub(forward);
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) wish.add(right);
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) wish.sub(right);

        const sprinting = Boolean(keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight']);
        const speed = drawing ? 3.2 : sprinting ? 6.8 : 4.8;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(speed);
          vel.x += (wish.x - vel.x) * Math.min(1, dt * 14);
          vel.z += (wish.z - vel.z) * Math.min(1, dt * 14);
        } else {
          vel.x *= Math.exp(-12 * dt);
          vel.z *= Math.exp(-12 * dt);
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
          Boolean(keysRef.current['Space']),
          onGround,
          wasInWater,
          7.9
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Move patrolling Targets
        for (const t of targets) {
          if (!t.alive) continue;
          const off = Math.sin(elapsed * t.speed + t.seed) * t.patrolRange;
          t.pos.set(
            t.basePos.x + (t.patrolAxis === 'x' ? off : 0),
            2.0,
            t.basePos.z + (t.patrolAxis === 'z' ? off : 0)
          );
          t.mesh.position.copy(t.pos);
          t.mesh.lookAt(pos.x, 2.0, pos.z);
        }

        // Update 3D physics Arrows & Hit Detection
        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.life -= dt;
          if (!a.stuck) {
            a.vel.y -= 14.5 * dt; // Realistic bow gravity arc!
            a.pos.addScaledVector(a.vel, dt);
            a.mesh.position.copy(a.pos);
            a.mesh.lookAt(a.pos.clone().add(a.vel));

            // Hit solid block?
            if (arena.grid.isSolid(Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z)) || a.pos.y <= 2.02) {
              a.stuck = true;
              soundEngine.playHit();
              particles.burst(a.pos, 0xcbd5e1, 5, 2.4);
            } else {
              // Hit Target?
              for (const t of targets) {
                if (!t.alive) continue;
                const center = t.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
                if (a.pos.distanceTo(center) < 0.95) {
                  t.alive = false;
                  t.mesh.visible = false;
                  a.life = 0;
                  hitCount++;
                  setHits(hitCount);
                  soundEngine.playCureChime();
                  particles.burst(center, t.isCreeper ? 0x4ade80 : 0xffd866, 18, 4.6);

                  if (t.isCreeper) {
                    setDiscDropped(true);
                    unlockFact('skeleton-disc');
                    unlockAchievement('music-disc-sniper', 'Music Disc Sniper', 'Sniped a Creeper as a Skeleton!');
                    setBanner('💿 BULLSEYE! Sniping the Creeper dropped a rare Music Disc!');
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

      // Skeleton Eye Height = 1.74!
      camera.position.set(pos.x, pos.y + 1.74, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = smoothYaw;
      camera.rotation.x = smoothPitch;

      // Animate arrow pulling back on bowstring!
      fpArrow.position.z = -0.18 + curDraw * 0.24;
      bowRig.position.x = 0.42 - curDraw * 0.14;
      bowRig.position.y = -0.32 + curDraw * 0.08 + Math.sin(elapsed * 2.5) * 0.012;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      particles.dispose();
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      renderer.dispose();
    };
  }, [runKey, totalTargets, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#1a2b42] border border-[#7dd3fc] font-pixel-ui text-[11px] text-[#bae6fd]">
              SKELETON POV · ARCHER
            </span>
            <span className="text-sm sm:text-base text-[#e2ecf8]">{banner}</span>
          </div>
          <button onClick={restartGame} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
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
              <div className="text-[#9eb4d6]">ARROWS: {arrowsFired}</div>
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
              <Zap className="w-3.5 h-3.5" /> Quick Fire Arrow
            </button>
          </div>

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#99f0ff]">BECOME THE SKELETON</div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">
                      Step into the Skeleton&apos;s <b>1.74m</b> bony eyes! Hold <b>Left Click</b> (or <b>E</b>) to
                      draw your bow with sniper zoom, lead moving targets across the moonlit village,
                      and snipe the green <b>Creeper</b> to drop a Music Disc!
                    </p>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> DRAW BOW &amp; START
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
