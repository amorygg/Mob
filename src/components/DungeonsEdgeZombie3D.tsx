import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createZombieRig } from '../game/models/zombieRig';

interface DungeonsEdgeZombie3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isDay: boolean;
  pokeTriggerRef: React.MutableRefObject<number>;
}

interface SpringState {
  val: number;
  vel: number;
}

function stepSpring(s: SpringState, target: number, stiffness: number, damping: number, dt: number): number {
  const force = (target - s.val) * stiffness;
  s.vel = (s.vel + force * dt) * Math.exp(-damping * dt);
  s.val += s.vel * dt;
  return s.val;
}

/**
 * Transparent 3D Foreground Zombie Overlay (Minecraft Dungeons + Fresh Animations):
 * Uses real spring-damper physics so every peek, hide, blink, elbow bend, and jumpscare
 * feels fluid and organic — NEVER rigid!
 *
 * Scroll choreography:
 * - 0.00 -> 0.23 : Peeks playfully from the RIGHT screen edge, blinks, tracks mouse, hides away
 * - 0.27 -> 0.53 : Drops upside-down from the TOP screen edge, swings gently, zips back up
 * - 0.56 -> 0.79 : Creeps out from the LEFT screen edge, reaches elbow-jointed arm toward cards, hides
 * - 0.87 -> 1.00 : FULL-SCREEN JUMPSCARE — erupts from bottom-center into lens, jaw wide open!
 */
