import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Eye,
  Flame,
  Footprints,
  RotateCw,
  Crosshair,
  Zap,
  Skull,
  Flower2,
  Gem,
  Heart,
  Shield,
  Sparkles,
} from 'lucide-react';
import { createZombieRig, ZombieVariant } from '../game/models/zombieRig';
import { createSkeletonRig, SkeletonVariant } from '../game/models/skeletonRig';
import { createCreeperRig } from '../game/models/creeperRig';
import { createEndermanRig } from '../game/models/endermanRig';
import { createVillagerRig } from '../game/models/villagerRig';
import {
  createIronGolemRig,
  createPigRig,
  createCowRig,
  createCatRig,
  createWolfRig,
} from '../game/models/friendlyRigs';
import { createWikiMobRig } from '../game/models/wikiMobRig';
import { WIKI_MOB_MAP } from '../data/mobs/wikiMobs';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import type { PlayableMobId } from '../data/mobs/catalog';
import type { VillagerProfessionId } from '../data/mobs/villagerTrades';

type PoseMode = 'idle' | 'walk' | 'special' | 'burn';

interface MobViewer3DProps {
  mobId: PlayableMobId;
  villagerProfession?: VillagerProfessionId;
}

const isZombieId = (id: PlayableMobId) =>
  id === 'zombie' || id === 'drowned' || id === 'husk' || id === 'zombie-villager';

const isSkeletonId = (id: PlayableMobId) =>
  id === 'skeleton' || id === 'stray' || id === 'wither-skeleton' || id === 'bogged';

