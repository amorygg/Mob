import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Ghost, Droplets, Swords, Sparkles, Apple, Play, RotateCcw, RefreshCw, Maximize2, Minimize2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { createBiomeArena } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createEndermanRig } from '../game/models/endermanRig';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type MeetStatus = 'ready' | 'playing' | 'defeated';

const ENDER_HOTBAR = [
  { slot: 1, name: 'Pumpkin', icon: Ghost, color: '#fb923c' },
  { slot: 2, name: 'Water Bucket', icon: Droplets, color: '#38bdf8' },
  { slot: 3, name: 'Iron Sword', icon: Swords, color: '#dbe7f2' },
  { slot: 4, name: 'Ender Pearl', icon: Sparkles, color: '#c084fc' },
  { slot: 5, name: 'Gold Apple', icon: Apple, color: '#ffcc29' },
] as const;

export function EndermanMeetPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<MeetStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [hp, setHp] = useState(20);
  const [wearingPumpkin, setWearingPumpkin] = useState(false);
  const [aggroWarning, setAggroWarning] = useState(false);
  const [log, setLog] = useState(
    'Put on the Carved Pumpkin (Slot 1) to stare safely — or look directly at an Enderman without it to provoke it!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<MeetStatus>('ready');
  const slotRef = useRef(1);
  const pumpkinRef = useRef(false);
  const apiRef = useRef<{ useItem: () => void; lockPointer: () => void }>({
    useItem: () => {},
    lockPointer: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);
  useEffect(() => {
    pumpkinRef.current = wearingPumpkin;
  }, [wearingPumpkin]);

  const startMeet = useCallback(() => {
    soundEngine.playEnderTeleport();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartMeet = useCallback(() => {
    setHp(20);
    setWearingPumpkin(false);
    pumpkinRef.current = false;
    setAggroWarning(false);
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
    const sky = new THREE.Color('#0c0817');
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), 0.036);

    const camera = new THREE.PerspectiveCamera(72, w / h, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x8e6ec7, 0x150e24, 0.78));
    const dir = new THREE.DirectionalLight(0xd8b4fe, 0.85);
    dir.position.set(16, 26, 12);
    scene.add(dir);

    const arena = createBiomeArena('end');
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.86));
    scene.add(arena.decorGroup);
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    interface EnderActor {
      rig: ReturnType<typeof createEndermanRig>;
      pos: THREE.Vector3;
      yaw: number;
      hp: number;
      angry: boolean;
      attackCd: number;
      tpCd: number;
      hurtTimer: number;
      alive: boolean;
      respawnTimer: number;
      seed: number;
    }

    const endermen: EnderActor[] = [
      new THREE.Vector3(12.0, 2.0, 22.5),
      new THREE.Vector3(20.0, 2.0, 22.5),
    ].map((sp, i) => {
      const rig = createEndermanRig(1.0);
      rig.root.position.copy(sp);
      scene.add(rig.root);
      return {
        rig,
        pos: sp.clone(),
        yaw: 0,
        hp: 40,
        angry: false,
        attackCd: 0,
        tpCd: 3 + i * 2,
        hurtTimer: 0,
        alive: true,
        respawnTimer: 0,
        seed: i * 3,
      };
    });

    const pos = arena.playerStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    let curHp = 20;
    let wasInWater = false;
    let lastAnyAngry = false;

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;

      if (slot === 1) {
        const next = !pumpkinRef.current;
        pumpkinRef.current = next;
        setWearingPumpkin(next);
        soundEngine.playClick();
        if (next) {
          unlockFact('enderman-pumpkin');
          setLog('🎃 CARVED PUMPKIN ON! You can now stare straight at Endermen without angering them!');
        } else {
          setLog('Removed Carved Pumpkin — watch where you look!');
        }
      } else if (slot === 2) {
        // Splash Water Bucket!
        soundEngine.playBurnSizzle();
        particles.burst(pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x38bdf8, 22, 5.2, 6);
        let splashed = 0;
        for (const e of endermen) {
          if (!e.alive) continue;
          if (e.pos.distanceTo(pos) < 5.8) {
            e.hp -= 10;
            e.angry = false;
            e.pos.set(7 + Math.random() * 18, 2.0, 24.5);
            e.rig.root.position.copy(e.pos);
            soundEngine.playEnderTeleport();
            splashed++;
          }
        }
        if (splashed > 0) {
          unlockFact('enderman-water');
          setLog('💧 SPLASHED WATER! The Enderman took damage and teleported away in panic!');
        } else {
          setLog('Splashed Water at your feet — great shield against Endermen!');
        }
      } else if (slot === 3) {
        soundEngine.playSwordSwing();
        for (const e of endermen) {
          if (!e.alive) continue;
          if (pos.distanceTo(e.pos) < 3.8) {
            e.hp -= 8;
            e.angry = true;
            e.hurtTimer = 0.25;
            soundEngine.playHit();
            particles.burst(e.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xc084fc, 12, 4.0);
            if (e.hp <= 0) {
              e.alive = false;
              e.rig.root.visible = false;
              e.respawnTimer = 7;
              setLog('Enderman defeated! Dropped an Ender Pearl!');
            } else {
              setLog(`Hit Enderman! Remaining HP: ${e.hp}/40`);
            }
          }
        }
      } else if (slot === 4) {
        const dirVec = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const tx = THREE.MathUtils.clamp(pos.x + dirVec.x * 9, 2, arena.size - 2);
        const tz = THREE.MathUtils.clamp(pos.z + dirVec.z * 9, 2, arena.size - 2);
        if (!arena.isWalkableCollision(tx, 2.0, tz)) {
          pos.set(tx, 2.0, tz);
          vel.set(0, 0, 0);
          soundEngine.playEnderTeleport();
          particles.burst(pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xc084fc, 16, 4.0);
          setLog('🟣 Ender Pearl warp!');
        }
      } else if (slot === 5) {
        curHp = Math.min(20, curHp + 8);
        setHp(curHp);
        soundEngine.playCureChime();
        setLog('🍎 Ate Golden Apple (+8 HP)!');
      }
    };

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.02,
      isPlaying: () => statusRef.current === 'playing',
      onLeftClick: useItem,
      onRightClick: () => {
        const res = arena.toggleNearestDoor(pos, 4.4);
        if (res === 'opened' || res === 'closed') {
          soundEngine.playDoorToggle(res === 'opened');
          setLog(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
        }
      },
      onKeyDown: (e) => {
        if (e.code === 'Digit1') setSelectedSlot(1);
        if (e.code === 'Digit2') setSelectedSlot(2);
        if (e.code === 'Digit3') setSelectedSlot(3);
        if (e.code === 'Digit4') setSelectedSlot(4);
        if (e.code === 'Digit5') setSelectedSlot(5);
        if (e.code === 'KeyE') useItem();
      },
      onWheel: (e) => {
        setSelectedSlot((prev) => (e.deltaY > 0 ? (prev % 5) + 1 : ((prev + 3) % 5) + 1));
      },
    });

    apiRef.current = {
      useItem,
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
      atmosphere.update(dt, elapsed, 0.9);
      arena.updateDecor(elapsed);
      particles.update(dt);

      if (statusRef.current === 'playing') {
        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) wish.add(right);
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) wish.sub(right);

        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(5.6);
          vel.x = damp(vel.x, wish.x, 14, dt);
          vel.z = damp(vel.z, wish.z, 14, dt);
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
        wasInWater = phys.inWater;

        // Gaze check: did player look directly at an Enderman's face without a Carved Pumpkin?!
        const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        let anyAngry = false;

        for (const e of endermen) {
          if (!e.alive) {
            e.respawnTimer -= dt;
            if (e.respawnTimer <= 0) {
              e.hp = 40;
              e.angry = false;
              e.alive = true;
              e.pos.set(10 + Math.random() * 12, 2.0, 23.0);
              e.rig.root.position.copy(e.pos);
              e.rig.root.visible = true;
            }
            continue;
          }

          if (e.hurtTimer > 0) {
            e.hurtTimer -= dt;
            e.rig.setHurtFlash(true);
          } else {
            e.rig.setHurtFlash(false);
          }

          const headPos = e.pos.clone().add(new THREE.Vector3(0, 2.45, 0));
          const toHead = headPos.sub(camera.position).normalize();
          const dot = camDir.dot(toHead);

          if (!pumpkinRef.current && !e.angry && dot > 0.975) {
            e.angry = true;
            soundEngine.playEnderScream();
            unlockFact('enderman-eye-contact');
            unlockAchievement('stare-contest', 'Bad Eye Contact', 'Stared straight into an Enderman without a Pumpkin!');
            setLog('👁️ YOU STARED AT ITS EYES! The Enderman unhinged its jaw and is teleporting!');
          }

          if (e.angry) {
            anyAngry = true;
            const toP = pos.clone().sub(e.pos).setY(0);
            const dist = toP.length();
            if (dist > 1.5) {
              toP.normalize();
              const mx = e.pos.x + toP.x * 4.4 * dt;
              const mz = e.pos.z + toP.z * 4.4 * dt;
              if (!arena.isWalkableCollision(mx, e.pos.y, e.pos.z)) e.pos.x = mx;
              if (!arena.isWalkableCollision(e.pos.x, e.pos.y, mz)) e.pos.z = mz;
            }
            e.tpCd -= dt;
            if (e.tpCd <= 0 && dist > 4.5) {
              e.tpCd = 4.2;
              const behindX = THREE.MathUtils.clamp(pos.x + (Math.random() - 0.5) * 4, 3, arena.size - 3);
              const behindZ = THREE.MathUtils.clamp(pos.z + (Math.random() - 0.5) * 4, 3, arena.size - 3);
              if (!arena.isWalkableCollision(behindX, 2.0, behindZ)) {
                particles.burst(e.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xc084fc, 12, 4);
                e.pos.set(behindX, 2.0, behindZ);
                soundEngine.playEnderTeleport();
              }
            }

            if (e.attackCd > 0) e.attackCd -= dt;
            if (dist < 1.9 && e.attackCd <= 0) {
              e.attackCd = 1.25;
              curHp = Math.max(0, curHp - 5);
              setHp(curHp);
              soundEngine.playHit();
              if (curHp <= 0) {
                soundEngine.playLose();
                setStatus('defeated');
                statusRef.current = 'defeated';
                if (document.pointerLockElement) document.exitPointerLock();
              }
            }
          }

          e.pos.y = damp(e.pos.y, arena.getFloorHeight(e.pos.x, e.pos.y, e.pos.z), 12, dt);
          e.yaw = dampAngle(e.yaw, Math.atan2(pos.x - e.pos.x, pos.z - e.pos.z), 7.0, dt);
          e.rig.root.position.copy(e.pos);
          e.rig.root.rotation.y = e.yaw;
          e.rig.setHeldBlockVisible(!e.angry);
          e.rig.updatePose({ elapsed, walking: e.angry ? 1 : 0.1, angry: e.angry ? 1 : 0 });
        }

        if (anyAngry !== lastAnyAngry) {
          lastAnyAngry = anyAngry;
          setAggroWarning(anyAngry);
        }
      }

      camera.position.set(pos.x, pos.y + 1.65, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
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
  }, [runKey, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="px-2 py-0.5 bg-[#31144d] border border-[#c084fc] font-pixel-ui text-[10px] text-[#f3e8ff] shrink-0">
              MEET ENDERMAN
            </span>
            <span className="text-xs sm:text-sm text-[#e6daf2] truncate" title={log}>
              {log}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button onClick={restartMeet} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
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

          {/* Carved Pumpkin Mask Overlay when Slot 1 Pumpkin is worn! */}
          {wearingPumpkin && (
            <div
              className="pointer-events-none absolute inset-0 border-[34px] border-[#b45309]/85"
              style={{ boxShadow: 'inset 0 0 80px rgba(120, 53, 15, 0.85)' }}
            />
          )}

          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-[#e879f9] -translate-y-1/2" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-[#e879f9] -translate-x-1/2" />
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between">
            <div className="bg-[#090b14]/84 border border-[#c084fc]/40 px-3 py-2 flex items-center gap-1">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block w-3.5 h-3.5 border border-black ${
                    hp >= (idx + 1) * 2 ? 'bg-[#e63946]' : 'bg-[#25292e]'
                  }`}
                />
              ))}
              <span className="ml-1.5 font-pixel-ui text-xs text-[#ffb3ba]">{hp}/20</span>
            </div>
            {aggroWarning && (
              <div className="bg-[#4c0d45]/90 border border-[#e879f9] px-3 py-2 font-pixel-ui text-xs text-[#f5d0fe] animate-pulse">
                👁️ ENDERMAN PROVOKED!
              </div>
            )}
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-[#c084fc]/40">
            {ENDER_HOTBAR.map((item) => {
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

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#d8b4fe]">MEET THE ENDERMAN</div>
                    <p className="text-sm sm:text-base text-[#e3d7f2]">
                      Endermen stay calm until you stare into their eyes! Equip the{' '}
                      <b>Carved Pumpkin (1)</b> to look safely, or splash a <b>Water Bucket (2)</b>{' '}
                      to burn &amp; teleport them away!
                    </p>
                    <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER END ARENA
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">ENDER-STRUCK!</div>
                    <div className="flex flex-col gap-2.5">
                      <Link to="/mob/enderman/pov" className="mc-btn mc-btn-green py-3 text-xs">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: BECOME THE ENDERMAN!
                      </Link>
                      <button onClick={restartMeet} className="mc-btn mc-btn-stone py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Respawn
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
