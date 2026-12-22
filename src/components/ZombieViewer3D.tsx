import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Flame, Footprints, RotateCw } from 'lucide-react';
import { createZombieRig } from '../game/models/zombieRig';
import { getVoxelTextures } from '../game/textures/voxelTextures';
import { soundEngine } from '../game/audio/soundEngine';
import { useGameStore } from '../store/gameStore';

type PoseMode = 'idle' | 'walk' | 'burn';

/**
 * Interactive drag-to-rotate 3D Zombie model showcase for the Mob Book page.
 */
export function ZombieViewer3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<PoseMode>('walk');
  const [showSenses, setShowSenses] = useState(false);
  const unlockFact = useGameStore((s) => s.unlockFact);

  const cfgRef = useRef({ pose: 'walk' as PoseMode, senses: false, userYaw: 0.4 });
  useEffect(() => {
    cfgRef.current.pose = pose;
  }, [pose]);
  useEffect(() => {
    cfgRef.current.senses = showSenses;
  }, [showSenses]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 440;
    const h = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131c15');

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(0, 1.55, 4.1);
    camera.lookAt(0, 1.0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xd9f0d8, 0.95));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(3, 5, 4);
    scene.add(dir);

    // Grass pedestal block
    const tex = getVoxelTextures();
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.45, 1.8),
      [
        new THREE.MeshLambertMaterial({ map: tex.grassSide }),
        new THREE.MeshLambertMaterial({ map: tex.grassSide }),
        new THREE.MeshLambertMaterial({ map: tex.grassTop }),
        new THREE.MeshLambertMaterial({ map: tex.dirt }),
        new THREE.MeshLambertMaterial({ map: tex.grassSide }),
        new THREE.MeshLambertMaterial({ map: tex.grassSide }),
      ]
    );
    pedestal.position.y = -0.225;
    scene.add(pedestal);

    const zombie = createZombieRig(1.0);
    scene.add(zombie.root);

    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      cfgRef.current.userYaw += dx * 0.014;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 440;
      const nh = container.clientHeight || 340;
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
      const t = clock.getElapsedTime();

      if (!dragging) {
        cfgRef.current.userYaw += dt * 0.45;
      }
      zombie.root.rotation.y = cfgRef.current.userYaw;
      pedestal.rotation.y = cfgRef.current.userYaw;

      const mode = cfgRef.current.pose;
      if (mode === 'walk') {
        const stride = Math.sin(t * 5.5);
        zombie.leftLeg.rotation.x = stride * 0.62;
        zombie.rightLeg.rotation.x = -stride * 0.62;
        zombie.leftShin.rotation.x = Math.max(0, -stride) * 0.55;
        zombie.rightShin.rotation.x = Math.max(0, stride) * 0.55;
        zombie.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(t * 3) * 0.09;
        zombie.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(t * 3) * 0.09;
        zombie.leftForearm.rotation.x = -0.35 + Math.cos(t * 3) * 0.08;
        zombie.rightForearm.rotation.x = -0.35 - Math.cos(t * 3) * 0.08;
        zombie.head.rotation.z = Math.sin(t * 2) * 0.08;
        zombie.setBurning(false);
        zombie.updateExpression({ elapsed: t, angry: 0.25, jawOpen: 0.1 });
      } else if (mode === 'burn') {
        zombie.leftLeg.rotation.x = Math.sin(t * 14) * 0.45;
        zombie.rightLeg.rotation.x = -Math.sin(t * 14) * 0.45;
        zombie.leftArm.rotation.x = -Math.PI * 0.78 + Math.sin(t * 18) * 0.35;
        zombie.rightArm.rotation.x = -Math.PI * 0.78 + Math.cos(t * 18) * 0.35;
        zombie.leftForearm.rotation.x = -0.5;
        zombie.rightForearm.rotation.x = -0.5;
        zombie.head.rotation.z = Math.sin(t * 15) * 0.14;
        zombie.setBurning(true);
        zombie.updateFire(t);
        zombie.updateExpression({ elapsed: t, angry: 0.95, jawOpen: 0.85 });
      } else {
        zombie.leftLeg.rotation.x = 0;
        zombie.rightLeg.rotation.x = 0;
        zombie.leftShin.rotation.x = 0;
        zombie.rightShin.rotation.x = 0;
        zombie.leftArm.rotation.x = -Math.PI * 0.44 + Math.sin(t * 1.8) * 0.05;
        zombie.rightArm.rotation.x = -Math.PI * 0.44 - Math.sin(t * 1.8) * 0.05;
        zombie.leftForearm.rotation.x = -0.32;
        zombie.rightForearm.rotation.x = -0.32;
        zombie.head.rotation.z = Math.sin(t * 1.4) * 0.06;
        zombie.setBurning(false);
        zombie.updateExpression({ elapsed: t, angry: 0.1, jawOpen: 0.05 });
      }

      zombie.setSensesVisible(cfgRef.current.senses);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="mc-panel p-3 space-y-2.5">
      <div className="relative border-2 border-[#080c08]">
        <div ref={mountRef} className="w-full h-[320px] cursor-grab active:cursor-grabbing" />
        <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 bg-black/65 font-pixel-ui text-[10px] text-[#a8ff60]">
          DRAG TO ROTATE 3D
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => {
            soundEngine.playClick();
            setPose('idle');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'idle' ? 'mc-btn-green' : 'mc-btn-stone'}`}
        >
          <RotateCw className="w-3.5 h-3.5" /> Idle
        </button>
        <button
          onClick={() => {
            soundEngine.playClick();
            setPose('walk');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'walk' ? 'mc-btn-green' : 'mc-btn-stone'}`}
        >
          <Footprints className="w-3.5 h-3.5" /> Walk
        </button>
        <button
          onClick={() => {
            soundEngine.playBurnSizzle();
            setPose('burn');
            unlockFact('sunlight-burn');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ${pose === 'burn' ? 'mc-btn-amber' : 'mc-btn-stone'}`}
        >
          <Flame className="w-3.5 h-3.5" /> Burn
        </button>
        <button
          onClick={() => {
            soundEngine.playClick();
            setShowSenses((s) => !s);
            unlockFact('detection-40');
          }}
          className={`mc-btn px-2.5 py-1 text-[11px] ml-auto ${
            showSenses ? 'mc-btn-green' : 'mc-btn-stone'
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> Senses
        </button>
      </div>
    </div>
  );
}
