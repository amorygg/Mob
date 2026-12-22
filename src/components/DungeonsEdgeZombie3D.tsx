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
 * - SNEAKY & SHADOWED brief stalking glimpses (barely half-face + blazing neon eyes + creeping claws)
 *   that quickly dart back into hiding — NEVER lingering like a mascot presenting paragraphs!
 * - FULL 2.4-SECOND DRAMATIC SHOCKED JUMPSCARE directly in the viewer's face BEFORE the red attacked screen!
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

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Shadowy stealth lighting while stalking so glowing eyes pierce the darkness!
    const ambient = new THREE.AmbientLight(0x28324d, 0.55);
    scene.add(ambient);

    const torchKey = new THREE.DirectionalLight(0xff9238, 1.1);
    torchKey.position.set(-3, 2.2, 3.2);
    scene.add(torchKey);

    const rimLight = new THREE.DirectionalLight(0x7eff70, 1.55);
    rimLight.position.set(3.5, 4, -2.5);
    scene.add(rimLight);

    // Blinding frontal strobe flash light during the 2.4s jumpscare!
    const scareFlashLight = new THREE.PointLight(0xffffff, 0, 12);
    scareFlashLight.position.set(0, 0.3, 4.95);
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

    const spX: SpringState = { val: 6.0, vel: 0 };
    const spY: SpringState = { val: -1.5, vel: 0 };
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
    let wasScaring = false;

    // Tight, sneaky bell curve so the Zombie creeps out briefly and darts back fast!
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

      // BRIEF, SNEAKY STALKING GLIMPSES (creeps barely into edge shadow -> snaps back out of sight!)
      const rightAmt = band(p, 0.02, 0.06, 0.11, 0.16);
      const topAmt = band(p, 0.28, 0.32, 0.36, 0.41);
      const leftAmt = band(p, 0.55, 0.59, 0.64, 0.69);
      const isScaring = jumpscareActiveRef.current;

      let tx = halfW + 2.8;
      let ty = -1.6;
      let tz = 0;
      let trz = 0;
      let tryaw = 0;
      let trx = 0;
      let angry = 0;
      let targetJaw = 0;
      let targetFov = 46;
      let stiffness = 90; // Snappier dart-back hide!
      let damping = 8.6;

      const creepTremble = Math.sin(t * 24) * 0.012;

      if (isScaring) {
        // On the exact first frame of jumpscare, position Zombie right below frame so it leaps instantly into view with ZERO black-screen clipping!
        if (!wasScaring) {
          wasScaring = true;
          spX.val = 0;
          spX.vel = 0;
          spY.val = -2.6;
          spY.vel = 0;
          spZ.val = 1.6;
          spZ.vel = 0;
          spRotZ.val = 0;
          spRotZ.vel = 0;
          spRotY.val = 0;
          spRotY.vel = 0;
        }

        // CLEAR 2.3-SECOND SCREAMING ZOMBIE JUMPSCARE (never clips camera, zero black screen!)
        const scareElapsed = Math.max(0, (performance.now() - jumpscareStartTimeRef.current) / 1000);
        const strikeIn = Math.min(1, scareElapsed / 0.16);
        // Second menacing closer lunge at ~1.05s
        const secondLunge =
          scareElapsed > 1.0 && scareElapsed < 1.95
            ? Math.sin(((scareElapsed - 1.0) / 0.95) * Math.PI) * 0.22
            : 0;
        // Pulls back ONLY after the 2.46s transition into the red attacked screen
        const settled = THREE.MathUtils.smoothstep(scareElapsed, 2.45, 2.95);

        // Critically damped spring so Zombie fills the screen cleanly without overshooting past the camera lens!
        stiffness = 210;
        damping = 24;

        const thrashPower = Math.max(0, 1 - scareElapsed / 2.45);
        const jx = (Math.random() - 0.5) * 0.08 * thrashPower;
        const jy = (Math.random() - 0.5) * 0.06 * thrashPower;

        tx = jx;
        // Framed dead-center at head/shoulder height (head center ~y=1.72 -> root y=-1.68 puts face right in center!)
        ty = THREE.MathUtils.lerp(-2.4, -1.66, strikeIn) + jy - settled * 0.14;
        // Safe face-filling distance: z=3.42 (1.78 units from camera z=5.2 -> huge face + zero near-plane clipping!)
        tz = Math.min(3.66, THREE.MathUtils.lerp(1.6, 3.42, strikeIn) + secondLunge) - settled * 1.15;
        trz = Math.sin(t * 22) * 0.06 * thrashPower;
        tryaw = Math.cos(t * 16) * 0.06 * thrashPower + mouse.x * 0.08;
        trx = 0.14 * strikeIn * (1 - settled * 0.4);
        angry = 1.0;
        targetJaw = 1.0 - settled * 0.25;

        targetFov = THREE.MathUtils.lerp(46, 54, thrashPower) + secondLunge * 6;

        // Bright, dramatic horror lighting so every pixel of the Zombie's face & open jaw is crystal clear!
        scareFlashLight.intensity = scareElapsed < 0.14 ? 7.0 : 4.5 * (1 - settled * 0.4);
        scareFlashLight.color.setHex(scareElapsed < 0.14 ? 0xf2ffe6 : 0xffd9b3);
        ambient.intensity = 1.25;
        torchKey.intensity = 2.1;

        camera.position.x = (Math.random() - 0.5) * 0.05 * thrashPower;
        camera.position.y = (Math.random() - 0.5) * 0.04 * thrashPower;
      } else {
        wasScaring = false;
        // Shadowy dark stealth lighting while peeking from edges
        scareFlashLight.intensity = 0;
        ambient.intensity = 0.48;
        torchKey.intensity = 0.95;
        camera.position.x += (0 - camera.position.x) * Math.min(1, dt * 10);
        camera.position.y += (0 - camera.position.y) * Math.min(1, dt * 10);

        if (rightAmt > 0.001) {
          // SNEAKY RIGHT EDGE STALK — tucked deep against edge, only half-head & claw peering out!
          const hideX = halfW + 1.85;
          const peekX = halfW + 0.32;
          tx = THREE.MathUtils.lerp(hideX, peekX, rightAmt) + creepTremble;
          ty = -1.35 + Math.sin(t * 2.1) * 0.04;
          tz = 0.35;
          trz = 0.38 * rightAmt;
          tryaw = -0.68;
          trx = 0.14;
          angry = 0.78;
          targetJaw = 0.28;
        } else if (topAmt > 0.001) {
          // SNEAKY CEILING STALK — barely brow & two blazing eyes dipping down from top shadow!
          tx = halfW * 0.64;
          const hideY = halfH + 2.75;
          const peekY = halfH + 1.62;
          ty = THREE.MathUtils.lerp(hideY, peekY, topAmt);
          tz = 0.45;
          trz = Math.PI + Math.sin(t * 2.4) * 0.04;
          tryaw = -0.25;
          angry = 0.85;
          targetJaw = 0.35;
        } else if (leftAmt > 0.001) {
          // SNEAKY LEFT EDGE STALK — crouched low, glaring, claw twitching ready to attack!
          const hideX = -halfW - 1.85;
          const peekX = -halfW - 0.26;
          tx = THREE.MathUtils.lerp(hideX, peekX, leftAmt) + creepTremble * 1.5;
          ty = -1.2 + Math.sin(t * 2.5) * 0.04;
          tz = 0.65;
          trz = -0.4 * leftAmt;
          tryaw = 0.68;
          trx = 0.16;
          angry = 0.94;
          targetJaw = 0.52;
        } else {
          // Completely hidden off-screen
          if (p < 0.22) {
            tx = halfW + 2.6;
            ty = -1.5;
          } else if (p < 0.48) {
            tx = halfW * 0.64;
            ty = halfH + 3.0;
            trz = Math.PI;
          } else if (p < 0.85) {
            tx = -halfW - 2.6;
            ty = -1.3;
          } else {
            tx = 0;
            ty = -3.6;
            tz = -0.5;
          }
        }
      }

      const nextFov = stepSpring(spFov, targetFov, 160, 11, dt);
      if (Math.abs(camera.fov - nextFov) > 0.05) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      if (isScaring) {
        // Direct crisp pounce — ZERO overdamped spring lag! Zombie fills screen in 140ms and stays huge for >2.15 full seconds!
        const easeOut = 1 - Math.pow(1 - Math.min(1, (performance.now() - jumpscareStartTimeRef.current) / 140), 3);
        const cx = tx;
        const cy = THREE.MathUtils.lerp(-2.25, ty, easeOut);
        const cz = Math.min(3.72, THREE.MathUtils.lerp(2.1, tz, easeOut));
        zombie.root.position.set(cx, cy, cz);
        zombie.root.rotation.set(trx, tryaw, trz);
        spX.val = cx;
        spY.val = cy;
        spZ.val = cz;
      } else {
        const cx = stepSpring(spX, tx, stiffness, damping, dt);
        const cy = stepSpring(spY, ty, stiffness, damping, dt);
        const cz = Math.min(3.72, stepSpring(spZ, tz, stiffness, damping, dt));
        const crz = stepSpring(spRotZ, trz, stiffness * 0.9, damping, dt);
        const cry = stepSpring(spRotY, tryaw, stiffness * 0.9, damping, dt);
        const crx = stepSpring(spRotX, trx, stiffness * 0.9, damping, dt);

        zombie.root.position.set(cx, cy, cz);
        zombie.root.rotation.set(crx, cry, crz);
      }

      // Head locks intensely onto viewer
      const desiredHeadYaw = isScaring ? Math.sin(t * 32) * 0.14 : mouse.x * 0.44;
      const desiredHeadPitch = isScaring ? -0.14 + Math.cos(t * 28) * 0.09 : mouse.y * 0.25 + 0.08;
      zombie.head.rotation.y = stepSpring(spHeadYaw, desiredHeadYaw, 95, 9, dt);
      zombie.head.rotation.x = stepSpring(spHeadPitch, desiredHeadPitch, 95, 9, dt);
      zombie.head.rotation.z = isScaring ? Math.sin(t * 38) * 0.16 : Math.sin(t * 2.8) * 0.06;

      // Multi-jointed Arms + Elbows:
      // While PEEKING: BOTH arms kept tucked LOW and hidden (NO raised waving hand!) — only menacing head & glowing eyes peek!
      // During JUMPSCARE: BOTH arms suddenly burst forward grabbing at the viewer!
      if (isScaring) {
        zombie.leftArm.rotation.x = -Math.PI * 0.66 + Math.sin(t * 26) * 0.18;
        zombie.rightArm.rotation.x = -Math.PI * 0.66 + Math.cos(t * 26) * 0.18;
        zombie.leftArm.rotation.z = -0.34;
        zombie.rightArm.rotation.z = 0.34;
        zombie.leftForearm.rotation.x = -0.4 + Math.sin(t * 22) * 0.16;
        zombie.rightForearm.rotation.x = -0.4 + Math.cos(t * 22) * 0.16;
      } else {
        // Arms tucked tightly down at sides so it NEVER looks like waving hello!
        zombie.leftArm.rotation.x = -0.08 + Math.sin(t * 2.2) * 0.03;
        zombie.rightArm.rotation.x = -0.08 - Math.sin(t * 2.2) * 0.03;
        zombie.leftArm.rotation.z = 0.06;
        zombie.rightArm.rotation.z = -0.06;
        zombie.leftForearm.rotation.x = -0.14;
        zombie.rightForearm.rotation.x = -0.14;
      }

      const smoothJaw = stepSpring(spJaw, targetJaw, 180, 9.5, dt);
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
