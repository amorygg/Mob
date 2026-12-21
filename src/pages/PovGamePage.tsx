import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Flame,
  Shield,
  Eye,
  Play,
  RotateCcw,
  Pause,
  Volume2,
  Swords,
  BookOpen,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { createVillageArena, VillageArena } from '../game/world/villageArena';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { createZombieRig } from '../game/models/zombieRig';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

type GameStatus = 'ready' | 'playing' | 'paused' | 'won' | 'lost';

export function PovGamePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);
  const recordPovTime = useGameStore((s) => s.recordPovTime);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [hp, setHp] = useState(20);
  const [inShade, setInShade] = useState(true);
  const [burning, setBurning] = useState(false);
  const [doorHp, setDoorHp] = useState(4);
  const [sensesOn, setSensesOn] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintText, setHintText] = useState(
    lang === 'id'
      ? 'Berlindung di bayangan pohon & gerbang batu! Dobrak pintu kayu (E) untuk menangkap Villager.'
      : 'Stick to tree shadows & the stone archway! Smash the wooden cottage door (E) to tag the Villager.'
  );
  const [hordeCooldown, setHordeCooldown] = useState(0);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [runKey, setRunKey] = useState(0);

  // Refs for game loop access without re-creating Three.js scene
  const statusRef = useRef<GameStatus>('ready');
  const sensesRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const actionsRef = useRef<{ bash: () => void; groan: () => void; lockPointer: () => void }>({
    bash: () => {},
    groan: () => {},
    lockPointer: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    sensesRef.current = sensesOn;
  }, [sensesOn]);

  const startGame = useCallback(() => {
    soundEngine.playZombieGroan(0.95);
    setStatus('playing');
    statusRef.current = 'playing';
    actionsRef.current.lockPointer();
  }, []);

  const restartGame = useCallback(() => {
    setHp(20);
    setDoorHp(4);
    setBurning(false);
    setInShade(true);
    setElapsedSec(0);
    setHordeCooldown(0);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
    soundEngine.playZombieGroan(1.0);
  }, []);

  const toggleSenses = useCallback(() => {
    setSensesOn((prev) => {
      const next = !prev;
      sensesRef.current = next;
      if (next) {
        soundEngine.playClick();
        unlockFact('detection-40');
      }
      return next;
    });
  }, [unlockFact]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#669bd1');
    scene.background = skyColor;
    scene.fog = new THREE.Fog(skyColor, 14, 38);

    const camera = new THREE.PerspectiveCamera(74, width / height, 0.1, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambient = new THREE.AmbientLight(0xd9e8ff, 0.95);
    scene.add(ambient);
    const sunDir = new THREE.DirectionalLight(0xffe6b3, 1.0);
    sunDir.position.set(16, 28, 12);
    scene.add(sunDir);

    // Square blazing sunrise sun + clouds
    const sunSprite = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe478, side: THREE.DoubleSide })
    );
    sunSprite.position.set(22, 24, -8);
    sunSprite.lookAt(16, 2, 16);
    scene.add(sunSprite);

    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
    const clouds: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(5 + (i % 2) * 3, 0.6, 3), cloudMat);
      c.position.set(i * 6, 15 + (i % 2) * 1.2, 4 + ((i * 7) % 24));
      scene.add(c);
      clouds.push(c);
    }

    // Build shared 32x32 Village Arena
    const arena: VillageArena = createVillageArena();
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.96);
    scene.add(worldGroup);

    // Add interactive doors
    arena.doors.forEach((d) => scene.add(d.mesh));

    // Add glowing torches
    const torchGeo = new THREE.BoxGeometry(0.14, 0.55, 0.14);
    const torchMat = new THREE.MeshBasicMaterial({ map: tex.torchWood });
    arena.torchPositions.forEach((p) => {
      const tMesh = new THREE.Mesh(torchGeo, torchMat);
      tMesh.position.copy(p);
      scene.add(tMesh);
    });

    // Shade zone floor markers (subtle cool tint when Zombie Senses is ON)
    const shadeMarkers = new THREE.Group();
    shadeMarkers.visible = sensesRef.current;
    const shadeMat = new THREE.MeshBasicMaterial({
      color: 0x4dff88,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const tileGeo = new THREE.PlaneGeometry(0.92, 0.92);
    for (let z = 1; z < arena.size - 1; z++) {
      for (let x = 1; x < arena.size - 1; x++) {
        if (!arena.grid.isSolid(x, 2, z) && arena.isShadedAt(x + 0.5, 2, z + 0.5)) {
          const tile = new THREE.Mesh(tileGeo, shadeMat);
          tile.rotation.x = -Math.PI / 2;
          tile.position.set(x + 0.5, 2.02, z + 0.5);
          shadeMarkers.add(tile);
        }
      }
    }
    scene.add(shadeMarkers);

    // Target Villager inside the cottage
    const villager = createVillagerRig(1.0);
    villager.root.position.copy(arena.villagerSpawn);
    scene.add(villager.root);

    // Villager 40-block sense beacon pillar (visible when Senses ON)
    const senseBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.55, 11, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd23f,
        wireframe: true,
        transparent: true,
        opacity: 0.6,
      })
    );
    senseBeacon.position.set(0, 5.5, 0);
    senseBeacon.visible = sensesRef.current;
    villager.root.add(senseBeacon);

    // Ally Horde Zombies (spawned when pressing F: Horde Groan!)
    const allyZombies: { rig: ReturnType<typeof createZombieRig>; active: boolean }[] = [];
    for (let i = 0; i < 2; i++) {
      const rig = createZombieRig(1.0);
      rig.root.position.set(11 + i * 10, 2.0, 22);
      rig.root.visible = false;
      scene.add(rig.root);
      allyZombies.push({ rig, active: false });
    }

    // First-person outstretched ZOMBIE ARMS attached to the camera!
    const armsGroup = new THREE.Group();
    const armMat = new THREE.MeshLambertMaterial({ map: tex.zombieArm });
    const leftFpArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.72), armMat);
    leftFpArm.position.set(-0.38, -0.32, -0.58);
    const rightFpArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.72), armMat);
    rightFpArm.position.set(0.38, -0.32, -0.58);
    armsGroup.add(leftFpArm, rightFpArm);
    camera.add(armsGroup);
    scene.add(camera);

    // Player (Zombie POV) physics state — starts in shade under the southwest tree!
    const pos = arena.zombieStart.clone();
    let velY = 0;
    let onGround = true;
    let yaw = Math.atan2(arena.villagerSpawn.x - pos.x, arena.villagerSpawn.z - pos.z) + Math.PI;
    let pitch = -0.05;
    let lungeAnim = 0;
    let walkBob = 0;
    let stepAccum = 0;
    let currentHp = 20;
    let burnTick = 0;
    let timeElapsed = 0;
    let groanCd = 0;
    let doorShakeTimer = 0;

    // Bash wooden door or tag villager
    const performBashOrTag = () => {
      if (statusRef.current !== 'playing') return;
      lungeAnim = 1.0;

      // Check villager tag first
      const distVillager = pos.distanceTo(villager.root.position);
      if (distVillager < 2.35) {
        soundEngine.playWin();
        setStatus('won');
        statusRef.current = 'won';
        recordPovTime(timeElapsed);
        unlockAchievement('midnight-raider', 'Shade Stalker', 'Completed the Zombie POV village raid!');
        if (document.pointerLockElement) document.exitPointerLock();
        return;
      }

      // Check nearby doors
      for (const d of arena.doors) {
        if (d.broken) continue;
        const dx = pos.x - (d.x + 0.5);
        const dz = pos.z - (d.z + 0.5);
        const dist = Math.hypot(dx, dz);
        if (dist < 2.6) {
          if (d.isIron) {
            soundEngine.playHit();
            setHintText(
              lang === 'id'
                ? 'PINTU BESI! Zombi tidak bisa mendobrak pintu besi — cari pintu KAYU di depan!'
                : 'IRON DOOR! Zombies can NEVER break iron doors — find the WOODEN front door!'
            );
            unlockFact('door-breaker');
            return;
          }
          d.hp -= 1;
          doorShakeTimer = 0.25;
          setDoorHp(Math.max(0, d.hp));
          if (d.hp <= 0) {
            d.broken = true;
            d.mesh.visible = false;
            soundEngine.playDoorBash(true);
            unlockFact('door-breaker');
            setHintText(
              lang === 'id'
                ? 'PINTU HANCUR! Masuk dan tangkap Villager (E)!'
                : 'DOOR SMASHED! Rush inside and tag the Villager (E)!'
            );
          } else {
            soundEngine.playDoorBash(false);
            setHintText(
              lang === 'id'
                ? `GEDOR! Sisa kekuatan pintu kayu: ${d.hp}/${d.maxHp}`
                : `BANG! Wooden door durability: ${d.hp}/${d.maxHp}`
            );
          }
          return;
        }
      }

      soundEngine.playZombieGroan(1.1);
    };

    const performHordeGroan = () => {
      if (statusRef.current !== 'playing' || groanCd > 0) return;
      groanCd = 8;
      setHordeCooldown(8);
      lungeAnim = 0.8;
      soundEngine.playZombieGroan(0.72);
      unlockFact('horde-call');
      allyZombies.forEach((ally, idx) => {
        ally.active = true;
        ally.rig.root.visible = true;
        ally.rig.root.position.set(12 + idx * 7, 2.0, 21.5);
      });
      setHintText(
        lang === 'id'
          ? 'GERAMAN GEROMBOLAN! Zombi sekutu ikut mengepung rumah!'
          : 'HORDE GROAN! Two ally Zombies heard your call and are converging!'
      );
    };

    actionsRef.current = {
      bash: performBashOrTag,
      groan: performHordeGroan,
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Pointer lock unsupported; drag-to-look fallback remains active
        }
      },
    };

    // Input handlers (Pointer Lock + Drag fallback + Keyboard)
    let isDragging = false;
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) performBashOrTag();
      } else {
        isDragging = true;
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Drag fallback
        }
      }
    };
    const onMouseUp = () => {
      isDragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement || isDragging) {
        yaw -= e.movementX * 0.0028;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0024, -1.15, 1.15);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      keysRef.current[code] = true;
      if (code === 'KeyE') performBashOrTag();
      if (code === 'KeyF') performHordeGroan();
      if (code === 'KeyV') toggleSenses();
      if (code === 'Escape' && statusRef.current === 'playing') {
        setStatus('paused');
        statusRef.current = 'paused';
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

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

      // Drift clouds
      for (const c of clouds) {
        c.position.x += dt * 0.45;
        if (c.position.x > 36) c.position.x = -4;
      }

      // Sync senses overlay visibility
      shadeMarkers.visible = sensesRef.current;
      senseBeacon.visible = sensesRef.current;
      if (sensesRef.current) {
        senseBeacon.rotation.y += dt * 1.8;
      }

      if (statusRef.current === 'playing') {
        timeElapsed += dt;
        setElapsedSec(Math.floor(timeElapsed));

        if (groanCd > 0) {
          groanCd = Math.max(0, groanCd - dt);
          setHordeCooldown(Math.ceil(groanCd));
        }

        // Movement (authentic deliberate Zombie speed ~4.2 blocks/sec)
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const move = new THREE.Vector3();

        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) move.add(forward);
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) move.sub(forward);
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) move.add(right);
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) move.sub(right);
        if (keysRef.current['KeyQ']) yaw += dt * 2.1;

        const speed = 4.35;
        const moving = move.lengthSq() > 0;
        if (moving) {
          move.normalize().multiplyScalar(speed * dt);
          const nextX = pos.x + move.x;
          if (!arena.isWalkableCollision(nextX, pos.y, pos.z)) pos.x = nextX;
          const nextZ = pos.z + move.z;
          if (!arena.isWalkableCollision(pos.x, pos.y, nextZ)) pos.z = nextZ;

          walkBob += dt * 8.5;
          stepAccum += dt;
          if (stepAccum > 0.44 && onGround) {
            stepAccum = 0;
            soundEngine.playStep();
          }
        }

        // Jump & Gravity
        if (keysRef.current['Space'] && onGround) {
          velY = 7.4;
          onGround = false;
        }
        velY -= 20 * dt;
        pos.y += velY * dt;
        if (pos.y <= 2.0) {
          pos.y = 2.0;
          velY = 0;
          onGround = true;
        }

        // Check Shade vs Direct Sunlight!
        const shaded = arena.isShadedAt(pos.x, pos.y, pos.z);
        setInShade(shaded);

        if (!shaded) {
          setBurning(true);
          burnTick += dt;
          if (burnTick >= 0.72) {
            burnTick = 0;
            currentHp = Math.max(0, currentHp - 2);
            setHp(currentHp);
            setHurtFlash(true);
            setTimeout(() => setHurtFlash(false), 180);
            soundEngine.playBurnSizzle();
            unlockFact('sunlight-burn');
            if (currentHp <= 0) {
              soundEngine.playLose();
              setStatus('lost');
              statusRef.current = 'lost';
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        } else {
          setBurning(false);
          burnTick = Math.max(0, burnTick - dt * 0.5);
        }

        // Auto-tag Villager if you bump right into them!
        if (pos.distanceTo(villager.root.position) < 1.35) {
          soundEngine.playWin();
          setStatus('won');
          statusRef.current = 'won';
          recordPovTime(timeElapsed);
          unlockAchievement('midnight-raider', 'Shade Stalker', 'Completed the Zombie POV village raid!');
          if (document.pointerLockElement) document.exitPointerLock();
        }

        // Villager panic animation inside cottage
        const distToVillager = pos.distanceTo(villager.root.position);
        villager.panicIcon.visible = distToVillager < 9;
        if (distToVillager < 9) {
          villager.root.lookAt(pos.x, villager.root.position.y, pos.z);
          villager.root.position.y = 2.0 + Math.abs(Math.sin(elapsed * 9)) * 0.25;
        }

        // Ally horde zombies shamble toward cottage door
        allyZombies.forEach((ally, idx) => {
          if (!ally.active) return;
          const target = new THREE.Vector3(15.5, 2.0, 11.2);
          const dir = target.clone().sub(ally.rig.root.position);
          dir.y = 0;
          if (dir.length() > 1.6) {
            dir.normalize();
            ally.rig.root.position.addScaledVector(dir, dt * 2.4);
            ally.rig.root.lookAt(target.x, 2.0, target.z);
            ally.rig.leftLeg.rotation.x = Math.sin(elapsed * 7 + idx) * 0.55;
            ally.rig.rightLeg.rotation.x = -Math.sin(elapsed * 7 + idx) * 0.55;
          }
          const allyShaded = arena.isShadedAt(
            ally.rig.root.position.x,
            2.0,
            ally.rig.root.position.z
          );
          ally.rig.setBurning(!allyShaded);
          ally.rig.updateFire(elapsed);
        });
      }

      // Door shake visual on bash
      if (doorShakeTimer > 0) {
        doorShakeTimer = Math.max(0, doorShakeTimer - dt);
        const woodDoor = arena.doors[0];
        if (!woodDoor.broken) {
          woodDoor.mesh.position.x = 15.5 + Math.sin(elapsed * 60) * 0.08;
        }
      } else if (!arena.doors[0].broken) {
        arena.doors[0].mesh.position.x = 15.5;
      }

      // Apply Zombie eye height (1.62) + view bobbing + outstretched arms lunge
      const bobY = Math.sin(walkBob) * 0.055;
      camera.position.set(pos.x, pos.y + 1.62 + bobY, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      lungeAnim = Math.max(0, lungeAnim - dt * 4.5);
      armsGroup.position.z = -lungeAnim * 0.26;
      armsGroup.position.y = Math.sin(walkBob * 0.5) * 0.025;
      armsGroup.rotation.x = lungeAnim * 0.22;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      renderer.dispose();
    };
  }, [runKey, lang, recordPovTime, unlockAchievement, unlockFact, toggleSenses]);

  const setTouchKey = (code: string, pressed: boolean) => {
    keysRef.current[code] = pressed;
  };

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-3">
        {/* Top mission bar */}
        <div className="mc-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#2a5421] border border-[#66b850] font-pixel-ui text-[11px] text-[#b4ff69]">
              ZOMBIE POV
            </span>
            <span className="text-base sm:text-lg text-[#e0f2dc] leading-tight">{hintText}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSenses}
              className={`mc-btn px-2.5 py-1 text-xs ${sensesOn ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              <Eye className="w-3.5 h-3.5" />
              Senses (V)
            </button>
            <button
              onClick={() => {
                setStatus(status === 'paused' ? 'playing' : 'paused');
              }}
              className="mc-btn mc-btn-stone px-2.5 py-1 text-xs"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3D Game Viewport */}
        <div className="relative w-full h-[64vh] min-h-[430px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {/* Subtle green undead POV vignette */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              boxShadow: hurtFlash
                ? 'inset 0 0 90px rgba(255, 45, 45, 0.78)'
                : burning
                  ? 'inset 0 0 85px rgba(255, 115, 20, 0.7)'
                  : 'inset 0 0 70px rgba(34, 85, 28, 0.45)',
            }}
          />

          {/* Fire flames bar along bottom edge when burning in sunlight! */}
          {burning && status === 'playing' && (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#ff5500]/80 via-[#ff9d00]/45 to-transparent animate-fire flex items-end justify-center pb-1">
              <span className="font-pixel-title text-xs text-[#fff4c2] pixel-shadow">
                🔥 BURNING IN SUNLIGHT! GET TO SHADE OR WATER! 🔥
              </span>
            </div>
          )}

          {/* Crosshair */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white -translate-y-1/2 shadow" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white -translate-x-1/2 shadow" />
              </div>
            </div>
          )}

          {/* HUD Overlay: Hearts, Shade Status, Timer, Abilities */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-2">
            <div className="bg-black/70 border-2 border-[#0a0f0b] px-3 py-2 space-y-1">
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }).map((_, idx) => {
                  const filled = hp >= (idx + 1) * 2;
                  const half = !filled && hp === idx * 2 + 1;
                  return (
                    <span
                      key={idx}
                      className={`inline-block w-3.5 h-3.5 border border-black ${
                        filled ? 'bg-[#65d446]' : half ? 'bg-[#3b8726]' : 'bg-[#2a2e2a]'
                      }`}
                    />
                  );
                })}
                <span className="ml-1.5 font-pixel-ui text-xs text-[#b4ff69]">{hp}/20</span>
              </div>

              <div className="flex items-center gap-2 font-pixel-ui text-[11px]">
                {inShade ? (
                  <span className="inline-flex items-center gap-1 text-[#8dff6e]">
                    <Shield className="w-3.5 h-3.5" /> IN SHADE (SAFE)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#ff933b]">
                    <Flame className="w-3.5 h-3.5" /> EXPOSED TO SUN!
                  </span>
                )}
              </div>
            </div>

            <div className="bg-black/70 border-2 border-[#0a0f0b] px-3 py-2 text-right font-pixel-ui text-xs space-y-1">
              <div className="text-[#ffd866]">TIME: {elapsedSec}s</div>
              <div className="text-[#c5dbbf]">
                WOOD DOOR: {doorHp > 0 ? `${doorHp}/4 HP` : 'BROKEN!'}
              </div>
            </div>
          </div>

          {/* Bottom Ability Bar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
            <button
              onClick={() => actionsRef.current.bash()}
              className="mc-btn mc-btn-green px-3 py-1.5 text-xs"
            >
              [E] Bash / Tag
            </button>
            <button
              onClick={() => actionsRef.current.groan()}
              disabled={hordeCooldown > 0}
              className="mc-btn mc-btn-amber px-3 py-1.5 text-xs"
            >
              <Volume2 className="w-3.5 h-3.5" />
              [F] Horde Groan {hordeCooldown > 0 ? `(${hordeCooldown}s)` : ''}
            </button>
          </div>

          {/* Mobile Touch Controls (visible on small screens) */}
          {status === 'playing' && (
            <div className="md:hidden absolute bottom-14 left-3 z-20 grid grid-cols-3 gap-1 w-28">
              <div />
              <button
                onTouchStart={() => setTouchKey('KeyW', true)}
                onTouchEnd={() => setTouchKey('KeyW', false)}
                className="mc-slot p-2 flex justify-center active:bg-[#3f8a2e]"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />
              <button
                onTouchStart={() => setTouchKey('KeyA', true)}
                onTouchEnd={() => setTouchKey('KeyA', false)}
                className="mc-slot p-2 flex justify-center active:bg-[#3f8a2e]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onTouchStart={() => setTouchKey('KeyS', true)}
                onTouchEnd={() => setTouchKey('KeyS', false)}
                className="mc-slot p-2 flex justify-center active:bg-[#3f8a2e]"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                onTouchStart={() => setTouchKey('KeyD', true)}
                onTouchEnd={() => setTouchKey('KeyD', false)}
                className="mc-slot p-2 flex justify-center active:bg-[#3f8a2e]"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* READY / PAUSE / WIN / LOSE OVERLAYS */}
          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="mc-panel max-w-md w-full p-6 text-center space-y-4">
                {status === 'ready' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#a8ff60] pixel-shadow-sm">
                      BECOME THE ZOMBIE
                    </div>
                    <p className="text-lg text-[#d2e6cd] leading-snug">
                      {lang === 'id'
                        ? 'Matahari pagi sedang terbit! Lompat dari bayangan pohon ke gerbang batu, dobrak pintu kayu rumah (E), dan tangkap Villager!'
                        : 'Dawn has broken! Dash from tree shadow to stone archway, bash down the wooden cottage door (E), and tag the Villager!'}
                    </p>
                    <div className="bg-[#121913] border-2 border-[#080c08] p-3 text-left text-base text-[#9ec297] space-y-1">
                      <div>• <b>WASD / Arrows</b>: Shamble · <b>Mouse</b>: Look · <b>Space</b>: Jump</div>
                      <div>• <b>E / Click</b>: Bash Wooden Door or Tag Villager</div>
                      <div>• <b>F</b>: Horde Groan (call ally zombies) · <b>V</b>: Zombie Senses</div>
                    </div>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> START ZOMBIE POV
                    </button>
                  </>
                )}

                {status === 'paused' && (
                  <>
                    <div className="font-pixel-title text-lg text-white">PAUSED</div>
                    <div className="flex flex-col gap-2.5">
                      <button onClick={startGame} className="mc-btn mc-btn-green py-2.5 text-sm">
                        Resume Game
                      </button>
                      <button onClick={restartGame} className="mc-btn mc-btn-stone py-2.5 text-sm">
                        <RotateCcw className="w-4 h-4" /> Restart Mission
                      </button>
                      <Link to="/mob/zombie" className="mc-btn mc-btn-stone py-2.5 text-sm">
                        <BookOpen className="w-4 h-4" /> Back to Mob Book
                      </Link>
                    </div>
                  </>
                )}

                {status === 'won' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#a8ff60]">VILLAGER TAGGED!</div>
                    <p className="text-xl text-[#d6ebd1]">
                      Completed in <span className="text-[#ffd866] font-bold">{elapsedSec}s</span> with{' '}
                      <span className="text-[#a8ff60] font-bold">{hp}/20 HP</span> left!
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Beat Your Time
                      </button>
                      <Link to="/mob/zombie/meet" className="mc-btn mc-btn-amber px-4 py-2.5 text-xs">
                        <Swords className="w-4 h-4" /> Try Meet Mode
                      </Link>
                    </div>
                  </>
                )}

                {status === 'lost' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6e42]">BURNED TO ASHES!</div>
                    <p className="text-lg text-[#e8d5cf]">
                      Direct sunlight toasted your undead forehead! Tip: press <b>V</b> to highlight
                      every safe shade tile and the water well.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Try Again
                      </button>
                      <Link to="/mob/zombie" className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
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
