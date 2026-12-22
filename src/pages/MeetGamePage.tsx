import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  Swords,
  Sun,
  Sparkles,
  DoorClosed,
  Drumstick,
  Eye,
  Play,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { createVillageArena, VillageArena } from '../game/world/villageArena';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createZombieRig } from '../game/models/zombieRig';
import { createVillagerRig } from '../game/models/villagerRig';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

type MeetStatus = 'ready' | 'playing' | 'defeated';

const HOTBAR_ITEMS = [
  { slot: 1, id: 'sword', name: 'Iron Sword', nameId: 'Pedang Besi', icon: Swords, color: '#cbd5e1' },
  { slot: 2, id: 'sun', name: 'Sun Lever', nameId: 'Tuas Matahari', icon: Sun, color: '#ffd866' },
  { slot: 3, id: 'cure', name: 'Cure Kit', nameId: 'Paket Sembuh', icon: Sparkles, color: '#c084fc' },
  { slot: 4, id: 'door', name: 'Oak Door', nameId: 'Pintu Kayu', icon: DoorClosed, color: '#b8834a' },
  { slot: 5, id: 'flesh', name: 'Rotten Flesh', nameId: 'Daging Busuk', icon: Drumstick, color: '#a85a47' },
] as const;

export function MeetGamePage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<MeetStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [playerHp, setPlayerHp] = useState(20);
  const [isDay, setIsDay] = useState(false);
  const [sensesOn, setSensesOn] = useState(false);
  const [curedCount, setCuredCount] = useState(0);
  const [defeatedCount, setDefeatedCount] = useState(0);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [actionLog, setActionLog] = useState(
    lang === 'id'
      ? 'Pilih item 1-5 lalu Klik atau tekan E untuk berinteraksi dengan Zombi!'
      : 'Pick hotbar slots 1-5, then Click or press E to interact with the Zombies!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<MeetStatus>('ready');
  const slotRef = useRef(1);
  const dayRef = useRef(false);
  const sensesRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const useItemRef = useRef<() => void>(() => {});
  const lockRef = useRef<() => void>(() => {});

  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    slotRef.current = selectedSlot;
  }, [selectedSlot]);
  useEffect(() => {
    dayRef.current = isDay;
  }, [isDay]);
  useEffect(() => {
    sensesRef.current = sensesOn;
  }, [sensesOn]);

  const startMeet = useCallback(() => {
    soundEngine.playSwordSwing();
    setStatus('playing');
    statusRef.current = 'playing';
    lockRef.current();
  }, []);

  const restartMeet = useCallback(() => {
    setPlayerHp(20);
    setIsDay(false);
    dayRef.current = false;
    setCuredCount(0);
    setDefeatedCount(0);
    setStatus('playing');
    statusRef.current = 'playing';
    setRunKey((k) => k + 1);
  }, []);

  const toggleSenses = useCallback(() => {
    setSensesOn((prev) => {
      const next = !prev;
      sensesRef.current = next;
      if (next) {
        soundEngine.playClick();
        unlockFact('detection-40');
      }
      return next;
    });
  }, [unlockFact]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    const nightColor = new THREE.Color('#0c1420');
    const dayColor = new THREE.Color('#6db8f7');
    scene.background = nightColor.clone();
    scene.fog = new THREE.Fog(nightColor.clone(), 12, 36);

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0x88a2cc, 0.78);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xc2dcff, 0.9);
    dirLight.position.set(16, 26, 10);
    scene.add(dirLight);

    const arena: VillageArena = createVillageArena();
    const tex = getVoxelTextures();
    const worldGroup = buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.92);
    scene.add(worldGroup);
    arena.doors.forEach((d) => scene.add(d.mesh));

    // Square Moon & Sun
    const moon = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 4),
      new THREE.MeshBasicMaterial({ color: 0xe6f2ff, side: THREE.DoubleSide })
    );
    moon.position.set(22, 22, -6);
    moon.lookAt(16, 2, 16);
    scene.add(moon);

    const sun = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe66d, side: THREE.DoubleSide })
    );
    sun.position.set(8, -10, -6);
    sun.lookAt(16, 2, 16);
    scene.add(sun);

    // First-person held item in bottom-right corner
    const handGroup = new THREE.Group();
    const swordBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.56, 0.08),
      new THREE.MeshLambertMaterial({ color: 0xd9e2e8 })
    );
    swordBlade.position.set(0.42, -0.25, -0.62);
    swordBlade.rotation.set(-0.35, 0.25, 0.15);
    handGroup.add(swordBlade);
    camera.add(handGroup);
    scene.add(camera);

    // Spawn 2 interactive Zombies with AI state machine
    interface ZombieActor {
      rig: ReturnType<typeof createZombieRig>;
      villagerRig: ReturnType<typeof createVillagerRig>;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      hp: number;
      hurtTimer: number;
      burnTick: number;
      attackCd: number;
      cured: boolean;
      respawnTimer: number;
      state: 'wander' | 'chase' | 'seek-shade' | 'cured' | 'dead';
      wanderAngle: number;
    }

    const zombies: ZombieActor[] = [
      new THREE.Vector3(10.5, 2.0, 23.5),
      new THREE.Vector3(22.5, 2.0, 23.5),
    ].map((spawnPos, idx) => {
      const rig = createZombieRig(1.0);
      rig.root.position.copy(spawnPos);
      scene.add(rig.root);

      const villagerRig = createVillagerRig(1.0);
      villagerRig.root.visible = false;
      scene.add(villagerRig.root);

      return {
        rig,
        villagerRig,
        pos: spawnPos.clone(),
        vel: new THREE.Vector3(),
        hp: 20,
        hurtTimer: 0,
        burnTick: 0,
        attackCd: 0,
        cured: false,
        respawnTimer: 0,
        state: 'chase',
        wanderAngle: idx * 2,
      };
    });

    // Particle burst system
    const particles: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const pGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const spawnBurst = (at: THREE.Vector3, colorHex: number) => {
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
        m.position.set(at.x, at.y + 1.1, at.z);
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 3.5,
            1.8 + Math.random() * 2.2,
            (Math.random() - 0.5) * 3.5
          ),
          life: 0.65,
        });
      }
    };

    // Player state
    const pos = arena.playerStart.clone();
    let velY = 0;
    let onGround = true;
    let yaw = 0; // facing south toward zombies (+Z)
    let pitch = -0.05;
    let swingAnim = 0;
    let curPlayerHp = 20;
    let dayBlend = 0;

    // Hotbar action handler
    const useActiveItem = () => {
      if (statusRef.current !== 'playing') return;
      swingAnim = 1.0;
      const slot = slotRef.current;

      // Find nearest active zombie in front
      let nearest: ZombieActor | null = null;
      let nearestDist = Infinity;
      for (const z of zombies) {
        if (z.state === 'dead' || z.cured) continue;
        const d = pos.distanceTo(z.pos);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z;
        }
      }

      if (slot === 1) {
        // Iron Sword
        soundEngine.playSwordSwing();
        if (nearest && nearestDist < 3.6) {
          nearest.hp -= 7;
          nearest.hurtTimer = 0.3;
          const push = nearest.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(5.5);
          nearest.vel.add(push);
          soundEngine.playHit();
          spawnBurst(nearest.pos, 0xdd3333);
          unlockFact('horde-call');

          if (nearest.hp <= 0) {
            nearest.state = 'dead';
            nearest.rig.root.visible = false;
            nearest.respawnTimer = 6;
            setDefeatedCount((c) => c + 1);
            spawnBurst(nearest.pos, 0xcccccc);
            soundEngine.playZombieGroan(0.6);
            setActionLog('Zombie defeated! Dropped Rotten Flesh (new Zombie spawns in 6s).');
          } else {
            setActionLog(`Slash! Zombie HP: ${nearest.hp}/20 — nearby Zombies alerted!`);
          }
        } else {
          setActionLog('Swung Iron Sword! Get closer to a Zombie (within 3.5 blocks).');
        }
      } else if (slot === 2) {
        // Sunlight Lever!
        const nextDay = !dayRef.current;
        dayRef.current = nextDay;
        setIsDay(nextDay);
        if (nextDay) {
          soundEngine.playBurnSizzle();
          unlockFact('sunlight-burn');
          setActionLog('☀ SUNRISE! Unshaded Zombies catch fire and flee for tree shadows!');
        } else {
          soundEngine.playZombieGroan(0.95);
          setActionLog('☾ NIGHTFALL! Zombies stop burning and resume hunting you!');
        }
      } else if (slot === 3) {
        // Cure Kit (Weakness + Golden Apple)
        if (nearest && nearestDist < 4.2) {
          nearest.cured = true;
          nearest.state = 'cured';
          nearest.rig.root.visible = false;
          nearest.villagerRig.root.visible = true;
          nearest.villagerRig.root.position.copy(nearest.pos);
          soundEngine.playCureChime();
          spawnBurst(nearest.pos, 0xd8b4fe);
          spawnBurst(nearest.pos, 0xffd866);
          setCuredCount((c) => c + 1);
          unlockFact('zombie-cure');
          unlockAchievement('village-healer', 'Zombie Doctor', 'Cured a Zombie back into a friendly Villager!');
          setActionLog('✨ CURED! Weakness + Golden Apple turned the Zombie into a grateful Villager!');
        } else {
          soundEngine.playClick();
          setActionLog('Move closer to a Zombie (within 4 blocks) to throw Weakness + Golden Apple!');
        }
      } else if (slot === 4) {
        // Toggle/Repair Oak Door
        const door = arena.doors[0];
        door.broken = !door.broken;
        door.hp = 4;
        door.mesh.visible = !door.broken;
        soundEngine.playDoorBash(false);
        setActionLog(door.broken ? 'Opened the Cottage Wooden Door!' : 'Closed & fortified the Wooden Door!');
      } else if (slot === 5) {
        // Rotten Flesh
        soundEngine.playZombieGroan(1.3);
        curPlayerHp = Math.min(20, curPlayerHp + 2);
        setPlayerHp(curPlayerHp);
        setActionLog('Ew! Ate Rotten Flesh (+2 HP, 80% chance of Hunger in the real game!).');
      }
    };

    useItemRef.current = useActiveItem;
    lockRef.current = () => {
      try {
        const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Drag fallback
      }
    };

    let isDragging = false;
    const onMouseDown = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) useActiveItem();
      } else {
        isDragging = true;
        try {
          const res = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Drag fallback
        }
      }
    };
    const onMouseUp = () => {
      isDragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (statusRef.current !== 'playing') return;
      if (document.pointerLockElement === renderer.domElement || isDragging) {
        yaw -= e.movementX * 0.0028;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0024, -1.15, 1.15);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Digit1') setSelectedSlot(1);
      if (e.code === 'Digit2') setSelectedSlot(2);
      if (e.code === 'Digit3') setSelectedSlot(3);
      if (e.code === 'Digit4') setSelectedSlot(4);
      if (e.code === 'Digit5') setSelectedSlot(5);
      if (e.code === 'KeyE') useActiveItem();
      if (e.code === 'KeyV') toggleSenses();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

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

      // Day/Night sky transition
      const targetDay = dayRef.current ? 1 : 0;
      dayBlend += (targetDay - dayBlend) * Math.min(1, dt * 4);
      const sky = nightColor.clone().lerp(dayColor, dayBlend);
      scene.background = sky;
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(sky);
      ambient.intensity = THREE.MathUtils.lerp(0.75, 1.35, dayBlend);
      dirLight.intensity = THREE.MathUtils.lerp(0.85, 1.4, dayBlend);
      moon.position.y = THREE.MathUtils.lerp(22, -10, dayBlend);
      sun.position.y = THREE.MathUtils.lerp(-10, 23, dayBlend);

      // Tint held item block to match hotbar slot
      const activeItem = HOTBAR_ITEMS.find((i) => i.slot === slotRef.current);
      if (activeItem) {
        (swordBlade.material as THREE.MeshLambertMaterial).color.set(activeItem.color);
      }

      if (statusRef.current === 'playing') {
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const move = new THREE.Vector3();

        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) move.add(forward);
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) move.sub(forward);
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) move.add(right);
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) move.sub(right);

        if (move.lengthSq() > 0) {
          move.normalize().multiplyScalar(5.4 * dt);
          if (!arena.isWalkableCollision(pos.x + move.x, pos.y, pos.z)) pos.x += move.x;
          if (!arena.isWalkableCollision(pos.x, pos.y, pos.z + move.z)) pos.z += move.z;
        }

        if (keysRef.current['Space'] && onGround) {
          velY = 7.6;
          onGround = false;
        }
        velY -= 20 * dt;
        pos.y += velY * dt;
        if (pos.y <= 2.0) {
          pos.y = 2.0;
          velY = 0;
          onGround = true;
        }

        // Update Zombies AI
        zombies.forEach((z, idx) => {
          z.rig.setSensesVisible(sensesRef.current);

          if (z.state === 'dead') {
            z.respawnTimer -= dt;
            if (z.respawnTimer <= 0) {
              z.hp = 20;
              z.state = 'chase';
              z.pos.set(idx === 0 ? 7.5 : 24.5, 2.0, 25.5);
              z.rig.root.position.copy(z.pos);
              z.rig.root.visible = true;
            }
            return;
          }

          if (z.cured) {
            // Happy cured villager hops gently
            z.villagerRig.root.position.y = 2.0 + Math.abs(Math.sin(elapsed * 4 + idx)) * 0.14;
            z.villagerRig.root.lookAt(pos.x, 2.0, pos.z);
            return;
          }

          // Knockback velocity decay
          if (z.vel.lengthSq() > 0.01) {
            const nx = z.pos.x + z.vel.x * dt;
            const nz = z.pos.z + z.vel.z * dt;
            if (!arena.isWalkableCollision(nx, z.pos.y, z.pos.z)) z.pos.x = nx;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, nz)) z.pos.z = nz;
            z.vel.multiplyScalar(Math.max(0, 1 - dt * 6));
          }

          if (z.hurtTimer > 0) {
            z.hurtTimer -= dt;
            z.rig.setHurtFlash(true);
          } else {
            z.rig.setHurtFlash(false);
          }

          // Check sunlight burning!
          const shaded = arena.isShadedAt(z.pos.x, z.pos.y, z.pos.z);
          const isBurning = dayRef.current && !shaded;
          z.rig.setBurning(isBurning);
          z.rig.updateFire(elapsed);

          if (isBurning) {
            z.burnTick += dt;
            if (z.burnTick >= 1.1) {
              z.burnTick = 0;
              z.hp -= 3;
              z.hurtTimer = 0.2;
              if (z.hp <= 0) {
                z.state = 'dead';
                z.rig.root.visible = false;
                z.respawnTimer = 6;
                setDefeatedCount((c) => c + 1);
                spawnBurst(z.pos, 0xff7714);
                return;
              }
            }
          }

          // AI Target: seek nearest shade tree/well if burning, else chase player!
          const target = isBurning ? new THREE.Vector3(22.5, 2.0, 18.5) : pos;
          const dir = target.clone().sub(z.pos);
          dir.y = 0;
          const dist = dir.length();

          if (dist > 1.25) {
            dir.normalize();
            const zSpeed = isBurning ? 3.2 : 2.55;
            const mx = z.pos.x + dir.x * zSpeed * dt;
            const mz = z.pos.z + dir.z * zSpeed * dt;
            if (!arena.isWalkableCollision(mx, z.pos.y, z.pos.z)) z.pos.x = mx;
            if (!arena.isWalkableCollision(z.pos.x, z.pos.y, mz)) z.pos.z = mz;
            const stride = Math.sin(elapsed * 7 + idx);
            z.rig.leftLeg.rotation.x = stride * 0.58;
            z.rig.rightLeg.rotation.x = -stride * 0.58;
            z.rig.leftShin.rotation.x = Math.max(0, -stride) * 0.52;
            z.rig.rightShin.rotation.x = Math.max(0, stride) * 0.52;
            z.rig.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(elapsed * 5 + idx) * 0.1;
            z.rig.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(elapsed * 5 + idx) * 0.1;
            z.rig.leftForearm.rotation.x = -0.34;
            z.rig.rightForearm.rotation.x = -0.34;
          }

          z.rig.updateExpression({
            elapsed,
            angry: isBurning ? 0.95 : dist < 6 ? 0.65 : 0.25,
            jawOpen: isBurning ? 0.75 : dist < 2.2 ? 0.5 : 0.08,
          });
          z.rig.root.position.copy(z.pos);
          z.rig.root.lookAt(target.x, z.pos.y, target.z);

          // Attack player if close
          if (z.attackCd > 0) z.attackCd -= dt;
          const distPlayer = z.pos.distanceTo(pos);
          if (!isBurning && distPlayer < 1.55 && z.attackCd <= 0) {
            z.attackCd = 1.15;
            curPlayerHp = Math.max(0, curPlayerHp - 3);
            setPlayerHp(curPlayerHp);
            setHurtFlash(true);
            setTimeout(() => setHurtFlash(false), 180);
            soundEngine.playHit();
            soundEngine.playZombieGroan(0.85);
            if (curPlayerHp <= 0) {
              soundEngine.playLose();
              setStatus('defeated');
              statusRef.current = 'defeated';
              if (document.pointerLockElement) document.exitPointerLock();
            }
          }
        });
      }

      // Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vel.y -= 8 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.life <= 0) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      camera.position.set(pos.x, pos.y + 1.65, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      swingAnim = Math.max(0, swingAnim - dt * 5.5);
      handGroup.rotation.x = -swingAnim * 0.9;
      handGroup.position.z = -swingAnim * 0.15;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      renderer.dispose();
    };
  }, [runKey, unlockAchievement, unlockFact, toggleSenses]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-3">
        {/* Top Action Feedback Bar */}
        <div className="mc-panel px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#5c3b15] border border-[#e0a043] font-pixel-ui text-[11px] text-[#ffe4ad]">
              MEET MODE
            </span>
            <span className="text-base sm:text-lg text-[#e0f2dc] leading-tight">{actionLog}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSenses}
              className={`mc-btn px-2.5 py-1 text-xs ${sensesOn ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              <Eye className="w-3.5 h-3.5" /> Senses (V)
            </button>
            <button onClick={restartMeet} className="mc-btn mc-btn-stone px-2.5 py-1 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3D Arena Viewport */}
        <div className="relative w-full h-[64vh] min-h-[430px] mc-panel p-1 overflow-hidden">
          <div ref={mountRef} className="w-full h-full cursor-crosshair select-none" />

          {hurtFlash && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: 'inset 0 0 90px rgba(255, 30, 30, 0.78)' }}
            />
          )}

          {/* Crosshair */}
          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white -translate-y-1/2 shadow" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white -translate-x-1/2 shadow" />
              </div>
            </div>
          )}

          {/* Top HUD */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap justify-between gap-2">
            <div className="bg-black/70 border-2 border-[#0a0f0b] px-3 py-2 flex items-center gap-1">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block w-3.5 h-3.5 border border-black ${
                    playerHp >= (idx + 1) * 2
                      ? 'bg-[#e63946]'
                      : playerHp === idx * 2 + 1
                        ? 'bg-[#9c252e]'
                        : 'bg-[#2a2e2a]'
                  }`}
                />
              ))}
              <span className="ml-1.5 font-pixel-ui text-xs text-[#ffb3ba]">{playerHp}/20</span>
            </div>

            <div className="bg-black/70 border-2 border-[#0a0f0b] px-3 py-2 font-pixel-ui text-xs flex gap-3">
              <span className="text-[#ffd866]">{isDay ? '☀ DAY' : '☾ NIGHT'}</span>
              <span className="text-[#d8b4fe]">CURED: {curedCount}</span>
              <span className="text-[#a8ff60]">DEFEATED: {defeatedCount}</span>
            </div>
          </div>

          {/* Minecraft-style 5-slot Pixel Hotbar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-black/70 p-1.5 border-2 border-[#0a0f0b]">
            {HOTBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = selectedSlot === item.slot;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') useItemRef.current();
                  }}
                  className={`px-2.5 py-1.5 flex flex-col items-center min-w-[64px] sm:min-w-[82px] cursor-pointer transition ${
                    active ? 'mc-slot-active' : 'mc-slot hover:brightness-110'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-pixel-ui text-[10px] text-[#9eb59a]">{item.slot}</span>
                    <Icon className="w-4 h-4" style={{ color: item.color }} />
                  </div>
                  <span className="font-pixel-ui text-[9px] text-white mt-0.5 truncate max-w-[74px]">
                    {lang === 'id' ? item.nameId : item.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Ready & Mob Swap Defeat Overlays */}
          {status !== 'playing' && (
            <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="mc-panel max-w-md w-full p-6 text-center space-y-4">
                {status === 'ready' ? (
                  <>
                    <div className="font-pixel-title text-lg text-[#ffd866]">MEET THE ZOMBIE</div>
                    <p className="text-lg text-[#d2e6cd] leading-snug">
                      Experiment with real Zombie mechanics in the 3D village arena! Test knockback,
                      sunrise burning, wooden doors, and curing Zombies into Villagers.
                    </p>
                    <div className="bg-[#121913] border-2 border-[#080c08] p-3 text-left text-base text-[#9ec297] space-y-1">
                      <div>• <b>1</b> Iron Sword · <b>2</b> Sun Lever · <b>3</b> Cure Kit</div>
                      <div>• <b>4</b> Toggle Cottage Door · <b>5</b> Rotten Flesh</div>
                      <div>• <b>Click / E</b> to use selected hotbar item · <b>V</b> Zombie Senses</div>
                    </div>
                    <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER VILLAGE ARENA
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">ZOMBIED!</div>
                    <p className="text-lg text-[#e8d5cf]">
                      The Zombies got you! Ready for <b>Mob Swap</b> — respawn from the Zombie&apos;s
                      own eyes and raid the village yourself?
                    </p>
                    <div className="flex flex-col gap-2.5">
                      <Link to="/mob/zombie/pov" className="mc-btn mc-btn-green py-3 text-xs sm:text-sm">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: BECOME THE ZOMBIE!
                      </Link>
                      <button onClick={restartMeet} className="mc-btn mc-btn-stone py-2.5 text-xs">
                        <RotateCcw className="w-4 h-4" /> Respawn as Player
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
