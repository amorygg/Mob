import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Flame, Play, RotateCcw, BookOpen, Swords, Cat } from 'lucide-react';
import { Layout } from '../components/Layout';
import { createVillageArena } from '../game/world/villageArena';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createVillagerRig } from '../game/models/villagerRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type GameStatus = 'ready' | 'playing' | 'won';

export function CreeperPovPage() {
  const mountRef = useRef<HTMLDivElement>(null);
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
  const keysRef = useRef<Record<string, boolean>>({});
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
    target.root.position.copy(targetPos);
    scene.add(target.root);

    // 2 Prowling Orange Tabby Cats (Creepers are TERRIFIED of Cats!)
    const makeCat = (x: number, z: number) => {
      const g = new THREE.Group();
      const fur = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
      const white = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.62), fur);
      body.position.y = 0.28;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), fur);
      head.position.set(0, 0.38, 0.36);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), white);
      earL.position.set(-0.09, 0.54, 0.34);
      const earR = earL.clone();
      earR.position.x = 0.09;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.38), fur);
      tail.position.set(0, 0.42, -0.4);
      tail.rotation.x = 0.6;
      g.add(body, head, earL, earR, tail);
      g.position.set(x, 2.0, z);
      scene.add(g);
      return { mesh: g, baseX: x, baseZ: z };
    };
    const cats = [makeCat(11.5, 17.5), makeCat(19.5, 16.5)];

    const pos = new THREE.Vector3(15.5, 2.0, 26.0);
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = 0;
    let targetPitch = -0.04;
    let smoothYaw = 0;
    let smoothPitch = -0.04;
    let fuseHeld = false;
    let fuseVal = 0;
    let hissedThisCharge = false;
    let elapsedTotal = 0;
    let catWarnCd = 0;

    apiRef.current = {
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // fallback
        }
      },
      setFuseHeld: (v: boolean) => {
        fuseHeld = v;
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
        if (e.button === 0) fuseHeld = true;
      } else {
        isDragging = true;
        apiRef.current.lockPointer();
      }
    };
    const onMouseUp = () => {
      isDragging = false;
      fuseHeld = false;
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
      if (e.code === 'KeyE') fuseHeld = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'KeyE') fuseHeld = false;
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

      atmosphere.update(dt, elapsed, 0.65);
      particles.update(dt);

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

        const sneaking = Boolean(keysRef.current['ShiftLeft']);
        const speed = fuseHeld ? 2.2 : sneaking ? 3.0 : 4.9;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(speed);
          vel.x += (wish.x - vel.x) * Math.min(1, dt * 14);
          vel.z += (wish.z - vel.z) * Math.min(1, dt * 14);
        } else {
          vel.x *= Math.exp(-12 * dt);
          vel.z *= Math.exp(-12 * dt);
        }

        // Cats patrol & push Creepers away in fear!
        let nearCat = false;
        cats.forEach((c, idx) => {
          const cx = c.baseX + Math.sin(elapsed * 1.1 + idx * 2) * 2.4;
          const cz = c.baseZ + Math.cos(elapsed * 0.9 + idx * 2) * 1.8;
          c.mesh.position.set(cx, 2.0, cz);
          c.mesh.lookAt(pos.x, 2.0, pos.z);
          const distCat = pos.distanceTo(c.mesh.position);
          if (distCat < 3.6) {
            nearCat = true;
            const repel = pos.clone().sub(c.mesh.position).setY(0).normalize();
            vel.x += repel.x * dt * 28;
            vel.z += repel.z * dt * 28;
            if (catWarnCd <= 0) {
              catWarnCd = 1.6;
              soundEngine.playCatMeow();
              unlockFact('creeper-cats');
              setBanner('🐱 MEOW! Creepers are terrified of Cats — circle around them!');
            }
          }
        });
        if (catWarnCd > 0) catWarnCd -= dt;
        setScaredByCat(nearCat);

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
          7.8
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Target strolls slowly
        targetPos.set(15.5 + Math.sin(elapsed * 0.7) * 2.8, 2.0, 14.0 + Math.cos(elapsed * 0.5) * 1.6);
        target.root.position.copy(targetPos);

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
        setFusePct(Math.round(fuseVal * 100));
      }

      // Creeper eye height = 1.5m + swelling camera shake!
      const shake = fuseVal > 0 ? (Math.random() - 0.5) * 0.14 * fuseVal : 0;
      camera.position.set(pos.x + shake, pos.y + 1.5 + shake, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = smoothYaw;
      camera.rotation.x = smoothPitch;
      camera.fov = 72 + fuseVal * 14;
      camera.updateProjectionMatrix();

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
  }, [runKey, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#1b3d1e] border border-[#4ade80] font-pixel-ui text-[11px] text-[#bbf7d0]">
              CREEPER POV · SILENT FUSE
            </span>
            <span className="text-sm sm:text-base text-[#e0f2dc]">{banner}</span>
          </div>
          <button onClick={restartGame} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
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