export function DungeonsEdgeZombie3D({
  scrollProgressRef,
  isDay,
  pokeTriggerRef,
}: DungeonsEdgeZombie3DProps) {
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
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.05, 30);
    camera.position.set(0, 0, 5.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Dramatic Dungeons Rim + Torch Lighting on the foreground Zombie!
    const ambient = new THREE.AmbientLight(0x4b5c8a, 0.85);
    scene.add(ambient);

    // Warm orange dungeon torch key light from side
    const torchKey = new THREE.DirectionalLight(0xffa64d, 1.75);
    torchKey.position.set(-3, 2.5, 4);
    scene.add(torchKey);

    // Cool moonlight / eerie emerald rim backlight so the Zombie silhouettes crisply over dark cards!
    const rimLight = new THREE.DirectionalLight(0x7eff70, 1.25);
    rimLight.position.set(3.5, 4, -2.5);
    scene.add(rimLight);

    const zombie = createZombieRig(1.0);
    scene.add(zombie.root);

    // Mouse tracking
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

    // Independent spring dampers for buttery organic motion!
    const spX: SpringState = { val: 5.5, vel: 0 };
    const spY: SpringState = { val: -1.4, vel: 0 };
    const spZ: SpringState = { val: 0, vel: 0 };
    const spRotZ: SpringState = { val: 0, vel: 0 };
    const spRotY: SpringState = { val: 0, vel: 0 };
    const spRotX: SpringState = { val: 0, vel: 0 };
    const spHeadYaw: SpringState = { val: 0, vel: 0 };
    const spHeadPitch: SpringState = { val: 0, vel: 0 };
    const spJaw: SpringState = { val: 0, vel: 0 };

    const clock = new THREE.Clock();
    let rafId = 0;
    let lastPoke = pokeTriggerRef.current;
    let pokeTimer = 0;

    // Smooth bell curve (0 outside [a, b], smooth 1 in the middle)
    const band = (p: number, start: number, peakIn: number, peakOut: number, end: number) => {
      if (p <= start || p >= end) return 0;
      if (p < peakIn) return THREE.MathUtils.smoothstep(p, start, peakIn);
      if (p > peakOut) return 1 - THREE.MathUtils.smoothstep(p, peakOut, end);
      return 1;
    };

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const p = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);

      if (pokeTriggerRef.current !== lastPoke) {
        lastPoke = pokeTriggerRef.current;
        pokeTimer = 0.45;
      }
      if (pokeTimer > 0) {
        pokeTimer = Math.max(0, pokeTimer - dt);
        zombie.setHurtFlash(pokeTimer > 0.22);
      } else {
        zombie.setHurtFlash(false);
      }

      // Compute visible viewport half-width & half-height at z = 0
      const vFovRad = (camera.fov * Math.PI) / 180;
      const halfH = Math.tan(vFovRad / 2) * camera.position.z;
      const halfW = halfH * camera.aspect;

      // Determine active peek zone based on scroll progress p:
      // 1. RIGHT PEEK: Hero section (0.00 .. 0.20)
      const rightAmt = band(p, -0.05, 0.0, 0.12, 0.20);
      // 2. TOP UPSIDE-DOWN PEEK: Chapter 01 Mob Classes (0.22 .. 0.46)
      const topAmt = band(p, 0.22, 0.28, 0.39, 0.46);
      // 3. LEFT PEEK: Chapter 02 Inside a Zombie's Mind (0.49 .. 0.72)
      const leftAmt = band(p, 0.49, 0.55, 0.66, 0.72);
      // 4. BOTTOM FINALE JUMPSCARE: (0.86 .. 1.00)
      const scareAmt = THREE.MathUtils.smoothstep(p, 0.86, 0.94);

      let tx = halfW + 2.6;
      let ty = -1.6;
      let tz = 0;
      let trz = 0;
      let tryaw = 0;
      let trx = 0;
      let angry = 0;
      let targetJaw = 0;
      let stiffness = 56;
      let damping = 7.5;

      // Sway / idle organic life
      const idleSway = Math.sin(t * 2.1) * 0.08;

      if (scareAmt > 0.01) {
        // FULL-SCREEN JUMPSCARE LUNGE straight into the camera!
        stiffness = 140;
        damping = 8.2;
        const jitterX = scareAmt > 0.45 && p < 0.97 ? (Math.random() - 0.5) * 0.14 : 0;
        const jitterY = scareAmt > 0.45 && p < 0.97 ? (Math.random() - 0.5) * 0.14 : 0;
        tx = jitterX;
        ty = THREE.MathUtils.lerp(-3.2, -1.68, scareAmt) + jitterY;
        // Rockets close to camera (z = 3.55 out of camera 5.2!) then pulls slightly back for final overlay readability
        const settleBack = THREE.MathUtils.smoothstep(p, 0.95, 1.0) * 1.15;
        tz = THREE.MathUtils.lerp(-1.0, 3.38, scareAmt) - settleBack;
        trz = Math.sin(t * 16) * 0.06 * scareAmt;
        tryaw = mouse.x * 0.16;
        trx = 0.16 * scareAmt;
        angry = scareAmt;
        targetJaw = THREE.MathUtils.lerp(0.1, 1.0, scareAmt) - settleBack * 0.45;
      } else if (rightAmt > 0.001) {
        // PEEKS FROM RIGHT EDGE (leaning sideways out of right viewport edge!)
        const hideX = halfW + 1.8;
        const peekX = halfW - 0.18;
        tx = THREE.MathUtils.lerp(hideX, peekX, rightAmt);
        ty = -1.25 + idleSway;
        tz = 0.4;
        trz = 0.46 * rightAmt + Math.sin(t * 1.7) * 0.04;
        tryaw = -0.52;
        angry = pokeTimer > 0 ? 0.9 : 0.12;
        targetJaw = pokeTimer > 0 ? 0.7 : 0.08;
      } else if (topAmt > 0.001) {
        // PEEKS UPSIDE-DOWN FROM TOP-RIGHT CEILING (framed cleanly above the 3 Mob Class cards!)
        tx = halfW * 0.58 + Math.sin(t * 1.2) * 0.22;
        const hideY = halfH + 2.7;
        const peekY = halfH + 1.38;
        ty = THREE.MathUtils.lerp(hideY, peekY, topAmt);
        tz = 0.5;
        trz = Math.PI + Math.sin(t * 1.9) * 0.07;
        tryaw = -0.22;
        angry = 0.24;
        targetJaw = 0.12;
      } else if (leftAmt > 0.001) {
        // PEEKS FROM LEFT EDGE beside the right-aligned Chapter 02 cards!
        const hideX = -halfW - 1.8;
        const peekX = -halfW + 0.12;
        tx = THREE.MathUtils.lerp(hideX, peekX, leftAmt);
        ty = -1.1 + idleSway;
        tz = 0.55;
        trz = -0.46 * leftAmt + Math.cos(t * 1.8) * 0.04;
        tryaw = 0.55;
        angry = 0.48;
        targetJaw = 0.22;
      } else {
        // Cleanly tucked off-screen during transitions between edges
        if (p < 0.22) {
          tx = halfW + 2.4;
          ty = -1.4;
        } else if (p < 0.49) {
          tx = halfW * 0.58;
          ty = halfH + 2.9;
          trz = Math.PI;
        } else if (p < 0.85) {
          tx = -halfW - 2.4;
          ty = -1.2;
        } else {
          tx = 0;
          ty = -3.6;
          tz = -1.0;
        }
      }

      // Apply buttery spring-damper physics (overshoot + natural settle!)
      const cx = stepSpring(spX, tx, stiffness, damping, dt);
      const cy = stepSpring(spY, ty, stiffness, damping, dt);
      const cz = stepSpring(spZ, tz, stiffness, damping, dt);
      const crz = stepSpring(spRotZ, trz, stiffness * 0.9, damping, dt);
      const cry = stepSpring(spRotY, tryaw, stiffness * 0.9, damping, dt);
      const crx = stepSpring(spRotX, trx, stiffness * 0.9, damping, dt);

      zombie.root.position.set(cx, cy, cz);
      zombie.root.rotation.set(crx, cry, crz);

      // Head tracks cursor smoothly through spring dampers
      const desiredHeadYaw = scareAmt > 0.2 ? mouse.x * 0.18 : mouse.x * 0.45;
      const desiredHeadPitch = scareAmt > 0.2 ? mouse.y * 0.12 - 0.1 : mouse.y * 0.28;
      zombie.head.rotation.y = stepSpring(spHeadYaw, desiredHeadYaw, 70, 9, dt);
      zombie.head.rotation.x = stepSpring(spHeadPitch, desiredHeadPitch, 70, 9, dt);
      zombie.head.rotation.z = Math.sin(t * 2.2) * 0.08;

      // Multi-jointed Arms + Elbows animation (fluid secondary motion!)
      if (scareAmt > 0.15) {
        // Jumpscare arms flare wide & claw forward at the viewer!
        zombie.leftArm.rotation.x = -Math.PI * 0.64 + Math.sin(t * 24) * 0.16;
        zombie.rightArm.rotation.x = -Math.PI * 0.64 + Math.cos(t * 24) * 0.16;
        zombie.leftArm.rotation.z = -0.45 * scareAmt;
        zombie.rightArm.rotation.z = 0.45 * scareAmt;
        zombie.leftForearm.rotation.x = -0.35 + Math.sin(t * 20) * 0.15;
        zombie.rightForearm.rotation.x = -0.35 + Math.cos(t * 20) * 0.15;
      } else if (rightAmt > 0.05) {
        // Gripping the right edge with bent elbow!
        zombie.leftArm.rotation.x = -Math.PI * 0.45 + Math.sin(t * 2.5) * 0.09;
        zombie.leftArm.rotation.z = -0.22;
        zombie.leftForearm.rotation.x = -0.62 + Math.sin(t * 3.1) * 0.08;
        zombie.rightArm.rotation.x = -0.3;
        zombie.rightArm.rotation.z = 0;
        zombie.rightForearm.rotation.x = -0.25;
      } else if (leftAmt > 0.05) {
        // Reaching right arm out from left edge toward cards!
        zombie.rightArm.rotation.x = -Math.PI * 0.52 + Math.sin(t * 2.9) * 0.1;
        zombie.rightArm.rotation.z = 0.25;
        zombie.rightForearm.rotation.x = -0.58 + Math.cos(t * 3.4) * 0.1;
        zombie.leftArm.rotation.x = -0.3;
        zombie.leftArm.rotation.z = 0;
        zombie.leftForearm.rotation.x = -0.2;
      } else {
        // Upside-down hanging arms gently swaying
        zombie.leftArm.rotation.x = -Math.PI * 0.35 + Math.sin(t * 2.3) * 0.12;
        zombie.rightArm.rotation.x = -Math.PI * 0.35 + Math.cos(t * 2.3) * 0.12;
        zombie.leftArm.rotation.z = -0.18;
        zombie.rightArm.rotation.z = 0.18;
        zombie.leftForearm.rotation.x = -0.55;
        zombie.rightForearm.rotation.x = -0.55;
      }

      // Expressive blinking eyes, glowing bloom, eyebrows & hinged jaw!
      const smoothJaw = stepSpring(spJaw, targetJaw, 110, 10, dt);
      zombie.updateExpression({
        elapsed: t,
        lookX: mouse.x,
        lookY: mouse.y,
        angry,
        jawOpen: Math.max(0, smoothJaw),
      });

      // Burning flames if user flips Day toggle!
      zombie.setBurning(isDayRef.current && (rightAmt > 0.05 || topAmt > 0.05 || leftAmt > 0.05 || scareAmt > 0.05));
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

  return <div ref={mountRef} className="fixed inset-0 z-30 pointer-events-none" />;
}
