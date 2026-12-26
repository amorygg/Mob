import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Swords,
  Snowflake,
  Flame,
  Droplets,
  DoorOpen,
  Play,
  RotateCcw,
  Compass,
  Waves,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { createBiomeArena } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createWikiMobRig } from '../game/models/wikiMobRig';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { WIKI_MOB_MAP } from '../data/mobs/wikiMobs';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

const CAVE_HOTBAR = [
  { slot: 1, name: 'Iron Sword', icon: Swords, color: '#dbe7f2' },
  { slot: 2, name: 'Snowball', icon: Snowflake, color: '#bae6fd' },
  { slot: 3, name: 'Cave Torch', icon: Flame, color: '#fbbf24' },
  { slot: 4, name: 'Milk Cure', icon: Droplets, color: '#f8fafc' },
  { slot: 5, name: 'Door (R-Clk)', icon: DoorOpen, color: '#c08457' },
] as const;

export function CaveArenaPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const unlockFact = useGameStore((s) => s.unlockFact);

  const [status, setStatus] = useState<'ready' | 'playing'>('ready');
  const [selectedSlot, setSelectedSlot] = useState(2);
  const [inWater, setInWater] = useState(false);
  const [submerged, setSubmerged] = useState(false);
  const [torchBoost, setTorchBoost] = useState(false);
  const [log, setLog] = useState(
    'Right-Click Wooden Doors to open/close! Step into the Lush Cave Pool to sink & swim (SPACE), or toss Snowballs (Slot 2) to distract the Warden!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<'ready' | 'playing'>('ready');
  const slotRef = useRef(2);
  const apiRef = useRef<{
    useItem: () => void;
    toggleDoor: () => void;
    lockPointer: () => void;
  }>({
    useItem: () => {},
    toggleDoor: () => {},
    lockPointer: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);

  const startCave = useCallback(() => {
    soundEngine.playClick();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartCave = useCallback(() => {
    setInWater(false);
    setSubmerged(false);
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
    const caveDark = new THREE.Color('#070b10');
    scene.background = caveDark;
    scene.fog = new THREE.FogExp2(caveDark.getHex(), 0.045);

    const camera = new THREE.PerspectiveCamera(73, w / h, 0.08, 70);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x527a8a, 0x10141c, 0.65));
    const dir = new THREE.DirectionalLight(0xa3d4e8, 0.55);
    dir.position.set(16, 12, 16);
    scene.add(dir);

    const lantern = new THREE.PointLight(0xffb454, 1.6, 12);
    lantern.position.set(0.3, -0.1, -0.4);
    camera.add(lantern);
    scene.add(camera);

    const arena = createBiomeArena('cave');
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.72));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Live Underground Cave Mobs!
    const wardenRig = createWikiMobRig(WIKI_MOB_MAP.warden.model, 'warden');
    const wardenPos = new THREE.Vector3(28.5, 2.0, 14.5);
    let wardenYaw = 0;
    wardenRig.root.position.copy(wardenPos);
    scene.add(wardenRig.root);
    let distractTarget: THREE.Vector3 | null = null;
    let distractTimer = 0;

    const batRig = createWikiMobRig(WIKI_MOB_MAP.bat.model, 'bat');
    const batPos = new THREE.Vector3(16.0, 4.4, 24.5);
    batRig.root.position.copy(batPos);
    scene.add(batRig.root);

    const glowSquidRig = createWikiMobRig(WIKI_MOB_MAP['glow-squid'].model, 'glow-squid');
    const glowSquidPos = new THREE.Vector3(8.0, 1.55, 22.0);
    glowSquidRig.root.position.copy(glowSquidPos);
    scene.add(glowSquidRig.root);

    const spiderRig = createWikiMobRig(WIKI_MOB_MAP['cave-spider'].model, 'cave-spider');
    const spiderPos = new THREE.Vector3(19.5, 2.0, 21.5);
    let spiderYaw = 0;
    spiderRig.root.position.copy(spiderPos);
    scene.add(spiderRig.root);

    // 2 Swimming Axolotls inside the deep Lush Cave Water Pool!
    const axolotls = [
      new THREE.Vector3(7.0, 1.25, 19.0),
      new THREE.Vector3(9.0, 1.25, 21.0),
    ].map((p, idx) => {
      const rig = createWikiMobRig(WIKI_MOB_MAP.axolotl.model, 'axolotl');
      rig.root.position.copy(p);
      scene.add(rig.root);
      return { rig, base: p, yaw: 0, phase: idx * 2.4 };
    });

    // Expanding 3D cyan Sculk Vibration Rings (visualizes what the blind Warden hears!)
    const sonarRings: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
    const spawnSonarRing = (origin: THREE.Vector3, color = 0x22d3ee) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.25, 0.42, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(origin.x, origin.y + 0.14, origin.z);
      scene.add(ring);
      sonarRings.push({ mesh: ring, life: 0, maxLife: 1.1 });
    };

    const pos = new THREE.Vector3(15.5, 2.0, 15.5);
    const vel = new THREE.Vector3();
    let onGround = true;
    let wasInWater = false;
    let wasSubmerged = false;
    let lanternBoosted = false;
    let heartbeatAccum = 0;
    let playerNoiseTimer = 0;
    let batYaw = 0;
    let smoothCrouch = 0;

    const handleToggleDoor = () => {
      const res = arena.toggleNearestDoor(pos, 4.5);
      if (res === 'opened') {
        soundEngine.playDoorToggle(true);
        setLog('🚪 Opened the Wooden Refuge Door (Right-Click again to close it behind you!)');
      } else if (res === 'closed') {
        soundEngine.playDoorToggle(false);
        setLog('🚪 Closed the Wooden Refuge Door — safe from Cave Spiders & the Warden!');
      } else if (res === 'iron_locked') {
        soundEngine.playShieldBlock();
        setLog('🔒 Iron Doors cannot be opened by hand — use the Wooden front door!');
      } else {
        setLog('Walk closer to the Wooden Door on the north Stone Refuge Cabin and Right-Click!');
      }
    };

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;
      if (slot === 1) {
        soundEngine.playSwordSwing();
        if (pos.distanceTo(spiderPos) < 4.0) {
          soundEngine.playHit();
          particles.burst(spiderPos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0x14b8a6, 14, 4.0);
          spiderPos.set(22.0, 2.0, 26.0);
          unlockFact('wiki-cave-spider-1');
          setLog('⚔️ Knocked back the venomous Cave Spider!');
        } else {
          setLog('⚔️ Sword slash! Careful — the Warden has 500 HP and is BLIND; sneak (C) or toss Snowballs (Slot 2)!');
        }
      } else if (slot === 2) {
        soundEngine.playBowTwang(0.6);
        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        distractTarget = pos.clone().addScaledVector(forward, 9.5);
        distractTarget.x = THREE.MathUtils.clamp(distractTarget.x, 3, arena.size - 3);
        distractTarget.z = THREE.MathUtils.clamp(distractTarget.z, 3, arena.size - 3);
        distractTarget.y = arena.getFloorHeight(distractTarget.x, 2.5, distractTarget.z);
        distractTimer = 5.5;
        particles.burst(distractTarget.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xe0f2fe, 16, 4.2);
        spawnSonarRing(distractTarget, 0x38bdf8);
        soundEngine.playWardenHeartbeat(0.75);
        unlockFact('wiki-warden-1');
        setLog('❄️ SNOWBALL TOSSED! The blind Warden heard the Sculk vibration and investigated it!');
      } else if (slot === 3) {
        lanternBoosted = !lanternBoosted;
        lantern.intensity = lanternBoosted ? 3.2 : 1.6;
        lantern.distance = lanternBoosted ? 22 : 12;
        setTorchBoost(lanternBoosted);
        soundEngine.playClick();
        setLog(lanternBoosted ? '🔥 Cave Torch lifted high — cavern illuminated!' : 'Torch lowered.');
      } else if (slot === 4) {
        soundEngine.playCureChime();
        setLog('🥛 Drank Milk! Cleared Darkness & Cave Spider Poison!');
      } else if (slot === 5) {
        handleToggleDoor();
      }
    };

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.05,
      isPlaying: () => statusRef.current === 'playing',
      onRightClick: handleToggleDoor,
      onLeftClick: useItem,
      onKeyDown: (e) => {
        if (e.code === 'Digit1') setSelectedSlot(1);
        if (e.code === 'Digit2') setSelectedSlot(2);
        if (e.code === 'Digit3') setSelectedSlot(3);
        if (e.code === 'Digit4') setSelectedSlot(4);
        if (e.code === 'Digit5') setSelectedSlot(5);
        if (e.code === 'KeyE') useItem();
        if (e.code === 'KeyF') handleToggleDoor();
      },
    });

    apiRef.current = {
      useItem,
      toggleDoor: handleToggleDoor,
      lockPointer: () => look.lockPointer(),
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

      atmosphere.update(dt, elapsed, 0.9);
      particles.update(dt);

      let playerLoud = false;
      if (statusRef.current === 'playing') {
        look.update(dt);

        const sneaking = Boolean(look.keys['KeyC'] || look.keys['ShiftLeft'] || look.keys['ShiftRight']);
        smoothCrouch = damp(smoothCrouch, sneaking ? 0.32 : 0, 12, dt);

        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) wish.add(right);
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) wish.sub(right);

        const moveSpeed = wasInWater ? 3.8 : sneaking ? 2.6 : 5.6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(moveSpeed);
          vel.x = damp(vel.x, wish.x, 14, dt);
          vel.z = damp(vel.z, wish.z, 14, dt);
        } else {
          vel.x = damp(vel.x, 0, 12, dt);
          vel.z = damp(vel.z, 0, 12, dt);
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
          Boolean(look.keys['Space']),
          onGround,
          wasInWater,
          7.9
        );
        onGround = phys.onGround;
        if (phys.inWater !== wasInWater) {
          setInWater(phys.inWater);
          if (phys.inWater) {
            unlockFact('wiki-axolotl-1');
            setLog('🌊 Sinking into the Lush Cave Pool! Hold SPACE to swim up alongside the Axolotls!');
          }
        }
        wasInWater = phys.inWater;
        if (phys.submerged !== wasSubmerged) {
          wasSubmerged = phys.submerged;
          setSubmerged(phys.submerged);
        }

        const horizSpd = Math.hypot(vel.x, vel.z);
        playerLoud = !sneaking && horizSpd > 1.2;
        if (playerLoud) {
          playerNoiseTimer += dt;
          if (playerNoiseTimer >= 0.65) {
            playerNoiseTimer = 0;
            spawnSonarRing(pos, 0x2dd4bf);
          }
        }
      }

      // Animate expanding Sculk Sonar Rings
      for (let i = sonarRings.length - 1; i >= 0; i--) {
        const sr = sonarRings[i];
        sr.life += dt;
        const p = sr.life / sr.maxLife;
        const sc = 1 + p * 8.5;
        sr.mesh.scale.set(sc, sc, 1);
        (sr.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.85);
        if (sr.life >= sr.maxLife) {
          scene.remove(sr.mesh);
          sr.mesh.geometry.dispose();
          (sr.mesh.material as THREE.Material).dispose();
          sonarRings.splice(i, 1);
        }
      }

      // Authentic BLIND Warden AI: reacts ONLY to Snowball vibrations, loud footsteps, or close smell!
      const distPlayerToWarden = pos.distanceTo(wardenPos);
      if (statusRef.current === 'playing' && distPlayerToWarden < 18) {
        heartbeatAccum += dt;
        const beatInterval = distPlayerToWarden < 7 ? 0.52 : 1.05;
        if (heartbeatAccum >= beatInterval) {
          heartbeatAccum = 0;
          soundEngine.playWardenHeartbeat(Math.max(0.25, 1 - distPlayerToWarden / 20));
        }
      }

      if (distractTimer > 0 && distractTarget) {
        distractTimer -= dt;
        const toD = distractTarget.clone().sub(wardenPos).setY(0);
        if (toD.length() > 1.2) {
          toD.normalize();
          const wx = wardenPos.x + toD.x * 2.8 * dt;
          const wz = wardenPos.z + toD.z * 2.8 * dt;
          if (!arena.isWalkableCollision(wx, wardenPos.y, wardenPos.z)) wardenPos.x = wx;
          if (!arena.isWalkableCollision(wardenPos.x, wardenPos.y, wz)) wardenPos.z = wz;
          wardenPos.y = damp(wardenPos.y, arena.getFloorHeight(wardenPos.x, wardenPos.y + 0.3, wardenPos.z), 14, dt);
          wardenYaw = dampAngle(wardenYaw, Math.atan2(toD.x, toD.z), 5.0, dt);
        }
        wardenRig.updatePose({ elapsed, walking: 1, action: true });
      } else if (playerLoud && distPlayerToWarden < 16) {
        const toP = pos.clone().sub(wardenPos).setY(0);
        if (toP.length() > 2.2) {
          toP.normalize();
          const wx = wardenPos.x + toP.x * 2.3 * dt;
          const wz = wardenPos.z + toP.z * 2.3 * dt;
          if (!arena.isWalkableCollision(wx, wardenPos.y, wardenPos.z)) wardenPos.x = wx;
          if (!arena.isWalkableCollision(wardenPos.x, wardenPos.y, wz)) wardenPos.z = wz;
          wardenPos.y = damp(wardenPos.y, arena.getFloorHeight(wardenPos.x, wardenPos.y + 0.3, wardenPos.z), 14, dt);
        }
        wardenYaw = dampAngle(wardenYaw, Math.atan2(pos.x - wardenPos.x, pos.z - wardenPos.z), 4.2, dt);
        wardenRig.updatePose({ elapsed, walking: 0.85, action: true });
      } else if (distPlayerToWarden < 4.5) {
        // Sniffing close range even if sneaking!
        wardenYaw = dampAngle(wardenYaw, Math.atan2(pos.x - wardenPos.x, pos.z - wardenPos.z), 2.8, dt);
        wardenRig.updatePose({ elapsed, walking: 0.15, action: true });
      } else {
        // Blindly wandering slowly when you stay quiet!
        wardenYaw = dampAngle(wardenYaw, Math.sin(elapsed * 0.35) * 1.4, 1.4, dt);
        wardenRig.updatePose({ elapsed, walking: 0.18, action: false });
      }
      wardenRig.root.position.copy(wardenPos);
      wardenRig.root.rotation.y = wardenYaw;

      // Animate Cave Bat fluttering smoothly along tangent near cavern ceiling
      const nextBatX = 16.0 + Math.sin(elapsed * 1.9) * 3.2;
      const nextBatZ = 24.5 + Math.cos(elapsed * 1.4) * 2.0;
      batYaw = dampAngle(batYaw, Math.atan2(nextBatX - batPos.x, nextBatZ - batPos.z), 7.5, dt);
      batPos.set(nextBatX, 4.3 + Math.sin(elapsed * 3.4) * 0.45, nextBatZ);
      batRig.root.position.copy(batPos);
      batRig.root.rotation.y = batYaw;
      batRig.updatePose({ elapsed, walking: 1, action: true });

      glowSquidPos.y = 1.45 + Math.sin(elapsed * 1.6) * 0.25;
      glowSquidRig.root.position.copy(glowSquidPos);
      glowSquidRig.root.rotation.y = elapsed * 0.45;
      glowSquidRig.updatePose({ elapsed, walking: 1, action: false });

      // Smoothly animate Cave Spider scuttling
      spiderPos.z = 21.5 + Math.cos(elapsed * 1.6) * 2.2;
      spiderPos.y = damp(spiderPos.y, arena.getFloorHeight(spiderPos.x, spiderPos.y + 0.3, spiderPos.z), 14, dt);
      spiderYaw = dampAngle(spiderYaw, Math.atan2(pos.x - spiderPos.x, pos.z - spiderPos.z), 6.0, dt);
      spiderRig.root.position.copy(spiderPos);
      spiderRig.root.rotation.y = spiderYaw;
      spiderRig.updatePose({ elapsed, walking: 1, action: false });

      // Smoothly animate Axolotls swimming along their curve inside the Lush Cave Water Pool!
      axolotls.forEach((a) => {
        const ax = a.base.x + Math.sin(elapsed * 1.2 + a.phase) * 1.8;
        const az = a.base.z + Math.cos(elapsed * 1.0 + a.phase) * 1.6;
        const vx = Math.cos(elapsed * 1.2 + a.phase) * 1.8 * 1.2;
        const vz = -Math.sin(elapsed * 1.0 + a.phase) * 1.6 * 1.0;
        a.yaw = dampAngle(a.yaw, Math.atan2(vx, vz), 6.5, dt);
        a.rig.root.position.set(ax, 1.15 + Math.sin(elapsed * 2 + a.phase) * 0.14, az);
        a.rig.root.rotation.y = a.yaw;
        a.rig.updatePose({ elapsed, walking: 1, action: false });
      });

      camera.position.set(pos.x, pos.y + 1.62 - smoothCrouch, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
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
  }, [runKey, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="px-2 py-0.5 bg-[#0e242e] border border-[#38bdf8] font-pixel-ui text-[10px] text-[#7dd3fc] shrink-0">
              3D CAVE · DEEP DARK
            </span>
            <span className="text-xs sm:text-sm text-[#e0f2dc] truncate" title={log}>
              {log}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <Link to="/biomes?b=caves-deep-dark" className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <Compass className="w-3.5 h-3.5 text-[#38bdf8]" /> <span className="hidden sm:inline">Biomes</span>
            </Link>
            <button onClick={restartCave} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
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

          {/* Real Underwater Blue Tint Overlay when sinking in the Lush Cave Water Pool! */}
          {submerged && (
            <div className="pointer-events-none absolute inset-0 bg-[#0d4f82]/42 border-4 border-[#38bdf8]/50" />
          )}

          {/* Top Status Pills */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between gap-2">
            <div className="bg-[#090b14]/84 border border-[#38bdf8]/40 px-3 py-1.5 font-pixel-ui text-[11px] text-[#bae6fd]">
              RIGHT-CLICK: Open/Close Doors · WASD + SPACE
            </div>
            <div className="flex gap-2">
              {inWater && (
                <div className="bg-[#0b2a45]/90 border border-[#38bdf8] px-3 py-1.5 font-pixel-ui text-[11px] text-[#e0f2fe] flex items-center gap-1.5">
                  <Waves className="w-3.5 h-3.5 text-[#38bdf8]" /> SWIMMING · HOLD SPACE
                </div>
              )}
              {torchBoost && (
                <div className="bg-[#3b2509]/90 border border-[#fbbf24] px-3 py-1.5 font-pixel-ui text-[11px] text-[#fef08a]">
                  🔥 TORCH HIGH
                </div>
              )}
            </div>
          </div>

          {/* 5-Slot Cave Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-[#38bdf8]/40">
            {CAVE_HOTBAR.map((item) => {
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

          <button
            onClick={toggleFullscreen}
            className="absolute bottom-3 right-3 z-20 mc-btn mc-btn-stone px-2.5 py-1.5 text-[10px]"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>

          {status === 'ready' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/86 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                <div className="font-pixel-title text-lg text-[#38bdf8]">
                  EXPLORE THE 3D UNDERGROUND CAVE
                </div>
                <p className="text-sm sm:text-base text-[#d2e0ed]">
                  Descend into a roofed cavern with Mineshaft beams, a glowing <b>Lush Cave Water Pool</b>{' '}
                  (sink right down &amp; hold <b>SPACE</b> to swim with Axolotls!), a <b>Right-Click Wooden Refuge Door</b>,
                  and a <b>100% blind Warden</b> (hold <b>C</b> to sneak silently or throw Snowballs!), <b>Cave Spider</b>, <b>Bat</b> &amp; <b>Glow Squid</b>!
                </p>
                <button onClick={startCave} className="mc-btn mc-btn-green w-full py-3 text-sm">
                  <Play className="w-4 h-4" /> ENTER 3D CAVE
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
