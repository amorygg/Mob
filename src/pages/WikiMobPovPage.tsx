import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as THREE from 'three';
import {
  Eye,
  EyeOff,
  Compass,
  RotateCcw,
  Sparkles,
  Radar,
  DoorOpen,
  Wind,
  BookOpen,
  Activity,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { WIKI_MOB_MAP, WikiMobEntry } from '../data/mobs/wikiMobs';
import { getMobPovSkillProfile } from '../data/mobs/mobSkills';
import { BIOME_INFO } from '../data/mobs/catalog';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures, getPixelShadedTexture } from '../game/textures/voxelTextures';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { createVillagerRig } from '../game/models/villagerRig';
import { createEndermanRig } from '../game/models/endermanRig';
import { createSkeletonRig } from '../game/models/skeletonRig';
import { createWikiMobRig } from '../game/models/wikiMobRig';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

const PURE_WATER_MOBS = new Set([
  'cod',
  'salmon',
  'tropical-fish',
  'pufferfish',
  'squid',
  'glow-squid',
  'dolphin',
  'axolotl',
  'turtle',
  'tadpole',
  'guardian',
  'elder-guardian',
]);

function pickArenaForWikiMob(entry: WikiMobEntry): ArenaBiome {
  if (PURE_WATER_MOBS.has(entry.id)) return 'ocean';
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

function getSkyTheme(arenaBiome: ArenaBiome, visionMode: string) {
  if (visionMode === 'blind-sculk') {
    // Authentic Warden 100% Blindness: pure pitch-black void — zero visual block sight!
    return { bg: '#000000', fog: 0x000000, fogDensity: 0.72, sky: 0x000000, ground: 0x000000, sun: 0x000000 };
  }
  if (visionMode === 'underwater-clear' && arenaBiome === 'ocean') {
    // Crystal-clear underwater aquatic sight for Fish, Dolphins, Squid, Guardians, Axolotls, Turtles & Tadpoles!
    return { bg: '#1687ab', fog: 0x1687ab, fogDensity: 0.011, sky: 0x99f6ff, ground: 0x195e75, sun: 0xf0fdff };
  }
  if (visionMode === 'pale-fog') {
    return { bg: '#1e2024', fog: 0x1e2024, fogDensity: 0.044, sky: 0xa8a29e, ground: 0x1c1917, sun: 0xfdba74 };
  }
  if (visionMode === 'night-vision') {
    return { bg: '#132436', fog: 0x132436, fogDensity: 0.012, sky: 0xbae6fd, ground: 0x334155, sun: 0xf8fafc };
  }
  switch (arenaBiome) {
    case 'end':
      return { bg: '#110821', fog: 0x110821, fogDensity: 0.022, sky: 0xc084fc, ground: 0x1e1136, sun: 0xf5d0fe };
    case 'nether':
      return { bg: '#240a0c', fog: 0x240a0c, fogDensity: 0.022, sky: 0xfca5a5, ground: 0x3b120e, sun: 0xfb923c };
    case 'cave':
      return { bg: '#070c12', fog: 0x070c12, fogDensity: 0.036, sky: 0x38bdf8, ground: 0x0f1620, sun: 0x7dd3fc };
    case 'trial':
      return { bg: '#101b24', fog: 0x101b24, fogDensity: 0.024, sky: 0x7dd3fc, ground: 0x241d17, sun: 0xfdba74 };
    case 'ocean':
      return { bg: '#0b2b3d', fog: 0x0b2b3d, fogDensity: 0.018, sky: 0x67e8f9, ground: 0x0f2d3b, sun: 0xe0f2fe };
    case 'desert':
      return { bg: '#382a18', fog: 0x382a18, fogDensity: 0.018, sky: 0xfde68a, ground: 0x5c4322, sun: 0xfffbeb };
    case 'snowy':
      return { bg: '#16283d', fog: 0x16283d, fogDensity: 0.018, sky: 0xbae6fd, ground: 0x283e54, sun: 0xe0f2fe };
    case 'swamp':
      return { bg: '#122018', fog: 0x122018, fogDensity: 0.024, sky: 0xa3e635, ground: 0x1d2b1c, sun: 0xd9f99d };
    default:
      return { bg: '#182b3e', fog: 0x182b3e, fogDensity: 0.018, sky: 0x93c5fd, ground: 0x1f3622, sun: 0xfef3c7 };
  }
}

export function WikiMobPovPage() {
  const { id } = useParams<{ id: string }>();
  const entry: WikiMobEntry = (id && WIKI_MOB_MAP[id]) || WIKI_MOB_MAP.warden;
  const arenaBiome = useMemo(() => pickArenaForWikiMob(entry), [entry]);
  const profile = useMemo(() => getMobPovSkillProfile(entry), [entry]);
  const eyeHeight = THREE.MathUtils.clamp(entry.stats.eyeHeight || entry.stats.height * 0.86, 0.32, 2.75);
  const isBlindWarden = profile.visionMode === 'blind-sculk';

  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const [status, setStatus] = useState<'ready' | 'playing'>('ready');
  const [selectedSlot, setSelectedSlot] = useState<1 | 2 | 3 | 4>(1);
  const [sensesOn, setSensesOn] = useState(false);
  const [submerged, setSubmerged] = useState(false);
  const [isClimbing, setIsClimbing] = useState(false);
  const [isCurled, setIsCurled] = useState(false);
  const [isInvisible, setIsInvisible] = useState(false);
  const [fatigueFlash, setFatigueFlash] = useState(false);
  const [cooldownPct, setCooldownPct] = useState(0);
  const [wardenBpm, setWardenBpm] = useState(64);
  const [sonarAlert, setSonarAlert] = useState<string | null>(null);
  const [log, setLog] = useState(
    isBlindWarden
      ? 'You are 100% BLIND! Listen for footsteps, press [2] Sniff Sonar to sense mobs through darkness, and [CLICK / 1] for Sonic Boom!'
      : `Experience ${entry.name}'s true ${eyeHeight.toFixed(2)}m POV (${profile.skillName}) in a 44×44 ${arenaBiome.toUpperCase()} world!`
  );
  const [runKey, setRunKey] = useState(0);

  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockFactRef = useRef(unlockFact);
  unlockFactRef.current = unlockFact;

  const statusRef = useRef(status);
  statusRef.current = status;
  const slotRef = useRef(selectedSlot);
  slotRef.current = selectedSlot;

  const apiRef = useRef({
    useItem: () => {},
    toggleDoor: () => {},
    lockPointer: () => {},
  });

  // Reset UI cleanly only when mob id actually changes
  useEffect(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setSelectedSlot(1);
    slotRef.current = 1;
    setSensesOn(false);
    setSubmerged(false);
    setIsClimbing(false);
    setIsCurled(false);
    setIsInvisible(false);
    setCooldownPct(0);
    setSonarAlert(null);
    setLog(
      profile.visionMode === 'blind-sculk'
        ? 'You are 100% BLIND! Listen for footsteps, press [2] Sniff Sonar to sense mobs through darkness, and [CLICK / 1] for Sonic Boom!'
        : `Experience ${entry.name}'s true ${eyeHeight.toFixed(2)}m POV (${profile.skillName}) in a 44×44 ${arenaBiome.toUpperCase()} world!`
    );
  }, [entry.id, entry.name, eyeHeight, arenaBiome, profile.skillName, profile.visionMode]);

  const restart = useCallback(() => {
    setStatus('ready');
    statusRef.current = 'ready';
    setSelectedSlot(1);
    slotRef.current = 1;
    setSensesOn(false);
    setSubmerged(false);
    setIsClimbing(false);
    setIsCurled(false);
    setIsInvisible(false);
    setCooldownPct(0);
    setRunKey((k) => k + 1);
  }, []);

  // CRITICAL: Depend ONLY on stable primitive [entry.id, runKey] so clicking/HUD updates NEVER remount the 3D scene!
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const currentEntry = WIKI_MOB_MAP[entry.id] || WIKI_MOB_MAP.warden;
    const currentBiome = pickArenaForWikiMob(currentEntry);
    const skill = getMobPovSkillProfile(currentEntry);
    const mobEyeH = THREE.MathUtils.clamp(
      currentEntry.stats.eyeHeight || currentEntry.stats.height * 0.86,
      0.32,
      2.75
    );
    const blindMode = skill.visionMode === 'blind-sculk';

    const w = container.clientWidth || 920;
    const h = container.clientHeight || 560;
    const sky = getSkyTheme(currentBiome, skill.visionMode);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sky.bg);
    const fog = new THREE.FogExp2(sky.fog, sky.fogDensity);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(74, w / h, 0.08, 85);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemiIntensity = blindMode
      ? 0.0
      : skill.visionMode === 'underwater-clear'
        ? 1.32
        : skill.visionMode === 'night-vision'
          ? 1.28
          : 0.9;
    const sunIntensity = blindMode
      ? 0.0
      : skill.visionMode === 'underwater-clear'
        ? 1.15
        : skill.visionMode === 'night-vision'
          ? 0.95
          : 0.84;
    scene.add(new THREE.HemisphereLight(sky.sky, sky.ground, hemiIntensity));
    const sun = new THREE.DirectionalLight(sky.sun, sunIntensity);
    sun.position.set(18, 24, 14);
    scene.add(sun);

    let personalLight: THREE.PointLight | null = null;
    if (!blindMode && (currentBiome === 'cave' || currentBiome === 'trial' || skill.visionMode === 'night-vision')) {
      personalLight = new THREE.PointLight(
        skill.visionMode === 'night-vision' ? 0xe0f2fe : currentEntry.model.accent,
        skill.visionMode === 'night-vision' ? 1.9 : 1.7,
        skill.visionMode === 'night-vision' ? 24 : 16
      );
      personalLight.position.set(0.2, 0, -0.4);
      camera.add(personalLight);
    }

    // Anatomy-accurate First-Person Viewmodel (NO fake Steve hands on dragons, quadrupeds, or aquatics!)
    const vmGroup = new THREE.Group();
    const vmMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(currentEntry.model.primary, 'stone', 877),
    });
    const vmSecMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(currentEntry.model.secondary, 'stone', 879),
    });
    const vmAccMat = new THREE.MeshLambertMaterial({
      map: getPixelShadedTexture(currentEntry.model.accent, 'stone', 878),
      emissive: currentEntry.model.accent,
      emissiveIntensity: 0.5,
    });

    let updateViewmodel = (_elapsed: number, _moveAmt: number, _swing: number) => {};
    let frogTongueMesh: THREE.Mesh | null = null;

    if (currentEntry.id === 'ender-dragon') {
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
    } else if (currentEntry.id === 'wither') {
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
      currentEntry.id === 'phantom' ||
      currentEntry.id === 'bat' ||
      currentEntry.id === 'bee' ||
      currentEntry.id === 'parrot' ||
      currentEntry.id === 'chicken'
    ) {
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

      if (currentEntry.id === 'chicken' || currentEntry.id === 'parrot') {
        const beak = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.07, 0.2),
          new THREE.MeshLambertMaterial({ color: currentEntry.id === 'chicken' ? 0xf59e0b : 0x334155 })
        );
        beak.position.set(0, -0.36, -0.62);
        vmGroup.add(beak);
      }
      const freq = currentEntry.id === 'bee' || currentEntry.id === 'bat' ? 16 : 6;
      updateViewmodel = (t, _mv, sw) => {
        const flap = Math.sin(t * freq) * (0.4 + sw * 0.3);
        wingL.rotation.z = flap;
        wingR.rotation.z = -flap;
      };
    } else if (currentEntry.id === 'blaze' || currentEntry.id === 'breeze') {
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
    } else if (currentEntry.id === 'frog') {
      // Extending 3D pink Frog tongue!
      frogTongueMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 1.0),
        new THREE.MeshBasicMaterial({ color: 0xf472b6 })
      );
      frogTongueMesh.position.set(0, -0.22, -0.8);
      frogTongueMesh.visible = false;
      vmGroup.add(frogTongueMesh);
      updateViewmodel = (_t, _mv, sw) => {
        if (!frogTongueMesh) return;
        const ext = Math.sin(sw * Math.PI);
        frogTongueMesh.visible = ext > 0.05;
        frogTongueMesh.scale.z = 0.2 + ext * 3.8;
        frogTongueMesh.position.z = -0.4 - ext * 1.9;
      };
    } else if (currentEntry.model.archetype === 'arachnid') {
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
    } else if (currentEntry.model.archetype === 'biped' || currentEntry.id === 'allay' || currentEntry.id === 'vex') {
      const isStick = currentEntry.id === 'snow-golem';
      const isWarden = currentEntry.id === 'warden';
      const armW = isStick ? 0.06 : isWarden ? 0.19 : 0.13;
      const armMat = isStick
        ? new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
        : isWarden
          ? new THREE.MeshBasicMaterial({ map: getPixelShadedTexture(0x0f3b42, 'stone', 877), fog: false })
          : currentEntry.id === 'piglin' || currentEntry.id === 'piglin-brute'
            ? new THREE.MeshLambertMaterial({ map: getPixelShadedTexture(0xe8a88a, 'skin', 899) })
            : vmMat;
      const limbL = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.44, armW), armMat);
      limbL.position.set(-0.44, -0.34, -0.58);
      limbL.rotation.set(-0.45, 0.15, -0.1);
      const limbR = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.44, armW), armMat);
      limbR.position.set(0.44, -0.34, -0.58);
      limbR.rotation.set(-0.45, -0.15, 0.1);
      if (isWarden || currentEntry.id === 'evoker' || currentEntry.id === 'allay') {
        const tipMat = isWarden
          ? new THREE.MeshBasicMaterial({ color: 0x2dd4bf, fog: false })
          : vmAccMat;
        const auraTip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), tipMat);
        auraTip.position.set(0, 0.23, 0);
        limbR.add(auraTip);
        if (isWarden) {
          const auraL = auraTip.clone();
          limbL.add(auraL);
        }
      }
      vmGroup.add(limbL, limbR);
      updateViewmodel = (t, mv, sw) => {
        const bob = Math.sin(t * 7.8) * 0.03 * mv;
        limbL.position.y = -0.34 + bob + (isWarden ? Math.sin(sw * Math.PI) * 0.14 : 0);
        limbR.position.y = -0.34 - bob + Math.sin(sw * Math.PI) * 0.18;
        limbR.rotation.x = -0.45 - Math.sin(sw * Math.PI) * 0.85;
        if (isWarden) limbL.rotation.x = -0.45 - Math.sin(sw * Math.PI) * 0.72;
      };
    }

    camera.add(vmGroup);
    scene.add(camera);

    const arena = createBiomeArena(currentBiome);
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(
      arena.grid,
      tex as unknown as Record<string, THREE.CanvasTexture>,
      blindMode ? 0.0 : 0.82
    );
    // True Warden Blindness: blocks, doors & decor are 100% invisible — ONLY sound vibrations & sonar exist!
    worldGroup.visible = !blindMode;
    scene.add(worldGroup);
    arena.doors.forEach((d) => {
      d.mesh.visible = !blindMode;
      scene.add(d.mesh);
    });
    arena.decorGroup.visible = !blindMode;
    scene.add(arena.decorGroup);

    const atmosphere = createArenaAtmosphere(scene, blindMode ? [] : arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // ============== 3D PROJECTILES, BEAMS, FANGS & SCULK SONAR RINGS ==============
    interface SkillProjectile {
      mesh: THREE.Object3D;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      color: number;
      radius: number;
      gravity: number;
      life: number;
      kind: 'orb' | 'bolt' | 'wind' | 'homing' | 'breath' | 'potion';
    }
    const projectiles: SkillProjectile[] = [];

    interface ExpandingRing {
      mesh: THREE.Mesh;
      life: number;
      maxLife: number;
      expandSpeed: number;
      isVertical?: boolean;
    }
    const rings: ExpandingRing[] = [];

    const spawnSonarRing = (origin: THREE.Vector3, colorHex: number, maxLife = 1.25, speed = 5.5) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        fog: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.38, 28), mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(origin.x, Math.max(2.06, origin.y + 0.08), origin.z);
      scene.add(ring);
      rings.push({ mesh: ring, life: maxLife, maxLife, expandSpeed: speed });
    };

    interface TempEffectMesh {
      mesh: THREE.Object3D;
      life: number;
      maxLife: number;
      onUpdate?: (prog: number) => void;
    }
    const tempEffects: TempEffectMesh[] = [];

    // Spawn habitat NPC companions inside the 44x44 arena (+ acoustic sonar beacons for Blind Warden!)
    interface HabitatNpc {
      id: string;
      root: THREE.Group;
      sonarBeacon: THREE.Mesh;
      sonarLitTimer: number;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      yaw: number;
      anchor: THREE.Vector3;
      radius: number;
      speed: number;
      phase: number;
      stepSoundAccum: number;
      update: (t: number, walk: number) => void;
    }
    const npcs: HabitatNpc[] = [];

    const makeSonarBeacon = (heightScale = 1.8) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, heightScale, 0.82),
        new THREE.MeshBasicMaterial({
          color: 0x2dd4bf,
          wireframe: true,
          transparent: true,
          opacity: 0,
          fog: false,
          depthTest: false,
        })
      );
      b.position.y = heightScale * 0.5;
      b.visible = false;
      return b;
    };

    // Anchor NPC matched to biome
    if (currentBiome === 'end') {
      const endermanNpc = createEndermanRig(1.0);
      const beacon = makeSonarBeacon(2.7);
      endermanNpc.root.add(beacon);
      endermanNpc.root.position.set(15.5, 2.0, 10.5);
      scene.add(endermanNpc.root);
      npcs.push({
        id: 'enderman',
        root: endermanNpc.root,
        sonarBeacon: beacon,
        sonarLitTimer: 0,
        pos: new THREE.Vector3(15.5, 2.0, 10.5),
        vel: new THREE.Vector3(),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 10.5),
        radius: 2.8,
        speed: 0.55,
        phase: 0,
        stepSoundAccum: 0,
        update: (t, wk) => endermanNpc.updatePose({ elapsed: t, walking: wk }),
      });
    } else if (currentBiome === 'nether') {
      const witherSkelNpc = createSkeletonRig(1.0, 'wither');
      const beacon = makeSonarBeacon(2.3);
      witherSkelNpc.root.add(beacon);
      witherSkelNpc.root.position.set(15.5, 2.0, 12.5);
      scene.add(witherSkelNpc.root);
      npcs.push({
        id: 'wither-skeleton',
        root: witherSkelNpc.root,
        sonarBeacon: beacon,
        sonarLitTimer: 0,
        pos: new THREE.Vector3(15.5, 2.0, 12.5),
        vel: new THREE.Vector3(),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 12.5),
        radius: 2.4,
        speed: 0.6,
        phase: 0,
        stepSoundAccum: 0,
        update: (t, wk) => witherSkelNpc.updatePose({ elapsed: t, walking: wk, aiming: 0.4 }),
      });
    } else if (currentBiome === 'trial') {
      const boggedNpc = createSkeletonRig(1.0, 'bogged');
      const beacon = makeSonarBeacon(2.0);
      boggedNpc.root.add(beacon);
      boggedNpc.root.position.set(15.5, 2.0, 12.5);
      scene.add(boggedNpc.root);
      npcs.push({
        id: 'bogged',
        root: boggedNpc.root,
        sonarBeacon: beacon,
        sonarLitTimer: 0,
        pos: new THREE.Vector3(15.5, 2.0, 12.5),
        vel: new THREE.Vector3(),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 12.5),
        radius: 2.2,
        speed: 0.6,
        phase: 0,
        stepSoundAccum: 0,
        update: (t, wk) => boggedNpc.updatePose({ elapsed: t, walking: wk, aiming: 0.55 }),
      });
    } else if (currentBiome !== 'cave' && currentBiome !== 'ocean') {
      const villagerNpc = createVillagerRig(1.0, 'librarian');
      const beacon = makeSonarBeacon(1.95);
      villagerNpc.root.add(beacon);
      villagerNpc.root.position.set(15.5, 2.0, 7.5);
      scene.add(villagerNpc.root);
      npcs.push({
        id: 'villager',
        root: villagerNpc.root,
        sonarBeacon: beacon,
        sonarLitTimer: 0,
        pos: new THREE.Vector3(15.5, 2.0, 7.5),
        vel: new THREE.Vector3(),
        yaw: 0,
        anchor: new THREE.Vector3(15.5, 2.0, 7.5),
        radius: 1.4,
        speed: 0.65,
        phase: 0,
        stepSoundAccum: 0,
        update: (t, wk) => villagerNpc.updatePose({ elapsed: t, walking: wk }),
      });
    }

    const peerIds =
      currentBiome === 'trial'
        ? ['breeze', 'skeleton-horse']
        : currentBiome === 'cave'
          ? currentEntry.id === 'warden'
            ? ['cave-spider', 'axolotl', 'bat']
            : ['warden', 'axolotl']
          : currentBiome === 'nether'
            ? ['piglin', 'blaze']
            : currentBiome === 'end'
              ? ['shulker', 'endermite']
              : currentBiome === 'ocean'
                ? ['guardian', 'dolphin', 'tropical-fish']
                : currentBiome === 'desert'
                  ? ['camel', 'rabbit']
                  : currentBiome === 'snowy'
                    ? ['polar-bear', 'snow-golem']
                    : currentBiome === 'swamp'
                      ? ['witch', 'frog']
                      : currentBiome === 'jungle'
                        ? ['panda', 'ocelot']
                        : ['fox', 'bee'];

    const peerAnchors = [
      new THREE.Vector3(23.0, 2.0, 20.5),
      new THREE.Vector3(11.0, 2.0, 24.0),
      new THREE.Vector3(18.5, 2.0, 12.0),
    ];

    peerIds.forEach((pid, idx) => {
      const pe = WIKI_MOB_MAP[pid];
      if (!pe) return;
      const rig = createWikiMobRig(pe.model, pid);
      const beacon = makeSonarBeacon(Math.max(1.0, pe.stats.height));
      if (blindMode) {
        // Warden CANNOT see mobs with eyes — hide solid body meshes so ONLY acoustic sonar silhouettes appear!
        rig.root.children.forEach((c) => {
          c.visible = false;
        });
      }
      rig.root.add(beacon);
      const anchor = (peerAnchors[idx] || new THREE.Vector3(20, 2, 22)).clone();
      rig.root.position.copy(anchor);
      scene.add(rig.root);
      npcs.push({
        id: pid,
        root: rig.root,
        sonarBeacon: beacon,
        sonarLitTimer: 0,
        pos: anchor.clone(),
        vel: new THREE.Vector3(),
        yaw: 0,
        anchor,
        radius: 3.4,
        speed: 0.6 + idx * 0.18,
        phase: idx * 2.1,
        stepSoundAccum: idx * 0.5,
        update: (t, wk) => rig.updatePose({ elapsed: t, walking: wk, action: false }),
      });
    });

    // Player movement & camera state (aquatic mobs start actively swimming mid-water in the deep ocean!)
    const pos = new THREE.Vector3(15.5, skill.canFly ? 3.4 : currentBiome === 'ocean' ? 3.2 : 2.0, 18.5);
    const vel = new THREE.Vector3();
    let onGround = !skill.canFly && currentBiome !== 'ocean';
    let wasInWater = currentBiome === 'ocean';
    let lastSubmerged = false;
    let lastClimbing = false;
    let swingAnim = 0;
    let walkBob = 0;
    let smoothRoll = 0;
    let landDip = 0;
    let smoothFov = 74;
    let sensesActive = false;
    let curledActive = false;
    let invisibleActive = false;
    let speedBoostTimer = 0;
    let skillCd = 0;
    let heartbeatAccum = 0;
    let footstepSonarAccum = 0;
    let sonarFlashTimer = 0;
    let hudSyncAccum = 0;

    const handleToggleDoor = () => {
      const res = arena.toggleNearestDoor(pos, 4.6);
      if (res === 'opened') {
        soundEngine.playDoorToggle(true);
        if (blindMode) spawnSonarRing(pos, 0x2dd4bf, 1.3, 6.0);
        setLog('🚪 Opened Wooden Door cleanly! Right-Click again to close it.');
      } else if (res === 'closed') {
        soundEngine.playDoorToggle(false);
        if (blindMode) spawnSonarRing(pos, 0x2dd4bf, 1.3, 6.0);
        setLog('🚪 Closed Wooden Door behind you!');
      } else if (res === 'iron_locked') {
        soundEngine.playShieldBlock();
        setLog('🔒 Iron Doors cannot be opened by hand — look for a Wooden Door!');
      } else {
        setLog('Walk closer to any building Wooden Door and Right-Click (or press E) to open it!');
      }
    };

    const spawnProjectile = (
      origin: THREE.Vector3,
      dir: THREE.Vector3,
      speed: number,
      color: number,
      size: number,
      gravity: number,
      kind: SkillProjectile['kind']
    ) => {
      const geo =
        kind === 'bolt'
          ? new THREE.BoxGeometry(0.06, 0.06, 0.55)
          : new THREE.BoxGeometry(size, size, size);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color, fog: !blindMode })
      );
      mesh.position.copy(origin);
      mesh.lookAt(origin.clone().add(dir));
      scene.add(mesh);
      projectiles.push({
        mesh,
        pos: origin.clone(),
        vel: dir.clone().multiplyScalar(speed),
        color,
        radius: Math.max(0.4, size),
        gravity,
        life: 4.5,
        kind,
      });
    };

    const triggerSignatureSkill = () => {
      if (skillCd > 0) return;
      skillCd = skill.skillCooldown;
      swingAnim = 1.0;

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const flatForward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw)).normalize();
      const eyeOrigin = pos.clone().add(new THREE.Vector3(0, mobEyeH * 0.85, 0));

      switch (skill.skillKind) {
        case 'sonic-boom': {
          // WARDEN: Piercing 20-block glowing cyan ring-tunnel straight through solid walls!
          soundEngine.playSonicBoom();
          sonarFlashTimer = 1.4;
          for (let i = 1; i <= 12; i++) {
            const rp = eyeOrigin.clone().addScaledVector(forward, i * 1.55);
            const rMat = new THREE.MeshBasicMaterial({
              color: 0x2dd4bf,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.95,
              fog: false,
            });
            const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.52, 20), rMat);
            rMesh.position.copy(rp);
            rMesh.lookAt(rp.clone().add(forward));
            scene.add(rMesh);
            tempEffects.push({
              mesh: rMesh,
              life: 0.72,
              maxLife: 0.72,
              onUpdate: (p) => {
                rMesh.scale.setScalar(1 + p * 1.15);
                rMat.opacity = (1 - p) * 0.95;
              },
            });
          }
          // Knockback & illuminate any NPC intersected by the Sonic Boom beam (even through walls!)
          let hitNames: string[] = [];
          for (const npc of npcs) {
            const toNpc = npc.pos.clone().add(new THREE.Vector3(0, 0.9, 0)).sub(eyeOrigin);
            const proj = toNpc.dot(forward);
            if (proj > 0 && proj < 20) {
              const perp = toNpc.clone().addScaledVector(forward, -proj).length();
              if (perp < 2.2) {
                npc.vel.addScaledVector(flatForward, 10.5);
                npc.sonarLitTimer = 5.0;
                spawnSonarRing(npc.pos, 0x5eead4, 1.5, 6.5);
                hitNames.push(npc.id);
              }
            }
          }
          setSonarAlert(
            hitNames.length > 0
              ? `SONIC BOOM STRUCK ${hitNames.join(', ').toUpperCase()} THROUGH WALLS!`
              : 'SONIC BOOM BEAM FIRED (20 BLOCKS)'
          );
          break;
        }
        case 'wind-charge': {
          soundEngine.playWindCharge();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.6), forward, 20, 0xc7d2fe, 0.3, 0, 'wind');
          // Wind recoil boost jump!
          vel.y = Math.max(vel.y, 9.8);
          vel.addScaledVector(flatForward, 3.2);
          onGround = false;
          // Also flip any wooden door within 6 blocks (real Breeze Wind Charge mechanic!)
          const doorRes = arena.toggleNearestDoor(pos, 6.2);
          if (doorRes === 'opened' || doorRes === 'closed') soundEngine.playDoorToggle(doorRes === 'opened');
          break;
        }
        case 'fireball-volley': {
          soundEngine.playBurnSizzle();
          for (let i = -1; i <= 1; i++) {
            const spread = forward.clone().add(new THREE.Vector3(i * 0.08, (Math.random() - 0.5) * 0.04, 0)).normalize();
            spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.6), spread, 19, 0xf97316, 0.24, 0.5, 'orb');
          }
          break;
        }
        case 'giant-fireball': {
          soundEngine.playExplosion();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.9), forward, 15, 0xff5a1f, 0.56, 0, 'orb');
          break;
        }
        case 'dragon-breath': {
          soundEngine.playEnderScream();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 1.0), forward, 17, 0xe879f9, 0.44, 2.2, 'breath');
          break;
        }
        case 'wither-skulls': {
          soundEngine.playExplosion();
          [-0.14, 0, 0.14].forEach((offset, idx) => {
            const d = forward.clone().add(new THREE.Vector3(offset, 0, 0)).normalize();
            spawnProjectile(
              eyeOrigin.clone().addScaledVector(forward, 0.7),
              d,
              18,
              idx === 1 ? 0x38bdf8 : 0x334155,
              0.32,
              0,
              'orb'
            );
          });
          break;
        }
        case 'shulker-bullet': {
          soundEngine.playEnderTeleport();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.6), forward, 11, 0xf5d0fe, 0.24, 0, 'homing');
          break;
        }
        case 'evoker-fangs': {
          soundEngine.playCureChime();
          for (let i = 1; i <= 6; i++) {
            const fp = pos.clone().addScaledVector(flatForward, i * 1.45);
            const fy = arena.getFloorHeight(fp.x, pos.y + 1, fp.z);
            const fang = new THREE.Mesh(
              new THREE.BoxGeometry(0.32, 0.75, 0.32),
              new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x22c55e, emissiveIntensity: 0.4 })
            );
            fang.position.set(fp.x, fy + 0.35, fp.z);
            scene.add(fang);
            tempEffects.push({
              mesh: fang,
              life: 0.75 + i * 0.06,
              maxLife: 0.75 + i * 0.06,
              onUpdate: (p) => {
                fang.scale.y = Math.max(0.05, Math.sin(p * Math.PI) * 1.4);
              },
            });
            particles.burst(new THREE.Vector3(fp.x, fy + 0.5, fp.z), 0x22c55e, 6, 3.0);
          }
          break;
        }
        case 'prismarine-laser':
        case 'mining-fatigue': {
          soundEngine.playLaserCharge();
          const len = 14;
          const beamMat = new THREE.MeshBasicMaterial({
            color: skill.skillKind === 'mining-fatigue' ? 0xf87171 : 0x22d3ee,
            transparent: true,
            opacity: 0.9,
          });
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6), beamMat);
          beam.position.copy(eyeOrigin.clone().addScaledVector(forward, len * 0.5));
          beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), forward);
          scene.add(beam);
          tempEffects.push({
            mesh: beam,
            life: 0.55,
            maxLife: 0.55,
            onUpdate: (p) => {
              beamMat.opacity = 1 - p;
            },
          });
          particles.burst(eyeOrigin.clone().addScaledVector(forward, 4.5), skill.skillColor, 18, 4.5);
          if (skill.skillKind === 'mining-fatigue') {
            setFatigueFlash(true);
            setTimeout(() => setFatigueFlash(false), 650);
          }
          break;
        }
        case 'splash-potion': {
          soundEngine.playBowTwang(0.7);
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.5), forward, 14, 0xa855f7, 0.22, 12, 'potion');
          break;
        }
        case 'crossbow-bolt': {
          soundEngine.playBowTwang(1.1);
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.6), forward, 26, skill.skillColor, 0.14, 6.5, 'bolt');
          break;
        }
        case 'snowball-volley': {
          soundEngine.playBowTwang(0.65);
          [-0.06, 0, 0.06].forEach((off) => {
            const d = forward.clone().add(new THREE.Vector3(off, 0.02, 0)).normalize();
            spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.5), d, 21, 0xf0f9ff, 0.16, 9.5, 'orb');
          });
          break;
        }
        case 'llama-spit': {
          soundEngine.playWaterSplash();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.6), forward, 18, 0xf8fafc, 0.18, 7.5, 'orb');
          break;
        }
        case 'egg-toss': {
          soundEngine.playClick();
          spawnProjectile(eyeOrigin.clone().addScaledVector(forward, 0.5), forward, 14, 0xfef08a, 0.18, 12, 'orb');
          break;
        }
        case 'tongue-leap': {
          soundEngine.playWaterSplash();
          vel.y = skill.superJumpVel;
          vel.addScaledVector(flatForward, 4.2);
          onGround = false;
          particles.burst(eyeOrigin.clone().addScaledVector(forward, 2.8), 0xf472b6, 12, 3.8);
          break;
        }
        case 'camel-dash': {
          soundEngine.playWindCharge();
          vel.addScaledVector(flatForward, 15.5);
          vel.y = Math.max(vel.y, 4.2);
          onGround = false;
          speedBoostTimer = 1.2;
          particles.burst(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xe8b968, 18, 5.2);
          break;
        }
        case 'ram-charge':
        case 'axe-cleave':
        case 'pounce-dash': {
          soundEngine.playGolemSlam();
          vel.addScaledVector(flatForward, skill.skillKind === 'pounce-dash' ? 9.5 : 11.5);
          if (skill.skillKind === 'pounce-dash' && !skill.canFly && onGround) {
            vel.y = Math.max(vel.y, skill.superJumpVel * 0.85);
            onGround = false;
          }
          particles.burst(eyeOrigin.clone().addScaledVector(forward, 2.2), skill.skillColor, 20, 5.5);
          for (const npc of npcs) {
            if (npc.pos.distanceTo(pos) < 5.5) {
              npc.vel.addScaledVector(flatForward, 9.5);
            }
          }
          break;
        }
        case 'ink-jet': {
          soundEngine.playWaterSplash();
          particles.burst(pos.clone().add(new THREE.Vector3(0, 0.8, 0)), skill.skillColor, 32, 5.5, 1.5);
          vel.addScaledVector(flatForward, -9.5);
          speedBoostTimer = 1.4;
          break;
        }
        case 'spike-nova': {
          soundEngine.playHit();
          spawnSonarRing(pos, 0xfacc15, 0.9, 6.5);
          particles.burst(pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x84cc16, 28, 6.0);
          break;
        }
        case 'shell-curl': {
          curledActive = !curledActive;
          setIsCurled(curledActive);
          soundEngine.playShieldBlock();
          particles.burst(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), skill.skillColor, 12, 3.0);
          break;
        }
        case 'invisibility': {
          invisibleActive = !invisibleActive;
          setIsInvisible(invisibleActive);
          soundEngine.playCureChime();
          particles.burst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xbae6fd, 18, 3.5);
          break;
        }
        case 'shadow-blink': {
          soundEngine.playEnderTeleport();
          const blinkTarget = pos.clone().addScaledVector(flatForward, 6.5);
          blinkTarget.x = THREE.MathUtils.clamp(blinkTarget.x, 2, arena.size - 2);
          blinkTarget.z = THREE.MathUtils.clamp(blinkTarget.z, 2, arena.size - 2);
          if (!arena.isWalkableCollision(blinkTarget.x, pos.y, blinkTarget.z, 0.24, currentEntry.stats.height)) {
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xf97316, 16, 4.5);
            pos.x = blinkTarget.x;
            pos.z = blinkTarget.z;
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xfb923c, 18, 4.5);
          }
          break;
        }
        case 'sonar-pulse': {
          soundEngine.playCureChime();
          spawnSonarRing(pos, skill.skillColor, 1.6, 9.0);
          npcs.forEach((n) => {
            n.sonarLitTimer = 4.5;
            spawnSonarRing(n.pos, skill.skillColor, 1.3, 4.5);
          });
          particles.burst(eyeOrigin.clone().addScaledVector(forward, 1.8), skill.skillColor, 18, 4.5);
          break;
        }
        case 'slime-slam': {
          soundEngine.playGolemSlam();
          vel.y = skill.superJumpVel;
          onGround = false;
          spawnSonarRing(pos, skill.skillColor, 0.85, 6.5);
          particles.burst(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), skill.skillColor, 22, 5.2);
          break;
        }
        default: {
          soundEngine.playCureChime();
          speedBoostTimer = 2.2;
          vel.addScaledVector(flatForward, 6.2);
          particles.burst(eyeOrigin.clone().addScaledVector(forward, 2.0), skill.skillColor, 18, 4.8);
          break;
        }
      }

      if (currentEntry.funFacts[0]) unlockFactRef.current(currentEntry.funFacts[0].id);
      setLog(`✨ ${skill.skillName}: ${skill.skillDesc}`);
    };

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;

      if (slot === 1) {
        triggerSignatureSkill();
      } else if (slot === 2) {
        if (blindMode) {
          // Warden Slot 2: SNIFF & SCULK SONAR (reveals every mob through pitch-black darkness!)
          soundEngine.playWardenHeartbeat(1.5);
          sonarFlashTimer = 2.2;
          spawnSonarRing(pos, 0x2dd4bf, 2.0, 11.5);
          npcs.forEach((npc) => {
            npc.sonarLitTimer = 5.5;
            spawnSonarRing(npc.pos, 0x5eead4, 1.6, 5.0);
          });
          setSonarAlert(`SNIFFED ${npcs.length} HEARTBEATS IN THE DARKNESS!`);
          if (currentEntry.funFacts[1]) unlockFactRef.current(currentEntry.funFacts[1].id);
          setLog(`👃 ${skill.secondaryDesc}`);
        } else {
          sensesActive = !sensesActive;
          setSensesOn(sensesActive);
          soundEngine.playClick();
          if (currentEntry.funFacts[1]) unlockFactRef.current(currentEntry.funFacts[1].id);
          setLog(sensesActive ? `👁️ ${skill.secondaryDesc}` : 'Mob Senses toggled off.');
        }
      } else if (slot === 3) {
        if (blindMode) {
          soundEngine.playSonicBoom();
          sonarFlashTimer = 1.6;
          spawnSonarRing(pos, 0x14b8a6, 1.8, 12.0);
          npcs.forEach((n) => (n.sonarLitTimer = 4.5));
          setLog('🔊 DEEP DARK ROAR! Echoes rippled across the cavern revealing nearby walls & prey!');
        } else {
          soundEngine.playCureChime();
          particles.burst(pos.clone().add(new THREE.Vector3(0, mobEyeH, 0)), currentEntry.model.accent, 14, 3.5);
          setLog(`🔊 ${currentEntry.name} sounded its signature call across the ${currentBiome} biome!`);
        }
      } else if (slot === 4) {
        handleToggleDoor();
      }
    };

    // Spike-proof, drift-free shared FPS camera & input controller!
    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.04,
      isPlaying: () => statusRef.current === 'playing',
      onLeftClick: useItem,
      onRightClick: handleToggleDoor,
      onKeyDown: (e) => {
        if (e.code === 'Digit1') setSelectedSlot(1);
        if (e.code === 'Digit2') setSelectedSlot(2);
        if (e.code === 'Digit3') setSelectedSlot(3);
        if (e.code === 'Digit4') setSelectedSlot(4);
        if (e.code === 'KeyE') handleToggleDoor();
        if (e.code === 'KeyQ' || e.code === 'KeyF') triggerSignatureSkill();
      },
      onWheel: (e) => {
        setSelectedSlot((prev) => ((e.deltaY > 0 ? prev % 4 : (prev + 2) % 4) + 1) as 1 | 2 | 3 | 4);
      },
    });

    apiRef.current = {
      useItem,
      toggleDoor: handleToggleDoor,
      lockPointer: look.lockPointer,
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

      look.update(dt);
      atmosphere.update(dt, elapsed, blindMode ? 0.15 : 0.9);
      arena.updateDecor(elapsed);
      particles.update(dt);

      if (skillCd > 0) skillCd = Math.max(0, skillCd - dt);
      if (speedBoostTimer > 0) speedBoostTimer = Math.max(0, speedBoostTimer - dt);
      if (sonarFlashTimer > 0) sonarFlashTimer = Math.max(0, sonarFlashTimer - dt);

      // Dynamic Warden Blindness Fog: pitch-black by default, briefly pulses open slightly during sonar!
      if (blindMode) {
        const targetFog = sonarFlashTimer > 0 ? 0.095 : 0.25;
        fog.density = damp(fog.density, targetFog, 5.5, dt);
        if (personalLight) {
          personalLight.intensity = damp(personalLight.intensity, sonarFlashTimer > 0 ? 2.4 : 0.45, 6, dt);
          personalLight.distance = damp(personalLight.distance, sonarFlashTimer > 0 ? 14 : 3.4, 6, dt);
        }
      }

      let moveAmt = 0;
      let strafeInput = 0;

      if (statusRef.current === 'playing') {
        const baseSpeed = THREE.MathUtils.clamp(currentEntry.stats.speed * 18.5, 4.6, 8.6) * skill.speedMult;
        const speedBoost = speedBoostTimer > 0 ? 1.42 : curledActive ? 0.35 : 1.0;
        const moveSpeed = baseSpeed * speedBoost;

        const fwd =
          (look.keys['KeyW'] || look.keys['ArrowUp'] ? 1 : 0) -
          (look.keys['KeyS'] || look.keys['ArrowDown'] ? 1 : 0);
        strafeInput =
          (look.keys['KeyD'] || look.keys['ArrowRight'] ? 1 : 0) -
          (look.keys['KeyA'] || look.keys['ArrowLeft'] ? 1 : 0);

        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const desired = new THREE.Vector3()
          .addScaledVector(forward, fwd)
          .addScaledVector(right, strafeInput);
        if (desired.lengthSq() > 0.001) {
          desired.normalize();
          moveAmt = 1;
        }

        if (skill.canFly) {
          // Silky inertia 3D Flight!
          const vert =
            (look.keys['Space'] ? 1 : 0) -
            (look.keys['ShiftLeft'] || look.keys['ShiftRight'] ? 1 : 0);
          vel.x = damp(vel.x, desired.x * moveSpeed, 9, dt);
          vel.z = damp(vel.z, desired.z * moveSpeed, 9, dt);
          vel.y = damp(vel.y, vert * 5.6, 8, dt);

          const nx = THREE.MathUtils.clamp(pos.x + vel.x * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(nx, pos.y, pos.z, 0.24, currentEntry.stats.height)) pos.x = nx;
          else vel.x = 0;
          const nz = THREE.MathUtils.clamp(pos.z + vel.z * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(pos.x, pos.y, nz, 0.24, currentEntry.stats.height)) pos.z = nz;
          else vel.z = 0;

          const floorY = arena.getFloorHeight(pos.x, pos.y, pos.z);
          const maxFlyY = currentBiome === 'cave' || currentBiome === 'trial' ? 9.4 : 13.0;
          pos.y = THREE.MathUtils.clamp(pos.y + vel.y * dt + Math.sin(elapsed * 2.4) * 0.004, Math.max(1.2, floorY), maxFlyY);

          const subNow = arena.isInWater(pos.x, pos.y, pos.z) && pos.y < 1.55;
          if (subNow !== lastSubmerged) {
            lastSubmerged = subNow;
            setSubmerged(subNow);
          }
        } else {
          const effSpeed = wasInWater ? moveSpeed * (skill.aquatic ? 1.18 : 0.72) : moveSpeed;
          const accel = onGround ? 13.5 : 5.5;
          if (moveAmt > 0) {
            vel.x = damp(vel.x, desired.x * effSpeed, accel, dt);
            vel.z = damp(vel.z, desired.z * effSpeed, accel, dt);
          } else {
            vel.x *= Math.exp(-11 * dt);
            vel.z *= Math.exp(-11 * dt);
          }

          const nx = THREE.MathUtils.clamp(pos.x + vel.x * dt, 1.5, arena.size - 1.5);
          let bumpedWall = false;
          if (!arena.isWalkableCollision(nx, pos.y, pos.z, 0.24, currentEntry.stats.height)) pos.x = nx;
          else {
            vel.x = 0;
            bumpedWall = true;
          }

          const nz = THREE.MathUtils.clamp(pos.z + vel.z * dt, 1.5, arena.size - 1.5);
          if (!arena.isWalkableCollision(pos.x, pos.y, nz, 0.24, currentEntry.stats.height)) pos.z = nz;
          else {
            vel.z = 0;
            bumpedWall = true;
          }

          // Tactile cyan vibration ripple when the blind Warden brushes against an unseen wall or door!
          if (blindMode && bumpedWall && footstepSonarAccum > 0.28) {
            footstepSonarAccum = 0;
            spawnSonarRing(
              pos.clone().addScaledVector(forward, 0.75),
              0x38bdf8,
              0.65,
              2.6
            );
          }

          const prevVy = vel.y;
          const diveHeld = Boolean(
            look.keys['KeyC'] ||
              look.keys['ControlLeft'] ||
              (skill.aquatic && (look.keys['ShiftLeft'] || look.keys['ShiftRight']))
          );
          const phys = stepPlayerVerticalPhysics(
            arena,
            pos,
            vel,
            dt,
            Boolean(look.keys['Space']),
            onGround,
            wasInWater,
            {
              jumpVel: skill.superJumpVel,
              gravity: skill.slowFall && vel.y < 0 ? 5.2 : 21.5,
              maxFallSpeed: skill.slowFall ? 3.2 : 24,
              entityHeight: currentEntry.stats.height,
              aquatic: skill.aquatic,
              diveHeld,
              swimPitchY: Math.sin(look.smoothPitch),
              wallClimb: skill.wallClimb,
              movingForward: fwd > 0,
              facingDir: forward,
            }
          );

          if (!onGround && phys.onGround && prevVy < -4.0) {
            landDip = Math.min(0.18, -prevVy * 0.018);
            if (blindMode) spawnSonarRing(pos, 0x2dd4bf, 1.2, 5.8);
          }
          onGround = phys.onGround;
          wasInWater = phys.inWater;

          if (phys.submerged !== lastSubmerged) {
            lastSubmerged = phys.submerged;
            setSubmerged(phys.submerged);
          }
          if (phys.climbing !== lastClimbing) {
            lastClimbing = phys.climbing;
            setIsClimbing(phys.climbing);
          }
        }

        const horizSpd = Math.hypot(vel.x, vel.z);
        if (horizSpd > 0.35 && onGround) {
          walkBob += dt * (6.4 + horizSpd * 0.65);
          if (blindMode) {
            footstepSonarAccum += dt * (horizSpd / 3.8);
            if (footstepSonarAccum > 0.55) {
              footstepSonarAccum = 0;
              spawnSonarRing(pos, 0x14b8a6, 0.85, 3.8);
              soundEngine.playStep();
            }
          }
        }
        landDip *= Math.exp(-12 * dt);

        // Smooth strafe roll & dynamic speed FOV
        smoothRoll = damp(smoothRoll, -strafeInput * 0.028, 10, dt);
        const targetFov = speedBoostTimer > 0 ? 83 : curledActive ? 66 : 74;
        smoothFov = damp(smoothFov, targetFov, 8, dt);
        if (Math.abs(camera.fov - smoothFov) > 0.06) {
          camera.fov = smoothFov;
          camera.updateProjectionMatrix();
        }

        // Warden rhythmic heartbeat speeds up as nearest NPC gets closer!
        if (blindMode) {
          let closestDist = 30;
          for (const npc of npcs) {
            closestDist = Math.min(closestDist, pos.distanceTo(npc.pos));
          }
          const closeness = THREE.MathUtils.clamp(1 - closestDist / 22, 0, 1);
          const beatInterval = THREE.MathUtils.lerp(1.15, 0.48, closeness);
          heartbeatAccum += dt;
          if (heartbeatAccum >= beatInterval) {
            heartbeatAccum = 0;
            soundEngine.playWardenHeartbeat(0.5 + closeness * 0.9);
            setWardenBpm(Math.round(60 / beatInterval));
          }
        }
      }

      // Smoothly animate habitat NPCs + emit acoustic vibrations for Blind Warden!
      for (const npc of npcs) {
        if (npc.vel.lengthSq() > 0.01) {
          const kx = THREE.MathUtils.clamp(npc.pos.x + npc.vel.x * dt, 2, arena.size - 2);
          const kz = THREE.MathUtils.clamp(npc.pos.z + npc.vel.z * dt, 2, arena.size - 2);
          if (!arena.isWalkableCollision(kx, npc.pos.y, npc.pos.z, 0.3)) npc.pos.x = kx;
          if (!arena.isWalkableCollision(npc.pos.x, npc.pos.y, kz, 0.3)) npc.pos.z = kz;
          npc.vel.multiplyScalar(Math.exp(-6.5 * dt));
        }

        const tx = npc.anchor.x + Math.sin(elapsed * npc.speed + npc.phase) * npc.radius;
        const tz = npc.anchor.z + Math.cos(elapsed * npc.speed * 0.8 + npc.phase) * npc.radius;
        const dx = tx - npc.pos.x;
        const dz = tz - npc.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          const desiredYaw = Math.atan2(dx, dz);
          npc.yaw = dampAngle(npc.yaw, desiredYaw, 5.8, dt);
          const nx = npc.pos.x + (dx / dist) * Math.min(dist, 2.0 * dt);
          const nz = npc.pos.z + (dz / dist) * Math.min(dist, 2.0 * dt);
          if (!arena.isWalkableCollision(nx, npc.pos.y, npc.pos.z, 0.32)) npc.pos.x = nx;
          if (!arena.isWalkableCollision(npc.pos.x, npc.pos.y, nz, 0.32)) npc.pos.z = nz;
        }
        const npcFloor =
          currentBiome === 'ocean'
            ? 2.8 + Math.sin(elapsed * 1.15 + npc.phase) * 0.95
            : arena.getFloorHeight(npc.pos.x, npc.pos.y, npc.pos.z);
        npc.pos.y = damp(npc.pos.y, npcFloor, currentBiome === 'ocean' ? 4.5 : 12, dt);

        npc.root.position.copy(npc.pos);
        npc.root.rotation.y = npc.yaw;
        npc.update(elapsed, dist > 0.12 ? 0.85 : 0.15);

        // Moving NPCs emit periodic Sculk footstep vibration rings in Blind Warden mode!
        if (blindMode) {
          npc.stepSoundAccum += dt;
          if (npc.stepSoundAccum >= 1.65) {
            npc.stepSoundAccum = 0;
            npc.sonarLitTimer = Math.max(npc.sonarLitTimer, 1.35);
            spawnSonarRing(npc.pos, 0x2dd4bf, 1.25, 4.8);
          }
        }

        if (npc.sonarLitTimer > 0) {
          npc.sonarLitTimer = Math.max(0, npc.sonarLitTimer - dt);
          npc.sonarBeacon.visible = true;
          (npc.sonarBeacon.material as THREE.MeshBasicMaterial).opacity = Math.min(0.88, npc.sonarLitTimer * 0.45);
        } else {
          npc.sonarBeacon.visible = false;
        }
      }

      // Update live 3D Skill Projectiles!
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.vel.y -= p.gravity * dt;

        if (p.kind === 'homing' && npcs.length > 0) {
          const target = npcs[0].pos.clone().add(new THREE.Vector3(0, 1.0, 0));
          const toT = target.sub(p.pos).normalize();
          p.vel.lerp(toT.multiplyScalar(11.5), Math.min(1, dt * 4.5));
        }

        p.pos.addScaledVector(p.vel, dt);
        p.mesh.position.copy(p.pos);
        if (p.kind === 'bolt') p.mesh.lookAt(p.pos.clone().add(p.vel));
        else p.mesh.rotation.y += dt * 7;

        const hitSolid =
          arena.grid.isSolid(Math.floor(p.pos.x), Math.floor(p.pos.y), Math.floor(p.pos.z)) ||
          p.pos.y <= 1.05;
        let hitNpc = false;
        for (const npc of npcs) {
          if (p.pos.distanceTo(npc.pos.clone().add(new THREE.Vector3(0, 0.9, 0))) < 1.15) {
            hitNpc = true;
            npc.vel.add(p.vel.clone().setY(0).normalize().multiplyScalar(p.kind === 'wind' ? 11 : 7));
            npc.sonarLitTimer = 3.5;
            break;
          }
        }

        if (hitSolid || hitNpc || p.life <= 0) {
          particles.burst(p.pos, p.color, p.kind === 'breath' || p.kind === 'potion' ? 24 : 14, 5.2);
          if (p.kind === 'wind') {
            spawnSonarRing(p.pos, 0xc7d2fe, 0.75, 7.0);
            soundEngine.playWindCharge();
          } else if (hitNpc) {
            soundEngine.playHit();
          }
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      // Update expanding 3D Sonar / Shockwave Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt;
        const prog = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(1 + prog * r.expandSpeed);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - prog) * 0.9);
        if (r.life <= 0) {
          scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          (r.mesh.material as THREE.Material).dispose();
          rings.splice(i, 1);
        }
      }

      // Update temporary 3D Beam / Fang effects
      for (let i = tempEffects.length - 1; i >= 0; i--) {
        const ef = tempEffects[i];
        ef.life -= dt;
        const prog = 1 - Math.max(0, ef.life) / ef.maxLife;
        ef.onUpdate?.(prog);
        if (ef.life <= 0) {
          scene.remove(ef.mesh);
          tempEffects.splice(i, 1);
        }
      }

      // Throttled HUD cooldown sync (~10Hz)
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const pct = skill.skillCooldown > 0 ? Math.round((skillCd / skill.skillCooldown) * 100) : 0;
        setCooldownPct((prev) => (prev === pct ? prev : pct));
      }

      // Silky camera & viewmodel update
      swingAnim = Math.max(0, swingAnim - dt * 3.8);
      const bobY = Math.sin(walkBob) * 0.04 * moveAmt;
      updateViewmodel(elapsed, moveAmt, swingAnim);

      const crouchDrop = curledActive ? mobEyeH * 0.45 : 0;
      camera.position.set(pos.x, pos.y + mobEyeH - crouchDrop + bobY - landDip, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
      camera.rotation.z = smoothRoll;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      look.dispose();
      particles.dispose();
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [entry.id, runKey]);

  const biomeInfo = BIOME_INFO[entry.primaryBiome];

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        {/* Fixed single-line header so long notifications NEVER push or jump the 3D viewport! */}
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className="px-2 py-0.5 bg-[#0e1b24] border font-pixel-ui text-[10px] uppercase shrink-0"
              style={{ borderColor: entry.accent, color: entry.accent }}
            >
              {entry.name} POV · {eyeHeight.toFixed(2)}m · {arenaBiome.toUpperCase()}
            </span>
            <span className="text-xs sm:text-sm text-[#e0f2dc] truncate" title={log}>
              {log}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <Link to={`/mob/${entry.id}`} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <BookOpen className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{entry.name}</span>
            </Link>
            <Link to={`/biomes?b=${entry.primaryBiome}`} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <Compass className="w-3.5 h-3.5" style={{ color: biomeInfo.accent }} />
            </Link>
            <button onClick={restart} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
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

          {/* WARDEN AUTHENTIC BLINDNESS DARKNESS VIGNETTE! */}
          {isBlindWarden && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(2,6,10,0.18) 0%, rgba(2,5,9,0.74) 48%, rgba(0,2,5,0.97) 85%)',
              }}
            />
          )}

          {/* Spider compound crimson eye tint */}
          {profile.visionMode === 'spider-compound' && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: 'inset 0 0 90px rgba(185, 28, 28, 0.34)' }}
            />
          )}

          {/* Crystal-clear underwater rim for aquatic mobs vs darker submerged tint for land mobs */}
          {submerged && (
            <div
              className={`pointer-events-none absolute inset-0 border-2 ${
                profile.visionMode === 'underwater-clear'
                  ? 'border-[#38bdf8]/45 bg-transparent'
                  : 'border-[#38bdf8]/50 bg-[#0d4f82]/34'
              }`}
            />
          )}

          {/* Elder Guardian Mining Fatigue curse pulse */}
          {fatigueFlash && (
            <div className="pointer-events-none absolute inset-0 bg-[#94a3b8]/35 flex items-center justify-center">
              <div className="font-pixel-title text-lg text-[#e2e8f0] tracking-wider bg-[#0f172a]/85 border-2 border-[#cbd5e1] px-5 py-2.5 animate-pulse">
                MINING FATIGUE III WAVE!
              </div>
            </div>
          )}

          {/* Armadillo / Turtle Shell Curl or Trader Invisibility Overlay */}
          {isCurled && (
            <div className="pointer-events-none absolute inset-0 border-[22px] border-[#855249]/80" />
          )}
          {isInvisible && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: 'inset 0 0 85px rgba(186, 230, 253, 0.45)' }}
            />
          )}
          {sensesOn && (
            <div
              className="pointer-events-none absolute inset-0 border-4 animate-pulse"
              style={{ borderColor: `${entry.accent}99`, boxShadow: `inset 0 0 60px ${entry.accent}33` }}
            />
          )}

          {/* Top Controls & Sensory Status Bar */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="bg-[#090b14]/88 border border-white/20 px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#e2e8f0]">
              {profile.canFly
                ? 'WASD Fly · SPACE Up · SHIFT Down · CLICK Skill · R-CLICK Doors'
                : profile.aquatic
                  ? 'WASD 3D Swim · SPACE Up · SHIFT/C Dive · CLICK Skill · R-CLICK Doors'
                  : profile.wallClimb
                    ? 'WASD Move · Hold W vs Wall to CLIMB · SPACE Jump · CLICK Skill · R-CLICK Doors'
                    : 'WASD Move · SPACE Jump/Swim · CLICK Skill · R-CLICK Doors'}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {isBlindWarden && (
                <div className="bg-[#04181e]/92 border border-[#2dd4bf] px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#5eead4] flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5" /> BLIND · <Activity className="w-3.5 h-3.5 animate-pulse" /> {wardenBpm} BPM
                </div>
              )}
              {isClimbing && (
                <div className="bg-[#3b0d0d]/90 border border-[#f87171] px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#fecaca]">
                  🕷️ WALL CLIMBING!
                </div>
              )}
              {isCurled && (
                <div className="bg-[#3b2218]/90 border border-[#d6a69c] px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#fde2d8]">
                  🛡️ SHELL CURLED
                </div>
              )}
              {isInvisible && (
                <div className="bg-[#0c263b]/90 border border-[#7dd3fc] px-2.5 py-1.5 font-pixel-ui text-[10px] text-[#e0f2fe]">
                  ✨ INVISIBLE
                </div>
              )}
              <div
                className="bg-[#090b14]/88 border px-2.5 py-1.5 font-pixel-ui text-[10px] shrink-0"
                style={{ borderColor: `${entry.accent}88`, color: entry.accent }}
              >
                HP {entry.stats.health} · {profile.visionLabel}
              </div>
            </div>
          </div>

          {/* Warden Sonar Alert Banner */}
          {isBlindWarden && sonarAlert && status === 'playing' && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 bg-[#041d24]/92 border border-[#2dd4bf] px-3.5 py-1.5 font-pixel-ui text-[10px] text-[#5eead4] tracking-wide">
              📡 {sonarAlert}
            </div>
          )}

          {/* Center Crosshair */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div
                  className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                  style={{ backgroundColor: isBlindWarden ? '#2dd4bf' : '#ffffff' }}
                />
                <div
                  className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
                  style={{ backgroundColor: isBlindWarden ? '#2dd4bf' : '#ffffff' }}
                />
              </div>
            </div>
          )}

          {/* Floating Fullscreen Toggle inside Viewport (works both in windowed and fullscreen!) */}
          <button
            onClick={toggleFullscreen}
            className="absolute bottom-3 right-3 z-20 mc-btn mc-btn-stone px-2.5 py-1.5 text-[10px]"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {/* Ready Overlay */}
          {status === 'ready' && (
            <div className="absolute inset-0 bg-[#05070e]/78 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 border font-pixel-ui text-[10px] uppercase"
                  style={{ borderColor: entry.accent, color: entry.accent }}
                >
                  {isBlindWarden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}{' '}
                  {profile.visionLabel}
                </div>
                <h2 className="font-pixel-title text-xl text-white">
                  BECOME {entry.name.toUpperCase()}
                </h2>
                <p className="text-sm text-[#cbd5e1] leading-relaxed">
                  {isBlindWarden ? (
                    <>
                      The <strong className="text-[#2dd4bf]">Warden is 100% blind</strong>! You cannot see normal blocks — track moving mobs by their glowing{' '}
                      <strong className="text-[#5eead4]">Sculk Vibration Rings</strong>, press{' '}
                      <strong className="text-white">[2] Sniff Sonar</strong> to expose heartbeats, and fire your piercing{' '}
                      <strong className="text-[#2dd4bf]">Sonic Boom</strong> right through walls!
                    </>
                  ) : (
                    <>
                      See the expanded <strong className="text-[#9dff4d]">44×44 {arenaBiome.toUpperCase()}</strong>{' '}
                      world from {entry.name}&apos;s authentic{' '}
                      <strong style={{ color: entry.accent }}>{eyeHeight.toFixed(2)}m</strong> eye height. Use{' '}
                      <strong style={{ color: entry.accent }}>{profile.skillName}</strong>, right-click wooden doors, and explore!
                    </>
                  )}
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {profile.traitBadges.map((b) => (
                    <span
                      key={b}
                      className="px-2 py-0.5 bg-[#0e1522] border border-white/15 font-pixel-ui text-[9px] text-[#e2e8f0]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setStatus('playing');
                    statusRef.current = 'playing';
                    apiRef.current.lockPointer();
                  }}
                  className="mc-btn mc-btn-green w-full py-2.5 text-sm justify-center"
                >
                  <Sparkles className="w-4 h-4" /> START {entry.name.toUpperCase()} POV
                </button>
              </div>
            </div>
          )}

          {/* Bottom 4-Slot Skill Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#080a12]/90 border border-white/20 p-1.5">
            {(
              [
                { slot: 1 as const, label: profile.skillName, icon: Sparkles },
                { slot: 2 as const, label: profile.secondaryName, icon: Radar },
                { slot: 3 as const, label: isBlindWarden ? 'Dark Roar' : 'Mob Call', icon: Wind },
                { slot: 4 as const, label: 'Doors (R-Clk)', icon: DoorOpen },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = selectedSlot === item.slot;
              const showCd = item.slot === 1 && cooldownPct > 0;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`relative px-2.5 py-1.5 flex items-center gap-1.5 font-pixel-ui text-[10px] border transition-colors cursor-pointer overflow-hidden ${
                    active
                      ? 'bg-[#1a2c1f] border-[#9dff4d] text-[#9dff4d]'
                      : 'bg-[#111521] border-white/15 text-[#cbd5e1] hover:border-white/40'
                  }`}
                >
                  {showCd && (
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0 bg-black/55"
                      style={{ width: `${cooldownPct}%` }}
                    />
                  )}
                  <span className="opacity-60 relative z-10">{item.slot}</span>
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
