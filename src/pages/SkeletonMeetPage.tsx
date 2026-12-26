import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { Swords, Shield, Bone, Sun, Apple, Play, RotateCcw, RefreshCw, Eye, Maximize2, Minimize2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useGameFullscreen } from '../hooks/useGameFullscreen';
import { VillageArena } from '../game/world/villageArena';
import { createBiomeArena, ArenaBiome } from '../game/world/biomeArenas';
import { stepPlayerVerticalPhysics } from '../game/world/playerPhysics';
import { createFpsLookController } from '../game/world/fpsControls';
import { buildVoxelMeshGroup } from '../game/world/voxelMesher';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { createSkeletonRig, SkeletonVariant } from '../game/models/skeletonRig';
import { createWolfRig } from '../game/models/friendlyRigs';
import { damp, dampAngle } from '../game/models/smoothMotion';
import { ParticleSystem3D, createArenaAtmosphere } from '../game/engine/arenaEffects';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type MeetStatus = 'ready' | 'playing' | 'defeated';

const SKELETON_HOTBAR = [
  { slot: 1, name: 'Iron Sword', icon: Swords, color: '#dbe7f2' },
  { slot: 2, name: 'Shield', icon: Shield, color: '#93c5fd' },
  { slot: 3, name: 'Wolf Bone', icon: Bone, color: '#f1f5f9' },
  { slot: 4, name: 'Sun Lever', icon: Sun, color: '#ffe054' },
  { slot: 5, name: 'Gold Apple', icon: Apple, color: '#ffcc29' },
] as const;

