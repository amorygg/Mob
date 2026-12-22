import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createZombieRig } from '../game/models/zombieRig';

interface DungeonsEdgeZombie3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isDay: boolean;
  pokeTriggerRef: React.MutableRefObject<number>;
  jumpscareActiveRef: React.MutableRefObject<boolean>;
  jumpscareStartTimeRef: React.MutableRefObject<number>;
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
 * - Coiled, predatory stalking peeks from RIGHT -> TOP -> LEFT edges (ready to strike, NOT friendly!)
 * - Dedicated 1.35-second FULLSCREEN JUMPSCARE lunge right into the camera lens BEFORE the red attacked overlay appears!
 */
export function DungeonsEdgeZombie3D({
  scrollProgressRef,
  isDay,
  pokeTriggerRef,
  jumpscareActiveRef,
  jumpscareStartTimeRef,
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
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Dramatic Dungeons Rim + Torch + Jumpscare Strobe Lighting
    const ambient = new THREE.AmbientLight(0x4b5c8a, 0.85);
    scene.add(ambient);

    const torchKey = new THREE.DirectionalLight(0xffa64d, 1.8);
    torchKey.position.set(-3, 2.5, 4);
    scene.add(torchKey);

    const rimLight = new THREE.DirectionalLight(0x7eff70, 1.35);
    rimLight.position.set(3.5, 4, -2.5);
    scene.add(rimLight);

    // Harsh frontal strobe flash light during the jumpscare!
    const scareFlashLight = new THREE.PointLight(0xffffff, 0, 10);
    scareFlashLight.position.set(0, 0.3, 4.9);
    scene.add(scareFlashLight);

    const zombie = createZombieRig(1.0);
    scene.add(zombie.root);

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

    const spX: SpringState = { val: 5.5, vel: 0 };
    const spY: SpringState = { val: -1.4, vel: 0 };
    const spZ: SpringState = { val: 0, vel: 0 };
    const spRotZ: SpringState = { val: 0, vel: 0 };
    const spRotY: SpringState = { val: 0, vel: 0 };
    const spRotX: SpringState = { val: 0, vel: 0 };
    const spHeadYaw: SpringState = { val: 0, vel: 0 };
    const spHeadPitch: SpringState = { val: 0, vel: 0 };
    const spJaw: SpringState = { val: 0, vel: 0 };
    const spFov: SpringState = { val: 46, vel: 0 };

    const clock = new THREE.Clock();
    let rafId = 0;
    let lastPoke = pokeTriggerRef.current;
    let pokeTimer = 0;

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

      const vFovRad = (46 * Math.PI) / 180;
      const halfH = Math.tan(vFovRad / 2) * camera.position.z;
      const halfW = halfH * camera.aspect;

      // Active predatory peek zones
      const rightAmt = band(p, -0.05, 0.0, 0.12, 0.20);
      const topAmt = band(p, 0.22, 0.28, 0.39, 0.46);
      const leftAmt = band(p, 0.49, 0.55, 0.66, 0.72);
      const isScaring = jumpscareActiveRef.current;

      let tx = halfW + 2.6;
      let ty = -1.6;
      let tz = 0;
      let trz = 0;
      let tryaw = 0;
      let trx = 0;
      let angry = 0;
      let targetJaw = 0;
      let targetFov = 46;
      let stiffness = 62;
      let damping = 7.4;

      const idleBreath = Math.sin(t * 2.6) * 0.06;

      if (isScaring) {
        // DRAMATIC 1.35s FULLSCREEN JUMPSCARE BEFORE RED SCREEN!
        const scareElapsed = Math.max(0, (performance.now() - jumpscareStartTimeRef.current) / 1000);
        const strikeIn = Math.min(1, scareElapsed / 0.16); // Explosive 160ms pounce into face!
        const settled = THREE.MathUtils.smoothstep(scareElapsed, 1.35, 1.85); // Pulls back only AFTER 1.35s pure zombie screen!

        stiffness = 220;
        damping = 9.5;

        // Intense horrified camera & zombie thrash during the 1.35s scare window
        const thrashPower = Math.max(0, 1 - scareElapsed / 1.45);
        const jx = (Math.random() - 0.5) * 0.28 * thrashPower;
        const jy = (Math.random() - 0.5) * 0.24 * thrashPower;

        tx = jx;
        // Towering face-filling framing right in the center of the lens!
        ty = THREE.MathUtils.lerp(-2.8, -1.62, strikeIn) + jy - settled * 0.18;
        tz = THREE.MathUtils.lerp(0.2, 3.88, strikeIn) - settled * 1.45;
        trz = Math.sin(t * 32) * 0.12 * thrashPower;
        tryaw = Math.cos(t * 24) * 0.1 * thrashPower + mouse.x * 0.12;
        trx = 0.22 * strikeIn * (1 - settled * 0.5);
        angry = 1.0;
        targetJaw = 1.0 - settled * 0.35;
        // Dramatic shock FOV punch (46 -> 62 degrees on impact!)
        targetFov = THREE.MathUtils.lerp(46, 62, thrashPower);

        // Strobe front light hits hard on impact frames
        scareFlashLight.intensity =
          scareElapsed < 0.12 ? 12 : scareElapsed < 0.32 ? 6 : Math.max(0, 4 * thrashPower);
        scareFlashLight.color.setHex(scareElapsed < 0.18 ? 0xffffff : 0xff3b3b);

        // Camera shock shake
        camera.position.x = (Math.random() - 0.5) * 0.18 * thrashPower;
        camera.position.y = (Math.random() - 0.5) * 0.16 * thrashPower;
      } else {
        scareFlashLight.intensity = 0;
        camera.position.x += (0 - camera.position.x) * Math.min(1, dt * 10);
        camera.position.y += (0 - camera.position.y) * Math.min(1, dt * 10);

        if (rightAmt > 0.001) {
          // PREDATORY RIGHT PEEK — coiled, glaring, tense claws gripping frame
          const hideX = halfW + 1.8;
          const peekX = halfW - 0.14;
          tx = THREE.MathUtils.lerp(hideX, peekX, rightAmt);
          ty = -1.2 + idleBreath;
          tz = 0.45;
          trz = 0.44 * rightAmt + Math.sin(t * 2.2) * 0.04;
          tryaw = -0.56;
          trx = 0.1; // hunched forward ready to pounce
          angry = 0.62;
          targetJaw = 0.24 + Math.sin(t * 4) * 0.05;
        } else if (topAmt > 0.001) {
          // PREDATORY TOP CEILING PEEK — glaring down ready to drop!
          tx = halfW * 0.58 + Math.sin(t * 1.5) * 0.2;
          const hideY = halfH + 2.7;
          const peekY = halfH + 1.34;
          ty = THREE.MathUtils.lerp(hideY, peekY, topAmt);
          tz = 0.55;
          trz = Math.PI + Math.sin(t * 2.4) * 0.06;
          tryaw = -0.22;
          angry = 0.72;
          targetJaw = 0.32;
        } else if (leftAmt > 0.001) {
          // PREDATORY LEFT PEEK — closer, trembling, snarling & ready to attack!
          const hideX = -halfW - 1.8;
          const peekX = -halfW + 0.16;
          tx = THREE.MathUtils.lerp(hideX, peekX, leftAmt) + Math.sin(t * 28) * 0.015 * leftAmt;
          ty = -1.06 + idleBreath;
          tz = 0.72;
          trz = -0.44 * leftAmt + Math.cos(t * 2.6) * 0.04;
          tryaw = 0.58;
          trx = 0.14;
          angry = 0.88;
          targetJaw = 0.45 + Math.sin(t * 6) * 0.08;
        } else {
          // Tucked out of view between stalk points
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
            ty = -3.4;
            tz = -0.5;
          }
        }
      }

      // Smooth spring-damper FOV punch
      const nextFov = stepSpring(spFov, targetFov, 140, 12, dt);
      if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      const cx = stepSpring(spX, tx, stiffness, damping, dt);
      const cy = stepSpring(spY, ty, stiffness, damping, dt);
      const cz = stepSpring(spZ, tz, stiffness, damping, dt);
      const crz = stepSpring(spRotZ, trz, stiffness * 0.9, damping, dt);
      const cry = stepSpring(spRotY, tryaw, stiffness * 0.9, damping, dt);
      const crx = stepSpring(spRotX, trx, stiffness * 0.9, damping, dt);

      zombie.root.position.set(cx, cy, cz);
      zombie.root.rotation.set(crx, cry, crz);

      // Head locks onto user with intense predatory tracking
      const desiredHeadYaw = isScaring ? Math.sin(t * 28) * 0.12 : mouse.x * 0.46;
      const desiredHeadPitch = isScaring ? -0.14 + Math.cos(t * 26) * 0.08 : mouse.y * 0.28 + 0.06;
      zombie.head.rotation.y = stepSpring(spHeadYaw, desiredHeadYaw, 85, 9, dt);
      zombie.head.rotation.x = stepSpring(spHeadPitch, desiredHeadPitch, 85, 9, dt);
      zombie.head.rotation.z = isScaring ? Math.sin(t * 34) * 0.14 : Math.sin(t * 2.5) * 0.09;

      // Multi-jointed Arms + Elbows (clawing & coiled to attack!)
      if (isScaring) {
        // Violent clawing lunge right into viewer's face!
        zombie.leftArm.rotation.x = -Math.PI * 0.68 + Math.sin(t * 34) * 0.22;
        zombie.rightArm.rotation.x = -Math.PI * 0.68 + Math.cos(t * 34) * 0.22;
        zombie.leftArm.rotation.z = -0.42;
        zombie.rightArm.rotation.z = 0.42;
        zombie.leftForearm.rotation.x = -0.45 + Math.sin(t * 30) * 0.22;
        zombie.rightForearm.rotation.x = -0.45 + Math.cos(t * 30) * 0.22;
      } else if (rightAmt > 0.05) {
        // Gripping the right edge with coiled attack posture
        zombie.leftArm.rotation.x = -Math.PI * 0.56 + Math.sin(t * 3.5) * 0.1;
        zombie.leftArm.rotation.z = -0.28;
        zombie.leftForearm.rotation.x = -0.72 + Math.sin(t * 4.2) * 0.08;
        zombie.rightArm.rotation.x = -0.45;
        zombie.rightArm.rotation.z = 0;
        zombie.rightForearm.rotation.x = -0.35;
      } else if (leftAmt > 0.05) {
        // Reaching clawed right arm aggressively toward viewer!
        zombie.rightArm.rotation.x = -Math.PI * 0.6 + Math.sin(t * 4.2) * 0.12;
        zombie.rightArm.rotation.z = 0.3;
        zombie.rightForearm.rotation.x = -0.68 + Math.cos(t * 5) * 0.12;
        zombie.leftArm.rotation.x = -0.45;
        zombie.leftArm.rotation.z = 0;
        zombie.leftForearm.rotation.x = -0.3;
      } else {
        // Coiled overhead arms poised to drop!
        zombie.leftArm.rotation.x = -Math.PI * 0.48 + Math.sin(t * 3.1) * 0.14;
        zombie.rightArm.rotation.x = -Math.PI * 0.48 + Math.cos(t * 3.1) * 0.14;
        zombie.leftArm.rotation.z = -0.24;
        zombie.rightArm.rotation.z = 0.24;
        zombie.leftForearm.rotation.x = -0.68;
        zombie.rightForearm.rotation.x = -0.68;
      }

      const smoothJaw = stepSpring(spJaw, targetJaw, 150, 9.5, dt);
      zombie.updateExpression({
        elapsed: t,
        lookX: mouse.x,
        lookY: mouse.y,
        angry,
        jawOpen: Math.max(0, smoothJaw),
      });

      zombie.setBurning(isDayRef.current && (rightAmt > 0.05 || topAmt > 0.05 || leftAmt > 0.05 || isScaring));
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
  }, [scrollProgressRef, pokeTriggerRef, jumpscareActiveRef, jumpscareStartTimeRef]);

  return <div ref={mountRef} className="fixed inset-0 z-30 pointer-events-none" />;
}
