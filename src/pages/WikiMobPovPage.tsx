import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as THREE from 'three';
import {
  Eye,
  Compass,
  RotateCcw,
  Sparkles,
  Radar,
  DoorOpen,
  Wind,
  BookOpen,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { WIKI_MOB_MAP, WikiMobEntry } from '../data/mobs/wikiMobs';
import { BIOME_INFO } from '../data/mobs/catalog';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures, getPixelShadedTexture } from '../game/textures/voxelTextures';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createVillagerRig } from '../game/models/villagerRig';
import { createEndermanRig } from '../game/models/endermanRig';
import { createSkeletonRig } from '../game/models/skeletonRig';
import { createWikiMobRig } from '../game/models/wikiMobRig';
import { dampAngle } from '../game/models/smoothMotion';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

const FLYING_MOBS = new Set([
  'bee',
  'ghast',
  'blaze',
  'breeze',
  'phantom',
  'allay',
  'vex',
  'bat',
  'parrot',
  'wither',
  'ender-dragon',
]);

const LEAPER_MOBS = new Set(['breeze', 'frog', 'rabbit', 'goat', 'slime', 'magma-cube', 'fox']);

function pickArenaForWikiMob(entry: WikiMobEntry): ArenaBiome {
  if (entry.id === 'breeze') return 'trial';
  if (entry.catalogDimension === 'end') return 'end';
  if (entry.catalogDimension === 'nether') return 'nether';
  if (entry.primaryBiome === 'caves-deep-dark') return 'cave';
  if (entry.primaryBiome === 'ocean-river') return 'ocean';
  if (entry.primaryBiome === 'desert' || entry.primaryBiome === 'savanna-badlands') return 'desert';
  if (entry.primaryBiome === 'snowy-tundra') return 'snowy';
  if (entry.primaryBiome === 'swamp') return 'swamp';
  if (entry.primaryBiome === 'jungle') return 'jungle';
  if (entry.primaryBiome === 'forest-taiga') return 'forest';
  return 'village';
}

function getSignatureAbility(entry: WikiMobEntry): { name: string; color: number; desc: string } {
  switch (entry.id) {
    case 'warden':
      return { name: 'Sonic Boom', color: 0x2dd4bf, desc: 'Fired a piercing Sculk Sonic Boom beam through solid walls!' };
    case 'breeze':
      return { name: 'Wind Charge', color: 0xa5b4fc, desc: 'Blasted a Wind Charge and rocketed across the Trial Chamber!' };
    case 'ghast':
    case 'blaze':
    case 'ender-dragon':
      return { name: 'Fire Blast', color: 0xf97316, desc: `Launched a scorching ${entry.name} projectile blast!` };
    case 'wither':
      return { name: 'Wither Skull', color: 0x38bdf8, desc: 'Fired an explosive Wither Skull barrage!' };
    case 'shulker':
      return { name: 'Levitation Shot', color: 0xe879f9, desc: 'Launched a homing Levitation Shulker Bullet!' };
    case 'evoker':
      return { name: 'Fang Spell', color: 0x22c55e, desc: 'Summoned snapping Evoker Fangs along the ground!' };
    case 'bee':
      return { name: 'Pollinate Dash', color: 0xfacc15, desc: 'Dusted golden pollen across the meadow!' };
    case 'frog':
      return { name: 'Tongue Leap', color: 0xfb923c, desc: 'Sprang high and snapped your frog tongue!' };
    case 'panda':
      return { name: 'Bamboo Roll', color: 0x4ade80, desc: 'Tumbled forward in a joyful Panda somersault!' };
    case 'snow-golem':
      return { name: 'Snowball Volley', color: 0xe0f2fe, desc: 'Hurled a flurry of icy Snowballs!' };
    case 'guardian':
    case 'elder-guardian':
      return { name: 'Prismarine Laser', color: 0x22d3ee, desc: 'Charged and fired a searing Guardian Laser!' };
    default:
      return {
        name: entry.model.archetype === 'floating' ? 'Air Burst' : 'Mob Action',
        color: entry.model.accent,
        desc: `Unleashed ${entry.name}'s signature ${entry.highlightStat}!`,
      };
  }
}

