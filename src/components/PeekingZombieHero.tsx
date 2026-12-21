import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sun, Moon, Hand } from 'lucide-react';
import { createZombieRig } from '../game/models/zombieRig';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';

const NIGHT_QUIPS_EN = [
  'Braaains... or just checking out mob.my.id?',
  'Psst! Click me or move your cursor...',
  'Whatever you do, DO NOT switch to Day!',
  'I can smell a Villager 40 blocks away...',
  'Psst... wooden doors are just crunchy snacks.',
];

const NIGHT_QUIPS_ID = [
  'Otaaak... atau lagi mampir ke mob.my.id?',
  'Psst! Klik aku atau gerakkan kursor...',
  'Jangan pernah pencet tombol Siang ya!',
  'Aku bisa mencium Villager dari 40 blok...',
  'Pintu kayu? Tinggal dobrak aja!',
];

const POKE_QUIPS_EN = ['GRRAAAH! Quit poking!', 'HEY! Watch the stitches!', 'BRAINSSS!!', 'UGH! Careful!'];
const POKE_QUIPS_ID = ['GRRAAAH! Jangan colek!', 'HEI! Awas jahitanku lepas!', 'OTAAAK!!', 'UGH! Hati-hati!'];

const DAY_QUIPS_EN = ['HISSSS! TOO BRIGHT! TURN IT OFF!', 'MY FOREHEAD IS ON FIRE!!', 'SHADE!! I NEED SHADE!!'];
const DAY_QUIPS_ID = ['HISSSS! SILAU! MATIKAN MATAHARINYA!', 'KEPALAKU TERBAKAR!!', 'BUTUH BAYANGAN POHON!!'];

/**
 * Interactive 3D Three.js Peeking Zombie Stage for the Landing Page.
 * - Zombie peers up behind a blocky grass & cobblestone wall
 * - Head smoothly tracks mouse/pointer position
 * - Clicking pokes the zombie (groan, red flash, flinch, pixel particles)
 * - Switching to Day raises a square sun, sets the zombie on fire, and makes it duck behind cover!
 */
