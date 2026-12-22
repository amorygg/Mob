import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Swords,
  Hammer,
  FlaskConical,
  Bell,
  Apple,
  Shield,
  EyeOff,
  Eye,
  Play,
  RotateCcw,
  Skull,
  Sunrise,
  RefreshCw,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { createVillageArena, VillageArena } from '../game/world/villageArena';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createZombieRig, ZombieVariant } from '../game/models/zombieRig';
import {
  ParticleSystem3D,
  createArenaAtmosphere,
} from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

type SiegeStatus = 'ready' | 'playing' | 'victory' | 'defeated';

const SIEGE_HOTBAR = [
  { slot: 1, name: 'Iron Sword', nameId: 'Pedang Besi', icon: Swords, color: '#dbe7f2' },
  { slot: 2, name: 'Barricade', nameId: 'Perbaiki Pintu', icon: Hammer, color: '#d99b52' },
  { slot: 3, name: 'Heal Bomb', nameId: 'Bom Heal', icon: FlaskConical, color: '#ff4d8d' },
  { slot: 4, name: 'Decoy Bell', nameId: 'Lonceng Umpan', icon: Bell, color: '#ffe054' },
  { slot: 5, name: 'Gold Apple', nameId: 'Apel Emas', icon: Apple, color: '#ffcc29' },
] as const;

interface RadarDot {
  x: number;
  z: number;
  variant: ZombieVariant;
}

