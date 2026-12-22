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
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { createBiomeArena } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createWikiMobRig } from '../game/models/wikiMobRig';
import { dampAngle } from '../game/models/smoothMotion';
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
  const keysRef = useRef<Record<string, boolean>>({});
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
      return { rig, base: p, phase: idx * 2.4 };
    });

    const pos = new THREE.Vector3(15.5, 2.0, 15.5);
    const vel = new THREE.Vector3();
    let onGround = true;
    let wasInWater = false;
    let targetYaw = 0;
    let targetPitch = -0.05;
    let smoothYaw = 0;
    let smoothPitch = -0.05;
    let lanternBoosted = false;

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
          setLog('⚔️ Sword slash! Careful — the Warden has 500 HP, distract it with Snowballs (Slot 2) instead!');
        }
      } else if (slot === 2) {
        soundEngine.playBowTwang(0.6);
        const forward = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
        distractTarget = pos.clone().addScaledVector(forward, 8.5);
        distractTarget.x = THREE.MathUtils.clamp(distractTarget.x, 3, 28);
        distractTarget.z = THREE.MathUtils.clamp(distractTarget.z, 3, 28);
        distractTarget.y = 2.0;
        distractTimer = 5.0;
        particles.burst(distractTarget.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xe0f2fe, 16, 4.2);
        unlockFact('wiki-warden-1');
        setLog('❄️ SNOWBALL TOSSED! The blind Warden heard the vibration and turned toward it!');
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
      if (e.code === 'KeyF') handleToggleDoor();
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

      atmosphere.update(dt, elapsed, 0.9);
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

        const moveSpeed = wasInWater ? 3.8 : 5.6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(moveSpeed);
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
        if (phys.inWater !== wasInWater) {
          setInWater(phys.inWater);
          if (phys.inWater) {
            unlockFact('wiki-axolotl-1');
            setLog('🌊 Sinking into the Lush Cave Pool! Hold SPACE to swim up alongside the Axolotls!');
          }
        }
        wasInWater = phys.inWater;
        setSubmerged(phys.submerged);
      }

      // Smoothly animate Warden (damp-turns toward Snowball vibration or player)
      if (distractTimer > 0 && distractTarget) {
        distractTimer -= dt;
        const toD = distractTarget.clone().sub(wardenPos).setY(0);
        if (toD.length() > 1.2) {
          toD.normalize();
          const wx = wardenPos.x + toD.x * 2.8 * dt;
          const wz = wardenPos.z + toD.z * 2.8 * dt;
          if (!arena.isWalkableCollision(wx, wardenPos.y, wardenPos.z)) wardenPos.x = wx;
          if (!arena.isWalkableCollision(wardenPos.x, wardenPos.y, wz)) wardenPos.z = wz;
          wardenYaw = dampAngle(wardenYaw, Math.atan2(toD.x, toD.z), 5.0, dt);
        }
        wardenRig.updatePose({ elapsed, walking: 1, action: true });
      } else {
        const toP = pos.clone().sub(wardenPos);
        wardenYaw = dampAngle(wardenYaw, Math.atan2(toP.x, toP.z), 3.6, dt);
        wardenRig.updatePose({ elapsed, walking: 0.25, action: false });
      }
      wardenRig.root.position.copy(wardenPos);
      wardenRig.root.rotation.y = wardenYaw;

      // Animate Cave Bat fluttering near cavern ceiling & Glow Squid drifting in pool
      batPos.x = 16.0 + Math.sin(elapsed * 1.9) * 3.2;
      batPos.y = 4.3 + Math.sin(elapsed * 3.4) * 0.45;
      batPos.z = 24.5 + Math.cos(elapsed * 1.4) * 2.0;
      batRig.root.position.copy(batPos);
      batRig.root.rotation.y = elapsed * 1.2;
      batRig.updatePose({ elapsed, walking: 1, action: true });

      glowSquidPos.y = 1.45 + Math.sin(elapsed * 1.6) * 0.25;
      glowSquidRig.root.position.copy(glowSquidPos);
      glowSquidRig.root.rotation.y = elapsed * 0.5;
      glowSquidRig.updatePose({ elapsed, walking: 1, action: false });

      // Animate Cave Spider scuttling
      spiderPos.z = 21.5 + Math.cos(elapsed * 1.6) * 2.2;
      spiderRig.root.position.copy(spiderPos);
      spiderRig.root.lookAt(pos.x, 2.0, pos.z);
      spiderRig.updatePose({ elapsed, walking: 1, action: false });

      // Animate Axolotls swimming in the Lush Cave Water Pool!
      axolotls.forEach((a) => {
        const ax = a.base.x + Math.sin(elapsed * 1.2 + a.phase) * 1.8;
        const az = a.base.z + Math.cos(elapsed * 1.0 + a.phase) * 1.6;
        a.rig.root.position.set(ax, 1.15 + Math.sin(elapsed * 2 + a.phase) * 0.14, az);
        a.rig.root.rotation.y = elapsed * 0.9 + a.phase;
        a.rig.updatePose({ elapsed, walking: 1, action: false });
      });

      camera.position.set(pos.x, pos.y + 1.62, pos.z);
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
  }, [runKey, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#0e242e] border border-[#38bdf8] font-pixel-ui text-[11px] text-[#7dd3fc]">
              3D UNDERGROUND CAVE · LUSH POOL &amp; DEEP DARK
            </span>
            <span className="text-sm sm:text-base text-[#e0f2dc]">{log}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link to="/biomes?b=caves-deep-dark" className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <Compass className="w-3.5 h-3.5 text-[#38bdf8]" /> All Biomes
            </Link>
            <button onClick={restartCave} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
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

          {status === 'ready' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/86 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                <div className="font-pixel-title text-lg text-[#38bdf8]">
                  EXPLORE THE 3D UNDERGROUND CAVE
                </div>
                <p className="text-sm sm:text-base text-[#d2e0ed]">
                  Descend into a roofed cavern with Mineshaft beams, a glowing <b>Lush Cave Water Pool</b>{' '}
                  (sink right down &amp; hold <b>SPACE</b> to swim with Axolotls!), a <b>Right-Click Wooden Refuge Door</b>,
                  and a patrolling <b>Warden</b>, <b>Breeze</b>, &amp; <b>Cave Spider</b>!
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