function getSkyTheme(arenaBiome: ArenaBiome) {
  switch (arenaBiome) {
    case 'end':
      return { bg: '#110821', fog: 0x110821, sky: 0xc084fc, ground: 0x1e1136, sun: 0xf5d0fe };
    case 'nether':
      return { bg: '#240a0c', fog: 0x240a0c, sky: 0xfca5a5, ground: 0x3b120e, sun: 0xfb923c };
    case 'cave':
      return { bg: '#070c12', fog: 0x070c12, sky: 0x38bdf8, ground: 0x0f1620, sun: 0x7dd3fc };
    case 'trial':
      return { bg: '#101b24', fog: 0x101b24, sky: 0x7dd3fc, ground: 0x241d17, sun: 0xfdba74 };
    case 'ocean':
      return { bg: '#0b2b3d', fog: 0x0b2b3d, sky: 0x67e8f9, ground: 0x0f2d3b, sun: 0xe0f2fe };
    case 'desert':
      return { bg: '#382a18', fog: 0x382a18, sky: 0xfde68a, ground: 0x5c4322, sun: 0xfffbeb };
    case 'snowy':
      return { bg: '#16283d', fog: 0x16283d, sky: 0xbae6fd, ground: 0x283e54, sun: 0xe0f2fe };
    case 'swamp':
      return { bg: '#122018', fog: 0x122018, sky: 0xa3e635, ground: 0x1d2b1c, sun: 0xd9f99d };
    default:
      return { bg: '#182b3e', fog: 0x182b3e, sky: 0x93c5fd, ground: 0x1f3622, sun: 0xfef3c7 };
  }
}