export function SiegeGamePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<SiegeStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [hp, setHp] = useState(20);
  const [stamina, setStamina] = useState(100);
  const [wave, setWave] = useState(1);
  const [zombiesAlive, setZombiesAlive] = useState(0);
  const [kills, setKills] = useState(0);
  const [surviveSec, setSurviveSec] = useState(0);
  const [doorIntegrity, setDoorIntegrity] = useState(100);
  const [ironDoorClosed, setIronDoorClosed] = useState(true);
  const [isInsideBuilding, setIsInsideBuilding] = useState(true);
  const [isCrouching, setIsCrouching] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [apples, setApples] = useState(2);
  const [bombCd, setBombCd] = useState(0);
  const [bellCd, setBellCd] = useState(0);
  const [isSunrise, setIsSunrise] = useState(false);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [critBanner, setCritBanner] = useState(false);
  const [bannerMsg, setBannerMsg] = useState(
    lang === 'id'
      ? 'Sembunyi di dalam rumah (C untuk jongkok), perbaiki pintu kayu (Slot 2 / E), tahan gerombolan Zombi!'
      : 'Hide inside the cottage (C to crouch), barricade the wooden door (Slot 2 / E), and survive the Zombie horde!'
  );
  const [radarState, setRadarState] = useState<{
    px: number;
    pz: number;
    yaw: number;
    zombies: RadarDot[];
    crate: { x: number; z: number } | null;
    decoy: { x: number; z: number } | null;
  }>({
    px: 15.5,
    pz: 7.2,
    yaw: 0,
    zombies: [],
    crate: null,
    decoy: null,
  });
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<SiegeStatus>('ready');
  const slotRef = useRef(1);
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef<{
    useItem: () => void;
    interact: () => void;
    lockPointer: () => void;
    triggerEndless: () => void;
  }>({
    useItem: () => {},
    interact: () => {},
    lockPointer: () => {},
    triggerEndless: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);

  const startSiege = useCallback(() => {
    soundEngine.playZombieGroan(0.75);
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartSiege = useCallback(() => {
    setHp(20);
    setStamina(100);
    setWave(1);
    setKills(0);
    setSurviveSec(0);
    setDoorIntegrity(100);
    setIronDoorClosed(true);
    setApples(2);
    setBombCd(0);
    setBellCd(0);
    setIsSunrise(false);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const midnightSky = new THREE.Color('#060711');
    const sunriseSky = new THREE.Color('#d97b4c');
    scene.background = midnightSky.clone();
    scene.fog = new THREE.FogExp2(midnightSky.getHex(), 0.042);

    const camera = new THREE.PerspectiveCamera(73, width / height, 0.08, 75);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0x5b75b3, 0x151224, 0.65);
    scene.add(hemi);
    const moonDir = new THREE.DirectionalLight(0x88adff, 0.78);
    moonDir.position.set(14, 26, 12);
    scene.add(moonDir);

    const playerLight = new THREE.PointLight(0xffa43b, 1.8, 9);
    playerLight.position.set(0.3, -0.1, -0.4);
    camera.add(playerLight);

    const arena: VillageArena = createVillageArena();
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.72);
    scene.add(worldGroup);

    // Front wooden door (barricadable!) and Side iron door (toggleable escape!)
    const woodDoor = arena.doors[0];
    woodDoor.maxHp = 100;
    woodDoor.hp = 100;
    woodDoor.broken = false;
    woodDoor.mesh.visible = true;

    const ironDoor = arena.doors[1];
    ironDoor.broken = false;
    ironDoor.mesh.visible = true;

    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Square Moon & Sunrise Sun
    const moon = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 4.5),
      new THREE.MeshBasicMaterial({ color: 0xe6f0ff, side: THREE.DoubleSide })
    );
    moon.position.set(22, 22, -6);
    moon.lookAt(16, 2, 16);
    scene.add(moon);

    // Held sculpted weapon/tool in hand (changes color/shape per slot)
    const handGroup = new THREE.Group();
    handGroup.position.set(0.45, -0.34, -0.62);
    handGroup.rotation.set(-0.22, 0.25, 0.14);

    const itemMeshes: Record<number, THREE.Group> = {};
    // 1: Iron Sword
    const sw = new THREE.Group();
    const swBlade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.035), new THREE.MeshLambertMaterial({ color: 0xdbe7f2 }));
    swBlade.position.y = 0.26;
    const swGuard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), new THREE.MeshLambertMaterial({ color: 0x8795a8 }));
    swGuard.position.y = -0.02;
    const swGrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.055), new THREE.MeshLambertMaterial({ color: 0x593d25 }));
    swGrip.position.y = -0.12;
    sw.add(swBlade, swGuard, swGrip);
    itemMeshes[1] = sw;

    // 2: Oak Barricade Planks
    const pl = new THREE.Group();
    pl.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.12), new THREE.MeshLambertMaterial({ map: tex.oakPlanks })));
    itemMeshes[2] = pl;

    // 3: Instant Health Bomb
    const bm = new THREE.Group();
    bm.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.18), new THREE.MeshLambertMaterial({ color: 0xff3b7f, emissive: 0x800c39 })));
    itemMeshes[3] = bm;

    // 4: Decoy Bell
    const bl = new THREE.Group();
    bl.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), new THREE.MeshLambertMaterial({ color: 0xffdf4d, emissive: 0x664d00 })));
    itemMeshes[4] = bl;

    // 5: Golden Apple
    const ap = new THREE.Group();
    ap.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshLambertMaterial({ color: 0xffcc29, emissive: 0x593c00 })));
    itemMeshes[5] = ap;

    Object.entries(itemMeshes).forEach(([k, g]) => {
      g.visible = Number(k) === 1;
      handGroup.add(g);
    });
    camera.add(handGroup);
    scene.add(camera);

    // Glowing Supply Crate Mesh (spawns outside every 22s for risk-vs-reward looting!)
    const crateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.72, 0.72),
      new THREE.MeshLambertMaterial({ color: 0xffd24c, emissive: 0x664700 })
    );
    crateMesh.visible = false;
    scene.add(crateMesh);
    let activeCrate: THREE.Vector3 | null = null;
    let crateTimer = 14;

    // Decoy Bell Beacon Mesh (lures the entire horde away from the cottage!)
    const decoyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xffe666 })
    );
    decoyMesh.visible = false;
    scene.add(decoyMesh);
    let decoyPos: THREE.Vector3 | null = null;
    let decoyTimer = 0;

    // HORDE ZOMBIES POOL (up to 18 simultaneous Zombies!)
    interface HordeZombie {
      variant: ZombieVariant;
      rig: ReturnType<typeof createZombieRig>;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      hp: number;
      helmetDur: number;
      hurtTimer: number;
      attackCd: number;
      doorBashCd: number;
      burnTick: number;
      alive: boolean;
      wanderTarget: THREE.Vector3;
      seed: number;
    }

    const horde: HordeZombie[] = [];

    const spawnRingPos = (): THREE.Vector3 => {
      // Spawn around the outer perimeter of the 32x32 village arena (never inside the cottage!)
      const edge = Math.floor(Math.random() * 4);
      if (edge === 0) return new THREE.Vector3(4 + Math.random() * 24, 2.0, 26 + Math.random() * 3.5);
      if (edge === 1) return new THREE.Vector3(2.5 + Math.random() * 3.5, 2.0, 12 + Math.random() * 15);
      if (edge === 2) return new THREE.Vector3(26 + Math.random() * 3.5, 2.0, 12 + Math.random() * 15);
      return new THREE.Vector3(4 + Math.random() * 5, 2.0, 4 + Math.random() * 6);
    };

    const spawnWaveHorde = (waveNum: number) => {
      const total = Math.min(18, 8 + waveNum * 3); // Wave 1: 11, Wave 2: 14, Wave 3: 17, Wave 4+: 18!
      for (let i = 0; i < total; i++) {
        let variant: ZombieVariant = 'normal';
        if (i % 5 === 0 && waveNum >= 1) variant = 'baby';
        else if (i % 4 === 1 && waveNum >= 2) variant = 'helmet';

        const sp = spawnRingPos();
        const rig = createZombieRig(1.0, variant);
        rig.root.position.copy(sp);
        scene.add(rig.root);

        horde.push({
          variant,
          rig,
          pos: sp,
          vel: new THREE.Vector3(),
          hp: variant === 'baby' ? 12 : variant === 'helmet' ? 24 : 18,
          helmetDur: variant === 'helmet' ? 100 : 0,
          hurtTimer: 0,
          attackCd: 0,
          doorBashCd: 0.4 + Math.random() * 0.9,
          burnTick: 0,
          alive: true,
          wanderTarget: new THREE.Vector3(10 + Math.random() * 12, 2.0, 13 + Math.random() * 10),
          seed: Math.random() * 20,
        });
      }
      setZombiesAlive(horde.filter((z) => z.alive).length);
      soundEngine.playZombieGroan(0.72);
      setBannerMsg(
        lang === 'id'
          ? `⚠️ GELOMBANG ${waveNum}! ${total} Zombi mengepung desa — sembunyi di dalam rumah atau lawan!`
          : `⚠️ WAVE ${waveNum}! ${total} Zombies are hoarding the village — hide inside the cottage or hold the door!`
      );
    };

    // Player starts safely INSIDE the cottage facing the wooden front door!
    const pos = new THREE.Vector3(15.5, 2.0, 7.2);
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = Math.PI; // facing south (+Z) toward the wooden cottage door
    let targetPitch = -0.05;
    let smoothYaw = targetYaw;
    let smoothPitch = targetPitch;
    let smoothRoll = 0;
    let landDip = 0;
    let smoothFov = 73;
    let smoothCrouchOffset = 0;
    let walkBob = 0;
    let stepAccum = 0;

    let curHp = 20;
    let curStamina = 100;
    let curWave = 1;
    let curKills = 0;
    let curApples = 2;
    let curBombCd = 0;
    let curBellCd = 0;
    let elapsedTotal = 0;
    let endlessMode = false;
    let sunriseBlend = 0;
    let waveBreakTimer = 0;
    let swingAnim = 0;
    let equipAnim = 0;
    let lastSlot = 1;
    let doorShakeTimer = 0;
    let hudAccum = 0;
    let frameCount = 0;

    // Spawn Wave 1 immediately!
    spawnWaveHorde(1);

    // Helper: is position inside the Village Cottage interior? (x: 12..19, z: 4..10)
    const isInsideCottage = (p: THREE.Vector3) =>
      p.x > 12.2 && p.x < 18.8 && p.z > 4.2 && p.z < 9.9;

    // Interact with Wooden Door (repair/barricade) or Iron Side Door (toggle open/close)
    const interactDoor = () => {
      if (statusRef.current !== 'playing') return;

      // Check Iron Side Door (x=19.5, z=7.5)
      const distIron = Math.hypot(pos.x - 19.5, pos.z - 7.5);
      if (distIron < 2.8) {
        ironDoor.broken = !ironDoor.broken; // broken = open!
        ironDoor.mesh.visible = !ironDoor.broken;
        setIronDoorClosed(!ironDoor.broken);
        soundEngine.playDoorBash(false);
        setBannerMsg(
          ironDoor.broken
            ? '🚪 Iron Side Door OPENED! Sprint outside fast and shut it behind you!'
            : '🔒 Iron Side Door LOCKED! Zombies can NEVER break iron doors!'
        );
        return;
      }

      // Check Wooden Front Door (x=15.5, z=10.5) -> Repair / Rebuild Barricade!
      const distWood = Math.hypot(pos.x - 15.5, pos.z - 10.5);
      if (distWood < 3.2) {
        if (woodDoor.hp < woodDoor.maxHp || woodDoor.broken) {
          woodDoor.broken = false;
          woodDoor.mesh.visible = true;
          woodDoor.hp = Math.min(woodDoor.maxHp, woodDoor.hp + 35);
          setDoorIntegrity(Math.round(woodDoor.hp));
          soundEngine.playDoorBash(false);
          particles.burst(new THREE.Vector3(15.5, 3.0, 10.5), 0xc49254, 10, 3.0);
          setBannerMsg(`🔨 Barricaded Wooden Door! Integrity: ${Math.round(woodDoor.hp)}%`);
        } else {
          setBannerMsg('Wooden Door is already at 100% integrity!');
        }
        return;
      }

      setBannerMsg('Move near the Wooden Front Door (repair) or Iron Side Door (open/close) and press E!');
    };

    const useActiveItem = () => {
      if (statusRef.current !== 'playing') return;
      swingAnim = 1.0;
      const slot = slotRef.current;

      if (slot === 1) {
        // Iron Sword Cleave (hits up to 2 Zombies within 3.6 blocks! Jump-fall = CRITICAL!)
        soundEngine.playSwordSwing();
        const isCrit = !onGround && vel.y < -0.4;
        const dmg = isCrit ? 12 : 7;
        let hitCount = 0;

        // Sort nearest alive zombies
        const candidates = horde
          .filter((z) => z.alive && z.pos.distanceTo(pos) < 3.7)
          .sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))
          .slice(0, 2);

        for (const z of candidates) {
          z.hp -= dmg;
          z.hurtTimer = 0.25;
          const push = z.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(isCrit ? 7.5 : 5.5);
          z.vel.add(push);
          hitCount++;
          particles.burst(
            z.pos.clone().add(new THREE.Vector3(0, 1.1, 0)),
            isCrit ? 0xffe45c : 0xe63946,
            isCrit ? 12 : 7,
            3.8
          );
          if (z.hp <= 0) {
            z.alive = false;
            z.rig.root.visible = false;
            curKills++;
            setKills(curKills);
            particles.burst(z.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xd0d8e0, 10, 3.6, 3);
          }
        }
        if (hitCount > 0) {
          soundEngine.playHit();
          setZombiesAlive(horde.filter((z) => z.alive).length);
          if (isCrit) {
            setCritBanner(true);
            setTimeout(() => setCritBanner(false), 500);
          }
        }
      } else if (slot === 2) {
        interactDoor();
      } else if (slot === 3) {
        // Splash Potion of Instant Health (AoE Undead Grenade!)
        if (curBombCd > 0) {
          setBannerMsg(`Heal Bomb recharging (${Math.ceil(curBombCd)}s)...`);
          return;
        }
        curBombCd = 6.0;
        setBombCd(6);
        soundEngine.playCureChime();
        const blastAt = pos.clone().add(new THREE.Vector3(-Math.sin(smoothYaw) * 3.0, 1.2, -Math.cos(smoothYaw) * 3.0));
        particles.burst(blastAt, 0xff4284, 24, 5.4, 5);
        let hits = 0;
        for (const z of horde) {
          if (!z.alive) continue;
          if (z.pos.distanceTo(blastAt) < 4.4) {
            z.hp -= 12;
            z.hurtTimer = 0.3;
            hits++;
            if (z.hp <= 0) {
              z.alive = false;
              z.rig.root.visible = false;
              curKills++;
              setKills(curKills);
            }
          }
        }
        setZombiesAlive(horde.filter((z) => z.alive).length);
        unlockFact('undead-potions');
        setBannerMsg(
          hits > 0
            ? `🧪 HEAL BOMB BLAST! Undead reverse damage hit ${hits} hoarding Zombies!`
            : '🧪 Threw Heal Bomb! Aim near a crowd of Zombies at the doorway!'
        );
      } else if (slot === 4) {
        // Decoy Village Bell (lures the entire horde away for 7 seconds!)
        if (curBellCd > 0) {
          setBannerMsg(`Decoy Bell recharging (${Math.ceil(curBellCd)}s)...`);
          return;
        }
        curBellCd = 11.0;
        setBellCd(11);
        soundEngine.playCureChime();
        const throwTo = new THREE.Vector3(
          THREE.MathUtils.clamp(pos.x - Math.sin(smoothYaw) * 7.5, 3, 28),
          2.3,
          THREE.MathUtils.clamp(pos.z - Math.cos(smoothYaw) * 7.5, 13, 28)
        );
        decoyPos = throwTo;
        decoyTimer = 7.5;
        decoyMesh.position.copy(throwTo);
        decoyMesh.visible = true;
        particles.burst(throwTo, 0xffe45c, 16, 4.2, 3);
        setBannerMsg('🔔 DECOY BELL RUNG! The entire Zombie horde is distracted for 7.5s!');
      } else if (slot === 5) {
        // Golden Apple (+10 HP!)
        if (curApples <= 0) {
          setBannerMsg('Out of Golden Apples! Grab a glowing Supply Crate outside to restock!');
          return;
        }
        curApples--;
        setApples(curApples);
        curHp = Math.min(20, curHp + 10);
        setHp(curHp);
        soundEngine.playCureChime();
        particles.burst(pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xffd866, 14, 3.5, 2);
        setBannerMsg(`🍎 Ate Golden Apple! Restored +10 HP (${curApples} left).`);
      }
    };

    apiRef.current = {
      useItem: useActiveItem,
      interact: interactDoor,
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Drag fallback
        }
      },
      triggerEndless: () => {
        endlessMode = true;
        sunriseBlend = 0;
        setIsSunrise(false);
        setStatus('playing');
        statusRef.current = 'playing';
        curWave++;
        setWave(curWave);
        spawnWaveHorde(curWave);
        apiRef.current.lockPointer();
      },
    };

    let isDragging = false;
    let wasInWater = false;
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (e.button === 2) {
        interactDoor();
        return;
      }
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) useActiveItem();
      } else {
        isDragging = true;
        apiRef.current.lockPointer();
      }
    };
    const onMouseUp = () => {
      isDragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement || isDragging) {
        targetYaw -= e.movementX * 0.0026;
        targetPitch = THREE.MathUtils.clamp(targetPitch - e.movementY * 0.0023, -1.18, 1.18);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Digit1') setSelectedSlot(1);
      if (e.code === 'Digit2') setSelectedSlot(2);
      if (e.code === 'Digit3') setSelectedSlot(3);
      if (e.code === 'Digit4') setSelectedSlot(4);
      if (e.code === 'Digit5') setSelectedSlot(5);
      if (e.code === 'KeyE') interactDoor();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (statusRef.current !== 'playing') return;
      setSelectedSlot((prev) => (e.deltaY > 0 ? (prev % 5) + 1 : ((prev + 3) % 5) + 1));
    };
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      frameCount++;

      atmosphere.update(dt, elapsed, 1 - sunriseBlend * 0.7);
      particles.update(dt);

      // Update held item mesh on slot change
      if (slotRef.current !== lastSlot) {
        lastSlot = slotRef.current;
        Object.entries(itemMeshes).forEach(([k, g]) => {
          g.visible = Number(k) === lastSlot;
        });
        equipAnim = 1.0;
      }

      if (statusRef.current === 'playing') {
        elapsedTotal += dt;
        if (curBombCd > 0) curBombCd = Math.max(0, curBombCd - dt);
        if (curBellCd > 0) curBellCd = Math.max(0, curBellCd - dt);

        // Decoy bell countdown
        if (decoyTimer > 0) {
          decoyTimer -= dt;
          decoyMesh.rotation.y += dt * 4;
          if (decoyTimer <= 0) {
            decoyPos = null;
            decoyMesh.visible = false;
          }
        }

        // Supply Crate drop outside the cottage every 22s!
        if (!activeCrate) {
          crateTimer -= dt;
          if (crateTimer <= 0) {
            crateTimer = 22;
            const spots = [
              new THREE.Vector3(15.5, 2.45, 19.2),
              new THREE.Vector3(9.5, 2.45, 15.5),
              new THREE.Vector3(22.5, 2.45, 14.5),
            ];
            activeCrate = spots[Math.floor(Math.random() * spots.length)].clone();
            crateMesh.position.copy(activeCrate);
            crateMesh.visible = true;
            setBannerMsg('📦 GOLDEN SUPPLY CRATE dropped outside! Sneak out to grab +1 Apple & reset Bombs!');
          }
        } else {
          crateMesh.rotation.y += dt * 2.2;
          crateMesh.position.y = 2.45 + Math.sin(elapsed * 3.5) * 0.12;
          if (pos.distanceTo(activeCrate) < 1.7) {
            activeCrate = null;
            crateMesh.visible = false;
            curApples += 1;
            curBombCd = 0;
            curBellCd = 0;
            setApples(curApples);
            setBombCd(0);
            setBellCd(0);
            soundEngine.playCureChime();
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffd866, 18, 4.4);
            setBannerMsg('📦 LOOTED SUPPLY CRATE! +1 Golden Apple & cooldowns refreshed!');
          }
        }

        // Smooth camera orientation
        smoothYaw += (targetYaw - smoothYaw) * Math.min(1, dt * 24);
        smoothPitch += (targetPitch - smoothPitch) * Math.min(1, dt * 24);

        const forward = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
        const right = new THREE.Vector3(Math.cos(smoothYaw), 0, -Math.sin(smoothYaw));
        const wish = new THREE.Vector3();
        let strafeInput = 0;

        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) wish.add(forward);
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) wish.sub(forward);
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) {
          wish.add(right);
          strafeInput += 1;
        }
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) {
          wish.sub(right);
          strafeInput -= 1;
        }

        const crouching = Boolean(keysRef.current['KeyC'] || keysRef.current['ControlLeft']);
        const isSprinting =
          !crouching &&
          Boolean(keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight']) &&
          wish.lengthSq() > 0 &&
          curStamina > 5;

        if (isSprinting) curStamina = Math.max(0, curStamina - dt * 32);
        else curStamina = Math.min(100, curStamina + dt * 24);

        const maxSpeed = crouching ? 2.6 : isSprinting ? 7.6 : 5.2;
        const accel = onGround ? 15 : 6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(maxSpeed);
          vel.x += (wish.x - vel.x) * Math.min(1, dt * accel);
          vel.z += (wish.z - vel.z) * Math.min(1, dt * accel);
        } else {
          vel.x *= Math.exp(-12 * dt);
          vel.z *= Math.exp(-12 * dt);
        }

        const nx = pos.x + vel.x * dt;
        if (!arena.isWalkableCollision(nx, pos.y, pos.z)) pos.x = nx;
        else vel.x = 0;

        const nz = pos.z + vel.z * dt;
        if (!arena.isWalkableCollision(pos.x, pos.y, nz)) pos.z = nz;
        else vel.z = 0;

        const hSpeed = Math.hypot(vel.x, vel.z);
        if (hSpeed > 0.35 && onGround) {
          walkBob += dt * (6.8 + hSpeed * 0.6);
          if (!crouching) {
            stepAccum += dt * (hSpeed / 5.0);
            if (stepAccum > 0.42) {
              stepAccum = 0;
              soundEngine.playStep();
            }
          }
        }

        // Real floor height + sinking water physics
        const prevVy = vel.y;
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
        if (!onGround && phys.onGround && prevVy < -3.5) {
          landDip = Math.min(0.22, -prevVy * 0.02);
        }
        onGround = phys.onGround;
        wasInWater = phys.inWater;
        landDip *= Math.exp(-12 * dt);

        // Smooth crouch eye height & roll/FOV
        smoothCrouchOffset += ((crouching ? 0.36 : 0) - smoothCrouchOffset) * Math.min(1, dt * 12);
        smoothRoll += (-strafeInput * 0.03 - smoothRoll) * Math.min(1, dt * 10);
        smoothFov += ((isSprinting ? 82 : crouching ? 68 : 73) - smoothFov) * Math.min(1, dt * 9);
        if (Math.abs(camera.fov - smoothFov) > 0.05) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Stealth check: Inside cottage + crouching + both doors closed = HIDDEN from outside horde!
        const playerInCottage = isInsideCottage(pos);
        const hiddenNow = playerInCottage && crouching && !woodDoor.broken && !ironDoor.broken;

        // HORDE AI UPDATE (Swarming, Separation, Door Bashing, Decoy Lure, Hiding!)
        let aliveNow = 0;
        const doorOutsidePos = new THREE.Vector3(15.5, 2.0, 11.4);

        for (let i = 0; i < horde.length; i++) {
          const z = horde[i];
          if (!z.alive) continue;
          aliveNow++;

          // Knockback velocity decay
          if (z.vel.lengthSq() > 0.01) {
            const knx = z.pos.x + z.vel.x * dt;
            const knz = z.pos.z + z.vel.z * dt;
            if (!arena.isWalkableCollision(knx, z.pos.y, z.pos.z)) z.pos.x = knx;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, knz)) z.pos.z = knz;
            z.vel.multiplyScalar(Math.exp(-7 * dt));
          }

          if (z.hurtTimer > 0) {
            z.hurtTimer -= dt;
            z.rig.setHurtFlash(true);
          } else {
            z.rig.setHurtFlash(false);
          }

          // Choose target:
          // 1. Active Decoy Bell lures ALL zombies!
          // 2. If player is HIDDEN inside cottage and zombie is outside -> zombie prowls/swarms outside cottage!
          // 3. If player is inside cottage with closed Wooden Door -> zombie swarms the Wooden Door and BASHES IT!
          // 4. Otherwise -> direct relentless chase!
          const zInside = isInsideCottage(z.pos);
          let goal = pos;
          let bashingDoor = false;

          if (decoyPos) {
            goal = decoyPos;
          } else if (playerInCottage && !zInside && !woodDoor.broken) {
            if (hiddenNow) {
              // Player is crouching silently inside — Zombies hoard/prowl outside looking for you!
              goal = z.wanderTarget;
              if (z.pos.distanceTo(z.wanderTarget) < 1.8) {
                z.wanderTarget.set(9 + Math.random() * 14, 2.0, 11.5 + Math.random() * 10);
              }
            } else {
              // Player spotted inside! Horde converges on the Wooden Door to smash it down!
              goal = doorOutsidePos;
              if (z.pos.distanceTo(doorOutsidePos) < 2.2) {
                bashingDoor = true;
              }
            }
          }

          // Crowd separation vector so 18 Zombies form a true spreading horde instead of stacking!
          let sepX = 0;
          let sepZ = 0;
          for (let j = 0; j < horde.length; j++) {
            if (i === j || !horde[j].alive) continue;
            const dx = z.pos.x - horde[j].pos.x;
            const dz = z.pos.z - horde[j].pos.z;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.001 && dSq < 0.85) {
              const inv = (0.92 - Math.sqrt(dSq)) * 2.2;
              sepX += dx * inv;
              sepZ += dz * inv;
            }
          }

          const toGoal = goal.clone().sub(z.pos).setY(0);
          const dist = toGoal.length();
          if (dist > 1.05) {
            toGoal.normalize();
            const spd = z.variant === 'baby' ? 3.85 : z.variant === 'helmet' ? 2.2 : 2.5;
            const moveX = (toGoal.x * spd + sepX) * dt;
            const moveZ = (toGoal.z * spd + sepZ) * dt;
            if (!arena.isWalkableCollision(z.pos.x + moveX, z.pos.y, z.pos.z)) z.pos.x += moveX;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, z.pos.z + moveZ)) z.pos.z += moveZ;

            const strideFreq = z.variant === 'baby' ? 12 : 7;
            const stride = Math.sin(elapsed * strideFreq + z.seed);
            z.rig.leftLeg.rotation.x = stride * 0.6;
            z.rig.rightLeg.rotation.x = -stride * 0.6;
            z.rig.leftShin.rotation.x = Math.max(0, -stride) * 0.5;
            z.rig.rightShin.rotation.x = Math.max(0, stride) * 0.5;
          }

          // Bash closed wooden door when hoarding outside!
          if (bashingDoor && !woodDoor.broken) {
            z.doorBashCd -= dt;
            if (z.doorBashCd <= 0) {
              z.doorBashCd = 1.45 + Math.random() * 0.6;
              woodDoor.hp = Math.max(0, woodDoor.hp - 5);
              doorShakeTimer = 0.2;
              setDoorIntegrity(Math.round(woodDoor.hp));
              soundEngine.playDoorBash(woodDoor.hp <= 0);
              particles.burst(new THREE.Vector3(15.5, 3.0, 10.6), 0x8a5e36, woodDoor.hp <= 0 ? 18 : 5, 3.4);
              if (woodDoor.hp <= 0) {
                woodDoor.broken = true;
                woodDoor.mesh.visible = false;
                unlockFact('door-breaker');
                setBannerMsg('💥 THE HORDE SMASHED THE WOODEN DOOR! Fight back or rebuild it with Slot 2 / E!');
              }
            }
          }

          // Stagger facial expression updates (every 2nd frame per zombie for crisp 60 FPS with 18 zombies!)
          if ((frameCount + i) % 2 === 0) {
            z.rig.updateExpression({
              elapsed,
              angry: bashingDoor || dist < 5 ? 0.85 : 0.45,
              jawOpen: bashingDoor || dist < 2.6 ? 0.6 : 0.15,
            });
          }

          z.rig.root.position.copy(z.pos);
          z.rig.root.lookAt(goal.x, z.pos.y, goal.z);

          // Attack player if close
          if (z.attackCd > 0) z.attackCd -= dt;
          if (z.pos.distanceTo(pos) < 1.5 && z.attackCd <= 0) {
            z.attackCd = z.variant === 'baby' ? 0.9 : 1.2;
            curHp = Math.max(0, curHp - (z.variant === 'baby' ? 2 : 3));
            setHp(curHp);
            setHurtFlash(true);
            setTimeout(() => setHurtFlash(false), 160);
            soundEngine.playHit();
            if (curHp <= 0) {
              soundEngine.playLose();
              setStatus('defeated');
              statusRef.current = 'defeated';
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        }

        // Wave progression!
        if (aliveNow === 0) {
          if (curWave >= 3 && !endlessMode) {
            // Survived 3 huge waves -> DAWN VICTORY!
            sunriseBlend = 1;
            setIsSunrise(true);
            soundEngine.playWin();
            setStatus('victory');
            statusRef.current = 'victory';
            unlockAchievement('siege-survivor', 'Dawn Survivor', 'Survived 3 massive Zombie Horde Siege waves!');
            if (document.pointerLockElement) document.exitPointerLock();
          } else {
            waveBreakTimer += dt;
            if (waveBreakTimer >= 3.2) {
              waveBreakTimer = 0;
              curWave++;
              setWave(curWave);
              spawnWaveHorde(curWave);
            }
          }
        }

        // Throttled HUD & Radar sync (~8Hz for locked 60 FPS!)
        hudAccum += dt;
        if (hudAccum >= 0.12) {
          hudAccum = 0;
          setSurviveSec(Math.floor(elapsedTotal));
          setStamina(Math.round(curStamina));
          setZombiesAlive(aliveNow);
          setIsInsideBuilding(playerInCottage);
          setIsCrouching(crouching);
          setIsHidden(hiddenNow);
          setBombCd(Math.ceil(curBombCd));
          setBellCd(Math.ceil(curBellCd));
          setRadarState({
            px: pos.x,
            pz: pos.z,
            yaw: smoothYaw,
            zombies: horde
              .filter((z) => z.alive)
              .map((z) => ({ x: z.pos.x, z: z.pos.z, variant: z.variant })),
            crate: activeCrate ? { x: activeCrate.x, z: activeCrate.z } : null,
            decoy: decoyPos ? { x: decoyPos.x, z: decoyPos.z } : null,
          });
        }
      }

      // Sunrise color transition on Victory
      const sky = midnightSky.clone().lerp(sunriseSky, sunriseBlend);
      scene.background = sky;
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(sky);

      if (doorShakeTimer > 0) {
        doorShakeTimer = Math.max(0, doorShakeTimer - dt);
        if (!woodDoor.broken) woodDoor.mesh.position.x = 15.5 + Math.sin(elapsed * 65) * 0.08;
      } else if (!woodDoor.broken) {
        woodDoor.mesh.position.x = 15.5;
      }

      const bobY = Math.sin(walkBob) * 0.045;
      const bobX = Math.cos(walkBob * 0.5) * 0.022;
      camera.position.set(pos.x, pos.y + 1.65 - smoothCrouchOffset + bobY - landDip, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = smoothYaw;
      camera.rotation.x = smoothPitch;
      camera.rotation.z = smoothRoll;

      swingAnim = Math.max(0, swingAnim - dt * 5.6);
      equipAnim = Math.max(0, equipAnim - dt * 6.5);
      const swCurve = Math.sin(swingAnim * Math.PI);
      handGroup.position.set(
        0.45 + bobX - swCurve * 0.22,
        -0.34 + bobY * 0.5 - equipAnim * 0.24 - swCurve * 0.06,
        -0.62 - swCurve * 0.16
      );
      handGroup.rotation.set(-0.22 - swCurve * 1.05, 0.25 + swCurve * 0.55, 0.14 + swCurve * 0.45);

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
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      renderer.dispose();
    };
  }, [runKey, lang, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        {/* Top Horde Siege Banner */}
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#4f131b] border border-[#ff6b6b] font-pixel-ui text-[11px] text-[#ffc2c2]">
              HORDE SIEGE · WAVE {wave}
            </span>
            <span className="text-sm sm:text-base text-[#e6edf8] leading-tight">{bannerMsg}</span>
          </div>
          <button onClick={restartSiege} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        {/* 3D Siege Viewport */}
        <div className="relative w-full h-[68vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {hurtFlash && (
            <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 95px rgba(255, 30, 30, 0.8)' }} />
          )}

          {critBanner && (
            <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 font-pixel-title text-base text-[#ffe45c] pixel-shadow animate-bounce">
              ⭐ CRITICAL CLEAVE! ⭐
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

          {/* TOP-LEFT HUD: Hearts, Stamina, Stealth & Building Door Status */}
          <div className="pointer-events-none absolute top-3 left-3 space-y-2">
            <div className="bg-[#090b14]/84 border border-[#e8a848]/35 px-3 py-2 space-y-1.5 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`inline-block w-3.5 h-3.5 border border-black ${
                      hp >= (idx + 1) * 2 ? 'bg-[#e63946]' : hp === idx * 2 + 1 ? 'bg-[#9c252e]' : 'bg-[#25292e]'
                    }`}
                  />
                ))}
                <span className="ml-1.5 font-pixel-ui text-xs text-[#ffb3ba]">{hp}/20</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-28 h-1.5 bg-[#161a29] border border-black overflow-hidden">
                  <div className="h-full bg-[#ffd866]" style={{ width: `${stamina}%` }} />
                </div>
                <span className="font-pixel-ui text-[9px] text-[#ffd866]">SHIFT SPRINT</span>
              </div>

              {/* Stealth & Shelter Indicator */}
              <div className="flex flex-wrap items-center gap-2 font-pixel-ui text-[10px]">
                {isHidden ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#123322] border border-[#4ade80] text-[#86efac]">
                    <EyeOff className="w-3 h-3" /> HIDDEN IN BUILDING
                  </span>
                ) : isInsideBuilding ? (
                  <span className="inline-flex items-center gap-1 text-[#ffd866]">
                    <Shield className="w-3 h-3" /> INSIDE ({isCrouching ? 'DOOR OPEN!' : 'HOLD C TO HIDE'})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#ff7b7b]">
                    <Eye className="w-3 h-3" /> OUTSIDE — EXPOSED!
                  </span>
                )}
              </div>

              {/* Door Barricade Integrity */}
              <div className="flex items-center gap-2 pt-0.5">
                <span className="font-pixel-ui text-[9px] text-[#d9a66c]">WOOD DOOR:</span>
                <div className="w-24 h-2 bg-[#161a29] border border-black overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      doorIntegrity > 50 ? 'bg-[#52c445]' : doorIntegrity > 20 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                    }`}
                    style={{ width: `${doorIntegrity}%` }}
                  />
                </div>
                <span className="font-pixel-ui text-[9px] text-white">{doorIntegrity}%</span>
              </div>
              <div className="font-pixel-ui text-[9px] text-[#9eb4d6]">
                IRON SIDE DOOR: {ironDoorClosed ? '🔒 LOCKED (E)' : '🚪 OPEN (E)'}
              </div>
            </div>
          </div>

          {/* TOP-RIGHT HUD: Horde Counter + Live Swarm Radar */}
          <div className="pointer-events-none absolute top-3 right-3 flex items-start gap-2">
            <div className="bg-[#090b14]/84 border border-[#ff6b6b]/45 px-3 py-2 text-right font-pixel-ui text-xs space-y-1 backdrop-blur-sm">
              <div className="text-[#ff7b7b] flex items-center justify-end gap-1">
                <Skull className="w-3.5 h-3.5" /> HORDE: {zombiesAlive}
              </div>
              <div className="text-[#9dff4d]">KILLS: {kills}</div>
              <div className="text-[#ffd866]">TIME: {surviveSec}s</div>
            </div>

            {/* Live Horde Swarm Radar */}
            <div className="hidden sm:block bg-[#090b14]/86 border-2 border-[#ff6b6b]/55 p-1 backdrop-blur-sm">
              <svg width="92" height="92" viewBox="0 0 32 32" className="block">
                <rect width="32" height="32" fill="#0d111a" />
                {/* Safe Cottage Building */}
                <rect x="12" y="4" width="7" height="6" fill="#2c3e2e" stroke="#86efac" strokeWidth="0.6" />
                {/* Water Well */}
                <rect x="21" y="17" width="3" height="3" fill="#2570c4" />
                {/* Supply Crate */}
                {radarState.crate && (
                  <rect x={radarState.crate.x - 0.9} y={radarState.crate.z - 0.9} width="1.8" height="1.8" fill="#ffd866" />
                )}
                {/* Decoy Bell */}
                {radarState.decoy && (
                  <circle cx={radarState.decoy.x} cy={radarState.decoy.z} r="1.4" fill="#60a5fa" />
                )}
                {/* Hoarding Zombies (red/orange/cyan dots!) */}
                {radarState.zombies.map((z, idx) => (
                  <circle
                    key={idx}
                    cx={z.x}
                    cy={z.z}
                    r={z.variant === 'baby' ? 0.75 : 1.0}
                    fill={z.variant === 'baby' ? '#ff9f43' : z.variant === 'helmet' ? '#93c5fd' : '#ff4757'}
                  />
                ))}
                {/* Player */}
                <g transform={`translate(${radarState.px}, ${radarState.pz}) rotate(${(-radarState.yaw * 180) / Math.PI})`}>
                  <polygon points="0,-2.4 -1.3,1.2 1.3,1.2" fill="#ffffff" />
                </g>
              </svg>
              <div className="text-center font-pixel-ui text-[8px] text-[#ff9494] leading-none mt-0.5">
                HORDE RADAR
              </div>
            </div>
          </div>

          {/* 5-Slot Siege Defense Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-[#e8a848]/40 backdrop-blur-sm">
            {SIEGE_HOTBAR.map((item) => {
              const Icon = item.icon;
              const active = selectedSlot === item.slot;
              const badge =
                item.slot === 3 && bombCd > 0
                  ? `${bombCd}s`
                  : item.slot === 4 && bellCd > 0
                    ? `${bellCd}s`
                    : item.slot === 5
                      ? `x${apples}`
                      : null;

              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`px-2.5 py-1.5 flex flex-col items-center min-w-[68px] sm:min-w-[84px] cursor-pointer transition ${
                    active ? 'mc-slot-active' : 'mc-slot hover:brightness-110'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-pixel-ui text-[10px] text-[#9eb59a]">{item.slot}</span>
                    <Icon className="w-4 h-4" style={{ color: item.color }} />
                    {badge && <span className="font-pixel-ui text-[9px] text-[#ffd866]">{badge}</span>}
                  </div>
                  <span className="font-pixel-ui text-[9px] text-white mt-0.5 truncate max-w-[78px]">
                    {lang === 'id' ? item.nameId : item.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* READY / VICTORY / DEFEAT OVERLAYS */}
          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6b6b] pixel-shadow-sm">
                      ZOMBIE VS PLAYER · HORDE SIEGE
                    </div>
                    <p className="text-sm sm:text-base text-[#d2e0ed] leading-relaxed">
                      A massive horde of <b>Normal, Baby, and Iron-Helmet Zombies</b> is swarming the
                      village! <b>Hide inside the building</b> (hold <b>C</b> to stay silent),
                      barricade the wooden door as they hammer on it, or slip out the Iron Side Door
                      for Golden Supply Crates!
                    </p>
                    <div className="bg-[#0b0d18] border border-[#2c3452] p-3 text-left text-xs sm:text-sm text-[#a6b6d4] space-y-1">
                      <div>• <b>C</b> Crouch &amp; Hide in Cottage · <b>E</b> Repair Wood Door / Toggle Iron Door</div>
                      <div>• <b>1</b> Sword Cleave (Jump+Hit = CRIT) · <b>2</b> Barricade Planks</div>
                      <div>• <b>3</b> Heal Bomb (AoE Undead Blast) · <b>4</b> Decoy Bell · <b>5</b> Golden Apple</div>
                    </div>
                    <button onClick={startSiege} className="mc-btn mc-btn-danger w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> SURVIVE THE HORDE
                    </button>
                  </>
                )}

                {status === 'victory' && (
                  <>
                    <div className="inline-flex items-center gap-2 text-[#ffd866] font-pixel-ui text-xs">
                      <Sunrise className="w-4 h-4" /> {isSunrise ? 'DAWN HAS BROKEN!' : 'VICTORY!'}
                    </div>
                    <div className="font-pixel-title text-lg text-[#9dff4d]">YOU SURVIVED THE SIEGE!</div>
                    <p className="text-base text-[#d6ebd1]">
                      Cleared 3 massive waves with <span className="text-[#ffd866] font-bold">{kills} Kills</span> in{' '}
                      <span className="text-[#9dff4d] font-bold">{surviveSec}s</span>!
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                      <button
                        onClick={() => apiRef.current.triggerEndless()}
                        className="mc-btn mc-btn-danger px-4 py-2.5 text-xs"
                      >
                        Continue Endless Wave {wave + 1}!
                      </button>
                      <button onClick={restartSiege} className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Replay
                      </button>
                    </div>
                  </>
                )}

                {status === 'defeated' && (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">OVERRUN BY THE HORDE!</div>
                    <p className="text-base text-[#e8d5cf]">
                      You fell on <b>Wave {wave}</b> with <b>{kills} Kills</b> ({surviveSec}s). Tip:
                      hold <b>C</b> inside with the doors closed to stay hidden, or toss the{' '}
                      <b>Decoy Bell (4)</b> to lure the horde away!
                    </p>
                    <div className="flex flex-col gap-2.5">
                      <button onClick={restartSiege} className="mc-btn mc-btn-amber py-3 text-xs sm:text-sm">
                        <RotateCcw className="w-4 h-4" /> Try Siege Again
                      </button>
                      <Link to="/mob/zombie/pov" className="mc-btn mc-btn-green py-2.5 text-xs">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: JOIN THE ZOMBIES (POV)!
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
