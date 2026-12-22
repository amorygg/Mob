import * as THREE from 'three';

/**
 * Framerate-independent exponential smoothing (silky-smooth, zero robotic snapping!).
 */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * Math.min(dt, 0.1)));
}

/**
 * Shortest-arc smooth angular interpolation (prevents mobs from snapping their facing angle!).
 */
export function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * Math.min(dt, 0.1)));
}

export interface MobMotionState {
  walkBlend: number;
  actionBlend: number;
  stridePhase: number;
  lastElapsed: number;
  initialized: boolean;
}

export function createMobMotionState(): MobMotionState {
  return {
    walkBlend: 0,
    actionBlend: 0,
    stridePhase: 0,
    lastElapsed: 0,
    initialized: false,
  };
}

/**
 * Advances a mob's smooth locomotion state given wall-clock `elapsed`, target `walking` (0..1),
 * and target `action` (0..1). Returns dt, blended walk/action weights, continuous stride phase,
 * organic breathing wave, and gentle secondary body bob/sway.
 */
export function stepMobMotion(
  state: MobMotionState,
  elapsed: number,
  targetWalk = 0,
  targetAction = 0,
  strideSpeed = 6.2
) {
  let dt = 0.016;
  if (!state.initialized) {
    state.initialized = true;
    state.lastElapsed = elapsed;
    state.walkBlend = targetWalk;
    state.actionBlend = targetAction;
  } else {
    dt = THREE.MathUtils.clamp(elapsed - state.lastElapsed, 0.001, 0.08);
    state.lastElapsed = elapsed;
    state.walkBlend = damp(state.walkBlend, targetWalk, 8.5, dt);
    state.actionBlend = damp(state.actionBlend, targetAction, 9.0, dt);
  }

  // Advance stride continuously proportional to walkBlend (never jumps phase when speed changes!)
  state.stridePhase += dt * strideSpeed * (0.25 + state.walkBlend * 0.95 + state.actionBlend * 0.35);

  const stride = Math.sin(state.stridePhase) * state.walkBlend;
  const strideCos = Math.cos(state.stridePhase) * state.walkBlend;
  const bob = Math.abs(Math.sin(state.stridePhase)) * 0.055 * state.walkBlend;
  const breath = Math.sin(elapsed * 2.1) * 0.016;
  const idleSway = Math.sin(elapsed * 1.35) * 0.04;

  return {
    dt,
    walk: state.walkBlend,
    action: state.actionBlend,
    phase: state.stridePhase,
    stride,
    strideCos,
    bob,
    breath,
    idleSway,
  };
}
