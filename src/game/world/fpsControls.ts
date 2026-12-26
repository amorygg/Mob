import * as THREE from 'three';
import { damp } from '../models/smoothMotion';

export interface FpsLookController {
  targetYaw: number;
  targetPitch: number;
  smoothYaw: number;
  smoothPitch: number;
  keys: Record<string, boolean>;
  lockPointer: () => void;
  update: (dt: number) => void;
  setAngles: (yaw: number, pitch?: number) => void;
  clearInputs: () => void;
  dispose: () => void;
}

export interface FpsLookOptions {
  domElement: HTMLElement;
  initialYaw?: number;
  initialPitch?: number;
  yawSensitivity?: number;
  pitchSensitivity?: number;
  maxPitch?: number;
  damping?: number;
  isPlaying: () => boolean;
  onLeftClick?: () => void;
  onLeftRelease?: () => void;
  onRightClick?: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onKeyUp?: (e: KeyboardEvent) => void;
  onWheel?: (e: WheelEvent) => void;
}

/**
 * Shared rock-solid First-Person Camera & Input Controller for all 13 3D games:
 * - Filters out Chrome/Edge pointer-lock acquisition jump spikes (grace window + per-event delta clamp!)
 * - Prevents camera drift / stuck drag when pointer lock exits or window blurs
 * - Clears held keys on blur / visibilitychange so mobs NEVER walk by themselves
 * - Framerate-independent exponential angle damping (silky smooth at 30/60/120/144Hz!)
 */
export function createFpsLookController(opts: FpsLookOptions): FpsLookController {
  const {
    domElement,
    initialYaw = 0,
    initialPitch = -0.04,
    yawSensitivity = 0.0024,
    pitchSensitivity = 0.0021,
    maxPitch = 1.22,
    damping = 26,
    isPlaying,
    onLeftClick,
    onLeftRelease,
    onRightClick,
    onKeyDown,
    onKeyUp,
    onWheel,
  } = opts;

  const keys: Record<string, boolean> = {};
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let pointerLockGraceUntil = 0;

  const ctrl: FpsLookController = {
    targetYaw: initialYaw,
    targetPitch: initialPitch,
    smoothYaw: initialYaw,
    smoothPitch: initialPitch,
    keys,
    lockPointer() {
      try {
        if (document.pointerLockElement === domElement) return;
        const res = domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // Drag-look fallback works seamlessly if pointer lock is unavailable
      }
    },
    setAngles(yaw: number, pitch = ctrl.targetPitch) {
      ctrl.targetYaw = yaw;
      ctrl.smoothYaw = yaw;
      ctrl.targetPitch = THREE.MathUtils.clamp(pitch, -maxPitch, maxPitch);
      ctrl.smoothPitch = ctrl.targetPitch;
    },
    clearInputs() {
      isDragging = false;
      for (const k of Object.keys(keys)) keys[k] = false;
    },
    update(dt: number) {
      ctrl.smoothYaw = damp(ctrl.smoothYaw, ctrl.targetYaw, damping, dt);
      ctrl.smoothPitch = damp(ctrl.smoothPitch, ctrl.targetPitch, damping, dt);
    },
    dispose() {
      domElement.removeEventListener('contextmenu', handleContextMenu);
      domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (onWheel) window.removeEventListener('wheel', handleWheel);
      if (document.pointerLockElement === domElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }
    },
  };

  const handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const handlePointerLockChange = () => {
    // Ignore the spurious browser mousemove spike right after lock/unlock!
    pointerLockGraceUntil = performance.now() + 75;
    if (document.pointerLockElement !== domElement) {
      isDragging = false;
    }
  };

  const handleBlur = () => {
    ctrl.clearInputs();
  };

  const handleVisibilityChange = () => {
    if (document.hidden) ctrl.clearInputs();
  };

  const handleMouseDown = (e: MouseEvent) => {
    if (!isPlaying()) return;
    if (e.button === 2) {
      e.preventDefault();
      onRightClick?.();
      return;
    }
    if (e.button !== 0) return;

    if (document.pointerLockElement === domElement) {
      onLeftClick?.();
    } else {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      ctrl.lockPointer();
    }
  };

  const handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      isDragging = false;
      onLeftRelease?.();
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isPlaying()) return;
    const now = performance.now();
    const locked = document.pointerLockElement === domElement;

    if (locked) {
      if (now < pointerLockGraceUntil) return;
      // Reject single-frame hardware/browser pointer-lock spikes (> 140px is never genuine!)
      if (Math.abs(e.movementX) > 140 || Math.abs(e.movementY) > 140) return;
      const dx = THREE.MathUtils.clamp(e.movementX, -65, 65);
      const dy = THREE.MathUtils.clamp(e.movementY, -65, 65);
      ctrl.targetYaw -= dx * yawSensitivity;
      ctrl.targetPitch = THREE.MathUtils.clamp(
        ctrl.targetPitch - dy * pitchSensitivity,
        -maxPitch,
        maxPitch
      );
    } else if (isDragging) {
      // Only drag-look while primary mouse button is genuinely held!
      if ((e.buttons & 1) === 0) {
        isDragging = false;
        return;
      }
      const rawDx = e.clientX - lastMouseX;
      const rawDy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      const dx = THREE.MathUtils.clamp(rawDx, -65, 65);
      const dy = THREE.MathUtils.clamp(rawDy, -65, 65);
      ctrl.targetYaw -= dx * yawSensitivity;
      ctrl.targetPitch = THREE.MathUtils.clamp(
        ctrl.targetPitch - dy * pitchSensitivity,
        -maxPitch,
        maxPitch
      );
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Prevent arrow keys & Space from scrolling the page while playing!
    if (
      isPlaying() &&
      (e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight')
    ) {
      e.preventDefault();
    }
    keys[e.code] = true;
    onKeyDown?.(e);
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
    onKeyUp?.(e);
  };

  const handleWheel = (e: WheelEvent) => {
    if (!isPlaying()) return;
    onWheel?.(e);
  };

  domElement.addEventListener('contextmenu', handleContextMenu);
  domElement.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  if (onWheel) window.addEventListener('wheel', handleWheel, { passive: true });

  return ctrl;
}
