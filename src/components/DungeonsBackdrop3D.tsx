import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getVoxelTextures } from '../game/textures/voxelTextures';

interface DungeonsBackdrop3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  isDay: boolean;
}

/**
 * Fullscreen fixed 3D Minecraft Dungeons Moody Fantasy backdrop:
 * - ACESFilmicToneMapping + deep obsidian fog
 * - Mossy stone dungeon pillars & ancient archways gliding smoothly as you scroll
 * - Flickering warm amber torches with additive glow halos
 * - Volumetric moonlit shafts (god-rays) + rising amber embers & eerie green spores
 */
export function DungeonsBackdrop3D({ scrollProgressRef, isDay }: DungeonsBackdrop3DProps) {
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
    const dungeonBg = new THREE.Color('#070812');
    const dawnBg = new THREE.Color('#273959');
    scene.background = dungeonBg.clone();
    scene.fog = new THREE.FogExp2(dungeonBg.getHex(), 0.068);

    const camera = new THREE.PerspectiveCamera(62, w / h, 0.1, 70);
    camera.position.set(0, 2.2, 8.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Moody Dungeons lighting: cool indigo moonlight + warm amber torch bounces
    const hemi = new THREE.HemisphereLight(0x556fa8, 0x161224, 0.62);
    scene.add(hemi);

    const moonDir = new THREE.DirectionalLight(0x7ca2ff, 0.9);
    moonDir.position.set(6, 14, 4);
    scene.add(moonDir);

    const tex = getVoxelTextures();
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    const cobbleMat = new THREE.MeshStandardMaterial({ map: tex.cobble, roughness: 0.86, metalness: 0.08 });
    const mossyMat = new THREE.MeshStandardMaterial({ map: tex.mossyCobble, roughness: 0.88, metalness: 0.05 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.82, metalness: 0.1 });
    const logMat = new THREE.MeshStandardMaterial({ map: tex.oakLog, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ map: tex.leaves, roughness: 0.92 });

    // Build long atmospheric Dungeons hall (z from 8 down to -24)
    const hall = new THREE.Group();
    for (let z = -22; z <= 9; z++) {
      for (let x = -6; x <= 6; x++) {
        const isCenter = Math.abs(x) <= 2;
        const m = isCenter ? ((x + z) % 3 === 0 ? mossyMat : cobbleMat) : stoneMat;
        const floor = new THREE.Mesh(boxGeo, m);
        floor.position.set(x, -0.5, z);
        hall.add(floor);
      }
    }

    // Soft additive glow sprite for torch bloom
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const gctx = glowCanvas.getContext('2d')!;
    const grad = gctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 136, 40, 0.45)');
    grad.addColorStop(1, 'rgba(255, 90, 20, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 64, 64);
    const torchGlowTex = new THREE.CanvasTexture(glowCanvas);

    const torchLights: { light: THREE.PointLight; halo: THREE.Sprite; baseIntensity: number; phase: number }[] = [];
    const torchGeo = new THREE.BoxGeometry(0.16, 0.56, 0.16);
    const torchStickMat = new THREE.MeshBasicMaterial({ map: tex.torchWood });

    // Repeating mossy dungeon pillars + stone arches + hanging vines + flickering torches
    const pillarZPositions = [4, -3, -10, -17];
    pillarZPositions.forEach((pz, idx) => {
      for (const side of [-1, 1]) {
        const px = side * 3.8;
        for (let y = 0; y <= 5; y++) {
          const p = new THREE.Mesh(boxGeo, (y + idx) % 2 === 0 ? mossyMat : cobbleMat);
          p.position.set(px, y + 0.5, pz);
          hall.add(p);
        }

        // Mounted amber dungeon torch on inner face
        const tStick = new THREE.Mesh(torchGeo, torchStickMat);
        tStick.position.set(px - side * 0.62, 2.5, pz + 0.2);
        tStick.rotation.z = side * 0.28;
        hall.add(tStick);

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: torchGlowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
          })
        );
        halo.position.set(px - side * 0.72, 2.82, pz + 0.2);
        halo.scale.set(1.5, 1.5, 1);
        hall.add(halo);

        if (idx < 3) {
          const pl = new THREE.PointLight(0xff9233, 4.2, 11, 1.6);
          pl.position.set(px - side * 0.85, 2.85, pz + 0.3);
          hall.add(pl);
          torchLights.push({ light: pl, halo, baseIntensity: 4.2, phase: idx * 2.1 + side });
        }
      }

      // Stone overhead arch beam
      for (let x = -4; x <= 4; x++) {
        const beam = new THREE.Mesh(boxGeo, Math.abs(x) === 4 ? logMat : mossyMat);
        beam.position.set(x, 6.2, pz);
        hall.add(beam);
      }

      // Hanging vine blocks from ceiling
      for (let v = 0; v < 2; v++) {
        const vx = v === 0 ? -2.2 : 2.4;
        const vine = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.45), leafMat);
        vine.position.set(vx, 5.1, pz + 0.5);
        hall.add(vine);
      }
    });

    scene.add(hall);

    // Volumetric moonlit god-ray shafts angling diagonally across the dungeon
    const rayGeo = new THREE.ConeGeometry(2.6, 12, 16, 1, true);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0x6b9eff,
      transparent: true,
      opacity: 0.048,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rays: THREE.Mesh[] = [];
    [-1, -8, -15].forEach((rz, i) => {
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(i % 2 === 0 ? 1.8 : -1.8, 4.5, rz);
      ray.rotation.z = i % 2 === 0 ? 0.32 : -0.28;
      scene.add(ray);
      rays.push(ray);
    });

    // Floating Dungeons Amber Embers & Eerie Green Spores (Points particle field)
    const particleCount = 140;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);

    const emberCol = new THREE.Color('#ff9d3b');
    const sporeCol = new THREE.Color('#8cff4d');
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 1] = Math.random() * 6.5;
      pPositions[i * 3 + 2] = -20 + Math.random() * 29;
      const c = i % 3 === 0 ? sporeCol : emberCol;
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
      pSpeeds[i] = 0.25 + Math.random() * 0.55;
    }
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeom.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeom, pMat);
    scene.add(particles);

    // Subtle mouse parallax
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
    let smoothScroll = 0;
    let dayBlend = isDayRef.current ? 1 : 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      smoothScroll += (scrollProgressRef.current - smoothScroll) * Math.min(1, dt * 6);

      const targetDay = isDayRef.current ? 1 : 0;
      dayBlend += (targetDay - dayBlend) * Math.min(1, dt * 3.5);
      const bg = dungeonBg.clone().lerp(dawnBg, dayBlend);
      scene.background = bg;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(bg);
      }
      hemi.intensity = THREE.MathUtils.lerp(0.58, 1.25, dayBlend);
      moonDir.intensity = THREE.MathUtils.lerp(0.85, 1.35, dayBlend);

      // Suspense dimming near scroll 0.78..0.88 right before jumpscare!
      const dreadDip =
        smoothScroll > 0.75 && smoothScroll < 0.92
          ? 1 - Math.sin(((smoothScroll - 0.75) / 0.17) * Math.PI) * 0.65
          : 1;

      // Flickering amber dungeon torches
      for (const tl of torchLights) {
        const flick = 0.85 + Math.sin(t * 11 + tl.phase) * 0.14 + Math.cos(t * 23 + tl.phase) * 0.08;
        tl.light.intensity = tl.baseIntensity * flick * dreadDip;
        const sc = (1.35 + flick * 0.25) * Math.max(0.45, dreadDip);
        tl.halo.scale.set(sc, sc, 1);
      }

      // Glide deeper down the dungeon hall as user scrolls
      const targetZ = THREE.MathUtils.lerp(8.2, -9.5, smoothScroll);
      const breatheY = Math.sin(t * 1.3) * 0.08;
      camera.position.x += (mouse.x * 0.55 - camera.position.x) * Math.min(1, dt * 4);
      camera.position.y += (2.25 - mouse.y * 0.25 + breatheY - camera.position.y) * Math.min(1, dt * 4);
      camera.position.z = targetZ;
      camera.lookAt(mouse.x * 0.35, 2.0 - mouse.y * 0.2, targetZ - 9);

      // Animate rising embers & spores
      const posAttr = pGeom.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + pSpeeds[i] * dt;
        const px = posAttr.getX(i) + Math.sin(t * 1.4 + i) * 0.18 * dt;
        if (py > 6.8) py = 0.1;
        posAttr.setXYZ(i, px, py, posAttr.getZ(i));
      }
      posAttr.needsUpdate = true;

      // Subtle ray pulse
      rays.forEach((r, i) => {
        r.rotation.y = Math.sin(t * 0.3 + i) * 0.15;
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [scrollProgressRef]);

  return <div ref={mountRef} className="fixed inset-0 z-0 pointer-events-none" />;
}
