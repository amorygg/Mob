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
  Droplets,
  HardHat,
  Zap,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { VillageArena } from '../game/world/villageArena';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { createZombieRig } from '../game/models/zombieRig';
import {
  ParticleSystem3D,
  createArenaAtmosphere,
  createIronHelmetMesh,
} from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

type GameStatus = 'ready' | 'playing' | 'paused' | 'won' | 'lost';
type SunPreset = 'dawn' | 'noon' | 'midnight';

interface RadarState {
  px: number;
  pz: number;
  yaw: number;
  vx: number;
  vz: number;
  helmetTaken: boolean;
}

export function PovGamePage({ variant = 'normal' }: { variant?: 'normal' | 'drowned' | 'husk' | 'zombie-villager' }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);
  const recordPovTime = useGameStore((s) => s.recordPovTime);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [sunPreset, setSunPreset] = useState<SunPreset>('dawn');
  const [hp, setHp] = useState(20);
  const [stamina, setStamina] = useState(100);
  const [helmetDur, setHelmetDur] = useState(0); // 0 = no helmet, 1..100 = equipped!
  const [inShade, setInShade] = useState(true);
  const [inWater, setInWater] = useState(false);
  const [drownedTimer, setDrownedTimer] = useState(0);
  const [drownedBuffSec, setDrownedBuffSec] = useState(0);
  const [burning, setBurning] = useState(false);
  const [doorHp, setDoorHp] = useState(4);
  const [sensesOn, setSensesOn] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hordeCooldown, setHordeCooldown] = useState(0);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [radar, setRadar] = useState<RadarState>({
    px: 8.6,
    pz: 24.4,
    yaw: 0,
    vx: 15.5,
    vz: 6.8,
    helmetTaken: false,
  });

  const [hintText, setHintText] = useState(
    lang === 'id'
      ? 'Ambil Helm Besi di bawah gerbang batu, tahan SHIFT untuk berlari, dobrak pintu kayu (E)!'
      : 'Grab the Iron Helmet under the archway, hold SHIFT to lunge-sprint, and bash the wooden door (E)!'
  );

  const statusRef = useRef<GameStatus>('ready');
  const sensesRef = useRef(false);
  const presetRef = useRef<SunPreset>('dawn');
  const touchKeysRef = useRef<Record<string, boolean>>({});
  const actionsRef = useRef<{ bash: () => void; groan: () => void; lockPointer: () => void }>({
    bash: () => {},
    groan: () => {},
    lockPointer: () => {},
  });

  useEffect(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setHp(20);
    setStamina(100);
    setHelmetDur(0);
    setDoorHp(4);
    setBurning(false);
    setInShade(true);
    setInWater(false);
    setDrownedTimer(0);
    setDrownedBuffSec(0);
    setElapsedSec(0);
    setHordeCooldown(0);
    setHintText(
      variant === 'drowned'
        ? 'DROWNED: Swim at full speed & throw your 3D Trident (E / Click) to shatter doors or tag the Villager!'
        : variant === 'husk'
          ? 'HUSK: 100% SUNPROOF in direct desert sunlight! Rush the door (E) and tag the fleeing Villager!'
          : lang === 'id'
            ? 'Ambil Helm Besi di bawah gerbang batu, tahan SHIFT untuk berlari, dobrak pintu kayu (E)!'
            : 'Grab the Iron Helmet under the archway, hold SHIFT to lunge-sprint, and bash the wooden door (E)!'
    );
  }, [variant, lang]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    sensesRef.current = sensesOn;
  }, [sensesOn]);
  useEffect(() => {
    presetRef.current = sunPreset;
  }, [sunPreset]);

  const startGame = useCallback(() => {
    soundEngine.playZombieGroan(0.95);
    setStatus('playing');
    statusRef.current = 'playing';
    actionsRef.current.lockPointer();
  }, []);

  const restartGame = useCallback(() => {
    setHp(20);
    setStamina(100);
    setHelmetDur(0);
    setDoorHp(4);
    setBurning(false);
    setInShade(true);
    setInWater(false);
    setDrownedTimer(0);
    setDrownedBuffSec(0);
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
    const height = container.clientHeight || 560;

    const preset = presetRef.current;
    const isMidnight = preset === 'midnight';
    const isNoon = preset === 'noon';
    const isDrownedOcean = variant === 'drowned';

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(
      isDrownedOcean ? '#1685aa' : isMidnight ? '#070914' : isNoon ? '#66b4f5' : '#415b8c'
    );
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(
      skyColor.getHex(),
      isDrownedOcean ? 0.011 : isMidnight ? 0.048 : 0.026
    );

    const camera = new THREE.PerspectiveCamera(74, width / height, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDrownedOcean ? 1.18 : isMidnight ? 1.08 : 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Dungeons Atmosphere Lighting (crystal-clear bright aquatic lighting for Drowned!)
    const hemi = new THREE.HemisphereLight(
      isDrownedOcean ? 0x9ef6ff : isMidnight ? 0x5c75b3 : 0xdceeff,
      isDrownedOcean ? 0x1b5e73 : isMidnight ? 0x161426 : 0x2c3b28,
      isDrownedOcean ? 1.32 : isMidnight ? 0.58 : isNoon ? 1.15 : 0.85
    );
    scene.add(hemi);

    const sunDir = new THREE.DirectionalLight(
      isDrownedOcean ? 0xe0fdff : isMidnight ? 0x8fb0ff : isNoon ? 0xfff2c2 : 0xffbe7d,
      isDrownedOcean ? 1.2 : isMidnight ? 0.65 : isNoon ? 1.35 : 1.05
    );
    sunDir.position.set(16, isNoon ? 32 : 22, isNoon ? 16 : 6);
    scene.add(sunDir);

    // Square Sun or Moon + Drifting Blocky Clouds
    const celestial = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshBasicMaterial({
        color: isMidnight ? 0xdbeaff : isNoon ? 0xfff099 : 0xffbe6b,
        side: THREE.DoubleSide,
      })
    );
    celestial.position.set(22, isNoon ? 28 : 20, -8);
    celestial.lookAt(16, 2, 16);
    scene.add(celestial);

    const cloudMat = new THREE.MeshBasicMaterial({
      color: isMidnight ? 0x627399 : 0xffffff,
      transparent: true,
      opacity: isMidnight ? 0.22 : 0.62,
    });
    const clouds: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(5 + (i % 2) * 3, 0.55, 3), cloudMat);
      c.position.set(i * 6, 15.5 + (i % 2) * 1.2, 4 + ((i * 7) % 24));
      scene.add(c);
      clouds.push(c);
    }

    // Build biome-matched 32x32 Arena (Ocean Ruins for Drowned, Desert Temple for Husk, Village for Zombie)
    const arenaBiome: ArenaBiome =
      variant === 'drowned' ? 'ocean' : variant === 'husk' ? 'desert' : 'village';
    const arena: VillageArena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(
      arena.grid,
      tex as unknown as Record<string, THREE.CanvasTexture>,
      isMidnight ? 0.62 : isNoon ? 1.0 : 0.88
    );
    scene.add(worldGroup);

    // Add interactive doors
    arena.doors.forEach((d) => scene.add(d.mesh));

    // Wall-mounted Dungeons torches + floating embers/fireflies + 3D burst particles!
    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Rotating 3D IRON HELMET PICKUP under the cobblestone shade archway (grounded cleanly on floor/seabed!)
    const helmetFloorY = arena.getFloorHeight(15.5, 2.5, 19.0);
    const helmetPos = new THREE.Vector3(15.5, variant === 'drowned' ? 3.1 : helmetFloorY + 0.75, 19.0);
    const helmetPickup = createIronHelmetMesh(1.15);
    helmetPickup.position.copy(helmetPos);
    const helmetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.6, 20),
      new THREE.MeshBasicMaterial({ color: 0x9dff4d, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    helmetRing.rotation.x = -Math.PI / 2;
    helmetRing.position.set(helmetPos.x, helmetFloorY + 0.04, helmetPos.z);
    scene.add(helmetPickup, helmetRing);
    let helmetTaken = false;

    // Shade zone floor markers (visible when Zombie Senses is ON)
    const shadeMarkers = new THREE.Group();
    shadeMarkers.visible = sensesRef.current;
    const shadeMat = new THREE.MeshBasicMaterial({
      color: 0x7eff5c,
      transparent: true,
      opacity: 0.25,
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

    // Target Villager inside the cottage (paces & flees!)
    const villager = createVillagerRig(1.0);
    villager.root.position.copy(arena.villagerSpawn);
    let villagerYaw = 0;
    scene.add(villager.root);

    const senseBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.55, 12, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd23f,
        wireframe: true,
        transparent: true,
        opacity: 0.6,
      })
    );
    senseBeacon.position.set(0, 6.0, 0);
    senseBeacon.visible = sensesRef.current;
    villager.root.add(senseBeacon);

    // Ally Horde Zombies (1 regular + 1 speedy Baby Zombie summoned with F!)
    const allyZombies = [
      { rig: createZombieRig(1.0, variant === 'normal' ? 'normal' : variant), active: false, speed: 2.8, yaw: 0 },
      { rig: createZombieRig(1.0, 'baby'), active: false, speed: 4.1, yaw: 0 },
    ];
    allyZombies.forEach((ally, i) => {
      ally.rig.root.position.set(11 + i * 10, 2.0, 22);
      ally.rig.root.visible = false;
      scene.add(ally.rig.root);
    });

    // UPGRADED MULTI-JOINTED FIRST-PERSON ZOMBIE ARMS attached to camera (plus 3D Trident for Drowned!)
    const armsGroup = new THREE.Group();
    const armTint = variant === 'drowned' ? 0x62e6dc : variant === 'husk' ? 0xd9bf86 : variant === 'zombie-villager' ? 0x8db87c : 0xffffff;
    const fpArmMat = new THREE.MeshLambertMaterial({ map: tex.zombieForearm, color: armTint });
    const fpSleeveMat = new THREE.MeshLambertMaterial({ map: tex.zombieArm, color: armTint });

    const makeFpArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.42, -0.34, -0.34);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.36), fpSleeveMat);
      upper.position.z = -0.14;
      const elbow = new THREE.Group();
      elbow.position.set(0, 0, -0.3);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.42), fpArmMat);
      fore.position.z = -0.2;
      elbow.add(fore);
      shoulder.add(upper, elbow);
      return { shoulder, elbow };
    };
    const leftFpArm = makeFpArm(-1);
    const rightFpArm = makeFpArm(1);

    // 3D Aqua Trident in Drowned's right hand!
    const buildTridentMesh = () => {
      const tg = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x38e8d8, emissive: 0x0d5450, emissiveIntensity: 0.4 });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.92), mat);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.06), mat);
      bar.position.z = -0.46;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.24), mat);
      pL.position.set(-0.11, 0, -0.58);
      const pC = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.32), mat);
      pC.position.set(0, 0, -0.62);
      const pR = pL.clone();
      pR.position.x = 0.11;
      tg.add(shaft, bar, pL, pC, pR);
      return tg;
    };
    const fpTrident = variant === 'drowned' ? buildTridentMesh() : null;
    if (fpTrident) {
      fpTrident.position.set(0, 0.04, -0.32);
      rightFpArm.elbow.add(fpTrident);
    }

    armsGroup.add(leftFpArm.shoulder, rightFpArm.shoulder);
    camera.add(armsGroup);
    scene.add(camera);

    const tridents: { mesh: THREE.Group; pos: THREE.Vector3; vel: THREE.Vector3; life: number }[] = [];

    // Smooth Physics State (acceleration, friction, spike-proof FPS look, roll tilt, landing dip!)
    const pos = arena.zombieStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    const initYaw = Math.atan2(arena.villagerSpawn.x - pos.x, arena.villagerSpawn.z - pos.z) + Math.PI;
    let smoothRoll = 0;
    let landDip = 0;
    let smoothFov = 74;

    let lungeAnim = 0;
    let groanAnim = 0;
    let walkBob = 0;
    let stepAccum = 0;
    let currentHp = 20;
    let curStamina = 100;
    let curHelmet = 0;
    let curDrownedCharge = 0;
    let curDrownedBuff = 0;
    let burnTick = 0;
    let timeElapsed = 0;
    let groanCd = 0;
    let doorShakeTimer = 0;
    let hudSyncAccum = 0;
    let prevInWater = false;
    let prevInShade = true;
    let prevBurning = false;

    const damageWoodDoor = (d: (typeof arena.doors)[number]) => {
      const hitCenter = new THREE.Vector3(d.x + 0.5, 3.0, d.z + 0.5);
      if (d.isIron) {
        soundEngine.playHit();
        particles.burst(hitCenter, 0xd9e8f5, 8, 3.5);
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
      particles.burst(hitCenter, 0x8a5e36, d.hp <= 0 ? 24 : 10, d.hp <= 0 ? 5.2 : 3.2);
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
    };

    const performBashOrTag = () => {
      if (statusRef.current !== 'playing') return;
      lungeAnim = 1.0;

      // Tag Villager at melee range!
      const distVillager = pos.distanceTo(villager.root.position);
      if (distVillager < 2.4) {
        particles.burst(villager.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x9dff4d, 20, 4.5);
        soundEngine.playWin();
        setStatus('won');
        statusRef.current = 'won';
        recordPovTime(timeElapsed);
        unlockAchievement('midnight-raider', 'Shade Stalker', 'Completed the Zombie POV village raid!');
        if (document.pointerLockElement) document.exitPointerLock();
        return;
      }

      // Bash nearby doors
      for (const d of arena.doors) {
        if (d.broken) continue;
        const dist = Math.hypot(pos.x - (d.x + 0.5), pos.z - (d.z + 0.5));
        if (dist < 2.65) {
          damageWoodDoor(d);
          return;
        }
      }

      // Drowned Signature Skill: Throw 3D Aqua Trident from range!
      if (variant === 'drowned') {
        soundEngine.playBowTwang(0.95);
        const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        const startPos = camera.position.clone().addScaledVector(dir, 0.8);
        const tMesh = buildTridentMesh();
        tMesh.position.copy(startPos);
        tMesh.lookAt(startPos.clone().add(dir));
        scene.add(tMesh);
        tridents.push({ mesh: tMesh, pos: startPos, vel: dir.multiplyScalar(22), life: 3.0 });
        unlockFact('drowned-transform');
        setHintText('🔱 TRIDENT THROWN! Pierce wooden doors or snipe the Villager from range!');
        return;
      }

      soundEngine.playZombieGroan(1.08);
    };

    const performHordeGroan = () => {
      if (statusRef.current !== 'playing' || groanCd > 0) return;
      groanCd = 8;
      groanAnim = 1.0;
      setHordeCooldown(8);
      soundEngine.playZombieGroan(0.68);
      particles.burst(pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x9dff4d, 16, 4.2, 2.0);
      unlockFact('horde-call');
      allyZombies.forEach((ally, idx) => {
        ally.active = true;
        ally.rig.root.visible = true;
        ally.rig.root.position.set(12 + idx * 7, 2.0, 21.5);
      });
      setHintText(
        lang === 'id'
          ? 'GERAMAN GEROMBOLAN! Zombi & Baby Zombi sekutu ikut mengepung rumah!'
          : 'HORDE GROAN! A Zombie & speedy Baby Zombie heard your call and are converging!'
      );
    };

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: initYaw,
      initialPitch: -0.05,
      isPlaying: () => statusRef.current === 'playing',
      onLeftClick: performBashOrTag,
      onRightClick: () => {
        const res = arena.toggleNearestDoor(pos, 4.4);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setHintText(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        }
      },
      onKeyDown: (e) => {
        if (e.code === 'KeyE') performBashOrTag();
        if (e.code === 'KeyF') performHordeGroan();
        if (e.code === 'KeyV') toggleSenses();
        if (e.code === 'Escape' && statusRef.current === 'playing') {
          setStatus('paused');
          statusRef.current = 'paused';
        }
      },
    });

    actionsRef.current = {
      bash: performBashOrTag,
      groan: performHordeGroan,
      lockPointer: () => look.lockPointer(),
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const isKeyDown = (code: string) => Boolean(look.keys[code] || touchKeysRef.current[code]);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      atmosphere.update(dt, elapsed, isMidnight ? 1 : isNoon ? 0.25 : 0.72);
      particles.update(dt);

      for (const c of clouds) {
        c.position.x += dt * 0.45;
        if (c.position.x > 36) c.position.x = -4;
      }

      if (!helmetTaken) {
        helmetPickup.rotation.y += dt * 1.8;
        helmetPickup.position.y = 2.75 + Math.sin(elapsed * 3) * 0.14;
      }

      shadeMarkers.visible = sensesRef.current;
      senseBeacon.visible = sensesRef.current;
      if (sensesRef.current) senseBeacon.rotation.y += dt * 1.8;

      if (statusRef.current === 'playing') {
        timeElapsed += dt;
        if (groanCd > 0) groanCd = Math.max(0, groanCd - dt);
        if (curDrownedBuff > 0) curDrownedBuff = Math.max(0, curDrownedBuff - dt);

        look.update(dt);

        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        let strafeInput = 0;

        if (isKeyDown('KeyW') || isKeyDown('ArrowUp')) wish.add(forward);
        if (isKeyDown('KeyS') || isKeyDown('ArrowDown')) wish.sub(forward);
        if (isKeyDown('KeyD') || isKeyDown('ArrowRight')) {
          wish.add(right);
          strafeInput += 1;
        }
        if (isKeyDown('KeyA') || isKeyDown('ArrowLeft')) {
          wish.sub(right);
          strafeInput -= 1;
        }

        const isSprinting = (isKeyDown('ShiftLeft') || isKeyDown('ShiftRight')) && wish.lengthSq() > 0 && curStamina > 6;
        if (isSprinting) {
          curStamina = Math.max(0, curStamina - dt * 34);
        } else {
          curStamina = Math.min(100, curStamina + dt * 22);
        }

        const drownedWaterBoost = variant === 'drowned' && prevInWater ? 1.32 : 1.0;
        const buffMult = (curDrownedBuff > 0 ? 1.28 : 1.0) * drownedWaterBoost;
        const maxSpeed = (isSprinting ? 6.4 : 4.35) * buffMult;

        const accel = onGround ? 14 : 6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(maxSpeed);
          vel.x = damp(vel.x, wish.x, accel, dt);
          vel.z = damp(vel.z, wish.z, accel, dt);
        } else {
          vel.x = damp(vel.x, 0, 11, dt);
          vel.z = damp(vel.z, 0, 11, dt);
        }

        const nextX = pos.x + vel.x * dt;
        if (!arena.isWalkableCollision(nextX, pos.y, pos.z)) pos.x = nextX;
        else vel.x = 0;

        const nextZ = pos.z + vel.z * dt;
        if (!arena.isWalkableCollision(pos.x, pos.y, nextZ)) pos.z = nextZ;
        else vel.z = 0;

        const horizSpeed = Math.hypot(vel.x, vel.z);
        if (horizSpeed > 0.35 && onGround) {
          walkBob += dt * (6.8 + horizSpeed * 0.7);
          stepAccum += dt * (horizSpeed / 4.2);
          if (stepAccum > 0.42) {
            stepAccum = 0;
            soundEngine.playStep();
          }
        }

        // Jump, Gravity & REAL 3D Aquatic Swimming for Drowned (SPACE up, C/Ctrl dive, pitch-glide!)
        const prevVy = vel.y;
        const phys = stepPlayerVerticalPhysics(
          arena,
          pos,
          vel,
          dt,
          isKeyDown('Space'),
          onGround,
          prevInWater,
          {
            jumpVel: 7.8,
            aquatic: variant === 'drowned',
            diveHeld: isKeyDown('KeyC') || isKeyDown('ControlLeft'),
            movingForward: isKeyDown('KeyW') || isKeyDown('ArrowUp'),
            swimPitchY: Math.sin(look.smoothPitch),
          }
        );
        if (!onGround && phys.onGround && prevVy < -3.5) {
          landDip = Math.min(0.22, -prevVy * 0.022);
        }
        onGround = phys.onGround;
        landDip *= Math.exp(-12 * dt);

        // Strafe roll tilt & dynamic Sprint FOV kick!
        smoothRoll = damp(smoothRoll, -strafeInput * 0.032, 10, dt);
        const targetFov = isSprinting ? 83 : curDrownedBuff > 0 ? 79 : 74;
        smoothFov = damp(smoothFov, targetFov, 8, dt);
        if (Math.abs(camera.fov - smoothFov) > 0.05) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Update thrown Drowned Tridents!
        for (let i = tridents.length - 1; i >= 0; i--) {
          const tr = tridents[i];
          tr.life -= dt;
          tr.vel.y -= 9.5 * dt;
          tr.pos.addScaledVector(tr.vel, dt);
          tr.mesh.position.copy(tr.pos);
          tr.mesh.lookAt(tr.pos.clone().add(tr.vel));

          // Hit Villager from afar?
          if (tr.pos.distanceTo(villager.root.position.clone().add(new THREE.Vector3(0, 1.0, 0))) < 1.1) {
            particles.burst(tr.pos, 0x38e8d8, 22, 5.0);
            soundEngine.playWin();
            setStatus('won');
            statusRef.current = 'won';
            recordPovTime(timeElapsed);
            unlockAchievement('midnight-raider', 'Shade Stalker', 'Completed the Zombie POV village raid!');
            if (document.pointerLockElement) document.exitPointerLock();
            tr.life = 0;
          } else {
            // Hit a closed Wooden Door?
            for (const d of arena.doors) {
              if (d.broken) continue;
              if (Math.hypot(tr.pos.x - (d.x + 0.5), tr.pos.z - (d.z + 0.5)) < 0.9 && tr.pos.y >= 1.8 && tr.pos.y <= 4.3) {
                damageWoodDoor(d);
                tr.life = 0;
                break;
              }
            }
            if (tr.life > 0 && (arena.grid.isSolid(Math.floor(tr.pos.x), Math.floor(tr.pos.y), Math.floor(tr.pos.z)) || tr.pos.y < 1.0)) {
              particles.burst(tr.pos, 0x38e8d8, 8, 3.0);
              soundEngine.playHit();
              tr.life = 0;
            }
          }

          if (tr.life <= 0) {
            scene.remove(tr.mesh);
            tridents.splice(i, 1);
          }
        }

        // Check Iron Helmet Pickup!
        if (!helmetTaken && pos.distanceTo(helmetPos) < 1.55) {
          helmetTaken = true;
          helmetPickup.visible = false;
          helmetRing.visible = false;
          curHelmet = 100;
          setHelmetDur(100);
          soundEngine.playCureChime();
          particles.burst(helmetPos, 0xd9ecff, 18, 4.2);
          unlockFact('sunlight-burn');
          setHintText(
            lang === 'id'
              ? 'HELM BESI DIPAKAI! Kamu kebal matahari sementara sampai durabilitas habis!'
              : 'IRON HELMET EQUIPPED! Absorbs direct sunlight until durability breaks!'
          );
        }

        // Check Water & Drowned Surge Easter Egg! (Zero 60fps setState spam!)
        const standingWater = phys.inWater;
        if (standingWater !== prevInWater) {
          prevInWater = standingWater;
          setInWater(standingWater);
        }
        if (standingWater) {
          curDrownedCharge += dt;
          if (Math.random() < dt * 8) {
            particles.burst(pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0x52c4ff, 2, 2.2, 6);
          }
          if (curDrownedCharge >= 5.0 && curDrownedBuff <= 0) {
            curDrownedBuff = 12.0;
            curDrownedCharge = 0;
            soundEngine.playCureChime();
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x38f2e6, 22, 4.5, 3);
            unlockAchievement('drowned-surge', 'Almost Drowned', 'Stayed in the water for 5s and triggered Drowned Surge!');
            setHintText(
              lang === 'id'
                ? 'DROWNED SURGE AKTIF! +30% kecepatan selama 12 detik!'
                : 'DROWNED SURGE ACTIVATED! +30% speed boost for 12 seconds!'
            );
          }
        } else {
          curDrownedCharge = Math.max(0, curDrownedCharge - dt * 1.5);
        }

        fpArmMat.emissive.setHex(curDrownedBuff > 0 ? 0x168a8a : 0x000000);
        fpArmMat.emissiveIntensity = curDrownedBuff > 0 ? 0.65 : 0;

        // Sunlight / Shade / Helmet Burn Mechanics! (Husk is 100% SUNPROOF; Water cools everyone!)
        const shaded = variant === 'husk' || standingWater || isMidnight || arena.isShadedAt(pos.x, pos.y, pos.z);
        if (shaded !== prevInShade) {
          prevInShade = shaded;
          setInShade(shaded);
        }
        if (variant === 'husk' && !isMidnight) unlockFact('husk-sunproof');
        if (variant === 'drowned') unlockFact('drowned-transform');

        let nowBurning = false;
        if (!shaded) {
          if (curHelmet > 0) {
            curHelmet = Math.max(0, curHelmet - dt * (isNoon ? 17 : 11));
            if (Math.random() < dt * 5) {
              particles.burst(pos.clone().add(new THREE.Vector3(0, 1.85, 0)), 0xffe488, 2, 2.5, 7);
            }
            if (curHelmet <= 0) {
              soundEngine.playHit();
              setHintText('HELMET SHATTERED! Get back into shade immediately!');
            }
          } else {
            nowBurning = true;
            burnTick += dt;
            if (Math.random() < dt * 10) {
              particles.burst(pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xff7b1c, 2, 2.6, -2.5);
            }
            const tickInterval = isNoon ? 0.5 : 0.72;
            if (burnTick >= tickInterval) {
              burnTick = 0;
              currentHp = Math.max(0, currentHp - 2);
              setHp(currentHp);
              setHurtFlash(true);
              setTimeout(() => setHurtFlash(false), 160);
              soundEngine.playBurnSizzle();
              unlockFact('sunlight-burn');
              if (currentHp <= 0) {
                soundEngine.playLose();
                setStatus('lost');
                statusRef.current = 'lost';
                if (document.pointerLockElement) document.exitPointerLock();
              }
            }
          }
        } else {
          burnTick = Math.max(0, burnTick - dt * 0.6);
        }
        if (nowBurning !== prevBurning) {
          prevBurning = nowBurning;
          setBurning(nowBurning);
        }

        // Smooth Villager AI: flees away from Zombie inside cottage bounds!
        const distToVillager = pos.distanceTo(villager.root.position);
        if (distToVillager < 1.45) {
          soundEngine.playWin();
          setStatus('won');
          statusRef.current = 'won';
          recordPovTime(timeElapsed);
          unlockAchievement('midnight-raider', 'Shade Stalker', 'Completed the Zombie POV village raid!');
          if (document.pointerLockElement) document.exitPointerLock();
        }

        const panicking = distToVillager < 10;
        villager.panicIcon.visible = panicking;
        if (panicking) {
          const fleeDir = villager.root.position.clone().sub(pos).setY(0);
          if (fleeDir.lengthSq() > 0.01) {
            fleeDir.normalize();
            const vSpeed = isNoon ? 2.4 : 1.7;
            villager.root.position.x = THREE.MathUtils.clamp(villager.root.position.x + fleeDir.x * vSpeed * dt, 13.3, 18.2);
            villager.root.position.z = THREE.MathUtils.clamp(villager.root.position.z + fleeDir.z * vSpeed * dt, 5.2, 9.2);
          }
          villagerYaw = dampAngle(villagerYaw, Math.atan2(pos.x - villager.root.position.x, pos.z - villager.root.position.z), 7.5, dt);
          villager.root.rotation.y = villagerYaw;
          villager.root.position.y = 2.0 + Math.abs(Math.sin(elapsed * 8.5)) * 0.14;
        }
        villager.updatePose({ elapsed, walking: panicking ? 1 : 0.15, panic: panicking });

        // Smooth Ally Horde Zombies (updatePose + dampAngle!)
        allyZombies.forEach((ally) => {
          if (!ally.active) return;
          const target = arena.doors[0]?.broken ? villager.root.position : new THREE.Vector3(15.5, 2.0, 11.2);
          const dir = target.clone().sub(ally.rig.root.position).setY(0);
          let walking = 0;
          if (dir.length() > 1.4) {
            walking = 1;
            dir.normalize();
            const nx = ally.rig.root.position.x + dir.x * ally.speed * dt;
            const nz = ally.rig.root.position.z + dir.z * ally.speed * dt;
            if (!arena.isWalkableCollision(nx, ally.rig.root.position.y, ally.rig.root.position.z)) ally.rig.root.position.x = nx;
            if (!arena.isWalkableCollision(ally.rig.root.position.x, ally.rig.root.position.y, nz)) ally.rig.root.position.z = nz;
            ally.rig.root.position.y = damp(
              ally.rig.root.position.y,
              arena.getFloorHeight(ally.rig.root.position.x, ally.rig.root.position.y + 0.3, ally.rig.root.position.z),
              14,
              dt
            );
            ally.yaw = dampAngle(ally.yaw, Math.atan2(dir.x, dir.z), 7.0, dt);
            ally.rig.root.rotation.y = ally.yaw;
          }
          ally.rig.updatePose({ elapsed, walking, attacking: dir.length() < 2.4 ? 1 : 0 });
          const allyShaded = variant === 'husk' || isMidnight || arena.isShadedAt(ally.rig.root.position.x, 2.0, ally.rig.root.position.z);
          ally.rig.setBurning(!allyShaded);
          ally.rig.updateFire(elapsed);
          ally.rig.updateExpression({ elapsed, angry: 0.75, jawOpen: 0.35 });
        });

        // Throttled HUD React state sync (~10Hz for rock-solid 60 FPS!)
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.1) {
          hudSyncAccum = 0;
          setElapsedSec(Math.floor(timeElapsed));
          setStamina(Math.round(curStamina));
          setHelmetDur(Math.ceil(curHelmet));
          setDrownedTimer(Math.min(5, Number(curDrownedCharge.toFixed(1))));
          setDrownedBuffSec(Math.ceil(curDrownedBuff));
          setHordeCooldown(Math.ceil(groanCd));
          setRadar({
            px: pos.x,
            pz: pos.z,
            yaw: look.smoothYaw,
            vx: villager.root.position.x,
            vz: villager.root.position.z,
            helmetTaken,
          });
        }
      }

      // Door shake visual
      if (doorShakeTimer > 0 && arena.doors[0]) {
        doorShakeTimer = Math.max(0, doorShakeTimer - dt);
        const woodDoor = arena.doors[0];
        if (!woodDoor.broken) woodDoor.mesh.position.x = woodDoor.x + 0.5 + Math.sin(elapsed * 60) * 0.08;
      } else if (arena.doors[0] && !arena.doors[0].broken) {
        arena.doors[0].mesh.position.x = arena.doors[0].x + 0.5;
      }

      // Apply smooth Zombie eye height + bob + landing dip + strafe roll
      const bobY = Math.sin(walkBob) * 0.055;
      const bobX = Math.cos(walkBob * 0.5) * 0.028;
      camera.position.set(pos.x, pos.y + 1.62 + bobY - landDip, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
      camera.rotation.z = smoothRoll;

      // Multi-jointed first-person Zombie arms fluid animation!
      lungeAnim = Math.max(0, lungeAnim - dt * 4.2);
      groanAnim = Math.max(0, groanAnim - dt * 2.2);
      const breathe = Math.sin(elapsed * 2.4) * 0.018;
      armsGroup.position.set(bobX * 0.8, breathe - landDip * 0.5, -lungeAnim * 0.32);
      leftFpArm.shoulder.rotation.x = groanAnim * 0.35 + lungeAnim * 0.28 + Math.sin(walkBob) * 0.06;
      rightFpArm.shoulder.rotation.x = groanAnim * 0.35 + lungeAnim * 0.28 - Math.sin(walkBob) * 0.06;
      leftFpArm.elbow.rotation.x = 0.14 + lungeAnim * 0.25;
      rightFpArm.elbow.rotation.x = 0.14 + lungeAnim * 0.25;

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
  }, [variant, runKey, lang, recordPovTime, unlockAchievement, unlockFact, toggleSenses]);

  const setTouchKey = (code: string, pressed: boolean) => {
    touchKeysRef.current[code] = pressed;
  };

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        {/* Fixed single-line top mission bar so notifications NEVER shift the 3D viewport! */}
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="px-2 py-0.5 bg-[#1b3620] border border-[#9dff4d] font-pixel-ui text-[10px] text-[#b4ff69] uppercase shrink-0">
              {variant === 'normal' ? 'ZOMBIE' : variant} POV · {sunPreset}
            </span>
            <span className="text-xs sm:text-sm text-[#e0f2dc] truncate" title={hintText}>
              {hintText}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={toggleSenses}
              className={`mc-btn px-2 py-1 text-xs ${sensesOn ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              <Eye className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Senses (V)</span>
            </button>
            <button
              onClick={() => setStatus(status === 'paused' ? 'playing' : 'paused')}
              className="mc-btn mc-btn-stone px-2 py-1 text-xs"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3D Game Viewport */}
        <div
          ref={viewportRef}
          className={
            isFullscreen
              ? 'relative w-screen h-screen bg-[#060812] overflow-hidden'
              : 'relative w-full h-[68vh] min-h-[450px] mc-panel p-1 overflow-hidden'
          }
        >
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {/* Dynamic POV Vignette (Crystal clear for Drowned in ocean, subtle tint otherwise!) */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{
              boxShadow: hurtFlash
                ? 'inset 0 0 95px rgba(255, 40, 40, 0.82)'
                : burning
                  ? 'inset 0 0 90px rgba(255, 115, 20, 0.72)'
                  : variant === 'drowned'
                    ? 'inset 0 0 35px rgba(56, 232, 216, 0.22)'
                    : drownedBuffSec > 0
                      ? 'inset 0 0 80px rgba(45, 240, 225, 0.45)'
                      : 'inset 0 0 70px rgba(20, 65, 28, 0.42)',
            }}
          />

          {burning && status === 'playing' && (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#ff5500]/80 via-[#ff9d00]/45 to-transparent animate-fire flex items-end justify-center pb-1">
              <span className="font-pixel-title text-xs text-[#fff4c2] pixel-shadow">
                🔥 BURNING IN SUNLIGHT! GRAB THE IRON HELMET OR GET TO SHADE! 🔥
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

          {/* TOP-LEFT HUD: Hearts, Stamina, Helmet, Shade/Water Status */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-2">
            <div className="bg-[#090b14]/82 border border-[#e8a848]/35 px-3 py-2 space-y-1.5 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`inline-block w-3.5 h-3.5 border border-black ${
                      hp >= (idx + 1) * 2 ? 'bg-[#68de45]' : hp === idx * 2 + 1 ? 'bg-[#3b8726]' : 'bg-[#25292e]'
                    }`}
                  />
                ))}
                <span className="ml-1.5 font-pixel-ui text-xs text-[#a8ff60]">{hp}/20</span>
              </div>

              {/* Frenzy Sprint Stamina Bar */}
              <div className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-[#ffd866]" />
                <div className="w-28 h-2 bg-[#161a29] border border-black overflow-hidden">
                  <div className="h-full bg-[#ffd866] transition-all duration-75" style={{ width: `${stamina}%` }} />
                </div>
                <span className="font-pixel-ui text-[10px] text-[#ffd866]">SHIFT</span>
              </div>

              {/* Status indicators */}
              <div className="flex flex-wrap items-center gap-2 font-pixel-ui text-[10px]">
                {variant === 'husk' ? (
                  <span className="inline-flex items-center gap-1 text-[#fde047]">
                    <Shield className="w-3.5 h-3.5" /> SUNPROOF HUSK
                  </span>
                ) : inWater ? (
                  <span className="inline-flex items-center gap-1 text-[#5eead4]">
                    <Droplets className="w-3.5 h-3.5" /> {variant === 'drowned' ? 'AQUATIC SWIM +32%' : `IN WATER (${drownedTimer}/5s)`}
                  </span>
                ) : inShade ? (
                  <span className="inline-flex items-center gap-1 text-[#9dff4d]">
                    <Shield className="w-3.5 h-3.5" /> SHADE SAFE
                  </span>
                ) : helmetDur > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[#93c5fd]">
                    <HardHat className="w-3.5 h-3.5" /> HELMET {helmetDur}%
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#ff933b]">
                    <Flame className="w-3.5 h-3.5" /> SUNLIGHT!
                  </span>
                )}

                {drownedBuffSec > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#0f3d42] border border-[#2dd4bf] text-[#5eead4]">
                    DROWNED +30% ({drownedBuffSec}s)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* TOP-RIGHT HUD: Timer + 40-Block Zombie Sense Mini-Radar */}
          <div className="pointer-events-none absolute top-3 right-3 flex items-start gap-2">
            <div className="bg-[#090b14]/82 border border-[#e8a848]/35 px-3 py-2 text-right font-pixel-ui text-xs space-y-1 backdrop-blur-sm">
              <div className="text-[#ffd866]">TIME: {elapsedSec}s</div>
              <div className="text-[#c5dbbf]">DOOR: {doorHp > 0 ? `${doorHp}/4 HP` : 'SMASHED!'}</div>
            </div>

            {/* Live 32x32 Village Radar */}
            <div className="hidden sm:block bg-[#090b14]/85 border-2 border-[#9dff4d]/45 p-1 backdrop-blur-sm">
              <svg width="88" height="88" viewBox="0 0 32 32" className="block">
                <rect width="32" height="32" fill="#0d131a" />
                {/* Cottage */}
                <rect x="12" y="4" width="7" height="6" fill="#4f3926" stroke="#8a6544" strokeWidth="0.6" />
                {/* Water Well */}
                <rect x="21" y="17" width="3" height="3" fill="#2570c4" />
                {/* Iron Helmet Pickup */}
                {!radar.helmetTaken && <circle cx="15.5" cy="19" r="1.1" fill="#dbeafe" />}
                {/* Villager Target */}
                <circle cx={radar.vx} cy={radar.vz} r="1.4" fill="#ffd866" />
                {/* Player Zombie + Facing cone */}
                <g transform={`translate(${radar.px}, ${radar.pz}) rotate(${(-radar.yaw * 180) / Math.PI})`}>
                  <polygon points="0,-2.6 -1.4,1.2 1.4,1.2" fill="#9dff4d" />
                </g>
              </svg>
              <div className="text-center font-pixel-ui text-[8px] text-[#9dff4d] leading-none mt-0.5">
                40-BLK SENSE
              </div>
            </div>
          </div>

          {/* Bottom Ability Bar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
            <button onClick={() => actionsRef.current.bash()} className="mc-btn mc-btn-green px-3 py-1.5 text-xs">
              {variant === 'drowned' ? '[E] Throw Trident / Tag' : '[E] Bash / Tag'}
            </button>
            <button
              onClick={() => actionsRef.current.groan()}
              disabled={hordeCooldown > 0}
              className="mc-btn mc-btn-amber px-3 py-1.5 text-xs"
            >
              <Volume2 className="w-3.5 h-3.5" />
              [F] Horde {hordeCooldown > 0 ? `(${hordeCooldown}s)` : ''}
            </button>
          </div>

          {/* Mobile Touch Controls */}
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

          {/* Floating Fullscreen Button inside Viewport */}
          <button
            onClick={toggleFullscreen}
            className="absolute bottom-3 right-3 z-20 mc-btn mc-btn-stone px-2.5 py-1.5 text-[10px]"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {/* OVERLAYS */}
          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/82 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#9dff4d] pixel-shadow-sm">
                      BECOME THE ZOMBIE
                    </div>
                    <p className="text-sm sm:text-base text-[#d2e0ed] leading-relaxed">
                      Dash from shade to shade, grab the <b>Iron Helmet</b> under the stone archway
                      (blocks sunlight!), or dive in the <b>Water Well</b> for a Drowned speed surge
                      — then smash the wooden cottage door and tag the fleeing Villager!
                    </p>

                    {/* Sun / Difficulty Preset Picker */}
                    <div className="space-y-1.5">
                      <div className="font-pixel-ui text-[10px] text-[#e8a848]">CHOOSE TIME / DIFFICULTY</div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'dawn', label: 'Dawn (Normal)' },
                            { id: 'noon', label: 'Noon (Hard)' },
                            { id: 'midnight', label: 'Night (Chill)' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setSunPreset(opt.id);
                              presetRef.current = opt.id;
                              setRunKey((k) => k + 1);
                            }}
                            className={`mc-btn py-2 text-[11px] ${
                              sunPreset === opt.id ? 'mc-btn-green' : 'mc-btn-stone'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#0b0d18] border border-[#2c3452] p-3 text-left text-xs sm:text-sm text-[#a6b6d4] space-y-1">
                      <div>• <b>WASD</b> Shamble · <b>SHIFT</b> Frenzy Sprint · <b>SPACE</b> Jump</div>
                      <div>• <b>E / Click</b> Bash Door or Tag Villager · <b>F</b> Summon Horde (+Baby Zombie)</div>
                      <div>• <b>V</b> Zombie Senses Shade Overlay</div>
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
                        Resume Raid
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
                    <div className="font-pixel-title text-lg text-[#9dff4d]">VILLAGER TAGGED!</div>
                    <p className="text-lg text-[#d6ebd1]">
                      Completed in <span className="text-[#ffd866] font-bold">{elapsedSec}s</span> with{' '}
                      <span className="text-[#9dff4d] font-bold">{hp}/20 HP</span> left!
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
                    <p className="text-sm sm:text-base text-[#e8d5cf]">
                      Direct sunlight toasted your undead forehead! Tip: grab the gleaming{' '}
                      <b>Iron Helmet</b> under the cobblestone archway or press <b>V</b> to highlight
                      every safe shade tile.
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
