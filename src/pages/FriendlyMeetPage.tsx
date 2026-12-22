import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Gem,
  Bell,
  Shield,
  Skull,
  Sparkles,
  Wrench,
  Flower2,
  Swords,
  Zap,
  Heart,
  Fish,
  Bone,
  Wheat,
  Droplets,
  Play,
  RotateCcw,
  BookOpen,
  Eye,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import {
  createIronGolemRig,
  createPigRig,
  createCowRig,
  createCatRig,
  createWolfRig,
} from '../game/models/friendlyRigs';
import { createZombieRig } from '../game/models/zombieRig';
import { createCreeperRig } from '../game/models/creeperRig';
import { createSkeletonRig } from '../game/models/skeletonRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import type { FriendlyMobId } from '../data/mobs/catalog';

interface HotbarSlot {
  slot: number;
  name: string;
  icon: typeof Gem;
  color: string;
}

const MEET_META: Record<
  FriendlyMobId,
  { title: string; badge: string; accent: string; intro: string; slots: HotbarSlot[] }
> = {
  villager: {
    title: 'MEET THE VILLAGER',
    badge: 'MEET VILLAGER · VILLAGE PLAZA',
    accent: '#34d399',
    intro:
      'Trade Emeralds, ring the Village Bell to trigger shelter panic, summon an Iron Golem via village gossip, or spawn a Zombie to test their defense!',
    slots: [
      { slot: 1, name: 'Emerald', icon: Gem, color: '#34d399' },
      { slot: 2, name: 'Ring Bell', icon: Bell, color: '#facc15' },
      { slot: 3, name: 'Call Golem', icon: Shield, color: '#e2e8f0' },
      { slot: 4, name: 'Test Raid', icon: Skull, color: '#a3e635' },
      { slot: 5, name: 'Calm Town', icon: Sparkles, color: '#93c5fd' },
    ],
  },
  'iron-golem': {
    title: 'MEET THE IRON GOLEM',
    badge: 'MEET IRON GOLEM · 100 HP GUARDIAN',
    accent: '#e2e8f0',
    intro:
      'Repair cracks with Iron Ingots (+25 HP), watch it offer a red Poppy, or spawn an invading Zombie to witness its sky-launching uppercut!',
    slots: [
      { slot: 1, name: 'Iron Ingot', icon: Wrench, color: '#e2e8f0' },
      { slot: 2, name: 'Poppy', icon: Flower2, color: '#f87171' },
      { slot: 3, name: 'Spawn Zombie', icon: Skull, color: '#9dff4d' },
      { slot: 4, name: 'Crack Test', icon: Swords, color: '#fbbf24' },
      { slot: 5, name: 'Shield', icon: Shield, color: '#93c5fd' },
    ],
  },
  pig: {
    title: 'MEET THE PIG',
    badge: 'MEET PIG · MOUNT & MECHANICS',
    accent: '#f9a8d4',
    intro:
      'Lure Pigs with a Carrot on a Stick, equip a 3D Leather Saddle, give them a Carrot turbo boost, or test Lightning to learn the Zombified Piglin secret!',
    slots: [
      { slot: 1, name: 'Carrot Stick', icon: Sparkles, color: '#fb923c' },
      { slot: 2, name: 'Saddle', icon: Shield, color: '#b45309' },
      { slot: 3, name: 'Turbo Boost', icon: Zap, color: '#facc15' },
      { slot: 4, name: 'Lightning', icon: Zap, color: '#38e8ff' },
      { slot: 5, name: 'Feed Carrot', icon: Heart, color: '#f472b6' },
    ],
  },
  cow: {
    title: 'MEET THE COW',
    badge: 'MEET COW · MILK & LIVESTOCK',
    accent: '#d6b48c',
    intro:
      'Hold Wheat to make every Cow follow you, milk them infinitely with an Empty Bucket, drink Milk to clear effects, or feed them for heart bursts!',
    slots: [
      { slot: 1, name: 'Hold Wheat', icon: Wheat, color: '#facc15' },
      { slot: 2, name: 'Milk Bucket', icon: Droplets, color: '#f8fafc' },
      { slot: 3, name: 'Drink Milk', icon: Sparkles, color: '#93c5fd' },
      { slot: 4, name: 'Feed Hearts', icon: Heart, color: '#f472b6' },
      { slot: 5, name: 'Leather Fact', icon: BookOpen, color: '#d6b48c' },
    ],
  },
  cat: {
    title: 'MEET THE CAT',
    badge: 'MEET CAT · CREEPER BODYGUARD',
    accent: '#fb923c',
    intro:
      'Tame village Cats with Raw Cod (puts on their red collar!), toggle Sit/Stand, test their 0-fall-damage leap, or spawn a Creeper and watch it flee in terror!',
    slots: [
      { slot: 1, name: 'Raw Cod', icon: Fish, color: '#60a5fa' },
      { slot: 2, name: 'Sit / Stand', icon: Sparkles, color: '#fb923c' },
      { slot: 3, name: 'Spawn Creeper', icon: Skull, color: '#4ade80' },
      { slot: 4, name: 'Pet Cat', icon: Heart, color: '#f472b6' },
      { slot: 5, name: 'Drop Test', icon: Zap, color: '#facc15' },
    ],
  },
  wolf: {
    title: 'MEET THE WOLF',
    badge: 'MEET WOLF · TAME & PACK HUNTER',
    accent: '#cbd5e1',
    intro:
      'Tame Wolves with Bones (HP jumps 8 → 40!), heal them with Steak to watch their health-indicator tail rise, or spawn a Skeleton and watch them hunt!',
    slots: [
      { slot: 1, name: 'Tame Bone', icon: Bone, color: '#f1f5f9' },
      { slot: 2, name: 'Feed Steak', icon: Heart, color: '#f87171' },
      { slot: 3, name: 'Sit / Stay', icon: Sparkles, color: '#93c5fd' },
      { slot: 4, name: 'Spawn Skelly', icon: Skull, color: '#e2e8f0' },
      { slot: 5, name: 'Wild Aggro', icon: Swords, color: '#ef4444' },
    ],
  },
};

