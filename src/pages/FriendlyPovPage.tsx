import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Play, RotateCcw, BookOpen, Swords, Sparkles } from 'lucide-react';
import { Layout } from '../components/Layout';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createZombieRig } from '../game/models/zombieRig';
import { createSkeletonRig } from '../game/models/skeletonRig';
import { createCreeperRig } from '../game/models/creeperRig';
import { createVillagerRig } from '../game/models/villagerRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import type { FriendlyMobId } from '../data/mobs/catalog';

type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

interface PovConfig {
  title: string;
  badge: string;
  accent: string;
  skyHex: string;
  eyeHeight: number;
  speed: number;
  jumpVel: number;
  goalCount: number;
  actionLabel: string;
  intro: string;
  winTitle: string;
  winDesc: string;
  factIds: string[];
  achId: string;
  achTitle: string;
}

const POV_CONFIGS: Record<FriendlyMobId, PovConfig> = {
  villager: {
    title: 'BECOME THE VILLAGER',
    badge: 'VILLAGER POV · RING BELL & SHELTER',
    accent: '#34d399',
    skyHex: '#182436',
    eyeHeight: 1.62,
    speed: 6.2,
    jumpVel: 7.9,
    goalCount: 2,
    actionLabel: 'RING BELL [CLICK / E]',
    intro:
      'Zombies are entering the village! Sprint to the glowing golden Village Bell, press Click/E to ring it, then dash inside the wooden Cottage to safety!',
    winTitle: 'SAFE INSIDE THE COTTAGE!',
    winDesc: 'You alerted the whole town with the Village Bell and reached shelter safely!',
    factIds: ['villager-bell'],
    achId: 'villager-bell-runner',
    achTitle: 'Town Bell Ringer',
  },
  'iron-golem': {
    title: 'BECOME THE IRON GOLEM',
    badge: 'IRON GOLEM POV · 2.4M SKY SLAM',
    accent: '#e2e8f0',
    skyHex: '#1a2636',
    eyeHeight: 2.38,
    speed: 4.9,
    jumpVel: 7.2,
    goalCount: 4,
    actionLabel: 'SKY UPPERCUT [CLICK / E]',
    intro:
      'Tower 2.4 blocks above the village! 4 Zombies are raiding the plaza — get close and press Click/E to launch them sky-high with devastating Iron Golem uppercuts!',
    winTitle: 'VILLAGE PROTECTED!',
    winDesc: 'All 4 invading Zombies were launched into orbit by your iron fists!',
    factIds: ['golem-launch'],
    achId: 'golem-defender',
    achTitle: 'Iron Sky-Launcher',
  },
  pig: {
    title: 'BECOME THE PIG',
    badge: 'PIG POV · 0.78M CARROT FORAGE',
    accent: '#f9a8d4',
    skyHex: '#4f8ec9',
    eyeHeight: 0.78,
    speed: 5.8,
    jumpVel: 7.6,
    goalCount: 5,
    actionLabel: 'SNIFF & CHOMP [CLICK / E]',
    intro:
      'See the world from 0.78 blocks tall! Trot across the sunny village and gobble up all 5 glowing Carrots (walk into them or press Click/E)!',
    winTitle: 'ALL 5 CARROTS DEVOURED!',
    winDesc: 'Happy oinks! You sniffed out every carrot in the village — and unlocked Pig history!',
    factIds: ['pig-carrot-stick', 'pig-creeper-origin'],
    achId: 'pig-forager',
    achTitle: 'Truffle Champion',
  },
  cow: {
    title: 'BECOME THE COW',
    badge: 'COW POV · 1.3M PASTURE GRAZE',
    accent: '#d6b48c',
    skyHex: '#5b9ad6',
    eyeHeight: 1.3,
    speed: 5.0,
    jumpVel: 7.4,
    goalCount: 5,
    actionLabel: 'MOO & GRAZE [CLICK / E]',
    intro:
      'Graze all 5 glowing Golden Wheat tufts scattered across the sunny meadow — watch out for a sneaky daylight-helmet Zombie patrolling the road!',
    winTitle: 'MEADOW GRAZED!',
    winDesc: 'Mooo! All 5 wheat tufts grazed cleanly without getting bumped!',
    factIds: ['cow-wheat-follow', 'cow-bookshelves'],
    achId: 'cow-grazer',
    achTitle: 'Golden Pasture Cow',
  },
  cat: {
    title: 'BECOME THE CAT',
    badge: 'CAT POV · 0.56M CREEPER REPELLENT',
    accent: '#fb923c',
    skyHex: '#182b3b',
    eyeHeight: 0.56,
    speed: 7.2,
    jumpVel: 10.2,
    goalCount: 4,
    actionLabel: 'MEOW SCARE [CLICK / E]',
    intro:
      'Super agile, high jumping, and 0 fall damage! Sprint near all 4 lurking Creepers and press Click/E to MEOW and send them sprinting away in terror!',
    winTitle: 'ALL 4 CREEPERS SCARED OFF!',
    winDesc: 'Purr-fect patrol! Every Creeper fled the village at the sound of your meow!',
    factIds: ['cat-scares-creepers', 'cat-no-fall'],
    achId: 'cat-guardian',
    achTitle: 'Creeper Repellent',
  },
  wolf: {
    title: 'BECOME THE WOLF',
    badge: 'WOLF POV · 0.68M SKELETON HUNT',
    accent: '#cbd5e1',
    skyHex: '#142030',
    eyeHeight: 0.68,
    speed: 6.9,
    jumpVel: 8.6,
    goalCount: 3,
    actionLabel: 'POUNCE BITE [CLICK / E]',
    intro:
      'Skeletons panic the moment they see a Wolf! Sprint after all 3 fleeing Skeletons in the village and press Click/E up close to chase them out!',
    winTitle: 'PACK HUNT COMPLETE!',
    winDesc: 'Woof! All 3 Skeletons were hunted down across the moonlit village!',
    factIds: ['wolf-hunts-skeletons'],
    achId: 'wolf-hunter',
    achTitle: 'Alpha Bone Hunter',
  },
};

