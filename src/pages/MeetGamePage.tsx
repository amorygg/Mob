import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Swords,
  Sun,
  Sparkles,
  FlaskConical,
  Flame,
  DoorClosed,
  Drumstick,
  Eye,
  Play,
  RotateCcw,
  RefreshCw,
  Sliders,
  Plus,
  Heart,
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
import { createZombieRig, ZombieVariant } from '../game/models/zombieRig';
import { createVillagerRig } from '../game/models/villagerRig';
import {
  ParticleSystem3D,
  createArenaAtmosphere,
  createHeldItemsGroup,
} from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

type MeetStatus = 'ready' | 'playing' | 'defeated';

const HOTBAR_ITEMS = [
  { slot: 1, id: 'sword', name: 'Iron Sword', nameId: 'Pedang Besi', icon: Swords, color: '#dbe7f2' },
  { slot: 2, id: 'sun', name: 'Sun Lever', nameId: 'Tuas Matahari', icon: Sun, color: '#ffe054' },
  { slot: 3, id: 'cure', name: 'Cure Apple', nameId: 'Apel Sembuh', icon: Sparkles, color: '#ffd038' },
  { slot: 4, id: 'potion', name: 'Heal Potion', nameId: 'Ramuan Heal', icon: FlaskConical, color: '#ff528f' },
  { slot: 5, id: 'torch', name: 'Torch Glow', nameId: 'Obor Terang', icon: Flame, color: '#ffa33b' },
  { slot: 6, id: 'door', name: 'Oak Door', nameId: 'Pintu Kayu', icon: DoorClosed, color: '#b8834a' },
  { slot: 7, id: 'flesh', name: 'Rotten Flesh', nameId: 'Daging Busuk', icon: Drumstick, color: '#b55d4a' },
] as const;