export function FriendlyMeetPage({ mobId }: { mobId: FriendlyMobId }) {
  const meta = MEET_META[mobId];
  const mountRef = useRef<HTMLDivElement>(null);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const [status, setStatus] = useState<'ready' | 'playing'>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [statPill, setStatPill] = useState('');
  const [log, setLog] = useState(meta.intro);
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<'ready' | 'playing'>('ready');
  const slotRef = useRef(1);
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef<{ useItem: () => void; lockPointer: () => void }>({
    useItem: () => {},
    lockPointer: () => {},
  });

  useEffect(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setSelectedSlot(1);
    slotRef.current = 1;
    setStatPill('');
    setLog(MEET_META[mobId].intro);
    setRunKey((k) => k + 1);
  }, [mobId]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);

  const startMeet = useCallback(() => {
    soundEngine.playClick();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartMeet = useCallback(() => {
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 920;
    const h = container.clientHeight || 560;

    const scene = new THREE.Scene();
    const sky = new THREE.Color('#4f8ec9');
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), 0.015);

    const camera = new THREE.PerspectiveCamera(72, w / h, 0.08, 85);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdff2ff, 0x2a3b26, 1.15));
    const dir = new THREE.DirectionalLight(0xfff4d6, 1.25);
    dir.position.set(14, 28, 12);
    scene.add(dir);

    const arenaBiome: ArenaBiome =
      mobId === 'cat' ? 'swamp' : mobId === 'wolf' ? 'snowy' : 'village';
    const arena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 1.0));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // State per mob sandbox (Librarian w/ Book Hat + Farmer w/ Straw Hat!)
    const villagers =
      mobId === 'villager'
        ? (
            [
              { pos: new THREE.Vector3(13.5, 2.0, 20.5), prof: 'librarian' as const, offer: 'Librarian (Lectern): 24 Paper → 1 Emerald · 14 Emeralds + Book → Mending Book!' },
              { pos: new THREE.Vector3(17.5, 2.0, 20.5), prof: 'farmer' as const, offer: 'Farmer (Composter): 20 Wheat → 1 Emerald · 3 Emeralds → 3 Golden Carrots!' },
            ]
          ).map((item) => {
            const rig = createVillagerRig(1.0, item.prof);
            rig.root.position.copy(item.pos);
            scene.add(rig.root);
            return { rig, pos: item.pos.clone(), panic: false, trading: false, offer: item.offer };
          })
        : [];
    let tradeCycleIdx = 0;

    let golemActor: {
      rig: ReturnType<typeof createIronGolemRig>;
      pos: THREE.Vector3;
      hp: number;
      swing: number;
      poppy: boolean;
    } | null = null;

    if (mobId === 'iron-golem') {
      const rig = createIronGolemRig(1.0);
      const sp = new THREE.Vector3(15.5, 2.0, 21.0);
      rig.root.position.copy(sp);
      rig.setDamageStage(2);
      scene.add(rig.root);
      golemActor = { rig, pos: sp, hp: 50, swing: 0, poppy: false };
      setStatPill('GOLEM HP: 50/100 (CRACKED)');
    }

    const pigs =
      mobId === 'pig'
        ? [new THREE.Vector3(13.0, 2.0, 20.5), new THREE.Vector3(16.0, 2.0, 21.5), new THREE.Vector3(18.5, 2.0, 20.0)].map((p) => {
            const rig = createPigRig(1.0);
            rig.root.position.copy(p);
            scene.add(rig.root);
            return { rig, pos: p.clone(), saddled: false, boostTimer: 0 };
          })
        : [];

    const cows =
      mobId === 'cow'
        ? [new THREE.Vector3(12.5, 2.0, 20.5), new THREE.Vector3(16.0, 2.0, 21.5), new THREE.Vector3(19.0, 2.0, 20.0)].map((p) => {
            const rig = createCowRig(1.0);
            rig.root.position.copy(p);
            scene.add(rig.root);
            return { rig, pos: p.clone() };
          })
        : [];
    let milkBuckets = 0;

    const cats =
      mobId === 'cat'
        ? [new THREE.Vector3(13.8, 2.0, 20.5), new THREE.Vector3(17.2, 2.0, 20.5)].map((p) => {
            const rig = createCatRig(1.0);
            rig.root.position.copy(p);
            scene.add(rig.root);
            return { rig, pos: p.clone(), vy: 0, tamed: false, sitting: false };
          })
        : [];

    const wolves =
      mobId === 'wolf'
        ? [new THREE.Vector3(13.8, 2.0, 20.5), new THREE.Vector3(17.2, 2.0, 20.5)].map((p) => {
            const rig = createWolfRig(1.0);
            rig.root.position.copy(p);
            scene.add(rig.root);
            return { rig, pos: p.clone(), tamed: false, sitting: false, angry: false, hp: 20, maxHp: 40 };
          })
        : [];

    // Optional spawned guest hostile for testing real mob interactions!
    let guestHostile: {
      type: 'zombie' | 'creeper' | 'skeleton';
      root: THREE.Object3D;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      launched: boolean;
      update: (t: number) => void;
    } | null = null;

    const clearGuest = () => {
      if (guestHostile) {
        scene.remove(guestHostile.root);
        guestHostile = null;
      }
    };

    const spawnGuest = (type: 'zombie' | 'creeper' | 'skeleton') => {
      clearGuest();
      const sp = new THREE.Vector3(15.5, 2.0, 25.5);
      if (type === 'zombie') {
        const z = createZombieRig(1.0, 'normal');
        z.root.position.copy(sp);
        scene.add(z.root);
        guestHostile = {
          type,
          root: z.root,
          pos: sp,
          vel: new THREE.Vector3(),
          launched: false,
          update: (t) => {
            z.leftLeg.rotation.x = Math.sin(t * 7) * 0.6;
            z.rightLeg.rotation.x = -Math.sin(t * 7) * 0.6;
            z.leftArm.rotation.x = -Math.PI * 0.45;
            z.rightArm.rotation.x = -Math.PI * 0.45;
          },
        };
      } else if (type === 'creeper') {
        const c = createCreeperRig(1.0);
        c.root.position.copy(sp);
        scene.add(c.root);
        guestHostile = {
          type,
          root: c.root,
          pos: sp,
          vel: new THREE.Vector3(),
          launched: false,
          update: (t) => c.updatePose({ elapsed: t, walking: 1, fuse: 0 }),
        };
      } else {
        const s = createSkeletonRig(1.0, 'normal');
        s.root.position.copy(sp);
        scene.add(s.root);
        guestHostile = {
          type,
          root: s.root,
          pos: sp,
          vel: new THREE.Vector3(),
          launched: false,
          update: (t) => s.updatePose({ elapsed: t, walking: 1, aiming: 0.25 }),
        };
      }
    };

    const pos = arena.playerStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = Math.PI;
    let targetPitch = -0.05;
    let smoothYaw = Math.PI;
    let smoothPitch = -0.05;

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;

      if (mobId === 'villager') {
        if (slot === 1) {
          soundEngine.playCureChime();
          soundEngine.playVillagerHmm();
          const chosen = villagers[tradeCycleIdx % villagers.length];
          tradeCycleIdx += 1;
          villagers.forEach((v) => {
            v.trading = true;
            v.panic = false;
            particles.burst(v.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0x10b981, 14, 3.5);
          });
          unlockFact('villager-professions');
          setLog(`💚 ${chosen.offer} (Open Villager 3D Book for all 14 profession trade tables!)`);
        } else if (slot === 2) {
          soundEngine.playBellRing();
          villagers.forEach((v) => {
            v.panic = true;
            v.trading = false;
          });
          unlockFact('villager-bell');
          setLog('🔔 VILLAGE BELL RUNG! Villagers panic and dash indoors for shelter!');
        } else if (slot === 3) {
          if (!golemActor) {
            const rig = createIronGolemRig(1.0);
            const gp = new THREE.Vector3(15.5, 2.0, 22.0);
            rig.root.position.copy(gp);
            scene.add(rig.root);
            golemActor = { rig, pos: gp, hp: 100, swing: 0, poppy: false };
          }
          soundEngine.playGolemSlam();
          particles.burst(golemActor.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xe2e8f0, 20, 4.5);
          unlockFact('villager-golem-gossip');
          setLog('🛡️ GOSSIP SUMMONED AN IRON GOLEM! Now press Slot 4 to spawn a Zombie!');
        } else if (slot === 4) {
          soundEngine.playZombieGroan(0.9);
          spawnGuest('zombie');
          villagers.forEach((v) => (v.panic = true));
          setLog('🧟 ZOMBIE ENTERED! Villagers panic — summon the Iron Golem (Slot 3) to launch it!');
        } else {
          clearGuest();
          villagers.forEach((v) => (v.panic = false));
          soundEngine.playVillagerHmm();
          setLog('☀️ Town calmed! Villagers resumed strolling the plaza.');
        }
      } else if (mobId === 'iron-golem' && golemActor) {
        if (slot === 1) {
          golemActor.hp = Math.min(100, golemActor.hp + 25);
          const stage = golemActor.hp >= 75 ? 0 : golemActor.hp >= 50 ? 1 : golemActor.hp >= 25 ? 2 : 3;
          golemActor.rig.setDamageStage(stage);
          soundEngine.playCureChime();
          particles.burst(golemActor.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xe2e8f0, 18, 4.2);
          unlockFact('golem-repair');
          setStatPill(`GOLEM HP: ${golemActor.hp}/100`);
          setLog(`🔧 IRON INGOT REPAIR! Healed +25 HP (now ${golemActor.hp}/100) and fixed cracks!`);
        } else if (slot === 2) {
          golemActor.poppy = !golemActor.poppy;
          golemActor.rig.setPoppyVisible(golemActor.poppy);
          soundEngine.playClick();
          unlockFact('golem-poppy');
          setLog(golemActor.poppy ? '🌺 Iron Golem gently offers a red Poppy!' : 'Poppy tucked away.');
        } else if (slot === 3) {
          soundEngine.playZombieGroan(0.85);
          spawnGuest('zombie');
          unlockFact('golem-launch');
          setLog('🧟 ZOMBIE SPAWNED! Watch the Iron Golem sprint over and launch it into the sky!');
        } else if (slot === 4) {
          golemActor.hp = Math.max(20, golemActor.hp - 25);
          const stage = golemActor.hp >= 75 ? 0 : golemActor.hp >= 50 ? 1 : golemActor.hp >= 25 ? 2 : 3;
          golemActor.rig.setDamageStage(stage);
          golemActor.swing = 1.0;
          soundEngine.playGolemSlam();
          setStatPill(`GOLEM HP: ${golemActor.hp}/100 (CRACKED)`);
          setLog(`💥 Cracks appeared at ${golemActor.hp} HP! Use Slot 1 (Iron Ingot) to repair!`);
        } else {
          soundEngine.playShieldBlock();
          setLog('🛡️ Shield raised! Always keep a shield ready if you accidentally anger a village Golem.');
        }
      } else if (mobId === 'pig') {
        if (slot === 1) {
          soundEngine.playPigOink();
          unlockFact('pig-carrot-stick');
          setLog('🥕 CARROT ON A STICK! Every nearby Pig turns and happily trots straight toward you!');
        } else if (slot === 2) {
          soundEngine.playClick();
          pigs.forEach((p) => {
            p.saddled = true;
            p.rig.setSaddled(true);
            particles.burst(p.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xfacc15, 10, 3.0);
          });
          unlockFact('pig-carrot-stick');
          setStatPill('SADDLED PIGS: 3/3');
          setLog('🐎 SADDLE EQUIPPED! Ready to steer with your Carrot on a Stick!');
        } else if (slot === 3) {
          soundEngine.playPigOink();
          pigs.forEach((p) => (p.boostTimer = 4.5));
          setLog('⚡ TURBO CARROT BOOST! Pigs zoom around at maximum speed!');
        } else if (slot === 4) {
          soundEngine.playExplosion();
          particles.burst(pigs[0].pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x38e8ff, 26, 6.0);
          unlockFact('pig-lightning');
          setLog('⚡ LIGHTNING FACT UNLOCKED! In-game, lightning within 4 blocks turns a Pig into a Zombified Piglin!');
        } else {
          soundEngine.playPigOink();
          pigs.forEach((p) => particles.burst(p.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xf472b6, 10, 3.0));
          setLog('💖 Carrots fed! Happy oinks all around!');
        }
      } else if (mobId === 'cow') {
        if (slot === 1) {
          soundEngine.playCowMoo();
          unlockFact('cow-wheat-follow');
          setLog('🌾 HOLDING WHEAT! All Cows within 10 blocks happily follow you around!');
        } else if (slot === 2) {
          milkBuckets += 1;
          soundEngine.playCureChime();
          soundEngine.playCowMoo();
          particles.burst(cows[0].pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffffff, 14, 3.2);
          unlockFact('cow-milk-cure');
          setStatPill(`MILK BUCKETS: ${milkBuckets}`);
          setLog(`🥛 MILKED COW! You now hold ${milkBuckets} Milk Bucket(s) — infinite supply!`);
        } else if (slot === 3) {
          soundEngine.playCureChime();
          unlockFact('cow-milk-cure');
          setLog('✨ DRANK MILK! Cleared Poison, Wither, Mining Fatigue, and Hunger instantly!');
        } else if (slot === 4) {
          soundEngine.playCowMoo();
          cows.forEach((c) => particles.burst(c.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xf472b6, 12, 3.2));
          setLog('💖 Wheat hearts! Breeding two Cows spawns a big-headed Baby Calf!');
        } else {
          soundEngine.playClick();
          unlockFact('cow-bookshelves');
          setLog('📚 LEATHER FACT UNLOCKED! Cows provide the Leather for 45 Books (15 Bookshelves) to reach Level-30 Enchants!');
        }
      } else if (mobId === 'cat') {
        if (slot === 1) {
          soundEngine.playCatMeow();
          soundEngine.playCureChime();
          cats.forEach((c) => {
            c.tamed = true;
            c.rig.setTamed(true);
            particles.burst(c.pos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xf472b6, 12, 3.2);
          });
          unlockFact('cat-morning-gifts');
          setStatPill('TAMED CATS: RED COLLAR ON');
          setLog('🐟 TAMED WITH RAW COD! Red collars equipped — tamed Cats bring morning gifts!');
        } else if (slot === 2) {
          soundEngine.playCatMeow();
          cats.forEach((c) => (c.sitting = !c.sitting));
          setLog(cats[0]?.sitting ? '🐱 Cats sat down neatly!' : '🐱 Cats stood up to patrol!');
        } else if (slot === 3) {
          soundEngine.playCreeperHiss();
          spawnGuest('creeper');
          unlockFact('cat-scares-creepers');
          setLog('💥 CREEPER SPAWNED! Watch it spot the Cats and immediately sprint away in terror!');
        } else if (slot === 4) {
          soundEngine.playCatMeow();
          cats.forEach((c) => particles.burst(c.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xf472b6, 10, 2.8));
          setLog('💖 Purrrr! Happy village Cats!');
        } else {
          soundEngine.playCatMeow();
          cats.forEach((c) => {
            c.pos.y = 7.5;
            c.vy = 0;
          });
          unlockFact('cat-no-fall');
          setLog('🪶 HIGH DROP TEST! Watch the Cats land gracefully from 5.5 blocks with ZERO fall damage!');
        }
      } else if (mobId === 'wolf') {
        if (slot === 1) {
          soundEngine.playWolfBark();
          soundEngine.playCureChime();
          wolves.forEach((w) => {
            w.tamed = true;
            w.angry = false;
            w.hp = 24;
            w.rig.setTamed(true);
            w.rig.setAngry(false);
            particles.burst(w.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xf472b6, 14, 3.5);
          });
          unlockFact('wolf-tame-bones');
          setStatPill('TAMED WOLF · 24/40 HP (FEED STEAK!)');
          setLog('🦴 TAMED WITH BONES! Collar on, max HP jumped 8 → 40! Notice its tail rises when you feed Steak (Slot 2)!');
        } else if (slot === 2) {
          soundEngine.playWolfBark();
          soundEngine.playCureChime();
          wolves.forEach((w) => {
            w.hp = 40;
            particles.burst(w.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xef4444, 14, 3.5);
          });
          unlockFact('wolf-tail-health');
          setStatPill('WOLF HP: 40/40 (TAIL FULL UP!)');
          setLog('🥩 FED STEAK! Watch the Wolf’s tail lift all the way up — tail angle shows exact health!');
        } else if (slot === 3) {
          soundEngine.playWolfBark();
          wolves.forEach((w) => (w.sitting = !w.sitting));
          setLog(wolves[0]?.sitting ? '🐺 Wolves sitting guard!' : '🐺 Wolves following you!');
        } else if (slot === 4) {
          soundEngine.playBoneRattle();
          spawnGuest('skeleton');
          wolves.forEach((w) => (w.sitting = false));
          unlockFact('wolf-hunts-skeletons');
          setLog('🦴 SKELETON SPAWNED! Watch the Wolves sprint after it while the Skeleton flees!');
        } else {
          soundEngine.playWolfBark();
          wolves.forEach((w) => {
            w.angry = !w.angry;
            w.rig.setAngry(w.angry);
          });
          setLog(wolves[0]?.angry ? '😠 ANGRY EYES! Wild Wolves attack as a pack when provoked!' : 'Calm eyes restored.');
        }
      }
    };

    apiRef.current = {
      useItem,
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
          setLog(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        }
        return;
      }
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) useItem();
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
      if (e.code === 'Digit1') setSelectedSlot(1);
      if (e.code === 'Digit2') setSelectedSlot(2);
      if (e.code === 'Digit3') setSelectedSlot(3);
      if (e.code === 'Digit4') setSelectedSlot(4);
      if (e.code === 'Digit5') setSelectedSlot(5);
      if (e.code === 'KeyE') useItem();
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

      atmosphere.update(dt, elapsed, 0.25);
      particles.update(dt);

      if (statusRef.current === 'playing') {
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
          wish.normalize().multiplyScalar(5.8);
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
      }

      // Animate Villagers
      villagers.forEach((v, i) => {
        if (v.panic) {
          const shelter = new THREE.Vector3(15.5, 2.0, 11.2);
          const dirTo = shelter.clone().sub(v.pos).setY(0);
          if (dirTo.length() > 1.2) {
            dirTo.normalize();
            const mx = v.pos.x + dirTo.x * 3.8 * dt;
            const mz = v.pos.z + dirTo.z * 3.8 * dt;
            if (!arena.isWalkableCollision(mx, v.pos.y, v.pos.z)) v.pos.x = mx;
            if (!arena.isWalkableCollision(v.pos.x, v.pos.y, mz)) v.pos.z = mz;
            v.rig.root.lookAt(shelter.x, 2.0, shelter.z);
          }
        } else {
          const tx = 13.5 + i * 4.0 + Math.sin(elapsed * 0.6 + i) * 1.6;
          const tz = 20.5 + Math.cos(elapsed * 0.5 + i) * 1.4;
          v.pos.x += (tx - v.pos.x) * dt * 1.5;
          v.pos.z += (tz - v.pos.z) * dt * 1.5;
          v.rig.root.lookAt(pos.x, 2.0, pos.z);
        }
        v.rig.root.position.copy(v.pos);
        v.rig.setTrading(v.trading);
        v.rig.updatePose({ elapsed, walking: 1, panic: v.panic });
      });

      // Animate Iron Golem (actively charges & launches guest Zombies!)
      if (golemActor) {
        if (golemActor.swing > 0) golemActor.swing = Math.max(0, golemActor.swing - dt * 2.2);
        let walking = 0;
        if (guestHostile && guestHostile.type === 'zombie' && !guestHostile.launched) {
          const toZ = guestHostile.pos.clone().sub(golemActor.pos).setY(0);
          const distZ = toZ.length();
          if (distZ > 2.2) {
            walking = 1;
            toZ.normalize();
            golemActor.pos.x += toZ.x * 3.6 * dt;
            golemActor.pos.z += toZ.z * 3.6 * dt;
          } else {
            golemActor.swing = 1.0;
            guestHostile.launched = true;
            guestHostile.vel.set((Math.random() - 0.5) * 4, 17, 5);
            soundEngine.playGolemSlam();
            particles.burst(guestHostile.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffffff, 22, 6.0);
            setLog('💥 BAM!! The Iron Golem just launched the Zombie sky-high!');
          }
          golemActor.rig.root.lookAt(guestHostile.pos.x, 2.0, guestHostile.pos.z);
        } else {
          golemActor.rig.root.lookAt(pos.x, 2.0, pos.z);
        }
        golemActor.rig.root.position.copy(golemActor.pos);
        golemActor.rig.updatePose({
          elapsed,
          walking,
          attackSwing: golemActor.swing,
          offeringPoppy: golemActor.poppy,
        });
      }

      // Animate Pigs (follow Carrot on a Stick in Slot 1!)
      pigs.forEach((p, idx) => {
        if (p.boostTimer > 0) p.boostTimer -= dt;
        let walking = 0;
        if (slotRef.current === 1 && p.pos.distanceTo(pos) > 2.4 && p.pos.distanceTo(pos) < 12) {
          const toP = pos.clone().sub(p.pos).setY(0).normalize();
          const sp = p.boostTimer > 0 ? 5.8 : 2.9;
          p.pos.x += toP.x * sp * dt;
          p.pos.z += toP.z * sp * dt;
          p.rig.root.lookAt(pos.x, 2.0, pos.z);
          walking = 1;
        } else if (p.boostTimer > 0) {
          const ang = elapsed * 2.5 + idx * 2;
          p.pos.x = 15.5 + Math.cos(ang) * 4.5;
          p.pos.z = 21.0 + Math.sin(ang) * 3.5;
          p.rig.root.rotation.y = -ang;
          walking = 1;
        }
        p.rig.root.position.copy(p.pos);
        p.rig.updatePose({ elapsed: elapsed * (p.boostTimer > 0 ? 1.8 : 1), walking });
      });

      // Animate Cows (follow Wheat in Slot 1!)
      cows.forEach((c) => {
        let walking = 0;
        if (slotRef.current === 1 && c.pos.distanceTo(pos) > 2.6 && c.pos.distanceTo(pos) < 12) {
          const toP = pos.clone().sub(c.pos).setY(0).normalize();
          c.pos.x += toP.x * 2.3 * dt;
          c.pos.z += toP.z * 2.3 * dt;
          c.rig.root.lookAt(pos.x, 2.0, pos.z);
          walking = 1;
        } else {
          c.rig.root.lookAt(pos.x, 2.0, pos.z);
        }
        c.rig.root.position.copy(c.pos);
        c.rig.updatePose({ elapsed, walking });
      });

      // Animate Cats (gravity for Drop Test + zero fall damage!)
      cats.forEach((c) => {
        if (c.pos.y > 2.0 || c.vy !== 0) {
          c.vy -= 18 * dt;
          c.pos.y += c.vy * dt;
          if (c.pos.y <= 2.0) {
            c.pos.y = 2.0;
            c.vy = 0;
            particles.burst(c.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xfef3c7, 8, 2.5);
          }
        }
        c.rig.root.position.copy(c.pos);
        c.rig.root.lookAt(pos.x, c.pos.y, pos.z);
        c.rig.updatePose({ elapsed, walking: c.sitting ? 0 : 0.4, sitting: c.sitting });
      });

      // Animate Wolves (chase Skeletons!)
      wolves.forEach((w) => {
        let walking = 0;
        if (!w.sitting && guestHostile && guestHostile.type === 'skeleton') {
          const toS = guestHostile.pos.clone().sub(w.pos).setY(0);
          if (toS.length() > 1.8) {
            toS.normalize();
            w.pos.x += toS.x * 4.6 * dt;
            w.pos.z += toS.z * 4.6 * dt;
            walking = 1;
          }
          w.rig.root.lookAt(guestHostile.pos.x, 2.0, guestHostile.pos.z);
        } else {
          w.rig.root.lookAt(pos.x, 2.0, pos.z);
        }
        w.rig.root.position.copy(w.pos);
        w.rig.updatePose({ elapsed, walking, sitting: w.sitting, healthRatio: w.hp / w.maxHp });
      });

      // Animate guest hostile (Zombie launched by Golem / Creeper fleeing Cats / Skeleton fleeing Wolves)
      if (guestHostile) {
        if (guestHostile.launched) {
          guestHostile.pos.addScaledVector(guestHostile.vel, dt);
          guestHostile.vel.y -= 18 * dt;
          guestHostile.root.position.copy(guestHostile.pos);
          guestHostile.root.rotation.x += dt * 6;
          if (guestHostile.pos.y < -3) clearGuest();
        } else if (guestHostile.type === 'creeper' && cats.length > 0) {
          const away = guestHostile.pos.clone().sub(cats[0].pos).setY(0).normalize();
          const mx = guestHostile.pos.x + away.x * 4.8 * dt;
          const mz = guestHostile.pos.z + away.z * 4.8 * dt;
          if (!arena.isWalkableCollision(mx, guestHostile.pos.y, guestHostile.pos.z)) guestHostile.pos.x = mx;
          if (!arena.isWalkableCollision(guestHostile.pos.x, guestHostile.pos.y, mz)) guestHostile.pos.z = mz;
          guestHostile.root.position.copy(guestHostile.pos);
          guestHostile.root.lookAt(guestHostile.pos.x + away.x * 2, 2.0, guestHostile.pos.z + away.z * 2);
          guestHostile.update(elapsed);
        } else if (guestHostile.type === 'skeleton' && wolves.length > 0) {
          const away = guestHostile.pos.clone().sub(wolves[0].pos).setY(0).normalize();
          const mx = guestHostile.pos.x + away.x * 4.3 * dt;
          const mz = guestHostile.pos.z + away.z * 4.3 * dt;
          if (!arena.isWalkableCollision(mx, guestHostile.pos.y, guestHostile.pos.z)) guestHostile.pos.x = mx;
          if (!arena.isWalkableCollision(guestHostile.pos.x, guestHostile.pos.y, mz)) guestHostile.pos.z = mz;
          guestHostile.root.position.copy(guestHostile.pos);
          guestHostile.root.lookAt(guestHostile.pos.x + away.x * 2, 2.0, guestHostile.pos.z + away.z * 2);
          guestHostile.update(elapsed);
        } else {
          guestHostile.update(elapsed);
        }
      }

      camera.position.set(pos.x, pos.y + 1.65, pos.z);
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
  }, [mobId, runKey, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span
              className="px-2 py-0.5 bg-[#121922] border font-pixel-ui text-[11px]"
              style={{ borderColor: meta.accent, color: meta.accent }}
            >
              {meta.badge}
            </span>
            <span className="text-sm sm:text-base text-[#e0f2dc]">{log}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link to={`/mob/${mobId}/pov`} className="mc-btn mc-btn-green px-2.5 py-1 text-xs">
              <Eye className="w-3.5 h-3.5" /> POV
            </Link>
            <Link to={`/mob/${mobId}`} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <BookOpen className="w-3.5 h-3.5" /> Book
            </Link>
            <button onClick={restartMeet} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {statPill && (
            <div className="pointer-events-none absolute top-3 right-3 bg-[#090b14]/84 border border-white/30 px-3 py-2 font-pixel-ui text-xs text-[#ffd866]">
              {statPill}
            </div>
          )}

          {/* 5-Slot Interactive Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-white/25">
            {meta.slots.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`px-2.5 py-1.5 flex flex-col items-center min-w-[70px] cursor-pointer ${
                    selectedSlot === item.slot ? 'mc-slot-active' : 'mc-slot'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-pixel-ui text-[10px] text-[#9eb59a]">{item.slot}</span>
                    <Icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <span className="font-pixel-ui text-[9px] text-white mt-0.5">{item.name}</span>
                </button>
              );
            })}
          </div>

          {status === 'ready' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                <div className="font-pixel-title text-lg" style={{ color: meta.accent }}>
                  {meta.title}
                </div>
                <p className="text-sm sm:text-base text-[#d2e0ed]">{meta.intro}</p>
                <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                  <Play className="w-4 h-4" /> ENTER VILLAGE SANDBOX
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