export function SkeletonMeetPage({ variant = 'normal' }: { variant?: SkeletonVariant }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { viewportRef, isFullscreen, toggleFullscreen } = useGameFullscreen();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  const [status, setStatus] = useState<MeetStatus>('ready');
  const [selectedSlot, setSelectedSlot] = useState(2); // Start with Shield ready!
  const [hp, setHp] = useState(20);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isDay, setIsDay] = useState(false);
  const [sensesOn, setSensesOn] = useState(false);
  const [wolfActive, setWolfActive] = useState(false);
  const [deflected, setDeflected] = useState(0);
  const [defeated, setDefeated] = useState(0);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [log, setLog] = useState(
    'Hold Slot 2 (Shield) to DEFLECT arrows back at Skeletons, or use Slot 3 (Wolf Bone) to make them FLEE!'
  );
  const [runKey, setRunKey] = useState(0);

  const statusRef = useRef<MeetStatus>('ready');
  const slotRef = useRef(2);
  const dayRef = useRef(false);
  const sensesRef = useRef(false);
  const blockingRef = useRef(false);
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
    dayRef.current = isDay;
  }, [isDay]);
  useEffect(() => {
    sensesRef.current = sensesOn;
  }, [sensesOn]);

  const startMeet = useCallback(() => {
    soundEngine.playBoneRattle();
    setStatus('playing');
    statusRef.current = 'playing';
    apiRef.current.lockPointer();
  }, []);

  const restartMeet = useCallback(() => {
    setHp(20);
    setIsDay(false);
    dayRef.current = false;
    setWolfActive(false);
    setDeflected(0);
    setDefeated(0);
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
    const nightCol = new THREE.Color(
      variant === 'wither'
        ? '#260b0e'
        : variant === 'stray'
          ? '#162840'
          : variant === 'bogged'
            ? '#142119'
            : '#080b18'
    );
    const dayCol = new THREE.Color('#6db8f7');
    scene.background = nightCol.clone();
    scene.fog = new THREE.FogExp2(nightCol.getHex(), 0.035);

    const camera = new THREE.PerspectiveCamera(72, w / h, 0.08, 80);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0x6c87bd, 0x161424, 0.72);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xa3c2ff, 0.85);
    dirLight.position.set(16, 28, 10);
    scene.add(dirLight);

    const arenaBiome: ArenaBiome =
      variant === 'stray'
        ? 'snowy'
        : variant === 'wither'
          ? 'nether'
          : variant === 'bogged'
            ? 'swamp'
            : 'village';
    const arena: VillageArena = createBiomeArena(arenaBiome);
    const tex = getVoxelTextures();
    scene.add(buildVoxelMeshGroup(arena.grid, tex as unknown as Record<string, THREE.CanvasTexture>, 0.82));
    arena.doors.forEach((d) => scene.add(d.mesh));

    const atmosphere = createArenaAtmosphere(scene, arena.torchMounts);
    const particles = new ParticleSystem3D(scene);

    // Sculpted Blocky 3D Shield & Iron Sword in first-person view!
    const handGroup = new THREE.Group();
    const shieldMesh = new THREE.Group();
    const sWood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.07), new THREE.MeshLambertMaterial({ map: tex.oakPlanks }));
    const sTrim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.09), new THREE.MeshLambertMaterial({ color: 0xb4c2d1 }));
    sTrim.position.y = 0.28;
    const sBoss = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.1), new THREE.MeshLambertMaterial({ color: 0xdbe7f2 }));
    shieldMesh.add(sWood, sTrim, sBoss);
    shieldMesh.position.set(-0.38, -0.26, -0.58);
    shieldMesh.rotation.y = 0.28;

    const swordMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.56, 0.04),
      new THREE.MeshLambertMaterial({ color: 0xdbe7f2 })
    );
    swordMesh.position.set(0.44, -0.28, -0.6);
    swordMesh.rotation.set(-0.3, 0.2, 0.15);

    handGroup.add(shieldMesh, swordMesh);
    camera.add(handGroup);
    scene.add(camera);

    // Authentic 3D Wolf Ally Rig (summoned with Slot 3 Bone -> makes Skeletons FLEE!)
    const wolfRig = createWolfRig(1.0);
    wolfRig.setTamed(true);
    wolfRig.root.visible = false;
    scene.add(wolfRig.root);
    const wolfPos = new THREE.Vector3(15.5, 2.0, 17.0);
    let wolfYaw = 0;
    let wolfTimer = 0;

    // 3 Strafing AI Skeleton Archers!
    interface SkelActor {
      rig: ReturnType<typeof createSkeletonRig>;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      yaw: number;
      hp: number;
      hurtTimer: number;
      shootCd: number;
      strafeDir: number;
      burnTick: number;
      alive: boolean;
      respawnTimer: number;
      seed: number;
    }

    const skeletons: SkelActor[] = [
      new THREE.Vector3(9.5, 2.0, 23.5),
      new THREE.Vector3(16.0, 2.0, 25.0),
      new THREE.Vector3(22.5, 2.0, 23.5),
    ].map((sp, i) => {
      const rig = createSkeletonRig(1.0, variant);
      rig.root.position.copy(sp);
      scene.add(rig.root);
      return {
        rig,
        pos: sp.clone(),
        vel: new THREE.Vector3(),
        yaw: 0,
        hp: 20,
        hurtTimer: 0,
        shootCd: 1.5 + i * 0.7,
        strafeDir: i % 2 === 0 ? 1 : -1,
        burnTick: 0,
        alive: true,
        respawnTimer: 0,
        seed: i * 2.1,
      };
    });

    interface LiveArrow {
      mesh: THREE.Mesh;
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      reflected: boolean;
      life: number;
    }
    const arrows: LiveArrow[] = [];
    const arrowGeo = new THREE.BoxGeometry(0.06, 0.06, 0.65);
    const arrowMatEnemy = new THREE.MeshBasicMaterial({ color: 0xffe484 });
    const arrowMatReflected = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

    const pos = arena.playerStart.clone();
    const vel = new THREE.Vector3();
    let onGround = true;
    let curHp = 20;
    let swingAnim = 0;
    let dayBlend = 0;
    let wasInWater = false;

    const useItem = () => {
      if (statusRef.current !== 'playing') return;
      const slot = slotRef.current;

      if (slot === 1) {
        // Iron Sword
        swingAnim = 1.0;
        soundEngine.playSwordSwing();
        let hitAny = false;
        for (const s of skeletons) {
          if (!s.alive) continue;
          if (pos.distanceTo(s.pos) < 3.6) {
            const isCrit = !onGround && vel.y < -0.4;
            s.hp -= isCrit ? 12 : 7;
            s.hurtTimer = 0.25;
            s.vel.add(s.pos.clone().sub(pos).setY(0).normalize().multiplyScalar(6.5));
            particles.burst(s.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xe2e8f0, 10, 4.0);
            hitAny = true;
            if (s.hp <= 0) {
              s.alive = false;
              s.rig.root.visible = false;
              s.respawnTimer = 7;
              setDefeated((d) => d + 1);
            }
          }
        }
        if (hitAny) {
          soundEngine.playBoneRattle();
          unlockFact('skeleton-strafe');
          setLog('Slash! Skeleton bones rattled — watch out, they strafe backward when rushed!');
        }
      } else if (slot === 2) {
        blockingRef.current = !blockingRef.current;
        setIsBlocking(blockingRef.current);
        soundEngine.playShieldBlock();
        setLog(blockingRef.current ? '🛡️ SHIELD RAISED! Incoming arrows will bounce right back!' : 'Shield lowered.');
      } else if (slot === 3) {
        wolfPos.set(pos.x, 2.0, pos.z + 1.4);
        wolfRig.root.position.copy(wolfPos);
        wolfRig.root.visible = true;
        wolfTimer = 14;
        setWolfActive(true);
        soundEngine.playWolfBark();
        particles.burst(wolfPos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xf8fafc, 16, 4.0);
        unlockFact('skeleton-wolves');
        unlockAchievement('good-boy', 'Bone Hunter', 'Summoned a Wolf to scare away Skeletons!');
        setLog('🐺 WOLF SUMMONED! Skeletons are terrified of Wolves and immediately FLEE!');
      } else if (slot === 4) {
        const nextDay = !dayRef.current;
        dayRef.current = nextDay;
        setIsDay(nextDay);
        if (nextDay) {
          soundEngine.playBurnSizzle();
          unlockFact('skeleton-sun');
          setLog('☀ SUNRISE! Unshaded Skeletons burst into flames and run for the Water Well!');
        } else {
          soundEngine.playBoneRattle();
          setLog('☾ NIGHTFALL! Skeleton archers resume firing!');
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
      initialPitch: -0.04,
      isPlaying: () => statusRef.current === 'playing',
      onLeftClick: () => {
        if (slotRef.current === 2) {
          blockingRef.current = true;
          setIsBlocking(true);
          soundEngine.playShieldBlock();
        } else {
          useItem();
        }
      },
      onLeftRelease: () => {
        if (slotRef.current === 2 && blockingRef.current) {
          blockingRef.current = false;
          setIsBlocking(false);
        }
      },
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
        if (e.code === 'KeyV') setSensesOn((s) => !s);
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
      dayBlend += ((dayRef.current ? 1 : 0) - dayBlend) * Math.min(1, dt * 3.5);
      const sky = nightCol.clone().lerp(dayCol, dayBlend);
      scene.background = sky;
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(sky);
      hemi.intensity = THREE.MathUtils.lerp(0.7, 1.25, dayBlend);

      atmosphere.update(dt, elapsed, 1 - dayBlend);
      particles.update(dt);

      if (statusRef.current === 'playing') {
        const forward = new THREE.Vector3(-Math.sin(look.smoothYaw), 0, -Math.cos(look.smoothYaw));
        const right = new THREE.Vector3(Math.cos(look.smoothYaw), 0, -Math.sin(look.smoothYaw));
        const wish = new THREE.Vector3();
        if (look.keys['KeyW'] || look.keys['ArrowUp']) wish.add(forward);
        if (look.keys['KeyS'] || look.keys['ArrowDown']) wish.sub(forward);
        if (look.keys['KeyD'] || look.keys['ArrowRight']) wish.add(right);
        if (look.keys['KeyA'] || look.keys['ArrowLeft']) wish.sub(right);

        const speed = blockingRef.current ? 3.2 : 5.6;
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar(speed);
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

        // Smoothly update authentic 3D Wolf Ally!
        if (wolfTimer > 0) {
          wolfTimer -= dt;
          if (wolfTimer <= 0) {
            wolfRig.root.visible = false;
            setWolfActive(false);
          } else {
            const prey = skeletons.find((s) => s.alive);
            let wolfWalk = 0;
            if (prey) {
              const d = prey.pos.clone().sub(wolfPos).setY(0);
              if (d.length() > 1.3) {
                wolfWalk = 1;
                d.normalize();
                const wx = wolfPos.x + d.x * 4.4 * dt;
                const wz = wolfPos.z + d.z * 4.4 * dt;
                if (!arena.isWalkableCollision(wx, wolfPos.y, wolfPos.z)) wolfPos.x = wx;
                if (!arena.isWalkableCollision(wolfPos.x, wolfPos.y, wz)) wolfPos.z = wz;
                wolfYaw = dampAngle(wolfYaw, Math.atan2(d.x, d.z), 8.5, dt);
              }
            }
            wolfPos.y = damp(wolfPos.y, arena.getFloorHeight(wolfPos.x, wolfPos.y, wolfPos.z), 12, dt);
            wolfRig.root.position.copy(wolfPos);
            wolfRig.root.rotation.y = wolfYaw;
            wolfRig.updatePose({ elapsed, walking: wolfWalk, healthRatio: 1 });
          }
        }

        // Update Strafing Skeleton AI with silky damped turning!
        for (const s of skeletons) {
          s.rig.setSensesVisible(sensesRef.current);
          if (!s.alive) {
            s.respawnTimer -= dt;
            if (s.respawnTimer <= 0) {
              s.hp = 20;
              s.alive = true;
              s.pos.set(8 + Math.random() * 16, 2.0, 24.5);
              s.rig.root.position.copy(s.pos);
              s.rig.root.visible = true;
            }
            continue;
          }

          if (s.vel.lengthSq() > 0.01) {
            const knx = s.pos.x + s.vel.x * dt;
            const knz = s.pos.z + s.vel.z * dt;
            if (!arena.isWalkableCollision(knx, s.pos.y, s.pos.z)) s.pos.x = knx;
            if (!arena.isWalkableCollision(s.pos.x, s.pos.y, knz)) s.pos.z = knz;
            s.vel.multiplyScalar(Math.exp(-7 * dt));
          }

          if (s.hurtTimer > 0) {
            s.hurtTimer -= dt;
            s.rig.setHurtFlash(true);
          } else {
            s.rig.setHurtFlash(false);
          }

          const shaded = variant === 'wither' || arena.isShadedAt(s.pos.x, s.pos.y, s.pos.z);
          const burning = dayRef.current && !shaded;
          s.rig.setBurning(burning);
          s.rig.updateFire(elapsed);
          if (burning) {
            s.burnTick += dt;
            if (s.burnTick >= 1.1) {
              s.burnTick = 0;
              s.hp -= 3;
              s.hurtTimer = 0.2;
              if (s.hp <= 0) {
                s.alive = false;
                s.rig.root.visible = false;
                s.respawnTimer = 7;
                setDefeated((d) => d + 1);
                continue;
              }
            }
          }

          const scaredByWolf = wolfTimer > 0 && s.pos.distanceTo(wolfPos) < 9.5;
          const toPlayer = pos.clone().sub(s.pos).setY(0);
          const dist = toPlayer.length();
          const moveDir = new THREE.Vector3();

          if (scaredByWolf) {
            moveDir.copy(s.pos).sub(wolfPos).setY(0).normalize();
          } else if (burning) {
            moveDir.set(22.5, 0, 18.5).sub(s.pos).setY(0).normalize();
          } else {
            const fwd = toPlayer.clone().normalize();
            const side = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(s.strafeDir);
            if (dist < 5.0) moveDir.sub(fwd).addScaledVector(side, 0.7).normalize();
            else if (dist > 11.5) moveDir.add(fwd).addScaledVector(side, 0.4).normalize();
            else moveDir.copy(side);
          }

          const spd = scaredByWolf ? 4.2 : 2.6;
          const mx = s.pos.x + moveDir.x * spd * dt;
          const mz = s.pos.z + moveDir.z * spd * dt;
          if (!arena.isWalkableCollision(mx, s.pos.y, s.pos.z)) s.pos.x = mx;
          else s.strafeDir *= -1;
          if (!arena.isWalkableCollision(s.pos.x, s.pos.y, mz)) s.pos.z = mz;

          s.pos.y = damp(s.pos.y, arena.getFloorHeight(s.pos.x, s.pos.y, s.pos.z), 12, dt);
          s.rig.root.position.copy(s.pos);
          if (scaredByWolf) {
            s.yaw = dampAngle(s.yaw, Math.atan2(moveDir.x, moveDir.z), 8.0, dt);
            s.rig.root.rotation.y = s.yaw;
            s.rig.updatePose({ elapsed: elapsed * 1.4, aiming: 0.1, walking: 1.0 });
          } else {
            s.yaw = dampAngle(s.yaw, Math.atan2(pos.x - s.pos.x, pos.z - s.pos.z), 7.5, dt);
            s.rig.root.rotation.y = s.yaw;
            s.rig.updatePose({ elapsed, aiming: 0.95, walking: 0.8 });

            s.shootCd -= dt;
            if (s.shootCd <= 0 && dist < 17) {
              s.shootCd = 2.4 + Math.random() * 1.1;
              soundEngine.playBowTwang(0.75);
              const start = s.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
              const aim = pos.clone().add(new THREE.Vector3(0, 1.25, 0)).sub(start).normalize();
              aim.y += 0.08;
              const m = new THREE.Mesh(arrowGeo, arrowMatEnemy);
              m.position.copy(start);
              m.lookAt(start.clone().add(aim));
              scene.add(m);
              arrows.push({ mesh: m, pos: start, vel: aim.multiplyScalar(15.5), reflected: false, life: 4.0 });
            }
          }
        }

        // Update Arrows (Shield Deflection & Hits!)
        for (let i = arrows.length - 1; i >= 0; i--) {
          const a = arrows[i];
          a.life -= dt;
          a.vel.y -= 7.5 * dt;
          a.pos.addScaledVector(a.vel, dt);
          a.mesh.position.copy(a.pos);
          a.mesh.lookAt(a.pos.clone().add(a.vel));

          if (!a.reflected && a.pos.distanceTo(pos.clone().add(new THREE.Vector3(0, 1.25, 0))) < 1.15) {
            if (blockingRef.current) {
              a.reflected = true;
              a.mesh.material = arrowMatReflected;
              a.vel.negate().multiplyScalar(1.35);
              a.vel.y = 2.2;
              soundEngine.playShieldBlock();
              particles.burst(a.pos, 0x93c5fd, 14, 4.2);
              setDeflected((c) => c + 1);
              setLog('🛡️ CLANG! Arrow deflected right back at the Skeleton!');
            } else {
              a.life = 0;
              curHp = Math.max(0, curHp - 3);
              setHp(curHp);
              setHurtFlash(true);
              setTimeout(() => setHurtFlash(false), 180);
              soundEngine.playHit();
              if (curHp <= 0) {
                soundEngine.playLose();
                setStatus('defeated');
                statusRef.current = 'defeated';
                if (document.pointerLockElement) document.exitPointerLock();
              }
            }
          } else if (a.reflected) {
            for (const s of skeletons) {
              if (!s.alive) continue;
              if (a.pos.distanceTo(s.pos.clone().add(new THREE.Vector3(0, 1.1, 0))) < 1.0) {
                s.hp -= 12;
                s.hurtTimer = 0.3;
                a.life = 0;
                soundEngine.playBoneRattle();
                particles.burst(a.pos, 0x93c5fd, 14, 4.4);
                if (s.hp <= 0) {
                  s.alive = false;
                  s.rig.root.visible = false;
                  s.respawnTimer = 7;
                  setDefeated((d) => d + 1);
                }
                break;
              }
            }
          }

          if (a.life <= 0 || a.pos.y < 2.0) {
            scene.remove(a.mesh);
            arrows.splice(i, 1);
          }
        }
      }

      camera.position.set(pos.x, pos.y + 1.65, pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.smoothYaw;
      camera.rotation.x = look.smoothPitch;

      shieldMesh.position.x = damp(shieldMesh.position.x, blockingRef.current ? -0.14 : -0.42, 14, dt);
      shieldMesh.position.y = damp(shieldMesh.position.y, blockingRef.current ? -0.14 : -0.3, 14, dt);
      shieldMesh.rotation.y = damp(shieldMesh.rotation.y, blockingRef.current ? 0.05 : 0.32, 14, dt);

      swingAnim = Math.max(0, swingAnim - dt * 5.5);
      swordMesh.rotation.x = -0.3 - Math.sin(swingAnim * Math.PI) * 1.1;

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
  }, [runKey, unlockAchievement, unlockFact, variant]);

  return (
    <Layout fullBleed>
      <div className="relative flex-1 flex flex-col max-w-6xl w-full mx-auto px-3 py-3 gap-2.5">
        <div className="dungeons-card px-3 h-[46px] min-h-[46px] max-h-[46px] shrink-0 overflow-hidden flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="px-2 py-0.5 bg-[#1a2b42] border border-[#93c5fd] font-pixel-ui text-[10px] text-[#dbeafe] uppercase shrink-0">
              MEET {variant === 'normal' ? 'SKELETON' : variant === 'wither' ? 'WITHER SKELETON' : variant}
            </span>
            <span className="text-xs sm:text-sm text-[#e2ecf8] truncate" title={log}>
              {log}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={toggleFullscreen} className="mc-btn mc-btn-stone px-2 py-1 text-xs" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setSensesOn((s) => !s)}
              className={`mc-btn px-2 py-1 text-xs ${sensesOn ? 'mc-btn-green' : 'mc-btn-stone'}`}
            >
              <Eye className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Senses (V)</span>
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

          {hurtFlash && (
            <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 90px rgba(255, 30, 30, 0.78)' }} />
          )}

          {status === 'playing' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 relative opacity-85">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white -translate-y-1/2 shadow" />
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white -translate-x-1/2 shadow" />
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between gap-2">
            <div className="bg-[#090b14]/84 border border-[#93c5fd]/40 px-3 py-2 flex items-center gap-1">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block w-3.5 h-3.5 border border-black ${
                    hp >= (idx + 1) * 2 ? 'bg-[#e63946]' : 'bg-[#25292e]'
                  }`}
                />
              ))}
              <span className="ml-1.5 font-pixel-ui text-xs text-[#ffb3ba]">{hp}/20</span>
              {isBlocking && (
                <span className="ml-2 px-1.5 py-0.5 bg-[#1b3352] border border-[#93c5fd] font-pixel-ui text-[9px] text-[#dbeafe]">
                  SHIELD UP
                </span>
              )}
            </div>

            <div className="bg-[#090b14]/84 border border-[#93c5fd]/40 px-3 py-2 font-pixel-ui text-xs flex gap-3">
              {wolfActive && <span className="text-[#9dff4d]">🐺 WOLF ACTIVE</span>}
              <span className="text-[#93c5fd]">DEFLECTED: {deflected}</span>
              <span className="text-[#ffd866]">KO: {defeated}</span>
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#080a12]/88 p-1.5 border border-[#93c5fd]/40">
            {SKELETON_HOTBAR.map((item) => {
              const Icon = item.icon;
              const active = selectedSlot === item.slot;
              return (
                <button
                  key={item.slot}
                  onClick={() => {
                    setSelectedSlot(item.slot);
                    slotRef.current = item.slot;
                    if (statusRef.current === 'playing') apiRef.current.useItem();
                  }}
                  className={`px-2.5 py-1.5 flex flex-col items-center min-w-[68px] cursor-pointer ${
                    active ? 'mc-slot-active' : 'mc-slot'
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
                    <div className="font-pixel-title text-lg text-[#93c5fd]">MEET THE SKELETON</div>
                    <p className="text-sm sm:text-base text-[#d2e0ed]">
                      Face 3 strafing Skeleton Archers! Raise your <b>Shield (Slot 2)</b> to bounce
                      incoming arrows straight back at them, or summon a <b>Wolf Ally (Slot 3)</b>{' '}
                      to send them fleeing in panic!
                    </p>
                    <button onClick={startMeet} className="mc-btn mc-btn-amber w-full py-3 text-sm">
                      <Play className="w-4 h-4" /> ENTER ARCHER ARENA
                    </button>
                  </>
                ) : (
                  <>
                    <div className="font-pixel-title text-lg text-[#ff6666]">PINCUSHIONED!</div>
                    <p className="text-base text-[#e8d5cf]">
                      The Skeleton archers out-strafed you! Try <b>Mob Swap</b> and fire the bow
                      yourself!
                    </p>
                    <div className="flex flex-col gap-2.5">
                      <Link to="/mob/skeleton/pov" className="mc-btn mc-btn-green py-3 text-xs">
                        <RefreshCw className="w-4 h-4" /> MOB SWAP: BECOME THE SKELETON!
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