export function MeetGamePage({ defaultVariant = 'normal' }: { defaultVariant?: ZombieVariant }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<MeetStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [playerHp, setPlayerHp] = useState(20);
  const [stamina, setStamina] = useState(100);
  const [isDay, setIsDay] = useState(false);
  const [sensesOn, setSensesOn] = useState(false);
  const [zombieSpeedMult, setZombieSpeedMult] = useState<0.6 | 1.0 | 1.45>(1.0);
  const [showSandbox, setShowSandbox] = useState(true);
  const [activeZombiesCount, setActiveZombiesCount] = useState(3);
  const [curedCount, setCuredCount] = useState(0);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [critBanner, setCritBanner] = useState(false);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [hungerFlash, setHungerFlash] = useState(false);
  const [actionLog, setActionLog] = useState(
    lang === 'id'
      ? 'Hotbar 1-7 · Lompat + tebas untuk CRITICAL HIT! Coba Baby Zombi & Zombi Berhelm!'
      : 'Hotbar 1–7 · Jump + Slash for CRITICAL HITS! Face Regular, Baby & Armored Helmet Zombies!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<MeetStatus>('ready');
  const slotRef = useRef(1);
  const dayRef = useRef(false);
  const sensesRef = useRef(false);
  const speedMultRef = useRef(1.0);
  const apiRef = useRef<{
    useItem: () => void;
    lockPointer: () => void;
    spawnVariant: (v: ZombieVariant) => void;
    healPlayer: () => void;
    toggleSun: () => void;
  }>({
    useItem: () => {},
    lockPointer: () => {},
    spawnVariant: () => {},
    healPlayer: () => {},
    toggleSun: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);
  useEffect(() => {
    dayRef.current = isDay;
  }, [isDay]);
  useEffect(() => {
    sensesRef.current = sensesOn;
  }, [sensesOn]);
  useEffect(() => {
    speedMultRef.current = zombieSpeedMult;
  }, [zombieSpeedMult]);

  const startMeet = useCallback(() => {
    soundEngine.playSwordSwing();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartMeet = useCallback(() => {
    setPlayerHp(20);
    setStamina(100);
    setIsDay(false);
    dayRef.current = false;
    setCuredCount(0);
    setDefeatedCount(0);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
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

    const scene = new THREE.Scene();
    const isOceanMeet = defaultVariant === 'drowned';
    const nightColor = new THREE.Color(isOceanMeet ? '#147a9e' : '#080b18');
    const dayColor = new THREE.Color(isOceanMeet ? '#20a0c9' : '#6db8f7');
    scene.background = nightColor.clone();
    scene.fog = new THREE.FogExp2(nightColor.getHex(), isOceanMeet ? 0.012 : 0.036);

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0x6c87bd, 0x161424, 0.72);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xa3c2ff, 0.85);
    dirLight.position.set(16, 28, 10);
    scene.add(dirLight);

    // Personal warm torch light attached to player (boosts when holding Slot 5 Torch!)
    const playerTorchLight = new THREE.PointLight(0xffa43b, 1.4, 9);
    playerTorchLight.position.set(0.4, -0.1, -0.4);
    camera.add(playerTorchLight);

    const arenaBiome: ArenaBiome =
      defaultVariant === 'drowned' ? 'ocean' : defaultVariant === 'husk' ? 'desert' : 'village';
    const arena: VillageArena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.85);
    scene.add(worldGroup);
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Square Moon & Sun
    const moon = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 4),
      new THREE.MeshBasicMaterial({ color: 0xe6f2ff, side: THREE.DoubleSide })
    );
    moon.position.set(22, 22, -6);
    moon.lookAt(16, 2, 16);
    scene.add(moon);

    const sun = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe66d, side: THREE.DoubleSide })
    );
    sun.position.set(8, -10, -6);
    sun.lookAt(16, 2, 16);
    scene.add(sun);

    // Sculpted 3D Held Items in bottom-right corner with smooth equip & slash arcs!
    const heldItems = createHeldItemsGroup();
    const handPivot = new THREE.Group();
    handPivot.position.set(0.46, -0.34, -0.64);
    handPivot.rotation.set(-0.22, 0.25, 0.14);
    handPivot.add(heldItems.root);
    camera.add(handPivot);
    scene.add(camera);

    // Dynamic Multi-Variant Zombie Actors!
    interface ZombieActor {
      variant: ZombieVariant;
      rig: ReturnType<typeof createZombieRig>;
      villagerRig: ReturnType<typeof createVillagerRig>;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      yaw: number;
      hp: number;
      helmetDur: number;
      hurtTimer: number;
      burnTick: number;
      attackCd: number;
      cured: boolean;
      respawnTimer: number;
      state: 'chase' | 'cured' | 'dead';
      seed: number;
    }

    const zombies: ZombieActor[] = [];

    const spawnZombieActor = (variant: ZombieVariant, spawnPos?: THREE.Vector3) => {
      if (zombies.filter((z) => z.state === 'chase').length >= 6) {
        setActionLog('Arena cap reached (6 active Zombies)! Defeat or cure one first.');
        return;
      }
      const p =
        spawnPos ||
        new THREE.Vector3(7 + Math.random() * 18, 2.0, 21 + Math.random() * 6);
      p.y = arena.getFloorHeight(p.x, 2.5, p.z);
      const rig = createZombieRig(1.0, variant);
      rig.root.position.copy(p);
      scene.add(rig.root);

      const villagerRig = createVillagerRig(1.0);
      villagerRig.root.visible = false;
      scene.add(villagerRig.root);

      zombies.push({
        variant,
        rig,
        villagerRig,
        pos: p.clone(),
        vel: new THREE.Vector3(),
        yaw: 0,
        hp: variant === 'baby' ? 14 : variant === 'helmet' ? 24 : 20,
        helmetDur: variant === 'helmet' ? 100 : 0,
        hurtTimer: 0,
        burnTick: 0,
        attackCd: 0,
        cured: false,
        respawnTimer: 0,
        state: 'chase',
        seed: Math.random() * 10,
      });
      particles.burst(p.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x9dff4d, 12, 3.6);
      setActiveZombiesCount(zombies.filter((z) => z.state === 'chase').length);
    };

    // Start arena with chosen variant (or the 3 classic Zombie variants for default Zombie!)
    if (defaultVariant === 'normal') {
      spawnZombieActor('normal', new THREE.Vector3(10.5, 2.0, 23.5));
      spawnZombieActor('helmet', new THREE.Vector3(21.5, 2.0, 23.5));
      spawnZombieActor('baby', new THREE.Vector3(16.0, 2.0, 26.0));
    } else {
      spawnZombieActor(defaultVariant, new THREE.Vector3(10.5, 2.0, 23.5));
      spawnZombieActor(defaultVariant, new THREE.Vector3(21.5, 2.0, 23.5));
      spawnZombieActor(defaultVariant, new THREE.Vector3(16.0, 2.0, 26.0));
    }

    // Smooth Player FPS State
    const pos = arena.playerStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    let wasInWater = false;
    let smoothRoll = 0;
    let landDip = 0;
    let smoothFov = 72;
    let walkBob = 0;
    let stepAccum = 0;

    let swingAnim = 0;
    let equipAnim = 0;
    let lastSlot = slotRef.current;
    let curPlayerHp = 20;
    let curStamina = 100;
    let dayBlend = 0;
    let hudAccum = 0;

    const toggleSunAction = () => {
      const nextDay = !dayRef.current;
      dayRef.current = nextDay;
      setIsDay(nextDay);
      if (nextDay) {
        soundEngine.playBurnSizzle();
        unlockFact('sunlight-burn');
        setActionLog('☀ SUNRISE! Unhelmeted Zombies ignite & flee to water — Helmet Zombies keep charging!');
      } else {
        soundEngine.playZombieGroan(0.95);
        setActionLog('☾ NIGHTFALL! Zombies stop burning and resume hunting!');
      }
    };

    const useActiveItem = () => {
      if (statusRef.current !== 'playing') return;
      swingAnim = 1.0;
      const slot = slotRef.current;

      // Find nearest active zombie within reach
      let nearest: ZombieActor | null = null;
      let nearestDist = Infinity;
      for (const z of zombies) {
        if (z.state !== 'chase') continue;
        const d = pos.distanceTo(z.pos);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z;
        }
      }

      if (slot === 1) {
        // Iron Sword + Minecraft Jump CRITICAL HIT!
        soundEngine.playSwordSwing();
        if (nearest && nearestDist < 3.8) {
          const isCrit = !onGround && vel.y < -0.4;
          const dmg = isCrit ? 11 : 7;
          nearest.hp -= dmg;
          nearest.hurtTimer = 0.28;
          const push = nearest.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(isCrit ? 7.8 : 5.6);
          nearest.vel.add(push);
          soundEngine.playHit();
          particles.burst(
            nearest.pos.clone().add(new THREE.Vector3(0, 1.1, 0)),
            isCrit ? 0xffe45c : 0xe63946,
            isCrit ? 18 : 10,
            isCrit ? 4.8 : 3.4
          );
          if (isCrit) {
            setCritBanner(true);
            setTimeout(() => setCritBanner(false), 550);
          }
          unlockFact('horde-call');

          if (nearest.hp <= 0) {
            nearest.state = 'dead';
            nearest.rig.root.visible = false;
            nearest.respawnTimer = 7;
            setDefeatedCount((c) => c + 1);
            setActiveZombiesCount(zombies.filter((z) => z.state === 'chase').length);
            particles.burst(nearest.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xd9e2ec, 16, 4.0, 3);
            soundEngine.playZombieGroan(nearest.variant === 'baby' ? 1.55 : 0.65);
            setActionLog(
              `${isCrit ? '💥 CRITICAL KILL! ' : ''}${nearest.variant.toUpperCase()} Zombie defeated! Respawns in 7s.`
            );
          } else {
            setActionLog(
              `${isCrit ? '⭐ CRITICAL HIT (-11)! ' : 'Slash (-7)! '}${nearest.variant.toUpperCase()} Zombie HP: ${nearest.hp}`
            );
          }
        } else {
          setActionLog('Swung Iron Sword! Tip: Jump and slash while falling for a CRITICAL HIT!');
        }
      } else if (slot === 2) {
        toggleSunAction();
      } else if (slot === 3) {
        // Cure Apple (Weakness + Golden Apple)
        if (nearest && nearestDist < 4.4) {
          nearest.cured = true;
          nearest.state = 'cured';
          nearest.rig.root.visible = false;
          nearest.villagerRig.root.visible = true;
          nearest.villagerRig.root.position.copy(nearest.pos);
          soundEngine.playCureChime();
          particles.burst(nearest.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xc084fc, 14, 4.2, 3);
          particles.burst(nearest.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xffd866, 14, 4.5, 3);
          curPlayerHp = Math.min(20, curPlayerHp + 4);
          setPlayerHp(curPlayerHp);
          setCuredCount((c) => c + 1);
          setActiveZombiesCount(zombies.filter((z) => z.state === 'chase').length);
          unlockFact('zombie-cure');
          unlockAchievement('village-healer', 'Zombie Doctor', 'Cured a Zombie back into a friendly Villager!');
          setActionLog('✨ CURED! The grateful Villager healed you +4 HP!');
        } else {
          soundEngine.playClick();
          setActionLog('Move closer to a Zombie (within 4.4 blocks) to use the Cure Apple!');
        }
      } else if (slot === 4) {
        // Splash Potion of Instant Health -> DAMAGES Undead Zombies!
        soundEngine.playCureChime();
        const throwOrigin = pos.clone().add(new THREE.Vector3(-Math.sin(look.smoothYaw) * 2.5, 1.2, -Math.cos(look.smoothYaw) * 2.5));
        particles.burst(throwOrigin, 0xff4284, 24, 5.2, 5);
        let hits = 0;
        for (const z of zombies) {
          if (z.state !== 'chase') continue;
          if (z.pos.distanceTo(throwOrigin) < 3.6 || z.pos.distanceTo(pos) < 4.5) {
            z.hp -= 9;
            z.hurtTimer = 0.3;
            hits++;
            if (z.hp <= 0) {
              z.state = 'dead';
              z.rig.root.visible = false;
              z.respawnTimer = 7;
              setDefeatedCount((c) => c + 1);
            }
          }
        }
        setActiveZombiesCount(zombies.filter((z) => z.state === 'chase').length);
        unlockFact('undead-potions');
        setActionLog(
          hits > 0
            ? `🧪 INSTANT HEALTH SPLASH! Reversed Undead effect hit ${hits} Zombie(s) for 9 damage!`
            : '🧪 Threw Splash Potion of Instant Health! Aim near Zombies to trigger Undead reverse damage!'
        );
      } else if (slot === 5) {
        soundEngine.playClick();
        particles.burst(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffaa33, 10, 3.0, -1.5);
        setActionLog('🔥 Torch raised! Warm dungeon light illuminates the arena around you.');
      } else if (slot === 6) {
        const res = arena.toggleNearestDoor(pos, 5.5);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setActionLog(res === 'opened' ? '🚪 Opened the Wooden Door!' : '🚪 Closed & fortified the Wooden Door!');
        } else {
          setActionLog('Walk closer to a Wooden Door and Left-Click (Slot 6) or Right-Click anytime!');
        }
      } else if (slot === 7) {
        soundEngine.playZombieGroan(1.25);
        curPlayerHp = Math.min(20, curPlayerHp + 4);
        setPlayerHp(curPlayerHp);
        setHungerFlash(true);
        setTimeout(() => setHungerFlash(false), 650);
        setActionLog('🍖 Ate Rotten Flesh (+4 HP, brief Hunger nausea!).');
      }
    };

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.05,
      isPlaying: () => statusRef.current === 'playing',
      onRightClick: () => {
        const res = arena.toggleNearestDoor(pos, 4.4);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setActionLog(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        } else if (res === 'iron_locked') {
          soundEngine.playShieldBlock();
          setActionLog('🔒 Iron Doors need Redstone — Right-Click the Wooden front door instead!');
        }
      },
      onLeftClick: useActiveItem,
      onKeyDown: (e) => {
        if (e.code.startsWith('Digit')) {
          const n = Number(e.code.replace('Digit', ''));
          if (n >= 1 && n <= 7) setSelectedSlot(n);
        }
        if (e.code === 'KeyE') useActiveItem();
        if (e.code === 'KeyV') toggleSenses();
      },
      onWheel: (e) => {
        setSelectedSlot((prev) => (e.deltaY > 0 ? (prev % 7) + 1 : ((prev + 5) % 7) + 1));
      },
    });

    apiRef.current = {
      useItem: useActiveItem,
      lockPointer: () => look.lockPointer(),
      spawnVariant: (v: ZombieVariant) => {
        soundEngine.playZombieGroan(v === 'baby' ? 1.55 : 0.9);
        spawnZombieActor(v);
        setActionLog(`Spawned a ${v.toUpperCase()} Zombie into the village arena!`);
      },
      healPlayer: () => {
        curPlayerHp = 20;
        setPlayerHp(20);
        soundEngine.playCureChime();
        setActionLog('❤️ Restored Player HP to 20/20!');
      },
      toggleSun: toggleSunAction,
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

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth Day/Night Sky & Dungeons Lighting
      const targetDay = dayRef.current ? 1 : 0;
      dayBlend = damp(dayBlend, targetDay, 3.5, dt);
      const sky = nightColor.clone().lerp(dayColor, dayBlend);
      scene.background = sky;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(sky);
        scene.fog.density = isOceanMeet ? 0.012 : THREE.MathUtils.lerp(0.036, 0.018, dayBlend);
      }
      hemi.intensity = isOceanMeet ? 1.28 : THREE.MathUtils.lerp(0.68, 1.25, dayBlend);
      dirLight.intensity = isOceanMeet ? 1.18 : THREE.MathUtils.lerp(0.82, 1.38, dayBlend);
      moon.position.y = THREE.MathUtils.lerp(22, -10, dayBlend);
      sun.position.y = THREE.MathUtils.lerp(-10, 23, dayBlend);

      atmosphere.update(dt, elapsed, 1 - dayBlend);
      particles.update(dt);

      // Update sculpted 3D held item when hotbar slot changes
      if (slotRef.current !== lastSlot) {
        lastSlot = slotRef.current;
        heldItems.setActiveSlot(lastSlot);
        equipAnim = 1.0;
      }
      playerTorchLight.intensity = slotRef.current === 5 ? 4.4 : THREE.MathUtils.lerp(1.4, 0.2, dayBlend);

      if (statusRef.current === 'playing') {
        look.update(dt);

        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        let strafeInput = 0;

        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) {
          wish.add(right);
          strafeInput += 1;
        }
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) {
          wish.sub(right);
          strafeInput -= 1;
        }

        const isSprinting = Boolean(look.keys['ShiftLeft'] || look.keys['ShiftRight']) && wish.lengthSq() > 0 && curStamina > 5;
        if (isSprinting) curStamina = Math.max(0, curStamina - dt * 32);
        else curStamina = Math.min(100, curStamina + dt * 24);

        const maxSpeed = isSprinting ? 7.6 : 5.3;
        const accel = onGround ? 15 : 6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(maxSpeed);
          vel.x = damp(vel.x, wish.x, accel, dt);
          vel.z = damp(vel.z, wish.z, accel, dt);
        } else {
          vel.x = damp(vel.x, 0, 12, dt);
          vel.z = damp(vel.z, 0, 12, dt);
        }

        const nx = pos.x + vel.x * dt;
        if (!arena.isWalkableCollision(nx, pos.y, pos.z)) pos.x = nx;
        else vel.x = 0;

        const nz = pos.z + vel.z * dt;
        if (!arena.isWalkableCollision(pos.x, pos.y, nz)) pos.z = nz;
        else vel.z = 0;

        const hSpeed = Math.hypot(vel.x, vel.z);
        if (hSpeed > 0.35 && onGround) {
          walkBob += dt * (7.2 + hSpeed * 0.65);
          stepAccum += dt * (hSpeed / 5.0);
          if (stepAccum > 0.42) {
            stepAccum = 0;
            soundEngine.playStep();
          }
        }

        const prevVy = vel.y;
        const phys = stepPlayerVerticalPhysics(
          arena,
          pos,
          vel,
          dt,
          Boolean(look.keys['Space']),
          onGround,
          wasInWater,
          {
            jumpVel: 8.0,
            aquatic: isOceanMeet,
            diveHeld: Boolean(look.keys['KeyC'] || look.keys['ControlLeft']),
            movingForward: Boolean(look.keys['KeyW'] || look.keys['ArrowUp']),
            swimPitchY: Math.sin(look.smoothPitch),
          }
        );
        if (!onGround && phys.onGround && prevVy < -3.5) {
          landDip = Math.min(0.22, -prevVy * 0.02);
        }
        onGround = phys.onGround;
        wasInWater = phys.inWater;
        landDip *= Math.exp(-12 * dt);

        smoothRoll = damp(smoothRoll, -strafeInput * 0.032, 10, dt);
        smoothFov = damp(smoothFov, isSprinting ? 82 : 72, 9, dt);
        if (Math.abs(camera.fov - smoothFov) > 0.05) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Update all Zombie AI Actors (smooth updatePose + dampAngle + smooth floor-Y!)
        zombies.forEach((z) => {
          z.rig.setSensesVisible(sensesRef.current);

          if (z.state === 'dead') {
            z.respawnTimer -= dt;
            if (z.respawnTimer <= 0) {
              z.hp = z.variant === 'baby' ? 14 : z.variant === 'helmet' ? 24 : 20;
              z.helmetDur = z.variant === 'helmet' ? 100 : 0;
              if (z.rig.helmetMesh) z.rig.helmetMesh.visible = z.helmetDur > 0;
              z.state = 'chase';
              z.pos.set(7 + Math.random() * 18, 2.0, 24.5);
              z.pos.y = arena.getFloorHeight(z.pos.x, 2.5, z.pos.z);
              z.rig.root.position.copy(z.pos);
              z.rig.root.visible = true;
              setActiveZombiesCount(zombies.filter((a) => a.state === 'chase').length);
            }
            return;
          }

          if (z.cured) {
            z.yaw = dampAngle(z.yaw, Math.atan2(pos.x - z.pos.x, pos.z - z.pos.z), 6.5, dt);
            z.villagerRig.root.position.set(z.pos.x, z.pos.y + Math.abs(Math.sin(elapsed * 4.5 + z.seed)) * 0.12, z.pos.z);
            z.villagerRig.root.rotation.y = z.yaw;
            z.villagerRig.updatePose({ elapsed, walking: 0.25, panic: false });
            return;
          }

          // Knockback velocity decay
          if (z.vel.lengthSq() > 0.01) {
            const knx = z.pos.x + z.vel.x * dt;
            const knz = z.pos.z + z.vel.z * dt;
            if (!arena.isWalkableCollision(knx, z.pos.y, z.pos.z)) z.pos.x = knx;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, knz)) z.pos.z = knz;
            z.vel.multiplyScalar(Math.exp(-6.5 * dt));
          }

          if (z.hurtTimer > 0) {
            z.hurtTimer -= dt;
            z.rig.setHurtFlash(true);
          } else {
            z.rig.setHurtFlash(false);
          }

          // Sunlight vs Helmet vs Shade! (Husks NEVER burn in sunlight!)
          const shaded = z.variant === 'husk' || arena.isShadedAt(z.pos.x, z.pos.y, z.pos.z);
          let isBurning = false;
          if (dayRef.current && !shaded) {
            if (z.helmetDur > 0) {
              z.helmetDur = Math.max(0, z.helmetDur - dt * 10);
              if (z.helmetDur <= 0 && z.rig.helmetMesh) {
                z.rig.helmetMesh.visible = false;
                particles.burst(z.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xd9e8f5, 14, 4.0);
              }
            } else {
              isBurning = true;
            }
          }
          z.rig.setBurning(isBurning);
          z.rig.updateFire(elapsed);

          if (isBurning) {
            z.burnTick += dt;
            if (z.burnTick >= 1.1) {
              z.burnTick = 0;
              z.hp -= 3;
              z.hurtTimer = 0.2;
              if (z.hp <= 0) {
                z.state = 'dead';
                z.rig.root.visible = false;
                z.respawnTimer = 7;
                setDefeatedCount((c) => c + 1);
                setActiveZombiesCount(zombies.filter((a) => a.state === 'chase').length);
                particles.burst(z.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xff7714, 14, 4.0);
                return;
              }
            }
          }

          const target = isBurning ? new THREE.Vector3(22.5, 2.0, 18.5) : pos;
          const dir = target.clone().sub(z.pos).setY(0);
          const dist = dir.length();

          let walking = 0;
          if (dist > 1.2) {
            walking = 1;
            dir.normalize();
            const baseSpeed = z.variant === 'baby' ? 4.1 : z.variant === 'helmet' ? 2.35 : 2.65;
            const zSpeed = (isBurning ? baseSpeed * 1.15 : baseSpeed) * speedMultRef.current;
            const mx = z.pos.x + dir.x * zSpeed * dt;
            const mz = z.pos.z + dir.z * zSpeed * dt;
            if (!arena.isWalkableCollision(mx, z.pos.y, z.pos.z)) z.pos.x = mx;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, mz)) z.pos.z = mz;
          }
          const targetY = isOceanMeet
            ? THREE.MathUtils.clamp(pos.y, 1.2, 5.2)
            : arena.getFloorHeight(z.pos.x, z.pos.y + 0.3, z.pos.z);
          z.pos.y = damp(z.pos.y, targetY, isOceanMeet ? 3.5 : 14, dt);
          z.yaw = dampAngle(z.yaw, Math.atan2(target.x - z.pos.x, target.z - z.pos.z), 7.5, dt);

          z.rig.updatePose({ elapsed: elapsed + z.seed * 0.25, walking, attacking: dist < 2.1 ? 1 : 0 });
          z.rig.updateExpression({
            elapsed,
            angry: isBurning ? 0.95 : dist < 6 ? 0.72 : 0.3,
            jawOpen: isBurning ? 0.8 : dist < 2.4 ? 0.55 : 0.1,
          });
          z.rig.root.position.copy(z.pos);
          z.rig.root.rotation.y = z.yaw;

          // Attack player
          if (z.attackCd > 0) z.attackCd -= dt;
          const distPlayer = z.pos.distanceTo(pos);
          if (!isBurning && distPlayer < 1.55 && z.attackCd <= 0) {
            z.attackCd = z.variant === 'baby' ? 0.85 : 1.15;
            curPlayerHp = Math.max(0, curPlayerHp - (z.variant === 'baby' ? 2 : 3));
            setPlayerHp(curPlayerHp);
            setHurtFlash(true);
            setTimeout(() => setHurtFlash(false), 180);
            soundEngine.playHit();
            soundEngine.playZombieGroan(z.variant === 'baby' ? 1.55 : 0.85);
            if (curPlayerHp <= 0) {
              soundEngine.playLose();
              setStatus('defeated');
              statusRef.current = 'defeated';
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        });

        hudAccum += dt;
        if (hudAccum >= 0.12) {
          hudAccum = 0;
          setStamina(Math.round(curStamina));
        }
      }

      // Smooth Camera + Sculpted Hand Slash & Equip Motion
      const bobY = Math.sin(walkBob) * 0.05;
      const bobX = Math.cos(walkBob * 0.5) * 0.025;
      camera.position.set(pos.x, pos.y + 1.65 + bobY - landDip, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
      camera.rotation.z = smoothRoll;

      swingAnim = Math.max(0, swingAnim - dt * 5.4);
      equipAnim = Math.max(0, equipAnim - dt * 6.5);
      const swingCurve = Math.sin(swingAnim * Math.PI);
      handPivot.position.set(
        0.46 + bobX - swingCurve * 0.22,
        -0.34 + bobY * 0.5 - equipAnim * 0.24 - swingCurve * 0.06,
        -0.64 - swingCurve * 0.16
      );
      handPivot.rotation.set(
        -0.22 - swingCurve * 1.05,
        0.25 + swingCurve * 0.55,
        0.14 + swingCurve * 0.45
      );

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
  }, [defaultVariant, runKey, unlockAchievement, unlockFact, toggleSenses]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        {/* Fixed single-line Top Action Feedback Bar (zero camera shift on long messages!) */}
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="px-2 py-0.5 bg-[#4a2f12] border border-[#e8a848] font-pixel-ui text-[10px] text-[#ffe4ad] shrink-0">
              MEET ARENA
            </span>
            <span className="text-xs sm:text-sm text-[#e0f2dc] truncate" title={actionLog}>
              {actionLog}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setShowSandbox((s) => !s)}
              className={`mc-btn px-2 py-1 text-xs ${showSandbox ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Sliders className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Controls</span>
            </button>
            <button
              onClick={toggleSenses}
              className={`mc-btn px-2 py-1 text-xs ${sensesOn ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              <Eye className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Senses (V)</span>
            </button>
            <button onClick={restartMeet} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Variable Sandbox Bar */}
        {showSandbox && (
          <div className="dungeons-card px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-pixel-ui text-[10px] text-[#e8a848] mr-1">SPAWN:</span>
              <button
                onClick={() => apiRef.current.spawnVariant('normal')}
                className="mc-btn mc-btn-green px-2 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Zombie
              </button>
              <button
                onClick={() => apiRef.current.spawnVariant('baby')}
                className="mc-btn mc-btn-amber px-2 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Baby (Fast!)
              </button>
              <button
                onClick={() => apiRef.current.spawnVariant('helmet')}
                className="mc-btn mc-btn-stone px-2 py-1 text-[11px]"
              >
                <Plus className="w-3 h-3" /> Helmet (Sunproof)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-pixel-ui text-[10px] text-[#9eb0cf]">SPEED:</span>
              {([0.6, 1.0, 1.45] as const).map((sp) => (
                <button
                  key={sp}
                  onClick={() => setZombieSpeedMult(sp)}
                  className={`mc-btn px-2 py-1 text-[10px] ${
                    zombieSpeedMult === sp ? 'mc-btn-green' : 'mc-btn-stone'
                  }`}
                >
                  {sp === 0.6 ? '0.6×' : sp === 1.0 ? '1×' : '1.5×'}
                </button>
              ))}
              <button
                onClick={() => apiRef.current.toggleSun()}
                className="mc-btn mc-btn-amber px-2 py-1 text-[10px]"
              >
                {isDay ? '☾ Night' : '☀ Sunrise'}
              </button>
              <button
                onClick={() => apiRef.current.healPlayer()}
                className="mc-btn mc-btn-stone px-2 py-1 text-[10px]"
              >
                <Heart className="w-3 h-3 text-[#ff6b6b]" /> Full HP
              </button>
            </div>
          </div>
        )}

        {/* 3D Arena Viewport */}
        <div
          ref={viewportRef}
          className={
            isFullscreen
              ? 'relative w-screen h-screen bg-[#060812] overflow-hidden'
              : 'relative w-full h-[64vh] min-h-[440px] mc-panel p-1 overflow-hidden'
          }
        >
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {hurtFlash && (
            <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 90px rgba(255, 30, 30, 0.78)' }} />
          )}
          {hungerFlash && (
            <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 80px rgba(105, 195, 50, 0.55)' }} />
          )}

          {/* Critical Hit Callout */}
          {critBanner && (
            <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 font-pixel-title text-base text-[#ffe45c] pixel-shadow animate-bounce">
              ⭐ CRITICAL HIT! ⭐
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

          {/* Top HUD */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap justify-between gap-2">
            <div className="bg-[#090b14]/82 border border-[#e8a848]/35 px-3 py-2 space-y-1.5 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`inline-block w-3.5 h-3.5 border border-black ${
                      playerHp >= (idx + 1) * 2
                        ? 'bg-[#e63946]'
                        : playerHp === idx * 2 + 1
                          ? 'bg-[#9c252e]'
                          : 'bg-[#25292e]'
                    }`}
                  />
                ))}
                <span className="ml-1.5 font-pixel-ui text-xs text-[#ffb3ba]">{playerHp}/20</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-28 h-1.5 bg-[#161a29] border border-black overflow-hidden">
                  <div className="h-full bg-[#ffd866]" style={{ width: `${stamina}%` }} />
                </div>
                <span className="font-pixel-ui text-[9px] text-[#ffd866]">SHIFT SPRINT</span>
              </div>
            </div>

            <div className="bg-[#090b14]/82 border border-[#e8a848]/35 px-3 py-2 font-pixel-ui text-xs flex flex-wrap gap-3 backdrop-blur-sm">
              <span className="text-[#ffd866]">{isDay ? '☀ DAY' : '☾ NIGHT'}</span>
              <span className="text-[#9dff4d]">ACTIVE: {activeZombiesCount}</span>
              <span className="text-[#d8b4fe]">CURED: {curedCount}</span>
              <span className="text-[#93c5fd]">KO: {defeatedCount}</span>
            </div>
          </div>

          {/* 7-Slot Sculpted Pixel Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-[#080a12]/85 p-1.5 border border-[#e8a848]/40 max-w-[96%] overflow-x-auto backdrop-blur-sm">
            {HOTBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = selectedSlot === item.slot;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`px-2 py-1.5 flex flex-col items-center min-w-[60px] sm:min-w-[74px] cursor-pointer transition ${
                    active ? 'mc-slot-active' : 'mc-slot hover:brightness-110'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-pixel-ui text-[10px] text-[#9eb59a]">{item.slot}</span>
                    <Icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <span className="font-pixel-ui text-[9px] text-white mt-0.5 truncate max-w-[68px]">
                    {lang === 'id' ? item.nameId : item.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Floating Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="absolute bottom-3 right-3 z-20 mc-btn mc-btn-stone px-2.5 py-1.5 text-[10px]"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {/* Ready & Mob Swap Defeat Overlays */}
          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/82 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#ffd866]">MEET THE ZOMBIE ARENA</div>
                    <p className="text-sm sm:text-base text-[#d2e0ed] leading-relaxed">
                      Test real Zombie AI with <b>Regular</b>, fast <b>Baby</b>, and sun-proof{' '}
                      <b>Iron Helmet</b> Zombies! Try jump-falling Critical Hits, Sunrise burning,
                      Splash Healing reverse-damage, and Golden Apple curing.
                    </p>
                    <div className="bg-[#0b0d18] border border-[#2c3452] p-3 text-left text-xs sm:text-sm text-[#a6b6d4] space-y-1">
                      <div>• <b>1</b> Sword (Jump + Hit = CRIT!) · <b>2</b> Sun Lever · <b>3</b> Cure Apple</div>
                      <div>• <b>4</b> Splash Heal (Hurts Undead!) · <b>5</b> Torch · <b>6</b> Door · <b>7</b> Flesh</div>
                      <div>• <b>Mouse Wheel / 1–7</b> Switch Item · <b>SHIFT</b> Sprint · <b>V</b> Senses</div>
                    </div>
                    <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER VILLAGE ARENA
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">ZOMBIED!</div>
                    <p className="text-base text-[#e8d5cf]">
                      The horde overwhelmed you! Ready for <b>Mob Swap</b> — respawn from the
                      Zombie&apos;s own eyes and raid the village yourself?
                    </p>
                    <div className="flex flex-col gap-2.5">
                      <Link to="/mob/zombie/pov" className="mc-btn mc-btn-green py-3 text-xs sm:text-sm">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: BECOME THE ZOMBIE!
                      </Link>
                      <button onClick={restartMeet} className="mc-btn mc-btn-stone py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Respawn as Player
                      </button>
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