export function FriendlyPovPage({ mobId }: { mobId: FriendlyMobId }) {
  const cfg = POV_CONFIGS[mobId];
  const mountRef = useRef<HTMLDivElement>(null);
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [progress, setProgress] = useState(0);
  const [hp, setHp] = useState(mobId === 'iron-golem' ? 100 : 20);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [banner, setBanner] = useState(cfg.intro);
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<GameStatus>('ready');
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef<{ lockPointer: () => void; triggerAction: () => void }>({
    lockPointer: () => {},
    triggerAction: () => {},
  });

  useEffect(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setProgress(0);
    setHp(mobId === 'iron-golem' ? 100 : 20);
    setElapsedSec(0);
    setBanner(POV_CONFIGS[mobId].intro);
    setRunKey((k) => k + 1);
  }, [mobId]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const startGame = useCallback(() => {
    if (mobId === 'villager') soundEngine.playVillagerHmm();
    else if (mobId === 'iron-golem') soundEngine.playGolemSlam();
    else if (mobId === 'pig') soundEngine.playPigOink();
    else if (mobId === 'cow') soundEngine.playCowMoo();
    else if (mobId === 'cat') soundEngine.playCatMeow();
    else soundEngine.playWolfBark();

    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, [mobId]);

  const restartGame = useCallback(() => {
    setProgress(0);
    setHp(mobId === 'iron-golem' ? 100 : 20);
    setElapsedSec(0);
    setBanner(POV_CONFIGS[mobId].intro);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
  }, [mobId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 920;
    const h = container.clientHeight || 560;
    const activeCfg = POV_CONFIGS[mobId];

    const scene = new THREE.Scene();
    const sky = new THREE.Color(activeCfg.skyHex);
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), mobId === 'pig' || mobId === 'cow' ? 0.016 : 0.028);

    const camera = new THREE.PerspectiveCamera(74, w / h, 0.08, 85);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const sunny = mobId === 'pig' || mobId === 'cow';
    scene.add(new THREE.HemisphereLight(sunny ? 0xdff2ff : 0x9ec7e8, 0x203022, sunny ? 1.15 : 0.92));
    const dir = new THREE.DirectionalLight(0xfff1cc, sunny ? 1.25 : 0.98);
    dir.position.set(14, 28, 12);
    scene.add(dir);

    const arenaBiome: ArenaBiome =
      mobId === 'cat' ? 'swamp' : mobId === 'wolf' ? 'snowy' : 'village';
    const arena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, sunny ? 1.0 : 0.86));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Build mode-specific targets & NPCs
    interface TargetActor {
      root: THREE.Object3D;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      done: boolean;
      hp: number;
      rigType: 'zombie' | 'creeper' | 'skeleton' | 'collectible' | 'bell';
      update?: (t: number, dt: number) => void;
    }

    const targets: TargetActor[] = [];
    const hazards: { rig: ReturnType<typeof createZombieRig>; pos: THREE.Vector3; hitCd: number }[] = [];
    let bellMesh: THREE.Group | null = null;
    let bellRung = false;
    let cottageBeacon: THREE.Mesh | null = null;

    if (mobId === 'villager') {
      // Glowing golden Village Bell in the plaza!
      bellMesh = new THREE.Group();
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.2, 0.18),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2b })
      );
      post.position.y = 1.1;
      const bellBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.58, 0.55),
        new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.45 })
      );
      bellBody.position.set(0, 1.85, 0.25);
      bellMesh.add(post, bellBody);
      bellMesh.position.set(15.5, 2.0, 19.5);
      scene.add(bellMesh);

      // Shelter beacon inside cottage
      cottageBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 2.8, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      cottageBeacon.position.set(15.5, 3.4, 10.2);
      cottageBeacon.visible = false;
      scene.add(cottageBeacon);

      // 2 roaming Zombies
      [new THREE.Vector3(9.5, 2.0, 22.0), new THREE.Vector3(21.5, 2.0, 22.0)].forEach((sp) => {
        const z = createZombieRig(1.0, 'normal');
        z.root.position.copy(sp);
        scene.add(z.root);
        hazards.push({ rig: z, pos: sp.clone(), hitCd: 0 });
      });
    } else if (mobId === 'iron-golem') {
      // Protected Villager cheering in square
      const v = createVillagerRig(1.0);
      v.root.position.set(15.5, 2.0, 13.5);
      scene.add(v.root);

      [
        new THREE.Vector3(9.5, 2.0, 23.0),
        new THREE.Vector3(14.0, 2.0, 25.0),
        new THREE.Vector3(18.0, 2.0, 25.0),
        new THREE.Vector3(22.5, 2.0, 23.0),
      ].forEach((sp) => {
        const z = createZombieRig(1.0, 'normal');
        z.root.position.copy(sp);
        scene.add(z.root);
        targets.push({
          root: z.root,
          pos: sp.clone(),
          vel: new THREE.Vector3(),
          done: false,
          hp: 1,
          rigType: 'zombie',
          update: (t) => {
            z.leftLeg.rotation.x = Math.sin(t * 7) * 0.6;
            z.rightLeg.rotation.x = -Math.sin(t * 7) * 0.6;
            z.leftArm.rotation.x = -Math.PI * 0.45;
            z.rightArm.rotation.x = -Math.PI * 0.45;
          },
        });
      });
    } else if (mobId === 'pig' || mobId === 'cow') {
      // 5 glowing Carrots (Pig) or Wheat Bundles (Cow)
      const spots = [
        new THREE.Vector3(10.0, 2.0, 18.0),
        new THREE.Vector3(21.5, 2.0, 18.5),
        new THREE.Vector3(15.5, 2.0, 22.5),
        new THREE.Vector3(9.0, 2.0, 25.0),
        new THREE.Vector3(22.0, 2.0, 25.0),
      ];
      spots.forEach((sp) => {
        const g = new THREE.Group();
        const mainColor = mobId === 'pig' ? 0xf97316 : 0xfacc15;
        const topColor = mobId === 'pig' ? 0x22c55e : 0xa3e635;
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.52, 0.38),
          new THREE.MeshLambertMaterial({ color: mainColor, emissive: mainColor, emissiveIntensity: 0.35 })
        );
        body.position.y = 0.45;
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.24, 0.28),
          new THREE.MeshLambertMaterial({ color: topColor })
        );
        top.position.y = 0.8;
        g.add(body, top);
        g.position.copy(sp);
        scene.add(g);
        targets.push({
          root: g,
          pos: sp.clone(),
          vel: new THREE.Vector3(),
          done: false,
          hp: 1,
          rigType: 'collectible',
          update: (t) => {
            g.rotation.y = t * 2.2;
            g.position.y = sp.y + Math.sin(t * 3.5 + sp.x) * 0.14;
          },
        });
      });

      if (mobId === 'cow') {
        const z = createZombieRig(1.0, 'helmet');
        const sp = new THREE.Vector3(15.5, 2.0, 16.0);
        z.root.position.copy(sp);
        scene.add(z.root);
        hazards.push({ rig: z, pos: sp, hitCd: 0 });
      }
    } else if (mobId === 'cat') {
      [
        new THREE.Vector3(9.5, 2.0, 18.5),
        new THREE.Vector3(21.5, 2.0, 18.5),
        new THREE.Vector3(11.5, 2.0, 24.5),
        new THREE.Vector3(20.0, 2.0, 24.5),
      ].forEach((sp) => {
        const c = createCreeperRig(1.0);
        c.root.position.copy(sp);
        scene.add(c.root);
        targets.push({
          root: c.root,
          pos: sp.clone(),
          vel: new THREE.Vector3(),
          done: false,
          hp: 1,
          rigType: 'creeper',
          update: (t) => c.updatePose({ elapsed: t, walking: 1, fuse: 0 }),
        });
      });
    } else if (mobId === 'wolf') {
      [
        new THREE.Vector3(10.0, 2.0, 19.0),
        new THREE.Vector3(15.5, 2.0, 23.0),
        new THREE.Vector3(21.5, 2.0, 19.0),
      ].forEach((sp) => {
        const sk = createSkeletonRig(1.0, 'normal');
        sk.root.position.copy(sp);
        scene.add(sk.root);
        targets.push({
          root: sk.root,
          pos: sp.clone(),
          vel: new THREE.Vector3(),
          done: false,
          hp: 1,
          rigType: 'skeleton',
          update: (t) => sk.updatePose({ elapsed: t, walking: 1, aiming: 0.2 }),
        });
      });
    }

    const pos =
      mobId === 'villager'
        ? new THREE.Vector3(15.5, 2.0, 26.5)
        : new THREE.Vector3(15.5, 2.0, 15.2);
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = mobId === 'villager' ? 0 : Math.PI;
    let targetPitch = -0.05;
    let smoothYaw = targetYaw;
    let smoothPitch = -0.05;
    let curHp = mobId === 'iron-golem' ? 100 : 20;
    let score = 0;
    let elapsedTotal = 0;
    let actionCd = 0;

    const completeWin = () => {
      soundEngine.playWin();
      activeCfg.factIds.forEach((fid) => unlockFact(fid));
      unlockAchievement(activeCfg.achId, activeCfg.achTitle, activeCfg.winDesc);
      setStatus('won');
      statusRef.current = 'won';
      if (document.pointerLockElement) document.exitPointerLock();
    };

    const triggerAction = () => {
      if (statusRef.current !== 'playing' || actionCd > 0) return;
      actionCd = 0.32;

      if (mobId === 'villager') {
        if (!bellRung && bellMesh && pos.distanceTo(bellMesh.position) < 4.5) {
          bellRung = true;
          score = 1;
          setProgress(1);
          soundEngine.playBellRing();
          particles.burst(bellMesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfacc15, 22, 5.0);
          unlockFact('villager-bell');
          if (cottageBeacon) cottageBeacon.visible = true;
          setBanner('🔔 BELL RUNG! Now sprint inside the wooden Cottage (green beacon) to shelter!');
        } else {
          soundEngine.playVillagerHmm();
          setBanner(bellRung ? 'Sprint inside the Cottage door to win!' : 'Get within 4 blocks of the Golden Bell to ring it!');
        }
      } else if (mobId === 'iron-golem') {
        soundEngine.playGolemSlam();
        let hitAny = false;
        for (const t of targets) {
          if (t.done) continue;
          if (pos.distanceTo(t.pos) < 4.4) {
            hitAny = true;
            t.done = true;
            t.vel.set((Math.random() - 0.5) * 4, 17.5, 4.5);
            particles.burst(t.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffffff, 18, 6.0);
            score += 1;
            setProgress(score);
            setBanner(`💥 SKY UPPERCUT! Zombie launched sky-high! (${score}/${activeCfg.goalCount})`);
            if (score >= activeCfg.goalCount) setTimeout(completeWin, 550);
          }
        }
        if (!hitAny) setBanner('Get closer to a Zombie (within 4 blocks) and SLAM them skyward!');
      } else if (mobId === 'pig' || mobId === 'cow') {
        mobId === 'pig' ? soundEngine.playPigOink() : soundEngine.playCowMoo();
        for (const t of targets) {
          if (!t.done && pos.distanceTo(t.pos) < 3.4) {
            t.done = true;
            t.root.visible = false;
            particles.burst(t.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xfacc15, 14, 4.2);
            score += 1;
            setProgress(score);
            setBanner(
              mobId === 'pig'
                ? `🥕 Oink! Carrot eaten! (${score}/${activeCfg.goalCount})`
                : `🌾 Moo! Wheat grazed! (${score}/${activeCfg.goalCount})`
            );
            if (score >= activeCfg.goalCount) completeWin();
          }
        }
      } else if (mobId === 'cat') {
        soundEngine.playCatMeow();
        let scaredAny = false;
        for (const t of targets) {
          if (!t.done && pos.distanceTo(t.pos) < 5.2) {
            scaredAny = true;
            t.done = true;
            const away = t.pos.clone().sub(pos).setY(0).normalize();
            t.vel.set(away.x * 13, 3.5, away.z * 13);
            particles.burst(t.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x4ade80, 14, 5.0);
            score += 1;
            setProgress(score);
            setBanner(`🐱 MEOW! Creeper panicked and bolted! (${score}/${activeCfg.goalCount})`);
            if (score >= activeCfg.goalCount) setTimeout(completeWin, 500);
          }
        }
        if (!scaredAny) setBanner('Sprint closer to a Creeper (within 5 blocks) and MEOW!');
      } else if (mobId === 'wolf') {
        soundEngine.playWolfBark();
        let bitAny = false;
        for (const t of targets) {
          if (!t.done && pos.distanceTo(t.pos) < 4.2) {
            bitAny = true;
            t.done = true;
            t.root.visible = false;
            soundEngine.playBoneRattle();
            particles.burst(t.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xe2e8f0, 18, 5.5);
            score += 1;
            setProgress(score);
            setBanner(`🐺 POUNCE! Skeleton chased off! (${score}/${activeCfg.goalCount})`);
            if (score >= activeCfg.goalCount) completeWin();
          }
        }
        if (!bitAny) setBanner('Chase a fleeing Skeleton within 4 blocks and POUNCE!');
      }
    };

    apiRef.current = {
      triggerAction,
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // fallback
        }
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
        if (e.button === 0) triggerAction();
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
        targetYaw -= e.movementX * 0.0025;
        targetPitch = THREE.MathUtils.clamp(targetPitch - e.movementY * 0.0022, -1.15, 1.15);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE') triggerAction();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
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

      atmosphere.update(dt, elapsed, sunny ? 0.25 : 0.72);
      particles.update(dt);
      if (actionCd > 0) actionCd -= dt;

      if (statusRef.current === 'playing') {
        elapsedTotal += dt;
        setElapsedSec(Math.floor(elapsedTotal));
        smoothYaw += (targetYaw - smoothYaw) * Math.min(1, dt * 24);
        smoothPitch += (targetPitch - smoothPitch) * Math.min(1, dt * 24);

        const forward = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
        const right = new THREE.Vector3(Math.cos(smoothYaw), 0, -Math.sin(smoothYaw));
        const wish = new THREE.Vector3();
        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) wish.add(forward);
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) wish.sub(forward);
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) wish.add(right);
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) wish.sub(right);

        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(activeCfg.speed);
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
          activeCfg.jumpVel
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Villager cottage shelter check!
        if (mobId === 'villager' && bellRung && pos.x > 11.2 && pos.x < 19.8 && pos.z > 7.2 && pos.z < 12.6) {
          score = 2;
          setProgress(2);
          completeWin();
        }

        // Update targets
        for (const t of targets) {
          if (t.done) {
            if (t.rigType === 'zombie' || t.rigType === 'creeper') {
              t.pos.addScaledVector(t.vel, dt);
              t.vel.y -= 18 * dt;
              t.root.position.copy(t.pos);
              t.root.rotation.x += dt * 5;
              if (t.pos.y < -4 || t.pos.distanceTo(pos) > 35) t.root.visible = false;
            }
            continue;
          }

          if (t.rigType === 'collectible') {
            t.update?.(elapsed, dt);
            if (pos.distanceTo(t.pos) < 1.55) {
              t.done = true;
              t.root.visible = false;
              mobId === 'pig' ? soundEngine.playPigOink() : soundEngine.playCowMoo();
              particles.burst(t.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xfacc15, 14, 4.2);
              score += 1;
              setProgress(score);
              if (score >= activeCfg.goalCount) completeWin();
            }
          } else if (t.rigType === 'zombie') {
            const toCenter = new THREE.Vector3(15.5, 2.0, 13.5).sub(t.pos).setY(0).normalize();
            const mx = t.pos.x + toCenter.x * 1.9 * dt;
            const mz = t.pos.z + toCenter.z * 1.9 * dt;
            if (!arena.isWalkableCollision(mx, t.pos.y, t.pos.z)) t.pos.x = mx;
            if (!arena.isWalkableCollision(t.pos.x, t.pos.y, mz)) t.pos.z = mz;
            t.root.position.copy(t.pos);
            t.root.lookAt(15.5, 2.0, 13.5);
            t.update?.(elapsed, dt);
          } else if (t.rigType === 'creeper' || t.rigType === 'skeleton') {
            const dist = t.pos.distanceTo(pos);
            if (dist < 10.0) {
              // Flee from Cat / Wolf!
              const away = t.pos.clone().sub(pos).setY(0).normalize();
              const sp = t.rigType === 'skeleton' ? 3.8 : 2.9;
              const mx = t.pos.x + away.x * sp * dt;
              const mz = t.pos.z + away.z * sp * dt;
              if (!arena.isWalkableCollision(mx, t.pos.y, t.pos.z)) t.pos.x = mx;
              if (!arena.isWalkableCollision(t.pos.x, t.pos.y, mz)) t.pos.z = mz;
              t.root.lookAt(t.pos.x + away.x * 2, 2.0, t.pos.z + away.z * 2);
            }
            t.root.position.copy(t.pos);
            t.update?.(elapsed, dt);
          }
        }

        // Update chasing hazards (for Villager & Cow)
        for (const hz of hazards) {
          if (hz.hitCd > 0) hz.hitCd -= dt;
          const toP = pos.clone().sub(hz.pos).setY(0).normalize();
          const sp = mobId === 'villager' ? 2.85 : 2.3;
          const mx = hz.pos.x + toP.x * sp * dt;
          const mz = hz.pos.z + toP.z * sp * dt;
          if (!arena.isWalkableCollision(mx, hz.pos.y, hz.pos.z)) hz.pos.x = mx;
          if (!arena.isWalkableCollision(hz.pos.x, hz.pos.y, mz)) hz.pos.z = mz;
          hz.rig.root.position.copy(hz.pos);
          hz.rig.root.lookAt(pos.x, 2.0, pos.z);
          hz.rig.leftLeg.rotation.x = Math.sin(elapsed * 7) * 0.6;
          hz.rig.rightLeg.rotation.x = -Math.sin(elapsed * 7) * 0.6;
          hz.rig.leftArm.rotation.x = -Math.PI * 0.45;
          hz.rig.rightArm.rotation.x = -Math.PI * 0.45;

          if (hz.pos.distanceTo(pos) < 1.5 && hz.hitCd <= 0) {
            hz.hitCd = 1.0;
            curHp = Math.max(0, curHp - 5);
            setHp(curHp);
            soundEngine.playHit();
            if (curHp <= 0) {
              soundEngine.playLose();
              setStatus('lost');
              statusRef.current = 'lost';
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        }
      }

      camera.position.set(pos.x, pos.y + activeCfg.eyeHeight, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = smoothYaw;
      camera.rotation.x = smoothPitch;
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
  }, [mobId, runKey, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span
              className="px-2 py-0.5 bg-[#121922] border font-pixel-ui text-[11px]"
              style={{ borderColor: cfg.accent, color: cfg.accent }}
            >
              {cfg.badge}
            </span>
            <span className="text-sm sm:text-base text-[#e0f2dc]">{banner}</span>
          </div>
          <button onClick={restartGame} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between">
            <div className="bg-[#090b14]/84 border border-white/25 px-3 py-2 font-pixel-ui text-xs text-[#9dff4d]">
              GOAL: {progress} / {cfg.goalCount}
            </div>
            <div className="flex gap-2">
              <div className="bg-[#090b14]/84 border border-white/25 px-3 py-2 font-pixel-ui text-xs text-[#ffb3ba]">
                HP: {hp}
              </div>
              <div className="bg-[#090b14]/84 border border-white/25 px-3 py-2 font-pixel-ui text-xs text-[#ffd866]">
                TIME: {elapsedSec}s
              </div>
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
            <button
              onClick={() => apiRef.current.triggerAction()}
              className="mc-btn mc-btn-green px-5 py-2 text-xs"
            >
              <Sparkles className="w-4 h-4" /> {cfg.actionLabel}
            </button>
          </div>

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg" style={{ color: cfg.accent }}>
                      {cfg.title}
                    </div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">{cfg.intro}</p>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> START 3D POV
                    </button>
                  </>
                ) : status === 'won' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#9dff4d]">{cfg.winTitle}</div>
                    <p className="text-base text-[#d6ebd1]">
                      {cfg.winDesc} ({elapsedSec}s)
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Play Again
                      </button>
                      <Link to={`/mob/${mobId}/meet`} className="mc-btn mc-btn-amber px-4 py-2.5 text-xs">
                        <Swords className="w-4 h-4" /> Meet Mode
                      </Link>
                      <Link to={`/mob/${mobId}`} className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
                        <BookOpen className="w-4 h-4" /> Mob Book
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">CAUGHT BY ZOMBIES!</div>
                    <p className="text-base text-[#ffd6d6]">Give it another sprint — dodge around the plaza!</p>
                    <button onClick={restartGame} className="mc-btn mc-btn-green w-full py-3 text-xs">
                      <RotateCcw className="w-4 h-4" /> Try Again
                    </button>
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
