import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Flame, Play, RotateCcw, BookOpen, Swords, Cat, Maximize2, Minimize2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { createVillageArena } from '../game/world/villageArena';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { createCatRig } from '../game/models/friendlyRigs';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type GameStatus = 'ready' | 'playing' | 'won';

export function CreeperPovPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [fusePct, setFusePct] = useState(0);
  const [scaredByCat, setScaredByCat] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [boomFlash, setBoomFlash] = useState(false);
  const [banner, setBanner] = useState(
    'Sneak silently within 3.5 blocks of the target (avoid the prowling Cats!) and hold CLICK / E to ignite your 1.5s fuse!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<GameStatus>('ready');
  const apiRef = useRef<{ lockPointer: () => void; setFuseHeld: (v: boolean) => void }>({
    lockPointer: () => {},
    setFuseHeld: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const startGame = useCallback(() => {
    soundEngine.playCreeperHiss();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartGame = useCallback(() => {
    setFusePct(0);
    setElapsedSec(0);
    setBoomFlash(false);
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
    const sky = new THREE.Color('#13222e');
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), 0.03);

    const camera = new THREE.PerspectiveCamera(72, w / h, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9ec7e8, 0x1d2b1f, 0.9));
    const dir = new THREE.DirectionalLight(0xfff0c9, 1.0);
    dir.position.set(14, 26, 12);
    scene.add(dir);

    const arena = createVillageArena();
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.84));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Target strolling in the village square
    const target = createVillagerRig(1.0);
    const targetPos = new THREE.Vector3(15.5, 2.0, 14.0);
    let targetActorYaw = 0;
    target.root.position.copy(targetPos);
    scene.add(target.root);

    // 2 Authentic 3D Prowling Tabby Cats (Creepers are TERRIFIED of Cats!)
    const cats = [
      { baseX: 11.5, baseZ: 17.5 },
      { baseX: 19.5, baseZ: 16.5 },
    ].map(({ baseX, baseZ }) => {
      const rig = createCatRig(1.0);
      rig.root.position.set(baseX, 2.0, baseZ);
      scene.add(rig.root);
      return { rig, baseX, baseZ, pos: new THREE.Vector3(baseX, 2.0, baseZ), yaw: 0 };
    });

    const pos = new THREE.Vector3(15.5, 2.0, 26.0);
    const vel = new THREE.Vector3();
    let onGround = true;
    let fuseHeld = false;
    let fuseVal = 0;
    let hissedThisCharge = false;
    let elapsedTotal = 0;
    let catWarnCd = 0;
    let wasInWater = false;
    let smoothFov = 72;
    let lastSec = -1;
    let lastFusePct = -1;
    let lastNearCat = false;

    const handleDoorToggle = () => {
      const res = arena.toggleNearestDoor(pos, 4.4);
      if (res === 'opened' || res === 'closed') {
        soundEngine.playDoorToggle(res === 'opened');
        setBanner(res === 'opened' ? '🚪 Right-Click: Opened Wooden Door!' : '🚪 Right-Click: Closed Wooden Door!');
      }
    };

    const look = createFpsLookController({
      domElement: renderer.domElement,
      initialYaw: 0,
      initialPitch: -0.04,
      isPlaying: () => statusRef.current === 'playing',
      onLeftClick: () => {
        fuseHeld = true;
      },
      onLeftRelease: () => {
        fuseHeld = false;
      },
      onRightClick: handleDoorToggle,
      onKeyDown: (e) => {
        if (e.code === 'KeyE') fuseHeld = true;
      },
      onKeyUp: (e) => {
        if (e.code === 'KeyE') fuseHeld = false;
      },
    });

    apiRef.current = {
      lockPointer: look.lockPointer,
      setFuseHeld: (v: boolean) => {
        fuseHeld = v;
      },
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
      atmosphere.update(dt, elapsed, 0.65);
      particles.update(dt);

      if (statusRef.current === 'playing') {
        elapsedTotal += dt;
        const curSec = Math.floor(elapsedTotal);
        if (curSec !== lastSec) {
          lastSec = curSec;
          setElapsedSec(curSec);
        }

        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) wish.add(right);
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) wish.sub(right);

        const sneaking = Boolean(look.keys['ShiftLeft'] || look.keys['ShiftRight']);
        const speed = fuseHeld ? 2.2 : sneaking ? 3.0 : 4.9;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(speed);
          vel.x = damp(vel.x, wish.x, 14, dt);
          vel.z = damp(vel.z, wish.z, 14, dt);
        } else {
          vel.x *= Math.exp(-12 * dt);
          vel.z *= Math.exp(-12 * dt);
        }

        // Authentic 3D Cats patrol smoothly & push Creepers away in fear!
        let nearCat = false;
        cats.forEach((c, idx) => {
          const cx = c.baseX + Math.sin(elapsed * 1.05 + idx * 2) * 2.4;
          const cz = c.baseZ + Math.cos(elapsed * 0.85 + idx * 2) * 1.8;
          const dx = cx - c.pos.x;
          const dz = cz - c.pos.z;
          c.pos.set(cx, 2.0, cz);
          if (Math.hypot(dx, dz) > 0.002) {
            c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz), 6.5, dt);
          }
          c.rig.root.position.copy(c.pos);
          c.rig.root.rotation.y = c.yaw;
          c.rig.updatePose({ elapsed, walking: 0.9 });

          const distCat = pos.distanceTo(c.pos);
          if (distCat < 3.6) {
            nearCat = true;
            const repel = pos.clone().sub(c.pos).setY(0).normalize();
            vel.x += repel.x * dt * 26;
            vel.z += repel.z * dt * 26;
            if (catWarnCd <= 0) {
              catWarnCd = 1.6;
              soundEngine.playCatMeow();
              unlockFact('creeper-cats');
              setBanner('🐱 MEOW! Creepers are terrified of Cats — circle around them!');
            }
          }
        });
        if (catWarnCd > 0) catWarnCd -= dt;
        if (nearCat !== lastNearCat) {
          lastNearCat = nearCat;
          setScaredByCat(nearCat);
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
          7.8
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Target strolls smoothly with real walking animation & damped facing!
        const nextTx = 15.5 + Math.sin(elapsed * 0.65) * 2.8;
        const nextTz = 14.0 + Math.cos(elapsed * 0.5) * 1.6;
        const tdx = nextTx - targetPos.x;
        const tdz = nextTz - targetPos.z;
        targetPos.set(nextTx, 2.0, nextTz);
        if (Math.hypot(tdx, tdz) > 0.002) {
          targetActorYaw = dampAngle(targetActorYaw, Math.atan2(tdx, tdz), 6.0, dt);
        }
        target.root.position.copy(targetPos);
        target.root.rotation.y = targetActorYaw;
        target.updatePose({ elapsed, walking: 0.75 });

        // Creeper 1.5s Swelling Fuse!
        const distTarget = pos.distanceTo(targetPos);
        if (fuseHeld && !nearCat) {
          if (!hissedThisCharge) {
            hissedThisCharge = true;
            soundEngine.playCreeperHiss();
          }
          fuseVal = Math.min(1, fuseVal + dt / 1.5);
          if (fuseVal >= 1) {
            soundEngine.playExplosion();
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xffffff, 35, 8.0, 4, 1.5);
            particles.burst(pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x4ade80, 22, 7.0, 5, 1.3);
            setBoomFlash(true);
            setTimeout(() => setBoomFlash(false), 380);

            if (distTarget <= 4.2) {
              unlockFact('creeper-silent');
              unlockAchievement('boom-sneak', 'Silent Detonation', 'Snuck up and detonated as a Creeper!');
              setStatus('won');
              statusRef.current = 'won';
              if (document.pointerLockElement) document.exitPointerLock();
            } else {
              fuseVal = 0;
              hissedThisCharge = false;
              setBanner('💥 BOOM — too far! Sneak within 4 blocks of the target before detonating!');
            }
          }
        } else {
          fuseVal = Math.max(0, fuseVal - dt * 1.4);
          if (fuseVal <= 0.05) hissedThisCharge = false;
        }
        const pct = Math.round(fuseVal * 100);
        if (pct !== lastFusePct) {
          lastFusePct = pct;
          setFusePct(pct);
        }
      }

      // Creeper eye height = 1.5m + smooth swelling camera shake & FOV!
      const shake = fuseVal > 0 ? Math.sin(elapsed * 55) * 0.07 * fuseVal : 0;
      camera.position.set(pos.x + shake, pos.y + 1.5 + shake * 0.5, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;
      const targetFov = 72 + fuseVal * 14;
      smoothFov = damp(smoothFov, targetFov, 12, dt);
      if (Math.abs(camera.fov - smoothFov) > 0.05) {
        camera.fov = smoothFov;
        camera.updateProjectionMatrix();
      }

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
            <span className="px-2 py-0.5 bg-[#1b3d1e] border border-[#4ade80] font-pixel-ui text-[10px] text-[#bbf7d0] shrink-0">
              CREEPER POV · SILENT FUSE
            </span>
            <span className="text-xs sm:text-sm text-[#e0f2dc] truncate" title={banner}>
              {banner}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button onClick={restartGame} className="mc-btn mc-btn-stone px-2 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Reset</span>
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

          {boomFlash && <div className="pointer-events-none absolute inset-0 bg-white/85" />}

          {/* Fuse Charge Bar */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5">
              {fusePct > 0 && (
                <div className="bg-black/80 border-2 border-[#4ade80] px-3 py-1.5 text-center">
                  <div className="font-pixel-title text-xs text-white animate-pulse">
                    SWELLING FUSE: {fusePct}%
                  </div>
                  <div className="w-44 h-2.5 bg-[#1a241b] mt-1 overflow-hidden">
                    <div className="h-full bg-[#4ade80]" style={{ width: `${fusePct}%` }} />
                  </div>
                </div>
              )}
              {scaredByCat && (
                <div className="px-3 py-1 bg-[#7c2d12]/90 border border-[#fb923c] font-pixel-ui text-xs text-[#ffedd5] flex items-center gap-1.5">
                  <Cat className="w-4 h-4" /> CAT NEARBY — RUNNING AWAY!
                </div>
              )}
            </div>
          )}

          <div className="pointer-events-none absolute top-3 right-3 bg-[#090b14]/84 border border-[#4ade80]/40 px-3 py-2 font-pixel-ui text-xs text-[#ffd866]">
            TIME: {elapsedSec}s
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
            <button
              onMouseDown={() => apiRef.current.setFuseHeld(true)}
              onMouseUp={() => apiRef.current.setFuseHeld(false)}
              onMouseLeave={() => apiRef.current.setFuseHeld(false)}
              className="mc-btn mc-btn-danger px-5 py-2 text-xs"
            >
              <Flame className="w-4 h-4" /> HOLD [E] TO SWELL &amp; EXPLODE
            </button>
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
                    <div className="font-pixel-title text-lg text-[#4ade80]">BECOME THE CREEPER</div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">
                      Completely silent footsteps! Slip past the prowling <b>Cats</b> (they scare
                      you back!), sneak within 4 blocks of the target, and hold <b>Click / E</b> for
                      1.5s to detonate!
                    </p>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> START CREEPER STEALTH
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#4ade80]">KABOOM!! TARGET HIT!</div>
                    <p className="text-base text-[#d6ebd1]">
                      Classic silent ambush completed in <b>{elapsedSec}s</b>!
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Play Again
                      </button>
                      <Link to="/mob/creeper/meet" className="mc-btn mc-btn-amber px-4 py-2.5 text-xs">
                        <Swords className="w-4 h-4" /> Meet Creeper
                      </Link>
                      <Link to="/mob/creeper" className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
                        <BookOpen className="w-4 h-4" /> Mob Book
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