export function MobViewer3D({ mobId, villagerProfession }: MobViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<PoseMode>('walk');
  const [toggleExtra, setToggleExtra] = useState(false); // Charged / Poppy / Saddle / Tame Collar / Trade Emerald
  const [showSenses, setShowSenses] = useState(false);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const cfgRef = useRef({
    pose: 'walk' as PoseMode,
    senses: false,
    extra: false,
    userYaw: 0.48,
  });

  useEffect(() => {
    const def: PoseMode = isSkeletonId(mobId) ? 'special' : 'walk';
    setPose(def);
    setToggleExtra(false);
    cfgRef.current.pose = def;
    cfgRef.current.extra = false;
  }, [mobId]);

  useEffect(() => {
    cfgRef.current.pose = pose;
  }, [pose]);
  useEffect(() => {
    cfgRef.current.senses = showSenses;
  }, [showSenses]);
  useEffect(() => {
    cfgRef.current.extra = toggleExtra;
  }, [toggleExtra]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 440;
    const h = container.clientHeight || 330;

    const wikiEntry = WIKI_MOB_MAP[mobId];
    const scene = new THREE.Scene();
    const bgHex =
      mobId === 'enderman' || wikiEntry?.catalogDimension === 'end'
        ? '#120b1f'
        : mobId === 'wither-skeleton' || wikiEntry?.catalogDimension === 'nether'
          ? '#1a0c0e'
          : mobId === 'drowned' || wikiEntry?.primaryBiome === 'ocean-river'
            ? '#0a1c24'
            : mobId === 'husk' || wikiEntry?.primaryBiome === 'desert'
              ? '#1f1910'
              : mobId === 'stray' || wikiEntry?.primaryBiome === 'snowy-tundra'
                ? '#0d1a26'
                : wikiEntry?.primaryBiome === 'caves-deep-dark'
                  ? '#08131a'
                  : mobId === 'villager' || mobId === 'iron-golem'
                    ? '#121b18'
                    : '#0f161a';
    scene.background = new THREE.Color(bgHex);

    const isDragon = mobId === 'ender-dragon';
    const isTall =
      mobId === 'enderman' ||
      mobId === 'wither-skeleton' ||
      mobId === 'iron-golem' ||
      mobId === 'horse' ||
      mobId === 'donkey' ||
      mobId === 'mule' ||
      mobId === 'skeleton-horse' ||
      mobId === 'camel' ||
      mobId === 'llama' ||
      mobId === 'ghast' ||
      (wikiEntry ? wikiEntry.stats.height >= 2.1 || wikiEntry.model.archetype === 'boss-wither' : false);
    const isSmall =
      mobId === 'pig' ||
      mobId === 'cat' ||
      mobId === 'wolf' ||
      (wikiEntry ? wikiEntry.stats.height <= 0.75 && wikiEntry.model.archetype !== 'floating' : false);
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 45);
    camera.position.set(
      0,
      isDragon ? 2.65 : isTall ? 2.15 : isSmall ? 1.15 : 1.55,
      isDragon ? 7.8 : isTall ? 5.6 : isSmall ? 2.95 : 4.2
    );
    camera.lookAt(0, isDragon ? 1.45 : isTall ? 1.38 : isSmall ? 0.55 : 1.0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xdceeff, 0x262e3d, 1.08));
    const dir = new THREE.DirectionalLight(0xfff4dc, 1.22);
    dir.position.set(3, 5, 4);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(isDragon ? 0xd8b4fe : 0xa5c8ff, 0.55);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    const tex = getVoxelTextures();
    const pedestalMat =
      mobId === 'enderman' || wikiEntry?.catalogDimension === 'end'
        ? new THREE.MeshLambertMaterial({ color: 0x2a1f3d })
        : mobId === 'wither-skeleton' || wikiEntry?.catalogDimension === 'nether'
          ? new THREE.MeshLambertMaterial({ color: 0x451a1f })
          : mobId === 'drowned' ||
              wikiEntry?.primaryBiome === 'ocean-river' ||
              wikiEntry?.model.archetype === 'aquatic'
            ? new THREE.MeshLambertMaterial({ map: tex.water })
            : mobId === 'husk' || wikiEntry?.primaryBiome === 'desert'
              ? new THREE.MeshLambertMaterial({ color: 0xc9b37e })
              : mobId === 'stray' || wikiEntry?.primaryBiome === 'snowy-tundra'
                ? new THREE.MeshLambertMaterial({ color: 0x8bbad6 })
                : wikiEntry?.primaryBiome === 'caves-deep-dark'
                  ? new THREE.MeshLambertMaterial({ color: 0x0f2e36 })
                  : mobId === 'iron-golem'
                    ? new THREE.MeshLambertMaterial({ map: tex.cobble })
                    : isSkeletonId(mobId)
                      ? new THREE.MeshLambertMaterial({ map: tex.mossyCobble })
                      : new THREE.MeshLambertMaterial({ map: tex.grassTop });

    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(isSmall ? 1.5 : 1.9, 0.45, isSmall ? 1.5 : 1.9),
      pedestalMat
    );
    pedestal.position.y = -0.225;
    scene.add(pedestal);

    const zVar: ZombieVariant | null =
      mobId === 'zombie'
        ? 'normal'
        : mobId === 'drowned'
          ? 'drowned'
          : mobId === 'husk'
            ? 'husk'
            : mobId === 'zombie-villager'
              ? 'zombie-villager'
              : null;

    const sVar: SkeletonVariant | null =
      mobId === 'skeleton'
        ? 'normal'
        : mobId === 'stray'
          ? 'stray'
          : mobId === 'wither-skeleton'
            ? 'wither'
            : mobId === 'bogged'
              ? 'bogged'
              : null;

    const zombie = zVar ? createZombieRig(1.0, zVar) : null;
    const skeleton = sVar ? createSkeletonRig(1.0, sVar) : null;
    const creeper = mobId === 'creeper' ? createCreeperRig(1.0) : null;
    const enderman = mobId === 'enderman' ? createEndermanRig(1.0) : null;
    const villager = mobId === 'villager' ? createVillagerRig(1.0, villagerProfession) : null;
    const golem = mobId === 'iron-golem' ? createIronGolemRig(1.0) : null;
    const pig = mobId === 'pig' ? createPigRig(1.0) : null;
    const cow = mobId === 'cow' ? createCowRig(1.0) : null;
    const cat = mobId === 'cat' ? createCatRig(1.0) : null;
    const wolf = mobId === 'wolf' ? createWolfRig(1.0) : null;
    const wikiRig = wikiEntry ? createWikiMobRig(wikiEntry.model, mobId) : null;

    [zombie, skeleton, creeper, enderman, villager, golem, pig, cow, cat, wolf, wikiRig].forEach((r) => {
      if (r) scene.add(r.root);
    });

    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      cfgRef.current.userYaw += dx * 0.014;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 440;
      const nh = container.clientHeight || 330;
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
      const t = clock.getElapsedTime();

      if (!dragging) cfgRef.current.userYaw += dt * 0.42;
      const yaw = cfgRef.current.userYaw;
      pedestal.rotation.y = yaw;
      const mode = cfgRef.current.pose;
      const extra = cfgRef.current.extra;

      if (zombie) {
        zombie.root.rotation.y = yaw;
        const canBurn = mobId !== 'husk';
        if (mode === 'walk') {
          const stride = Math.sin(t * 5.5);
          zombie.leftLeg.rotation.x = stride * 0.62;
          zombie.rightLeg.rotation.x = -stride * 0.62;
          zombie.leftShin.rotation.x = Math.max(0, -stride) * 0.52;
          zombie.rightShin.rotation.x = Math.max(0, stride) * 0.52;
          zombie.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(t * 3) * 0.09;
          zombie.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(t * 3) * 0.09;
          zombie.setBurning(false);
          zombie.updateExpression({ elapsed: t, angry: 0.28, jawOpen: 0.1 });
        } else if (mode === 'burn' && canBurn) {
          zombie.leftLeg.rotation.x = Math.sin(t * 14) * 0.45;
          zombie.rightLeg.rotation.x = -Math.sin(t * 14) * 0.45;
          zombie.leftArm.rotation.x = -Math.PI * 0.78 + Math.sin(t * 18) * 0.35;
          zombie.rightArm.rotation.x = -Math.PI * 0.78 + Math.cos(t * 18) * 0.35;
          zombie.setBurning(true);
          zombie.updateFire(t);
          zombie.updateExpression({ elapsed: t, angry: 0.95, jawOpen: 0.85 });
        } else {
          zombie.leftLeg.rotation.x = 0;
          zombie.rightLeg.rotation.x = 0;
          zombie.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(t * 1.8) * 0.05;
          zombie.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(t * 1.8) * 0.05;
          zombie.setBurning(false);
          zombie.updateExpression({ elapsed: t, angry: 0.12, jawOpen: 0.05 });
        }
        zombie.setSensesVisible(cfgRef.current.senses);
      }

      if (skeleton) {
        skeleton.root.rotation.y = yaw;
        const canBurn = mobId !== 'wither-skeleton';
        if (mode === 'special') {
          skeleton.updatePose({ elapsed: t, aiming: 1.0, walking: 0.25 });
          skeleton.setBurning(false);
        } else if (mode === 'walk') {
          skeleton.updatePose({ elapsed: t, aiming: 0.45, walking: 1.0 });
          skeleton.setBurning(false);
        } else if (mode === 'burn' && canBurn) {
          skeleton.updatePose({ elapsed: t * 2, aiming: 0.2, walking: 0.9 });
          skeleton.setBurning(true);
          skeleton.updateFire(t);
        } else {
          skeleton.updatePose({ elapsed: t, aiming: 0.15, walking: 0 });
          skeleton.setBurning(false);
        }
        skeleton.setSensesVisible(cfgRef.current.senses);
      }

      if (creeper) {
        creeper.root.rotation.y = yaw;
        creeper.setCharged(extra);
        creeper.setSensesVisible(cfgRef.current.senses);
        creeper.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          fuse: mode === 'special' ? 0.4 + Math.abs(Math.sin(t * 2.5)) * 0.6 : 0,
        });
      }

      if (enderman) {
        enderman.root.rotation.y = yaw;
        enderman.setSensesVisible(cfgRef.current.senses);
        enderman.setHeldBlockVisible(mode !== 'special');
        enderman.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          angry: mode === 'special' ? 1.0 : 0,
        });
      }

      if (villager) {
        villager.root.rotation.y = yaw;
        villager.setTrading(extra);
        villager.setSensesVisible(cfgRef.current.senses);
        villager.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          panic: mode === 'special',
        });
      }

      if (golem) {
        golem.root.rotation.y = yaw;
        golem.setPoppyVisible(extra);
        golem.setSensesVisible(cfgRef.current.senses);
        golem.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          attackSwing: mode === 'special' ? (t * 1.4) % 1 : 0,
          offeringPoppy: extra && mode !== 'special',
        });
      }

      if (pig) {
        pig.root.rotation.y = yaw;
        pig.setSaddled(extra);
        pig.setSensesVisible(cfgRef.current.senses);
        pig.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          eating: mode === 'special',
        });
      }

      if (cow) {
        cow.root.rotation.y = yaw;
        cow.setSensesVisible(cfgRef.current.senses);
        cow.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          grazing: mode === 'special',
        });
      }

      if (cat) {
        cat.root.rotation.y = yaw;
        cat.setTamed(extra);
        cat.setSensesVisible(cfgRef.current.senses);
        cat.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          sitting: mode === 'special',
        });
      }

      if (wolf) {
        wolf.root.rotation.y = yaw;
        wolf.setTamed(extra);
        wolf.setAngry(mode === 'special');
        wolf.setSensesVisible(cfgRef.current.senses);
        wolf.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          sitting: false,
          healthRatio: extra ? 1.0 : 0.75,
        });
      }

      if (wikiRig) {
        wikiRig.root.rotation.y = yaw;
        wikiRig.setSensesVisible(cfgRef.current.senses);
        wikiRig.updatePose({
          elapsed: t,
          walking: mode === 'walk' ? 1 : 0,
          action: mode === 'special',
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [mobId, villagerProfession]);

  const showBurnBtn =
    (isZombieId(mobId) && mobId !== 'husk') || (isSkeletonId(mobId) && mobId !== 'wither-skeleton');

  return (
    <div className="dungeons-card p-3 space-y-2.5">
      <div className="relative border-2 border-[#080c08]">
        <div ref={mountRef} className="w-full h-[320px] cursor-grab active:cursor-grabbing" />
        <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/70 font-pixel-ui text-[10px] text-[#a8ff60]">
          DRAG TO ROTATE 3D
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => {
            soundEngine.playClick();
            setPose('idle');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'idle' ? 'mc-btn-green' : 'mc-btn-stone'}`}
        >
          <RotateCw className="w-3.5 h-3.5" /> Idle
        </button>
        <button
          onClick={() => {
            soundEngine.playClick();
            setPose('walk');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'walk' ? 'mc-btn-green' : 'mc-btn-stone'}`}
        >
          <Footprints className="w-3.5 h-3.5" /> Walk
        </button>

        {isSkeletonId(mobId) && (
          <button
            onClick={() => {
              mobId === 'wither-skeleton' ? soundEngine.playSwordSwing() : soundEngine.playBowTwang(0.8);
              setPose('special');
            }}
            className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-green' : 'mc-btn-stone'}`}
          >
            <Crosshair className="w-3.5 h-3.5" /> {mobId === 'wither-skeleton' ? 'Sword' : 'Aim Bow'}
          </button>
        )}

        {mobId === 'creeper' && (
          <>
            <button
              onClick={() => {
                soundEngine.playCreeperHiss();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-danger' : 'mc-btn-stone'}`}
            >
              <Flame className="w-3.5 h-3.5" /> Swell Fuse
            </button>
            <button
              onClick={() => {
                soundEngine.playCureChime();
                setToggleExtra((c) => !c);
                unlockFact('creeper-charged');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Zap className="w-3.5 h-3.5" /> Charged
            </button>
          </>
        )}

        {mobId === 'enderman' && (
          <button
            onClick={() => {
              soundEngine.playEnderScream();
              setPose('special');
              unlockFact('enderman-eye-contact');
            }}
            className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-danger' : 'mc-btn-stone'}`}
          >
            <Skull className="w-3.5 h-3.5" /> Stared At!
          </button>
        )}

        {mobId === 'villager' && (
          <>
            <button
              onClick={() => {
                soundEngine.playVillagerHmm();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-danger' : 'mc-btn-stone'}`}
            >
              Panic!
            </button>
            <button
              onClick={() => {
                soundEngine.playCureChime();
                setToggleExtra((c) => !c);
                unlockFact('villager-professions');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Gem className="w-3.5 h-3.5" /> Emerald
            </button>
          </>
        )}

        {mobId === 'iron-golem' && (
          <>
            <button
              onClick={() => {
                soundEngine.playGolemSlam();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-danger' : 'mc-btn-stone'}`}
            >
              <Shield className="w-3.5 h-3.5" /> Sky Slam
            </button>
            <button
              onClick={() => {
                soundEngine.playCureChime();
                setToggleExtra((c) => !c);
                unlockFact('golem-poppy');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Flower2 className="w-3.5 h-3.5" /> Poppy
            </button>
          </>
        )}

        {mobId === 'pig' && (
          <>
            <button
              onClick={() => {
                soundEngine.playPigOink();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              Forage
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                setToggleExtra((c) => !c);
                unlockFact('pig-carrot-stick');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              Saddle
            </button>
          </>
        )}

        {mobId === 'cow' && (
          <button
            onClick={() => {
              soundEngine.playCowMoo();
              setPose('special');
            }}
            className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-green' : 'mc-btn-stone'}`}
          >
            Graze
          </button>
        )}

        {mobId === 'cat' && (
          <>
            <button
              onClick={() => {
                soundEngine.playCatMeow();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              Sit
            </button>
            <button
              onClick={() => {
                soundEngine.playCureChime();
                setToggleExtra((c) => !c);
                unlockFact('cat-morning-gifts');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Heart className="w-3.5 h-3.5" /> Collar
            </button>
          </>
        )}

        {mobId === 'wolf' && (
          <>
            <button
              onClick={() => {
                soundEngine.playWolfBark();
                setPose('special');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-danger' : 'mc-btn-stone'}`}
            >
              Angry!
            </button>
            <button
              onClick={() => {
                soundEngine.playCureChime();
                setToggleExtra((c) => !c);
                unlockFact('wolf-tame-bones');
              }}
              className={`mc-btn px-2.5 py-1 text-[11px] ${toggleExtra ? 'mc-btn-amber' : 'mc-btn-stone'}`}
            >
              <Heart className="w-3.5 h-3.5" /> Tame Collar
            </button>
          </>
        )}

        {mobId in WIKI_MOB_MAP && (
          <button
            onClick={() => {
              soundEngine.playClick();
              setPose('special');
            }}
            className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'special' ? 'mc-btn-amber' : 'mc-btn-stone'}`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Action Pose
          </button>
        )}

        {showBurnBtn && (
          <button
            onClick={() => {
              soundEngine.playBurnSizzle();
              setPose('burn');
              unlockFact(isSkeletonId(mobId) ? 'skeleton-sun' : 'sunlight-burn');
            }}
            className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'burn' ? 'mc-btn-amber' : 'mc-btn-stone'}`}
          >
            <Flame className="w-3.5 h-3.5" /> Burn
          </button>
        )}

        <button
          onClick={() => {
            soundEngine.playClick();
            setShowSenses((s) => !s);
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ml-auto ${
            showSenses ? 'mc-btn-green' : 'mc-btn-stone'
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> Senses
        </button>
      </div>
    </div>
  );
}