export function WikiMobPovPage() {
  const { id } = useParams<{ id: string }>();
  const entry: WikiMobEntry = (id && WIKI_MOB_MAP[id]) || WIKI_MOB_MAP.warden;
  const arenaBiome = pickArenaForWikiMob(entry);
  const canFly = FLYING_MOBS.has(entry.id);
  const isLeaper = LEAPER_MOBS.has(entry.id);
  const ability = getSignatureAbility(entry);
  const eyeHeight = THREE.MathUtils.clamp(entry.stats.height * 0.86, 0.45, 2.75);

  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'ready' | 'playing'>('ready');
  const [selectedSlot, setSelectedSlot] = useState<1 | 2 | 3 | 4>(1);
  const [sensesOn, setSensesOn] = useState(false);
  const [submerged, setSubmerged] = useState(false);
  const [log, setLog] = useState(
    `Experience ${entry.name}'s true ${eyeHeight.toFixed(2)}m POV inside an expanded 44×44 ${arenaBiome.toUpperCase()} world!`
  );
  const [runKey, setRunKey] = useState(0);

  const unlockFact = useGameStore((s) => s.unlockFact);
  const statusRef = useRef(status);
  statusRef.current = status;
  const slotRef = useRef(selectedSlot);
  slotRef.current = selectedSlot;
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef({
    useItem: () => {},
    toggleDoor: () => {},
    lockPointer: () => {},
  });

  const restart = useCallback(() => {
    setStatus('ready');
    setSelectedSlot(1);
    setSensesOn(false);
    setSubmerged(false);
    setRunKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 920;
    const h = container.clientHeight || 560;
    const sky = getSkyTheme(arenaBiome);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sky.bg);
    scene.fog = new THREE.FogExp2(sky.fog, arenaBiome === 'cave' ? 0.038 : 0.022);

    const camera = new THREE.PerspectiveCamera(74, w / h, 0.08, 85);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(sky.sky, sky.ground, 0.88));
    const sun = new THREE.DirectionalLight(sky.sun, 0.82);
    sun.position.set(18, 24, 14);
    scene.add(sun);

    if (arenaBiome === 'cave' || arenaBiome === 'trial') {
      const caveLight = new THREE.PointLight(entry.model.accent, 1.8, 16);
      caveLight.position.set(0.2, 0, -0.4);
      camera.add(caveLight);
    }

    // Anatomy-accurate First-Person Viewmodel (NO Steve hands on Ender Dragon, Wither, animals, or winged mobs!)
    const vmGroup = new THREE.Group();
    const vmMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(entry.model.primary, 'stone', 877),
    });
    const vmSecMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(entry.model.secondary, 'stone', 879),
    });
    const vmAccMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(entry.model.accent, 'stone', 878),
      emissive: entry.model.accent,
      emissiveIntensity: 0.45,
    });

    let updateViewmodel = (_elapsed: number, _moveAmt: number, _swing: number) => {};

    if (entry.id === 'ender-dragon') {
      // Authentic Ender Dragon POV: Obsidian Snout + Nostril Ridges low at center + Sweeping Bat Wings on far edges!
      const snout = new THREE.Group();
      snout.position.set(0, -0.44, -0.78);
      const snoutBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.56), vmMat);
      const nosMat = new THREE.MeshLambertMaterial({ color: 0x69637d });
      const nL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.14), nosMat);
      nL.position.set(-0.14, 0.09, -0.14);
      const nR = nL.clone();
      nR.position.x = 0.14;
      const breathGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.08, 0.2),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0 })
      );
      breathGlow.position.set(0, -0.02, -0.32);
      snout.add(snoutBox, nL, nR, breathGlow);

      const wingL = new THREE.Group();
      wingL.position.set(-0.78, -0.22, -0.58);
      const wMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.52), vmSecMat);
      wMeshL.position.x = -0.24;
      wingL.add(wMeshL);
      const wingR = new THREE.Group();
      wingR.position.set(0.78, -0.22, -0.58);
      const wMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.52), vmSecMat);
      wMeshR.position.x = 0.24;
      wingR.add(wMeshR);

      vmGroup.add(snout, wingL, wingR);
      updateViewmodel = (t, _mv, sw) => {
        const flap = Math.sin(t * 3.8) * 0.34;
        wingL.rotation.z = flap + 0.18;
        wingR.rotation.z = -flap - 0.18;
        snout.position.y = -0.44 + Math.sin(t * 2.2) * 0.015 - sw * 0.04;
        (breathGlow.material as THREE.MeshBasicMaterial).opacity = sw * 0.85;
      };
    } else if (entry.id === 'wither') {
      // Authentic Wither POV: Two flanking charred Wither Side Skulls hovering at bottom-left & bottom-right!
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), vmMat);
      sL.position.set(-0.66, -0.34, -0.68);
      sL.rotation.y = 0.3;
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), vmMat);
      sR.position.set(0.66, -0.34, -0.68);
      sR.rotation.y = -0.3;
      vmGroup.add(sL, sR);
      updateViewmodel = (t, _mv, sw) => {
        sL.position.y = -0.34 + Math.sin(t * 3.0) * 0.025 + sw * 0.08;
        sR.position.y = -0.34 + Math.cos(t * 3.0) * 0.025 + sw * 0.08;
      };
    } else if (
      entry.id === 'phantom' ||
      entry.id === 'bat' ||
      entry.id === 'bee' ||
      entry.id === 'parrot' ||
      entry.id === 'chicken'
    ) {
      // Winged Mob POV: Flapping wings along peripheral edges (+ beak for Chicken/Parrot, NO Steve hands!)
      const wingL = new THREE.Group();
      wingL.position.set(-0.68, -0.24, -0.58);
      const wmL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.42), vmSecMat);
      wmL.position.x = -0.2;
      wingL.add(wmL);
      const wingR = new THREE.Group();
      wingR.position.set(0.68, -0.24, -0.58);
      const wmR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.42), vmSecMat);
      wmR.position.x = 0.2;
      wingR.add(wmR);
      vmGroup.add(wingL, wingR);

      if (entry.id === 'chicken' || entry.id === 'parrot') {
        const beak = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.07, 0.2),
          new THREE.MeshLambertMaterial({ color: entry.id === 'chicken' ? 0xf59e0b : 0x334155 })
        );
        beak.position.set(0, -0.36, -0.62);
        vmGroup.add(beak);
      }
      const freq = entry.id === 'bee' || entry.id === 'bat' ? 16 : 6;
      updateViewmodel = (t, _mv, sw) => {
        const flap = Math.sin(t * freq) * (0.4 + sw * 0.3);
        wingL.rotation.z = flap;
        wingR.rotation.z = -flap;
      };
    } else if (entry.id === 'blaze' || entry.id === 'breeze') {
      // Orbiting Blaze Rods or swirling Breeze Wind Wisps along bottom periphery!
      const rL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), vmAccMat);
      rL.position.set(-0.56, -0.3, -0.66);
      const rR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), vmAccMat);
      rR.position.set(0.56, -0.3, -0.66);
      vmGroup.add(rL, rR);
      updateViewmodel = (t, _mv, sw) => {
        rL.position.y = -0.3 + Math.sin(t * 4.5) * 0.05 + sw * 0.1;
        rR.position.y = -0.3 + Math.cos(t * 4.5) * 0.05 + sw * 0.1;
        rL.rotation.y = t * 3;
        rR.rotation.y = -t * 3;
      };
    } else if (entry.model.archetype === 'arachnid') {
      // Spider / Cave Spider: 2 dark twitching chelicerae fangs low at outer corners!
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.18), vmMat);
      fL.position.set(-0.4, -0.4, -0.58);
      fL.rotation.set(0.35, -0.25, -0.2);
      const fR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.18), vmMat);
      fR.position.set(0.4, -0.4, -0.58);
      fR.rotation.set(0.35, 0.25, 0.2);
      vmGroup.add(fL, fR);
      updateViewmodel = (t, mv, sw) => {
        const tw = Math.sin(t * 10) * 0.04 * (0.3 + mv);
        fL.rotation.z = -0.2 + tw - sw * 0.25;
        fR.rotation.z = 0.2 - tw + sw * 0.25;
      };
    } else if (entry.model.archetype === 'biped' || entry.id === 'allay' || entry.id === 'vex') {
      // ONLY true humanoid bipeds get first-person arms (Warden sculk arms, Piglin, Illagers, Snow Golem sticks, etc.)!
      const isStick = entry.id === 'snow-golem';
      const armW = isStick ? 0.06 : entry.id === 'warden' ? 0.18 : 0.13;
      const armMat = isStick ? new THREE.MeshLambertMaterial({ color: 0x5c3a21 }) : vmMat;
      const limbL = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.42, armW), armMat);
      limbL.position.set(-0.42, -0.34, -0.58);
      limbL.rotation.set(-0.45, 0.15, -0.1);
      const limbR = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.42, armW), armMat);
      limbR.position.set(0.42, -0.34, -0.58);
      limbR.rotation.set(-0.45, -0.15, 0.1);
      if (entry.id === 'warden' || entry.id === 'evoker' || entry.id === 'allay') {
        const auraTip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), vmAccMat);
        auraTip.position.set(0, 0.22, 0);
        limbR.add(auraTip);
      }
      vmGroup.add(limbL, limbR);
      updateViewmodel = (t, mv, sw) => {
        const bob = Math.sin(t * 8.5) * 0.035 * mv;
        limbL.position.y = -0.34 + bob;
        limbR.position.y = -0.34 - bob + Math.sin(sw * Math.PI) * 0.18;
        limbR.rotation.x = -0.45 - Math.sin(sw * Math.PI) * 0.85;
      };
    }
    // All other quadrupeds, aquatic mobs, Ghast, Slime, Shulker & Guardians get clean unobstructed POV (ZERO fake hands!)

    camera.add(vmGroup);
    scene.add(camera);

    const arena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.78));
    arena.doors.forEach((d) => scene.add(d.mesh));
    scene.add(arena.decorGroup);

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Spawn 3 smoothly-wandering NPC habitat companions inside the 44x44 arena!
    const npcs: {
      root: THREE.Group;
      pos: THREE.Vector3;
      yaw: number;
      anchor: THREE.Vector3;
      radius: number;
      speed: number;
      phase: number;
      update: (t: number, walk: number) => void;
    }[] = [];

    // Spawn biome-authentic anchor NPC (Enderman in End, Wither Skeleton in Nether, Bogged in Trial, Villager in Overworld!)
    if (arenaBiome === 'end') {
      const endermanNpc = createEndermanRig(1.0);
      endermanNpc.root.position.set(15.5, 2.0, 9.5);
      scene.add(endermanNpc.root);
      npcs.push({
        root: endermanNpc.root,
        pos: new THREE.Vector3(15.5, 2.0, 9.5),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 9.5),
        radius: 2.8,
        speed: 0.55,
        phase: 0,
        update: (t, w) => endermanNpc.updatePose({ elapsed: t, walking: w }),
      });
    } else if (arenaBiome === 'nether') {
      const witherSkelNpc = createSkeletonRig(1.0, 'wither');
      witherSkelNpc.root.position.set(15.5, 2.0, 9.5);
      scene.add(witherSkelNpc.root);
      npcs.push({
        root: witherSkelNpc.root,
        pos: new THREE.Vector3(15.5, 2.0, 9.5),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 9.5),
        radius: 2.4,
        speed: 0.65,
        phase: 0,
        update: (t, w) => witherSkelNpc.updatePose({ elapsed: t, walking: w, aiming: 0.4 }),
      });
    } else if (arenaBiome === 'trial') {
      const boggedNpc = createSkeletonRig(1.0, 'bogged');
      boggedNpc.root.position.set(15.5, 2.0, 9.5);
      scene.add(boggedNpc.root);
      npcs.push({
        root: boggedNpc.root,
        pos: new THREE.Vector3(15.5, 2.0, 9.5),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 9.5),
        radius: 2.2,
        speed: 0.6,
        phase: 0,
        update: (t, w) => boggedNpc.updatePose({ elapsed: t, walking: w, aiming: 0.55 }),
      });
    } else if (arenaBiome !== 'cave' && arenaBiome !== 'ocean') {
      const villagerNpc = createVillagerRig(1.0, 'librarian');
      villagerNpc.root.position.set(15.5, 2.0, 7.5);
      scene.add(villagerNpc.root);
      npcs.push({
        root: villagerNpc.root,
        pos: new THREE.Vector3(15.5, 2.0, 7.5),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 7.5),
        radius: 1.4,
        speed: 0.7,
        phase: 0,
        update: (t, w) => villagerNpc.updatePose({ elapsed: t, walking: w }),
      });
    }

    const peerIds =
      arenaBiome === 'trial'
        ? ['breeze', 'stray']
        : arenaBiome === 'cave'
          ? ['warden', 'axolotl']
          : arenaBiome === 'nether'
            ? ['piglin', 'blaze']
            : arenaBiome === 'end'
              ? ['shulker', 'endermite']
              : arenaBiome === 'ocean'
                ? ['guardian', 'dolphin']
                : arenaBiome === 'desert'
                  ? ['camel', 'rabbit']
                  : arenaBiome === 'snowy'
                    ? ['polar-bear', 'snow-golem']
                    : arenaBiome === 'swamp'
                      ? ['witch', 'frog']
                      : arenaBiome === 'jungle'
                        ? ['panda', 'ocelot']
                        : ['fox', 'bee'];

    peerIds.forEach((pid, idx) => {
      const pe = WIKI_MOB_MAP[pid];
      if (!pe) return;
      const rig = createWikiMobRig(pe.model, pid);
      const anchor = idx === 0 ? new THREE.Vector3(24.0, 2.0, 21.0) : new THREE.Vector3(11.0, 2.0, 25.0);
      rig.root.position.copy(anchor);
      scene.add(rig.root);
      npcs.push({
        root: rig.root,
        pos: anchor.clone(),
        yaw: 0,
        anchor,
        radius: 3.4,
        speed: 0.65 + idx * 0.2,
        phase: idx * 2.3,
        update: (t, w) => rig.updatePose({ elapsed: t, walking: w, action: false }),
      });
    });

    const pos = new THREE.Vector3(15.5, canFly ? 3.4 : 2.0, 17.5);
    const vel = new THREE.Vector3();
    let onGround = !canFly;
    let wasInWater = false;
    let targetYaw = 0;
    let targetPitch = -0.05;
    let smoothYaw = 0;
    let smoothPitch = -0.05;
    let swingAnim = 0;
    let sensesActive = false;

    const handleToggleDoor = () => {
      const res = arena.toggleNearestDoor(pos, 4.6);
      if (res === 'opened') {
        soundEngine.playDoorToggle(true);
        setLog('🚪 Opened Wooden Door! Explore inside the structure or Right-Click to close.');
      } else if (res === 'closed') {
        soundEngine.playDoorToggle(false);
        setLog('🚪 Closed Wooden Door behind you!');
      } else if (res === 'iron_locked') {
        soundEngine.playShieldBlock();
        setLog('🔒 Iron Doors cannot be opened by hand — look for a Wooden Door!');
      } else {
        setLog('Move closer to any building Wooden Door and Right-Click to open it!');
      }
    };

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;
      swingAnim = 1.0;

      if (slot === 1) {
        soundEngine.playBowTwang(0.95);
        const forward = new THREE.Vector3(-Math.sin(smoothYaw), Math.sin(smoothPitch), -Math.cos(smoothYaw)).normalize();
        const burstPos = pos.clone().add(new THREE.Vector3(0, eyeHeight * 0.7, 0)).addScaledVector(forward, 2.6);
        particles.burst(burstPos, ability.color, 22, 6.0);
        if (isLeaper) {
          vel.y = 9.2;
          onGround = false;
        }
        if (entry.funFacts[0]) unlockFact(entry.funFacts[0].id);
        setLog(`✨ ${ability.desc}`);
      } else if (slot === 2) {
        sensesActive = !sensesActive;
        setSensesOn(sensesActive);
        soundEngine.playClick();
        if (entry.funFacts[1]) unlockFact(entry.funFacts[1].id);
        setLog(
          sensesActive
            ? `👁️ ${entry.name} Senses ON — height ${entry.stats.height}m, speed ${entry.stats.speed} m/s!`
            : 'Mob Senses toggled off.'
        );
      } else if (slot === 3) {
        soundEngine.playCureChime();
        particles.burst(pos.clone().add(new THREE.Vector3(0, eyeHeight, 0)), entry.model.accent, 14, 3.5);
        setLog(`🔊 ${entry.name} sounded its signature call across the ${arenaBiome} biome!`);
      } else if (slot === 4) {
        handleToggleDoor();
      }
    };

    apiRef.current = {
      useItem,
      toggleDoor: handleToggleDoor,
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
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (e.button === 2) {
        handleToggleDoor();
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
        targetPitch = THREE.MathUtils.clamp(targetPitch - e.movementY * 0.0022, -1.18, 1.18);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Digit1') setSelectedSlot(1);
      if (e.code === 'Digit2') setSelectedSlot(2);
      if (e.code === 'Digit3') setSelectedSlot(3);
      if (e.code === 'Digit4') setSelectedSlot(4);
      if (e.code === 'KeyE') handleToggleDoor();
      if (e.code === 'KeyQ') useItem();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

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

      smoothYaw += (targetYaw - smoothYaw) * Math.min(1, dt * 18);
      smoothPitch += (targetPitch - smoothPitch) * Math.min(1, dt * 18);
      atmosphere.update(dt, elapsed, 0.9);
      arena.updateDecor(elapsed);
      particles.update(dt);

      let moveAmt = 0;
      if (statusRef.current === 'playing') {
        const moveSpeed = THREE.MathUtils.clamp(entry.stats.speed * 1.4, 4.4, 8.8);
        const fwd = (keysRef.current['KeyW'] || keysRef.current['ArrowUp'] ? 1 : 0) - (keysRef.current['KeyS'] || keysRef.current['ArrowDown'] ? 1 : 0);
        const strafe = (keysRef.current['KeyD'] || keysRef.current['ArrowRight'] ? 1 : 0) - (keysRef.current['KeyA'] || keysRef.current['ArrowLeft'] ? 1 : 0);
        const forward = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
        const right = new THREE.Vector3(Math.cos(smoothYaw), 0, -Math.sin(smoothYaw));
        const desired = new THREE.Vector3()
          .addScaledVector(forward, fwd)
          .addScaledVector(right, strafe);
        if (desired.lengthSq() > 0.001) {
          desired.normalize();
          moveAmt = 1;
        }

        if (canFly) {
          // Smooth 3D Flight for Flying Mobs!
          const vert = (keysRef.current['Space'] ? 1 : 0) - (keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight'] ? 1 : 0);
          const nx = THREE.MathUtils.clamp(pos.x + desired.x * moveSpeed * dt, 1.5, arena.size - 1.5);
          const nz = THREE.MathUtils.clamp(pos.z + desired.z * moveSpeed * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(nx, pos.y, pos.z, 0.3)) pos.x = nx;
          if (!arena.isWalkableCollision(pos.x, pos.y, nz, 0.3)) pos.z = nz;
          pos.y = THREE.MathUtils.clamp(
            pos.y + vert * 5.2 * dt + Math.sin(elapsed * 2.5) * 0.006,
            Math.max(2.0, arena.getFloorHeight(pos.x, pos.y, pos.z)),
            arenaBiome === 'cave' || arenaBiome === 'trial' ? 9.2 : 12.5
          );
          setSubmerged(arena.isInWater(pos.x, pos.y, pos.z));
        } else {
          const effSpeed = wasInWater ? moveSpeed * 0.68 : moveSpeed;
          if (moveAmt > 0) {
            vel.x += (desired.x * effSpeed - vel.x) * Math.min(1, dt * 14);
            vel.z += (desired.z * effSpeed - vel.z) * Math.min(1, dt * 14);
          } else {
            vel.x *= Math.exp(-12 * dt);
            vel.z *= Math.exp(-12 * dt);
          }
          const nx = THREE.MathUtils.clamp(pos.x + vel.x * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(nx, pos.y, pos.z)) pos.x = nx;
          const nz = THREE.MathUtils.clamp(pos.z + vel.z * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(pos.x, pos.y, nz)) pos.z = nz;

          const phys = stepPlayerVerticalPhysics(
            arena,
            pos,
            vel,
            dt,
            Boolean(keysRef.current['Space']),
            onGround,
            wasInWater,
            isLeaper ? 9.4 : 7.8
          );
          onGround = phys.onGround;
          wasInWater = phys.inWater;
          setSubmerged(phys.submerged);
        }
      }

      // Smoothly animate NPCs roaming around the expanded 44x44 arena!
      for (const npc of npcs) {
        const tx = npc.anchor.x + Math.sin(elapsed * npc.speed + npc.phase) * npc.radius;
        const tz = npc.anchor.z + Math.cos(elapsed * npc.speed * 0.8 + npc.phase) * npc.radius;
        const dx = tx - npc.pos.x;
        const dz = tz - npc.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          const desiredYaw = Math.atan2(dx, dz);
          npc.yaw = dampAngle(npc.yaw, desiredYaw, 5.5, dt);
          const nx = npc.pos.x + (dx / dist) * Math.min(dist, 2.1 * dt);
          const nz = npc.pos.z + (dz / dist) * Math.min(dist, 2.1 * dt);
          if (!arena.isWalkableCollision(nx, npc.pos.y, npc.pos.z, 0.35)) npc.pos.x = nx;
          if (!arena.isWalkableCollision(npc.pos.x, npc.pos.y, nz, 0.35)) npc.pos.z = nz;
        }
        npc.root.position.copy(npc.pos);
        npc.root.rotation.y = npc.yaw;
        npc.update(elapsed, dist > 0.12 ? 0.85 : 0.15);
      }

      // Anatomy-accurate viewmodel bob & ability pulse
      swingAnim = Math.max(0, swingAnim - dt * 3.8);
      const bob = Math.sin(elapsed * 8.5) * 0.035 * moveAmt;
      updateViewmodel(elapsed, moveAmt, swingAnim);

      camera.position.set(pos.x, pos.y + eyeHeight + Math.abs(bob) * 0.45, pos.z);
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
  }, [entry, arenaBiome, canFly, isLeaper, eyeHeight, ability, runKey, unlockFact]);

  const biomeInfo = BIOME_INFO[entry.primaryBiome];

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="px-2 py-0.5 bg-[#0e1b24] border font-pixel-ui text-[11px] uppercase"
              style={{ borderColor: entry.accent, color: entry.accent }}
            >
              {entry.name} POV · {eyeHeight.toFixed(2)}m EYE · {arenaBiome.toUpperCase()}
            </span>
            <span className="text-sm text-[#e0f2dc]">{log}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link to={`/mob/${entry.id}`} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <BookOpen className="w-3.5 h-3.5" /> {entry.name} Info
            </Link>
            <Link to={`/biomes?b=${entry.primaryBiome}`} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <Compass className="w-3.5 h-3.5" style={{ color: biomeInfo.accent }} /> Biomes
            </Link>
            <button onClick={restart} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {submerged && (
            <div className="pointer-events-none absolute inset-0 bg-[#0d4f82]/42 border-4 border-[#38bdf8]/50" />
          )}
          {sensesOn && (
            <div
              className="pointer-events-none absolute inset-0 border-4 animate-pulse"
              style={{ borderColor: `${entry.accent}99`, boxShadow: `inset 0 0 60px ${entry.accent}33` }}
            />
          )}

          {/* Top Controls Pill */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="bg-[#090b14]/84 border border-white/20 px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#e2e8f0]">
              {canFly
                ? 'WASD Fly · SPACE Up · SHIFT Down · CLICK Ability · R-CLICK Doors'
                : 'WASD Move · SPACE Jump/Swim · CLICK Ability · R-CLICK Doors'}
            </div>
            <div
              className="bg-[#090b14]/84 border px-2.5 py-1.5 font-pixel-ui text-[10px] shrink-0"
              style={{ borderColor: `${entry.accent}88`, color: entry.accent }}
            >
              HP {entry.stats.health} · {canFly ? 'FLIGHT MODE' : isLeaper ? 'SUPER LEAP' : '44×44 WORLD'}
            </div>
          </div>

          {/* Center Crosshair */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white" />
                <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white" />
              </div>
            </div>
          )}

          {/* Ready Overlay */}
          {status === 'ready' && (
            <div className="absolute inset-0 bg-[#05070e]/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="dungeons-card max-w-md w-full p-6 text-center space-y-4">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 border font-pixel-ui text-[10px] uppercase"
                  style={{ borderColor: entry.accent, color: entry.accent }}
                >
                  <Eye className="w-3.5 h-3.5" /> FIRST-PERSON MOB POV
                </div>
                <h2 className="font-pixel-title text-xl text-white">
                  BECOME {entry.name.toUpperCase()}
                </h2>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">
                  See the expanded <strong className="text-[#9dff4d]">44×44 {arenaBiome.toUpperCase()}</strong>{' '}
                  world from {entry.name}&apos;s authentic{' '}
                  <strong style={{ color: entry.accent }}>{eyeHeight.toFixed(2)}m</strong> eye height.
                  {canFly
                    ? ' Use SPACE & SHIFT to soar through the sky!'
                    : ' Explore buildings, right-click wooden doors, swim in water, and unleash your ability!'}
                </p>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setStatus('playing');
                    apiRef.current.lockPointer();
                  }}
                  className="mc-btn mc-btn-green w-full py-3 text-xs flex items-center justify-center gap-2"
                >
                  <Wind className="w-4 h-4" />
                  ENTER {entry.name.toUpperCase()} POV
                </button>
              </div>
            </div>
          )}

          {/* Bottom Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#090b14]/90 border-2 border-[#334155] p-1.5">
            {(
              [
                { slot: 1, label: ability.name, icon: Sparkles },
                { slot: 2, label: 'Mob Senses', icon: Radar },
                { slot: 3, label: 'Mob Call', icon: Eye },
                { slot: 4, label: 'Open Door', icon: DoorOpen },
              ] as const
            ).map(({ slot, label, icon: Icon }) => (
              <button
                key={slot}
                onClick={() => {
                  setSelectedSlot(slot);
                  if (status === 'playing') apiRef.current.useItem();
                }}
                className={`px-3 py-1.5 border font-pixel-ui text-[10px] inline-flex items-center gap-1.5 transition-colors ${
                  selectedSlot === slot
                    ? 'bg-[#2a5422] border-[#9dff4d] text-white'
                    : 'bg-[#111827] border-[#263244] text-[#94a3b8] hover:text-white'
                }`}
              >
                <span className="text-[#e8a848]">{slot}</span>
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
