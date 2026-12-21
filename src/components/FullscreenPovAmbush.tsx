import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createZombieRig } from '../game/models/zombieRig';
import { getVoxelTextures } from '../game/textures/voxelTextures';

interface FullscreenPovAmbushProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isDay: boolean;
  onPoke: () => void;
  pokeTriggerRef: React.MutableRefObject<number>;
}

/**
 * Fullscreen First-Person Voxel POV Stage:
 * - Renders a moonlit Minecraft-style blocky forest/ruin path from first-person eyes
 * - Holds a glowing blocky Torch in the bottom-right first-person hand
 * - At scroll 0.0: A Zombie peeks out from behind the RIGHT cobblestone/oak pillar, tracking your cursor
 * - As scroll increases (0.0 -> 0.72): Camera walks forward with view-bobbing; Zombie leans out and steps onto the path
 * - At scroll 0.72 -> 0.92: Zombie leaps & lunges straight into the camera (jump-attack + camera shake!)
 */
export function FullscreenPovAmbush({
  scrollProgressRef,
  isDay,
  onPoke,
  pokeTriggerRef,
}: FullscreenPovAmbushProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const isDayRef = useRef(isDay);
  useEffect(() => {
    isDayRef.current = isDay;
  }, [isDay]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const nightSky = new THREE.Color('#09111c');
    const daySky = new THREE.Color('#6db8f7');
    scene.background = nightSky.clone();
    scene.fog = new THREE.Fog(nightSky.clone(), 6, 26);

    const camera = new THREE.PerspectiveCamera(72, w / h, 0.08, 60);
    camera.position.set(0, 1.65, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambient = new THREE.AmbientLight(0x6b84ad, 0.72);
    scene.add(ambient);

    const skyDir = new THREE.DirectionalLight(0x9ec4ff, 0.85);
    skyDir.position.set(-4, 10, 6);
    scene.add(skyDir);

    // Warm torch point light attached to camera (player's handheld torch!)
    const handTorchLight = new THREE.PointLight(0xffa43b, 2.2, 9);
    handTorchLight.position.set(0.5, -0.1, -0.5);
    camera.add(handTorchLight);

    // Wall torch light near the peeking pillar so the zombie's face catches dramatic glow!
    const pillarTorchLight = new THREE.PointLight(0xff9933, 2.8, 10);
    pillarTorchLight.position.set(1.1, 2.1, 1.4);
    scene.add(pillarTorchLight);

    const tex = getVoxelTextures();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    const grassMats = [
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassTop }),
      new THREE.MeshLambertMaterial({ map: tex.dirt }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
    ];
    const cobbleMat = new THREE.MeshLambertMaterial({ map: tex.cobble });
    const stoneMat = new THREE.MeshLambertMaterial({ map: tex.stone });
    const logMat = [
      new THREE.MeshLambertMaterial({ map: tex.oakLog }),
      new THREE.MeshLambertMaterial({ map: tex.oakLog }),
      new THREE.MeshLambertMaterial({ map: tex.oakLogTop }),
      new THREE.MeshLambertMaterial({ map: tex.oakLogTop }),
      new THREE.MeshLambertMaterial({ map: tex.oakLog }),
      new THREE.MeshLambertMaterial({ map: tex.oakLog }),
    ];
    const planksMat = new THREE.MeshLambertMaterial({ map: tex.oakPlanks });
    const leafMat = new THREE.MeshLambertMaterial({ map: tex.leaves });

    const world = new THREE.Group();

    // Ground corridor (x: -7..7, z: -12..9)
    for (let z = -12; z <= 9; z++) {
      for (let x = -7; x <= 7; x++) {
        const isPath = Math.abs(x) <= 1;
        const block = new THREE.Mesh(boxGeo, isPath ? cobbleMat : grassMats);
        block.position.set(x, -0.5, z);
        world.add(block);
      }
    }

    // RIGHT-SIDE FOREGROUND PILLAR (x = 1.9..2.9, z = 1.5) — THE ZOMBIE PEEKS FROM BEHIND THIS SIDE!
    for (let y = 0; y <= 4; y++) {
      const p1 = new THREE.Mesh(boxGeo, y === 0 || y === 4 ? cobbleMat : logMat);
      p1.position.set(2.0, y + 0.5, 1.6);
      world.add(p1);

      const p2 = new THREE.Mesh(boxGeo, cobbleMat);
      p2.position.set(3.0, y + 0.5, 1.6);
      world.add(p2);
    }
    // Overhanging ruin beam across top of path
    for (let x = -2; x <= 3; x++) {
      const beam = new THREE.Mesh(boxGeo, planksMat);
      beam.position.set(x, 4.5, 1.6);
      world.add(beam);
    }

    // LEFT-SIDE RUIN PILLAR for framing the POV corridor
    for (let y = 0; y <= 4; y++) {
      const lp = new THREE.Mesh(boxGeo, y === 0 || y === 4 ? cobbleMat : logMat);
      lp.position.set(-2.5, y + 0.5, 1.6);
      world.add(lp);
    }

    // Mounted wall torch on the right pillar edge
    const wallTorch = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.55, 0.14),
      new THREE.MeshBasicMaterial({ map: tex.torchWood })
    );
    wallTorch.position.set(1.42, 2.0, 1.9);
    wallTorch.rotation.z = 0.3;
    world.add(wallTorch);

    const wallFlame = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xffd24c })
    );
    wallFlame.position.set(1.34, 2.28, 1.9);
    world.add(wallFlame);

    // Framing voxel trees & ruin walls down the corridor
    const addTree = (tx: number, tz: number, hTrunk = 4) => {
      for (let y = 0; y < hTrunk; y++) {
        const t = new THREE.Mesh(boxGeo, logMat);
        t.position.set(tx, y + 0.5, tz);
        world.add(t);
      }
      for (let dy = 0; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const l = new THREE.Mesh(boxGeo, leafMat);
            l.position.set(tx + dx, hTrunk + dy + 0.5, tz + dz);
            world.add(l);
          }
        }
      }
    };

    addTree(-4, 4, 4);
    addTree(5, 4, 4);
    addTree(-4, -3, 5);
    addTree(4, -3, 5);
    addTree(-3, -8, 4);
    addTree(3, -8, 4);

    // Distant village archway silhouette at z = -10
    for (let y = 0; y <= 3; y++) {
      const a1 = new THREE.Mesh(boxGeo, stoneMat);
      a1.position.set(-2, y + 0.5, -10);
      const a2 = new THREE.Mesh(boxGeo, stoneMat);
      a2.position.set(2, y + 0.5, -10);
      world.add(a1, a2);
    }
    for (let x = -2; x <= 2; x++) {
      const top = new THREE.Mesh(boxGeo, cobbleMat);
      top.position.set(x, 4.5, -10);
      world.add(top);
    }

    scene.add(world);

    // Square Moon, Square Sun, Stars & Blocky Clouds
    const moon = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({ color: 0xe6f2ff })
    );
    moon.position.set(-4.5, 9.5, -19);
    scene.add(moon);

    const sun = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ color: 0xffe66d })
    );
    sun.position.set(4.5, -6, -19);
    scene.add(sun);

    const clouds: THREE.Mesh[] = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
    });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(3.5 + (i % 2) * 1.8, 0.35, 1.8), cloudMat);
      c.position.set(-14 + i * 5.6, 8.2 + (i % 2) * 0.8, -14 - (i % 3) * 2);
      scene.add(c);
      clouds.push(c);
    }

    // First-person Player Hand holding a glowing blocky Torch in bottom-right corner!
    const fpHandGroup = new THREE.Group();
    const fpArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.56),
      new THREE.MeshLambertMaterial({ color: 0xc99c77 })
    );
    fpArm.position.set(0.46, -0.36, -0.58);
    fpArm.rotation.set(0.25, -0.3, 0.18);
    const fpTorch = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.38, 0.08),
      new THREE.MeshBasicMaterial({ map: tex.torchWood })
    );
    fpTorch.position.set(0.4, -0.18, -0.78);
    fpTorch.rotation.set(0.25, 0, -0.1);
    const fpFlame = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xffde59 })
    );
    fpFlame.position.set(0.39, 0.02, -0.73);
    fpHandGroup.add(fpArm, fpTorch, fpFlame);
    camera.add(fpHandGroup);
    scene.add(camera);

    // THE SIDE-PEEKING ZOMBIE!
    // Starts tucked behind the RIGHT pillar at (x=1.68, y=0, z=0.82), leaning its head out to x~1.25!
    const zombie = createZombieRig(1.12);
    zombie.root.position.set(1.68, 0, 0.82);
    scene.add(zombie.root);

    // Mouse tracking for subtle POV look + zombie head tracking
    const mouse = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let dayBlend = isDayRef.current ? 1 : 0;
    let smoothScroll = 0;
    let lastPokeSeen = pokeTriggerRef.current;
    let pokeTimer = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // Smoothly follow scroll progress
      const targetScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
      smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * 10);

      // Poke flash timer
      if (pokeTriggerRef.current !== lastPokeSeen) {
        lastPokeSeen = pokeTriggerRef.current;
        pokeTimer = 0.45;
      }
      if (pokeTimer > 0) {
        pokeTimer = Math.max(0, pokeTimer - dt);
        zombie.setHurtFlash(pokeTimer > 0.2);
      } else {
        zombie.setHurtFlash(false);
      }

      // Day/Night sky transition
      const targetDay = isDayRef.current ? 1 : 0;
      dayBlend += (targetDay - dayBlend) * Math.min(1, dt * 4);
      const sky = nightSky.clone().lerp(daySky, dayBlend);
      scene.background = sky;
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(sky);
      ambient.intensity = THREE.MathUtils.lerp(0.68, 1.35, dayBlend);
      skyDir.intensity = THREE.MathUtils.lerp(0.85, 1.45, dayBlend);
      moon.position.y = THREE.MathUtils.lerp(9.5, -6, dayBlend);
      sun.position.y = THREE.MathUtils.lerp(-6, 9.5, dayBlend);
      cloudMat.opacity = THREE.MathUtils.lerp(0.2, 0.72, dayBlend);

      // Flicker torches
      wallFlame.scale.setScalar(0.9 + Math.sin(t * 17) * 0.14);
      fpFlame.scale.setScalar(0.88 + Math.cos(t * 19) * 0.14);
      pillarTorchLight.intensity = 2.4 + Math.sin(t * 15) * 0.4;

      // Drifting clouds
      for (const c of clouds) {
        c.position.x += dt * 0.5;
        if (c.position.x > 16) c.position.x = -16;
      }

      // -----------------------------------------------------------
      // SCROLL-DRIVEN CHOREOGRAPHY:
      // 0.00 -> 0.35 : Side-peeking around the right pillar
      // 0.35 -> 0.72 : Player walks forward; Zombie steps out & advances
      // 0.72 -> 0.92 : JUMP-ATTACK LUNGE straight into the camera!
      // -----------------------------------------------------------

      // 1. Camera walks down the corridor as you scroll
      const walkPhase = THREE.MathUtils.clamp(smoothScroll / 0.72, 0, 1);
      const lungePhase = THREE.MathUtils.clamp((smoothScroll - 0.72) / 0.18, 0, 1);

      const camZ = THREE.MathUtils.lerp(6.0, 3.6, walkPhase);
      const walkBobY = Math.sin(walkPhase * Math.PI * 6) * 0.07 * (1 - lungePhase);
      const shakeMag = lungePhase > 0.2 ? (1 - Math.abs(lungePhase - 0.65) * 1.4) * 0.18 : 0;
      const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;
      const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag : 0;

      camera.position.set(shakeX, 1.68 + walkBobY + shakeY, camZ);

      // Subtle first-person mouse look (pulled toward Zombie as it attacks!)
      const lookFocusX = THREE.MathUtils.lerp(0.45 + mouse.x * 0.85, zombie.root.position.x, Math.min(1, smoothScroll * 1.3));
      const lookFocusY = THREE.MathUtils.lerp(1.55 - mouse.y * 0.45, zombie.root.position.y + 1.45, Math.min(1, smoothScroll * 1.3));
      const lookFocusZ = THREE.MathUtils.lerp(0.4, zombie.root.position.z, Math.min(1, smoothScroll * 1.3));
      camera.lookAt(lookFocusX, lookFocusY, lookFocusZ);

      // First-person torch hand bobbing & flinch on lunge
      fpHandGroup.position.y = Math.sin(t * 2.2 + walkPhase * 12) * 0.025 - lungePhase * 0.22;
      fpHandGroup.position.x = Math.cos(t * 1.4 + walkPhase * 6) * 0.015 + lungePhase * 0.18;

      // 2. Zombie Side-Peek -> Step Out -> JUMP ATTACK!
      const stepOutPhase = THREE.MathUtils.clamp((smoothScroll - 0.08) / 0.58, 0, 1);
      const easeLunge = lungePhase * lungePhase * (3 - 2 * lungePhase);

      // X: peeks from right side (1.58) -> steps into center (0.0)
      const peekSway = Math.sin(t * 1.5) * 0.11 * (1 - stepOutPhase);
      const zX = THREE.MathUtils.lerp(1.56 + peekSway, 0.0, Math.min(1, stepOutPhase * 1.25));

      // Z: tucked behind pillar (0.78) -> walks out (1.85) -> LUNGES into face (camZ - 0.72)!
      const approachZ = THREE.MathUtils.lerp(0.78, 1.85, stepOutPhase);
      const zZ = THREE.MathUtils.lerp(approachZ, camZ - 0.68, easeLunge);

      // Y: standing on ground (0) -> mid-air JUMP ATTACK arc!
      const jumpArc = Math.sin(lungePhase * Math.PI) * 0.72;
      const zY = jumpArc;

      zombie.root.position.set(zX, zY, zZ);

      // Body tilt: dramatic side-peek lean at scroll 0, upright when stepping out, forward pounce on lunge!
      zombie.root.rotation.z = THREE.MathUtils.lerp(0.26, 0, stepOutPhase);
      zombie.root.rotation.x = easeLunge * 0.34;
      zombie.root.rotation.y = THREE.MathUtils.lerp(-0.42, 0, stepOutPhase);

      // Head tracks cursor while peeking, locks dead onto camera during attack!
      const targetHeadYaw = THREE.MathUtils.lerp(-0.22 + mouse.x * 0.35, 0, Math.min(1, smoothScroll * 1.6));
      const targetHeadPitch = THREE.MathUtils.lerp(mouse.y * 0.22, -0.15 * easeLunge, Math.min(1, smoothScroll * 1.6));
      zombie.head.rotation.y = targetHeadYaw;
      zombie.head.rotation.x = targetHeadPitch;
      zombie.head.rotation.z =
        THREE.MathUtils.lerp(0.18 + Math.sin(t * 2) * 0.06, Math.sin(t * 22) * 0.14 * easeLunge, stepOutPhase);

      // Arms: left hand peeking/reaching around pillar edge -> BOTH arms raised wide for jump attack!
      if (lungePhase > 0.05) {
        zombie.leftArm.rotation.x = -Math.PI * 0.68 - Math.sin(t * 26) * 0.18;
        zombie.rightArm.rotation.x = -Math.PI * 0.68 + Math.sin(t * 26) * 0.18;
        zombie.leftArm.rotation.z = -0.35 * easeLunge;
        zombie.rightArm.rotation.z = 0.35 * easeLunge;
      } else {
        zombie.leftArm.rotation.x = -Math.PI * 0.42 + Math.sin(t * 2.5) * 0.08;
        zombie.rightArm.rotation.x = THREE.MathUtils.lerp(-0.2, -Math.PI * 0.45, stepOutPhase);
        zombie.leftArm.rotation.z = 0;
        zombie.rightArm.rotation.z = 0;
      }

      // Legs shambling when stepping out, tucked on mid-air jump!
      if (lungePhase > 0.1) {
        zombie.leftLeg.rotation.x = 0.45 * easeLunge;
        zombie.rightLeg.rotation.x = -0.35 * easeLunge;
      } else {
        const stride = stepOutPhase > 0.05 ? Math.sin(stepOutPhase * Math.PI * 5) * 0.6 : 0;
        zombie.leftLeg.rotation.x = stride;
        zombie.rightLeg.rotation.x = -stride;
      }

      // Sunlight burning effect if Day mode is toggled
      zombie.setBurning(dayBlend > 0.45);
      zombie.updateFire(t);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [scrollProgressRef, pokeTriggerRef]);

  return (
    <div
      ref={mountRef}
      onClick={onPoke}
      className="w-full h-full cursor-crosshair select-none"
      title="Click to poke or scroll down to walk closer..."
    />
  );
}
