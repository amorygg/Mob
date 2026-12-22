import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Zap, Play, RotateCcw, BookOpen, Swords, Box } from 'lucide-react';
import { Layout } from '../components/Layout';
import { createBiomeArena } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type GameStatus = 'ready' | 'playing' | 'won';

export function EndermanPovPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<GameStatus>('ready');
  const [stolen, setStolen] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [warpFlash, setWarpFlash] = useState(false);
  const [banner, setBanner] = useState(
    'Towering 2.55m eye height! Click / E to TELEPORT, steal all 3 glowing blocks (F), and AVOID the Water Well!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<GameStatus>('ready');
  const keysRef = useRef<Record<string, boolean>>({});
  const apiRef = useRef<{ lockPointer: () => void; teleport: () => void; steal: () => void }>({
    lockPointer: () => {},
    teleport: () => {},
    steal: () => {},
  });

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const startGame = useCallback(() => {
    soundEngine.playEnderTeleport();
    setStatus('playing');
    statusRef.current = 'playing';
    unlockFact('enderman-height');
    apiRef.current.lockPointer();
  }, [unlockFact]);

  const restartGame = useCallback(() => {
    setStolen(0);
    setElapsedSec(0);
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
    const sky = new THREE.Color('#110a1f');
    scene.background = sky;
    scene.fog = new THREE.FogExp2(sky.getHex(), 0.036);

    const camera = new THREE.PerspectiveCamera(74, w / h, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xa855f7, 0x150e24, 0.78));
    const dir = new THREE.DirectionalLight(0xe9d5ff, 0.85);
    dir.position.set(16, 26, 12);
    scene.add(dir);

    const arena = createBiomeArena('end');
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.86));
    scene.add(arena.decorGroup);
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Long dark spindly Enderman arms in bottom corners!
    const arms = new THREE.Group();
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x161321 });
    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.85), darkMat);
    lArm.position.set(-0.4, -0.34, -0.58);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.85), darkMat);
    rArm.position.set(0.4, -0.34, -0.58);
    arms.add(lArm, rArm);
    camera.add(arms);
    scene.add(camera);

    // 3 Glowing Stealable Village Blocks
    const stealTargets = [
      new THREE.Vector3(10.5, 2.5, 19.5),
      new THREE.Vector3(23.5, 2.5, 13.5),
      new THREE.Vector3(15.5, 2.5, 12.5),
    ].map((p) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.72, 0.72),
        new THREE.MeshLambertMaterial({ map: tex.grassTop, emissive: 0x6b21a8, emissiveIntensity: 0.55 })
      );
      m.position.copy(p);
      scene.add(m);
      return { mesh: m, pos: p, taken: false };
    });

    const pos = new THREE.Vector3(15.5, 2.0, 26.5);
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = 0;
    let targetPitch = -0.05;
    let smoothYaw = 0;
    let smoothPitch = -0.05;
    let stolenCount = 0;
    let elapsedTotal = 0;

    const performTeleport = () => {
      if (statusRef.current !== 'playing') return;
      const dirVec = new THREE.Vector3(-Math.sin(smoothYaw), 0, -Math.cos(smoothYaw));
      // Step forward up to 11 blocks until safe spot
      let bestX = pos.x;
      let bestZ = pos.z;
      for (let dist = 11; dist >= 2; dist -= 1) {
        const tx = THREE.MathUtils.clamp(pos.x + dirVec.x * dist, 2, 29);
        const tz = THREE.MathUtils.clamp(pos.z + dirVec.z * dist, 2, 29);
        if (!arena.isWalkableCollision(tx, 2.0, tz)) {
          bestX = tx;
          bestZ = tz;
          break;
        }
      }
      particles.burst(pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xc084fc, 16, 4.5, 1);
      pos.set(bestX, 2.0, bestZ);
      particles.burst(pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xe879f9, 16, 4.5, 1);
      soundEngine.playEnderTeleport();
      setWarpFlash(true);
      setTimeout(() => setWarpFlash(false), 180);
    };

    const performSteal = () => {
      if (statusRef.current !== 'playing') return;
      for (const b of stealTargets) {
        if (b.taken) continue;
        if (pos.distanceTo(b.pos) < 3.4) {
          b.taken = true;
          b.mesh.visible = false;
          stolenCount++;
          setStolen(stolenCount);
          soundEngine.playCureChime();
          particles.burst(b.pos, 0xc084fc, 18, 4.2);
          setBanner(`🟣 Stole block ${stolenCount}/3!`);
          if (stolenCount >= 3) {
            unlockFact('enderman-blocks');
            unlockAchievement('ender-heist', 'Block Bandit', 'Teleported and stole 3 blocks as an Enderman!');
            soundEngine.playWin();
            setStatus('won');
            statusRef.current = 'won';
            if (document.pointerLockElement) document.exitPointerLock();
          }
          return;
        }
      }
      setBanner('Move within 3 blocks of a glowing purple grass block to steal it (F)!');
    };

    apiRef.current = {
      lockPointer: () => {
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // fallback
        }
      },
      teleport: performTeleport,
      steal: performSteal,
    };

    let isDragging = false;
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) performTeleport();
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
      if (e.code === 'KeyE') performTeleport();
      if (e.code === 'KeyF') performSteal();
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

    let wasInWater = false;
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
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
      arena.updateDecor(elapsed);
      particles.update(dt);

      stealTargets.forEach((b, i) => {
        if (!b.taken) {
          b.mesh.rotation.y += dt * 1.4;
          b.mesh.position.y = 2.5 + Math.sin(elapsed * 3 + i) * 0.14;
        }
      });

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
          8.0
        );
        onGround = phys.onGround;
        wasInWater = phys.inWater;

        // Touching Water Well burns Enderman & panic-teleports back to dry land!
        if (arena.grid.get(Math.floor(pos.x), 1, Math.floor(pos.z)) === 'water') {
          soundEngine.playEnderScream();
          soundEngine.playEnderTeleport();
          unlockFact('enderman-water');
          pos.set(15.5, 2.0, 25.0);
          setWarpFlash(true);
          setTimeout(() => setWarpFlash(false), 260);
          setBanner('💧 WATER BURNS ENDERMEN! You panic-teleported back to dry land!');
        }
      }

      // Towering 2.55m Enderman Eye Height!
      camera.position.set(pos.x, pos.y + 2.55, pos.z);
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
  }, [runKey, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#31144d] border border-[#c084fc] font-pixel-ui text-[11px] text-[#f3e8ff]">
              ENDERMAN POV · 2.55M
            </span>
            <span className="text-sm sm:text-base text-[#e6daf2]">{banner}</span>
          </div>
          <button onClick={restartGame} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {/* Subtle Enderman purple vision vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: warpFlash
                ? 'inset 0 0 120px rgba(192, 132, 252, 0.92)'
                : 'inset 0 0 80px rgba(126, 34, 206, 0.42)',
            }}
          />

          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between">
            <div className="bg-[#090b14]/84 border border-[#c084fc]/50 px-3 py-2 font-pixel-ui text-xs text-[#e9d5ff] flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" /> STOLEN BLOCKS: {stolen} / 3
            </div>
            <div className="bg-[#090b14]/84 border border-[#c084fc]/50 px-3 py-2 font-pixel-ui text-xs text-[#ffd866]">
              TIME: {elapsedSec}s
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-2">
            <button onClick={() => apiRef.current.teleport()} className="mc-btn mc-btn-amber px-4 py-1.5 text-xs">
              <Zap className="w-3.5 h-3.5" /> [E] Teleport
            </button>
            <button onClick={() => apiRef.current.steal()} className="mc-btn mc-btn-green px-4 py-1.5 text-xs">
              <Box className="w-3.5 h-3.5" /> [F] Steal Block
            </button>
          </div>

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#d8b4fe]">BECOME THE ENDERMAN</div>
                    <p className="text-sm sm:text-base text-[#e3d7f2]">
                      Tower above the village at <b>2.55m eye height</b>! Click or press <b>E</b> to
                      warp across the arena, press <b>F</b> to steal 3 glowing grass blocks, and stay
                      out of the Water Well!
                    </p>
                    <button onClick={startGame} className="mc-btn mc-btn-green w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER ENDER VISION
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#d8b4fe]">HEIST COMPLETE!</div>
                    <p className="text-base text-[#e3d7f2]">
                      Stole all 3 village blocks in <b>{elapsedSec}s</b>!
                    </p>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      <button onClick={restartGame} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Beat Time
                      </button>
                      <Link to="/mob/enderman/meet" className="mc-btn mc-btn-amber px-4 py-2.5 text-xs">
                        <Swords className="w-4 h-4" /> Meet Enderman
                      </Link>
                      <Link to="/mob/enderman" className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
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