export function PeekingZombieHero() {
  const mountRef = useRef<HTMLDivElement>(null);
  const { t, lang } = useTranslation();
  const heroTimeOfDay = useGameStore((s) => s.heroTimeOfDay);
  const toggleHeroTimeOfDay = useGameStore((s) => s.toggleHeroTimeOfDay);
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);
  const incrementPokes = useGameStore((s) => s.incrementPokes);
  const pokesCount = useGameStore((s) => s.pokesCount);

  const [quip, setQuip] = useState(NIGHT_QUIPS_EN[0]);
  const [isPokedFlash, setIsPokedFlash] = useState(false);

  const stateRef = useRef({
    mouseX: 0,
    mouseY: 0,
    pokeTimer: 0,
    isDay: heroTimeOfDay === 'day',
    spawnParticleBurst: null as null | ((colorHex: number) => void),
  });

  useEffect(() => {
    stateRef.current.isDay = heroTimeOfDay === 'day';
    if (heroTimeOfDay === 'day') {
      const list = lang === 'id' ? DAY_QUIPS_ID : DAY_QUIPS_EN;
      setQuip(list[Math.floor(Math.random() * list.length)]);
    } else {
      const list = lang === 'id' ? NIGHT_QUIPS_ID : NIGHT_QUIPS_EN;
      setQuip(list[Math.floor(Math.random() * list.length)]);
    }
  }, [heroTimeOfDay, lang]);

  const handlePoke = () => {
    stateRef.current.pokeTimer = 0.55;
    setIsPokedFlash(true);
    setTimeout(() => setIsPokedFlash(false), 260);
    incrementPokes();

    if (stateRef.current.isDay) {
      soundEngine.playBurnSizzle();
      stateRef.current.spawnParticleBurst?.(0xff8c1a);
    } else {
      soundEngine.playZombieGroan(0.85 + Math.random() * 0.35);
      stateRef.current.spawnParticleBurst?.(0x9bff54);
      const list = lang === 'id' ? POKE_QUIPS_ID : POKE_QUIPS_EN;
      setQuip(list[Math.floor(Math.random() * list.length)]);
    }

    if (pokesCount + 1 >= 3) {
      unlockAchievement(
        'dont-poke-zombie',
        lang === 'id' ? 'Jangan Colek Zombi' : "Don't Tap the Wall",
        lang === 'id'
          ? 'Kamu menyenggol Zombi yang mengintip 3 kali!'
          : 'You poked the peeking Zombie 3 times!'
      );
    }
  };

  const handleSunToggle = () => {
    const nextIsDay = heroTimeOfDay === 'night';
    toggleHeroTimeOfDay();
    if (nextIsDay) {
      soundEngine.playBurnSizzle();
      stateRef.current.spawnParticleBurst?.(0xff7714);
      unlockFact('sunlight-burn');
    } else {
      soundEngine.playZombieGroan(1.0);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    const nightSky = new THREE.Color('#0c1522');
    const daySky = new THREE.Color('#6db8f7');
    scene.background = nightSky.clone();
    scene.fog = new THREE.Fog(nightSky.clone(), 8, 22);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 2.05, 4.55);
    camera.lookAt(0, 1.55, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0x6e85a8, 0.72);
    scene.add(ambient);

    const moonLight = new THREE.DirectionalLight(0xa3c8ff, 0.9);
    moonLight.position.set(-3, 6, 4);
    scene.add(moonLight);

    const torchLight = new THREE.PointLight(0xffa43b, 2.6, 8);
    torchLight.position.set(-1.65, 1.8, 1.1);
    scene.add(torchLight);

    const tex = getVoxelTextures();

    // Foreground cobblestone + grass-topped peeking wall
    const wallGroup = new THREE.Group();
    const grassMats = [
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassTop }),
      new THREE.MeshLambertMaterial({ map: tex.dirt }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      new THREE.MeshLambertMaterial({ map: tex.grassSide }),
    ];
    const cobbleMat = new THREE.MeshLambertMaterial({ map: tex.cobble });
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);

    // Build a 7-wide wall right in front of the zombie (z = 1.0)
    for (let x = -3; x <= 3; x++) {
      // Lower row cobble
      const lower = new THREE.Mesh(blockGeo, cobbleMat);
      lower.position.set(x, 0.3, 1.0);
      wallGroup.add(lower);

      // Middle row cobble/grass — slightly lower in the center so the zombie peeks right over!
      const isCenterGap = x >= -1 && x <= 1;
      const top = new THREE.Mesh(blockGeo, isCenterGap ? grassMats : cobbleMat);
      top.position.set(x, isCenterGap ? 1.15 : 1.32, 1.0);
      wallGroup.add(top);

      // Extra crenellations on the sides
      if (Math.abs(x) === 2 || Math.abs(x) === 3) {
        const cap = new THREE.Mesh(blockGeo, grassMats);
        cap.position.set(x, 2.15, 1.0);
        wallGroup.add(cap);
      }
    }

    // Glowing voxel torch mounted on the left wall pillar
    const torchStick = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.55, 0.14),
      new THREE.MeshBasicMaterial({ map: tex.torchWood })
    );
    torchStick.position.set(-1.6, 1.6, 1.48);
    torchStick.rotation.x = 0.25;
    wallGroup.add(torchStick);

    const torchFlame = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xffd24c })
    );
    torchFlame.position.set(-1.6, 1.92, 1.56);
    wallGroup.add(torchFlame);

    scene.add(wallGroup);

    // Background silhouettes (distant trees & cottage roof)
    const bgMat = new THREE.MeshLambertMaterial({ map: tex.oakLog });
    const leafMat = new THREE.MeshLambertMaterial({ map: tex.leaves });
    const bgTree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.5, 0.9), bgMat);
    trunk.position.set(3.2, 1.5, -3.5);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.8), leafMat);
    canopy.position.set(3.2, 3.8, -3.5);
    bgTree.add(trunk, canopy);
    scene.add(bgTree);

    // Square Moon & Square Sun
    const moon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xe6f0ff })
    );
    moon.position.set(3.6, 4.5, -8);
    scene.add(moon);

    const sun = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({ color: 0xffe66d })
    );
    sun.position.set(-3.4, -2.5, -8);
    scene.add(sun);

    // Flat blocky drifting clouds
    const clouds: THREE.Mesh[] = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(2.4 + (i % 2) * 1.1, 0.28, 1.2), cloudMat);
      c.position.set(-6 + i * 4.2, 4.1 + (i % 2) * 0.55, -6.5 - i * 0.4);
      scene.add(c);
      clouds.push(c);
    }

    // THE PEEKING ZOMBIE! Positioned just behind the foreground wall
    const zombie = createZombieRig(1.28);
    zombie.root.position.set(0, 0.35, -0.05);
    scene.add(zombie.root);

    // Pixel particle pool for pokes & fire sparks
    interface Particle {
      mesh: THREE.Mesh;
      vel: THREE.Vector3;
      life: number;
    }
    const particles: Particle[] = [];
    const pGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

    stateRef.current.spawnParticleBurst = (colorHex: number) => {
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
        m.position.set(
          (Math.random() - 0.5) * 0.8,
          1.95 + Math.random() * 0.4,
          0.35 + Math.random() * 0.3
        );
        scene.add(m);
        particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.8,
            1.6 + Math.random() * 2.4,
            0.8 + Math.random() * 1.4
          ),
          life: 0.7 + Math.random() * 0.35,
        });
      }
    };

    // Track pointer globally so the zombie watches your cursor even while reading the hero text!
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      stateRef.current.mouseX = THREE.MathUtils.clamp((e.clientX - cx) / (window.innerWidth * 0.45), -1, 1);
      stateRef.current.mouseY = THREE.MathUtils.clamp((e.clientY - cy) / (window.innerHeight * 0.45), -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let dayBlend = stateRef.current.isDay ? 1 : 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const targetDay = stateRef.current.isDay ? 1 : 0;
      dayBlend += (targetDay - dayBlend) * Math.min(1, dt * 4.5);

      // Sky, sun/moon & light transition
      const skyColor = nightSky.clone().lerp(daySky, dayBlend);
      scene.background = skyColor;
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(skyColor);
      ambient.intensity = THREE.MathUtils.lerp(0.68, 1.35, dayBlend);
      moonLight.intensity = THREE.MathUtils.lerp(0.85, 1.5, dayBlend);
      moonLight.color.setHex(dayBlend > 0.5 ? 0xfff5d6 : 0xa3c8ff);
      moon.position.y = THREE.MathUtils.lerp(4.4, -2.8, dayBlend);
      sun.position.y = THREE.MathUtils.lerp(-2.8, 4.6, dayBlend);
      cloudMat.opacity = THREE.MathUtils.lerp(0.18, 0.72, dayBlend);

      // Torch flicker
      torchLight.intensity = 2.2 + Math.sin(elapsed * 14) * 0.35;
      torchFlame.scale.setScalar(0.9 + Math.sin(elapsed * 18) * 0.14);

      // Drifting clouds
      for (const c of clouds) {
        c.position.x += dt * 0.35;
        if (c.position.x > 8) c.position.x = -8;
      }

      // Zombie peeking height & animation!
      // At night: slowly creeps up over the wall (y ~ 0.42 + subtle breathing bob)
      // At day: catches fire and ducks low behind the cobblestone cover (y ~ -0.42)!
      const nightPeekY = 0.4 + Math.sin(elapsed * 1.4) * 0.08;
      const dayDuckY = -0.38 + Math.sin(elapsed * 16) * 0.04;
      let targetY = THREE.MathUtils.lerp(nightPeekY, dayDuckY, dayBlend);

      // Poke recoil reaction
      if (stateRef.current.pokeTimer > 0) {
        stateRef.current.pokeTimer = Math.max(0, stateRef.current.pokeTimer - dt);
        targetY -= Math.sin(stateRef.current.pokeTimer * 18) * 0.16;
        zombie.setHurtFlash(stateRef.current.pokeTimer > 0.32);
      } else {
        zombie.setHurtFlash(false);
      }

      zombie.root.position.y += (targetY - zombie.root.position.y) * Math.min(1, dt * 8);
      // Slight stealth side-to-side peek sway
      zombie.root.position.x = Math.sin(elapsed * 0.75) * 0.24 * (1 - dayBlend);

      // Cursor tracking head rotation!
      const targetHeadYaw = stateRef.current.mouseX * 0.62;
      const targetHeadPitch = stateRef.current.mouseY * 0.32 + dayBlend * 0.28;
      zombie.head.rotation.y += (targetHeadYaw - zombie.head.rotation.y) * Math.min(1, dt * 8);
      zombie.head.rotation.x += (targetHeadPitch - zombie.head.rotation.x) * Math.min(1, dt * 8);
      // Curious zombie head tilt
      zombie.head.rotation.z =
        Math.sin(elapsed * 1.9) * 0.07 - stateRef.current.mouseX * 0.1 + (stateRef.current.pokeTimer > 0 ? 0.25 : 0);

      // Arms resting/gripping the wall ledge, or waving frantically when burning/poked!
      const panicWave = dayBlend > 0.45 || stateRef.current.pokeTimer > 0;
      const armBase = panicWave ? -Math.PI * 0.72 : -Math.PI * 0.42;
      zombie.leftArm.rotation.x = armBase + Math.sin(elapsed * (panicWave ? 18 : 2.3)) * (panicWave ? 0.35 : 0.08);
      zombie.rightArm.rotation.x = armBase + Math.cos(elapsed * (panicWave ? 18 : 2.3)) * (panicWave ? 0.35 : 0.08);

      // Fire when day!
      zombie.setBurning(dayBlend > 0.4);
      zombie.updateFire(elapsed);

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vel.y -= 7.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 5;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative mc-panel p-2 sm:p-3 overflow-hidden">
      {/* Live comic speech bubble above the peeking zombie */}
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-2 pointer-events-none">
        <div
          className={`px-3 py-1.5 border-2 border-[#080d09] font-pixel-ui text-[11px] sm:text-xs shadow-lg transition-colors ${
            heroTimeOfDay === 'day'
              ? 'bg-[#b33819]/95 text-[#fff1d6]'
              : isPokedFlash
                ? 'bg-[#9c2a2a]/95 text-white'
                : 'bg-[#121c13]/92 text-[#b4ff69]'
          }`}
        >
          “{quip}”
        </div>
        <span className="hidden sm:inline-block px-2 py-1 bg-black/65 border border-[#436140] font-pixel-ui text-[10px] text-[#9ec497]">
          {heroTimeOfDay === 'day' ? '☀ DAYTIME · BURNING' : '☾ NIGHT · PEEKING'}
        </span>
      </div>

      {/* 3D Canvas Stage */}
      <div
        ref={mountRef}
        onClick={handlePoke}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handlePoke();
        }}
        title="Click to poke the peeking Zombie!"
        className="w-full h-[310px] sm:h-[370px] cursor-pointer select-none border-2 border-[#090d0a]"
      />

      {/* Interactive control bar right below the wall */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-sm sm:text-base text-[#b8cfb3] leading-tight flex-1 min-w-[200px]">
          {heroTimeOfDay === 'day' ? t.hero.peekHintDay : t.hero.peekHintNight}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handlePoke} className="mc-btn mc-btn-stone px-3 py-1.5 text-xs">
            <Hand className="w-3.5 h-3.5" />
            {t.hero.pokeBtn}
          </button>
          <button
            onClick={handleSunToggle}
            className={`mc-btn px-3 py-1.5 text-xs ${
              heroTimeOfDay === 'night' ? 'mc-btn-amber' : 'mc-btn-green'
            }`}
          >
            {heroTimeOfDay === 'night' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                {t.hero.toggleSun}
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                {t.hero.toggleNight}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
