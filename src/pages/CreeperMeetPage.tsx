import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Swords, Cat, Flame, Zap, Shield, Play, RotateCcw, RefreshCw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { createVillageArena } from '../game/world/villageArena';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createCreeperRig } from '../game/models/creeperRig';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type MeetStatus = 'ready' | 'playing' | 'defeated';

const CREEPER_HOTBAR = [
  { slot: 1, name: 'Iron Sword', icon: Swords, color: '#dbe7f2' },
  { slot: 2, name: 'Summon Cat', icon: Cat, color: '#fbbf24' },
  { slot: 3, name: 'Flint&Steel', icon: Flame, color: '#fb923c' },
  { slot: 4, name: 'Lightning', icon: Zap, color: '#38e8ff' },
  { slot: 5, name: 'Shield', icon: Shield, color: '#93c5fd' },
] as const;

export function CreeperMeetPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<MeetStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [hp, setHp] = useState(20);
  const [catActive, setCatActive] = useState(false);
  const [boomFlash, setBoomFlash] = useState(false);
  const [log, setLog] = useState(
    'Knock Creepers back with Sword (1), summon a Cat (2) to scare them, or strike them with Lightning (4)!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<MeetStatus>('ready');
  const slotRef = useRef(1);
  const keysRef = useRef<Record<string, boolean>>({});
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

  const startMeet = useCallback(() => {
    soundEngine.playSwordSwing();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartMeet = useCallback(() => {
    setHp(20);
    setCatActive(false);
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
    const sky = new THREE.Color('#13212e');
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
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.85));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Friendly 3D Cat ally (scares Creepers!)
    const catGroup = new THREE.Group();
    const cFur = new THREE.MeshLambertMaterial({ color: 0xf59e0b });
    const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.62), cFur);
    cBody.position.y = 0.28;
    const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), cFur);
    cHead.position.set(0, 0.38, 0.36);
    catGroup.add(cBody, cHead);
    catGroup.visible = false;
    scene.add(catGroup);
    const catPos = new THREE.Vector3();
    let catTimer = 0;

    interface CreeperActor {
      rig: ReturnType<typeof createCreeperRig>;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      hp: number;
      fuse: number;
      forcedFuse: boolean;
      charged: boolean;
      hissed: boolean;
      hurtTimer: number;
      alive: boolean;
      respawnTimer: number;
    }

    const creepers: CreeperActor[] = [
      new THREE.Vector3(10.5, 2.0, 23.0),
      new THREE.Vector3(16.0, 2.0, 25.0),
      new THREE.Vector3(21.5, 2.0, 23.0),
    ].map((sp) => {
      const rig = createCreeperRig(1.0);
      rig.root.position.copy(sp);
      scene.add(rig.root);
      return {
        rig,
        pos: sp.clone(),
        vel: new THREE.Vector3(),
        hp: 20,
        fuse: 0,
        forcedFuse: false,
        charged: false,
        hissed: false,
        hurtTimer: 0,
        alive: true,
        respawnTimer: 0,
      };
    });

    const pos = arena.playerStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    let targetYaw = 0;
    let targetPitch = -0.04;
    let smoothYaw = 0;
    let smoothPitch = -0.04;
    let curHp = 20;

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;

      let nearest: CreeperActor | null = null;
      let minD = Infinity;
      for (const c of creepers) {
        if (!c.alive) continue;
        const d = pos.distanceTo(c.pos);
        if (d < minD) {
          minD = d;
          nearest = c;
        }
      }

      if (slot === 1) {
        soundEngine.playSwordSwing();
        if (nearest && minD < 4.0) {
          nearest.hp -= 7;
          nearest.hurtTimer = 0.25;
          nearest.vel.add(nearest.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(8.0));
          soundEngine.playHit();
          particles.burst(nearest.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x4ade80, 10, 3.8);
          if (nearest.hp <= 0) {
            nearest.alive = false;
            nearest.rig.root.visible = false;
            nearest.respawnTimer = 6;
            setLog('Creeper defeated before it could detonate! Dropped Gunpowder.');
          } else {
            setLog(`Knockback slash! Pushing Creepers away resets their fuse! (HP: ${nearest.hp})`);
          }
        }
      } else if (slot === 2) {
        catPos.set(pos.x, 2.0, pos.z + 1.2);
        catGroup.position.copy(catPos);
        catGroup.visible = true;
        catTimer = 14;
        setCatActive(true);
        soundEngine.playCatMeow();
        unlockFact('creeper-cats');
        setLog('🐱 CAT SUMMONED! Every nearby Creeper panics and sprints away!');
      } else if (slot === 3) {
        if (nearest && minD < 5.0) {
          nearest.forcedFuse = true;
          soundEngine.playCreeperHiss();
          unlockFact('creeper-flint');
          setLog('🔥 FLINT & STEEL! Forced the Creeper to ignite immediately — BACK UP!');
        } else {
          setLog('Get within 5 blocks of a Creeper to ignite it with Flint & Steel!');
        }
      } else if (slot === 4) {
        if (nearest && minD < 14) {
          nearest.charged = true;
          nearest.rig.setCharged(true);
          soundEngine.playExplosion();
          particles.burst(nearest.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x38e8ff, 24, 6.0, 2);
          unlockFact('creeper-charged');
          unlockAchievement('lightning-caller', 'Charged Chaos', 'Struck a Creeper with lightning!');
          setLog('⚡ LIGHTNING STRIKE! Created a glowing CHARGED CREEPER (2× blast power!)');
        }
      } else if (slot === 5) {
        soundEngine.playShieldBlock();
        setLog('🛡️ Shield equipped — standing with Slot 5 selected blocks 80% of explosion damage!');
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

      atmosphere.update(dt, elapsed, 0.7);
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

        if (catTimer > 0) {
          catTimer -= dt;
          catGroup.position.y = 2.0 + Math.abs(Math.sin(elapsed * 8)) * 0.1;
          if (catTimer <= 0) {
            catGroup.visible = false;
            setCatActive(false);
          }
        }

        // Update Creepers AI
        for (const c of creepers) {
          if (!c.alive) {
            c.respawnTimer -= dt;
            if (c.respawnTimer <= 0) {
              c.hp = 20;
              c.fuse = 0;
              c.forcedFuse = false;
              c.charged = false;
              c.rig.setCharged(false);
              c.alive = true;
              c.pos.set(8 + Math.random() * 16, 2.0, 24.0);
              c.rig.root.position.copy(c.pos);
              c.rig.root.visible = true;
            }
            continue;
          }

          if (c.vel.lengthSq() > 0.01) {
            const kx = c.pos.x + c.vel.x * dt;
            const kz = c.pos.z + c.vel.z * dt;
            if (!arena.isWalkableCollision(kx, c.pos.y, c.pos.z)) c.pos.x = kx;
            if (!arena.isWalkableCollision(c.pos.x, c.pos.y, kz)) c.pos.z = kz;
            c.vel.multiplyScalar(Math.exp(-7 * dt));
          }

          if (c.hurtTimer > 0) {
            c.hurtTimer -= dt;
            c.rig.setHurtFlash(true);
          } else {
            c.rig.setHurtFlash(false);
          }

          const scared = catTimer > 0 && c.pos.distanceTo(catPos) < 9.0 && !c.forcedFuse;
          const distP = c.pos.distanceTo(pos);

          if (scared) {
            const away = c.pos.clone().sub(catPos).setY(0).normalize();
            const mx = c.pos.x + away.x * 4.5 * dt;
            const mz = c.pos.z + away.z * 4.5 * dt;
            if (!arena.isWalkableCollision(mx, c.pos.y, c.pos.z)) c.pos.x = mx;
            if (!arena.isWalkableCollision(c.pos.x, c.pos.y, mz)) c.pos.z = mz;
            c.fuse = Math.max(0, c.fuse - dt * 2);
            c.rig.root.lookAt(c.pos.x + away.x * 2, 2.0, c.pos.z + away.z * 2);
            c.rig.updatePose({ elapsed: elapsed * 1.4, walking: 1, fuse: 0 });
          } else {
            if (c.forcedFuse || distP < 3.2) {
              if (!c.hissed) {
                c.hissed = true;
                soundEngine.playCreeperHiss();
              }
              c.fuse += dt / 1.5;
              if (c.fuse >= 1.0) {
                // DETONATE!
                c.alive = false;
                c.rig.root.visible = false;
                c.respawnTimer = 6;
                soundEngine.playExplosion();
                setBoomFlash(true);
                setTimeout(() => setBoomFlash(false), 300);
                particles.burst(c.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), c.charged ? 0x38e8ff : 0xffffff, 28, 7.5, 4);

                const radius = c.charged ? 7.5 : 4.8;
                if (distP < radius) {
                  const rawDmg = c.charged ? 14 : 8;
                  const finalDmg = slotRef.current === 5 ? 2 : rawDmg;
                  curHp = Math.max(0, curHp - finalDmg);
                  setHp(curHp);
                  if (slotRef.current === 5) soundEngine.playShieldBlock();
                  if (curHp <= 0) {
                    soundEngine.playLose();
                    setStatus('defeated');
                    statusRef.current = 'defeated';
                    if (document.pointerLockElement) document.exitPointerLock();
                  }
                }
                continue;
              }
            } else {
              c.fuse = Math.max(0, c.fuse - dt * 1.2);
              if (c.fuse <= 0.05) c.hissed = false;
              const toP = pos.clone().sub(c.pos).setY(0).normalize();
              const mx = c.pos.x + toP.x * 2.7 * dt;
              const mz = c.pos.z + toP.z * 2.7 * dt;
              if (!arena.isWalkableCollision(mx, c.pos.y, c.pos.z)) c.pos.x = mx;
              if (!arena.isWalkableCollision(c.pos.x, c.pos.y, mz)) c.pos.z = mz;
            }
            c.rig.root.lookAt(pos.x, 2.0, pos.z);
            c.rig.updatePose({ elapsed, walking: c.fuse > 0 ? 0 : 1, fuse: c.fuse });
          }

          c.rig.root.position.copy(c.pos);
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
  }, [runKey, unlockAchievement, unlockFact]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#1b3d1e] border border-[#4ade80] font-pixel-ui text-[11px] text-[#bbf7d0]">
              MEET CREEPER
            </span>
            <span className="text-sm sm:text-base text-[#e0f2dc]">{log}</span>
          </div>
          <button onClick={restartMeet} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative w-full h-[66vh] min-h-[450px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />
          {boomFlash && <div className="pointer-events-none absolute inset-0 bg-white/75" />}

          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between">
            <div className="bg-[#090b14]/84 border border-[#4ade80]/40 px-3 py-2 flex items-center gap-1">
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
            {catActive && (
              <div className="bg-[#090b14]/84 border border-[#fbbf24] px-3 py-2 font-pixel-ui text-xs text-[#fde68a]">
                🐱 CAT ACTIVE
              </div>
            )}
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-[#4ade80]/40">
            {CREEPER_HOTBAR.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`px-2.5 py-1.5 flex flex-col items-center min-w-[68px] cursor-pointer ${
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

          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-[#06070f]/84 backdrop-blur-[3px] flex items-center justify-center p-4">
              <div className="dungeons-card max-w-lg w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#4ade80]">MEET THE CREEPER</div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">
                      Experiment with real Creeper mechanics: knock them back with your <b>Sword</b>,
                      summon a <b>Cat</b> to scare them away, ignite them with <b>Flint &amp; Steel</b>,
                      or supercharge them with <b>Lightning</b>!
                    </p>
                    <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER CREEPER ARENA
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">BLOWN UP BY CREEPER!</div>
                    <div className="flex flex-col gap-2.5">
                      <Link to="/mob/creeper/pov" className="mc-btn mc-btn-green py-3 text-xs">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: BECOME THE CREEPER!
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
