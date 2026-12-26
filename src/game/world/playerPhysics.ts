import * as THREE from 'three';
import type { VillageArena } from './villageArena';
import { soundEngine } from '../audio/soundEngine';

export interface VerticalStepResult {
  onGround: boolean;
  inWater: boolean;
  submerged: boolean;
  climbing: boolean;
}

export interface VerticalPhysicsOptions {
  jumpVel?: number;
  gravity?: number;
  maxFallSpeed?: number;
  entityHeight?: number;
  aquatic?: boolean;
  diveHeld?: boolean;
  swimPitchY?: number;
  wallClimb?: boolean;
  movingForward?: boolean;
  facingDir?: THREE.Vector3;
}

/**
 * Shared authentic Minecraft vertical, ceiling, wall-climbing & 3D aquatic swimming physics:
 * - Water-dwelling mobs & Drowned (aquatic: true) enjoy neutral buoyancy & silky 3D swimming:
 *   SPACE swims up, C/Shift/Ctrl dives down, and moving forward glides along your look pitch!
 * - Land players sink gently when idle in water, swim up with SPACE, and dive with C/Ctrl.
 * - Ceiling head-bonk check prevents clipping through doorway lintels & roofs!
 * - Optional wallClimb (Spider & Cave Spider) lets you smoothly scale vertical walls!
 */
export function stepPlayerVerticalPhysics(
  arena: VillageArena,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  dt: number,
  jumpHeld: boolean,
  onGroundPrev: boolean,
  wasInWater: boolean,
  jumpVelOrOpts: number | VerticalPhysicsOptions = 7.9
): VerticalStepResult {
  const opts: VerticalPhysicsOptions =
    typeof jumpVelOrOpts === 'number' ? { jumpVel: jumpVelOrOpts } : jumpVelOrOpts;

  const jumpVel = opts.jumpVel ?? 7.9;
  const gravity = opts.gravity ?? 21.5;
  const maxFallSpeed = opts.maxFallSpeed ?? 24;
  const entityHeight = THREE.MathUtils.clamp(opts.entityHeight ?? 1.72, 0.55, 2.75);
  const aquatic = Boolean(opts.aquatic);
  const diveHeld = Boolean(opts.diveHeld);
  const inWater = arena.isInWater(pos.x, pos.y, pos.z);

  if (inWater && !wasInWater) {
    soundEngine.playWaterSplash();
    vel.y *= 0.35;
  }

  // Spider / Cave Spider vertical wall climbing when pushing forward into a solid block!
  let climbing = false;
  if (opts.wallClimb && opts.movingForward && opts.facingDir && !inWater) {
    const probeX = pos.x + opts.facingDir.x * 0.44;
    const probeZ = pos.z + opts.facingDir.z * 0.44;
    if (arena.isWalkableCollision(probeX, pos.y + 0.15, probeZ, 0.22)) {
      climbing = true;
      vel.y = 4.6;
    }
  }

  if (!climbing) {
    if (inWater) {
      if (aquatic) {
        // True neutral-buoyancy 3D aquatic swimming for Drowned, Fish, Squid, Dolphins, Axolotls, Guardians, Turtles!
        let targetVy = 0;
        if (jumpHeld) {
          targetVy = 5.8;
        } else if (diveHeld) {
          targetVy = -5.4;
        } else if (opts.movingForward && typeof opts.swimPitchY === 'number') {
          targetVy = opts.swimPitchY * 5.0;
        }
        const blend = 1 - Math.exp(-10 * Math.min(dt, 0.1));
        vel.y = THREE.MathUtils.lerp(vel.y, targetVy, blend);
      } else {
        // Land mob / player swimming in deep ocean or cave pools
        if (jumpHeld) {
          vel.y = Math.min(5.2, vel.y + 18 * dt);
        } else if (diveHeld) {
          vel.y = Math.max(-4.8, vel.y - 14 * dt);
        } else {
          vel.y -= 4.8 * dt;
          vel.y = Math.max(vel.y, -2.2);
        }
      }
      const waterDrag = aquatic ? 0.9 : 2.6;
      vel.x *= Math.exp(-waterDrag * dt);
      vel.z *= Math.exp(-waterDrag * dt);
    } else {
      if (jumpHeld && onGroundPrev) {
        vel.y = jumpVel;
      }
      vel.y = Math.max(-maxFallSpeed, vel.y - gravity * dt);
    }
  }

  const floorY = arena.getFloorHeight(pos.x, pos.y, pos.z);
  const nextY = pos.y + vel.y * dt;

  // Ceiling head-bonk check when moving upward (prevents clipping into door lintels & ceilings!)
  if (vel.y > 0) {
    const ceilY = arena.getCeilingHeight
      ? arena.getCeilingHeight(pos.x, pos.y, pos.z, entityHeight)
      : Infinity;
    if (nextY + entityHeight > ceilY) {
      pos.y = Math.max(floorY, ceilY - entityHeight - 0.02);
      vel.y = 0;
    } else {
      pos.y = nextY;
    }
  } else {
    pos.y = nextY;
  }

  // Hard world boundary clamp so players can NEVER escape outside the arena map or above the skybox!
  const minBound = 1.28;
  const maxBound = arena.size - 1.28;
  if (pos.x < minBound) {
    pos.x = minBound;
    vel.x = Math.max(0, vel.x);
  } else if (pos.x > maxBound) {
    pos.x = maxBound;
    vel.x = Math.min(0, vel.x);
  }
  if (pos.z < minBound) {
    pos.z = minBound;
    vel.z = Math.max(0, vel.z);
  } else if (pos.z > maxBound) {
    pos.z = maxBound;
    vel.z = Math.min(0, vel.z);
  }

  let onGround = false;
  if (pos.y <= floorY) {
    pos.y = floorY;
    vel.y = 0;
    onGround = true;
  }
  const maxWorldY = Math.max(6.5, arena.grid.sizeY - entityHeight - 0.5);
  if (pos.y > maxWorldY) {
    pos.y = maxWorldY;
    vel.y = Math.min(0, vel.y);
  }

  const submerged = arena.isInWater(pos.x, pos.y + Math.min(entityHeight * 0.72, 1.25), pos.z);
  return { onGround, inWater, submerged, climbing };
}
