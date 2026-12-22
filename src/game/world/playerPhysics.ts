import * as THREE from 'three';
import type { VillageArena } from './villageArena';
import { soundEngine } from '../audio/soundEngine';

export interface VerticalStepResult {
  onGround: boolean;
  inWater: boolean;
  submerged: boolean;
}

/**
 * Shared authentic Minecraft vertical + swimming water physics:
 * - Stepping into water lets you genuinely SINK down into the water block (y=1.0)
 * - Holding SPACE swims smoothly upward with buoyant float so you can swim right out onto land!
 * - Plays a water splash SFX when plunging in.
 */
export function stepPlayerVerticalPhysics(
  arena: VillageArena,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  dt: number,
  jumpHeld: boolean,
  onGroundPrev: boolean,
  wasInWater: boolean,
  jumpVel = 7.9
): VerticalStepResult {
  const inWater = arena.isInWater(pos.x, pos.y, pos.z);

  if (inWater && !wasInWater) {
    soundEngine.playWaterSplash();
    vel.y *= 0.35;
  }

  if (inWater) {
    // Authentic buoyant water physics: sink gently, hold Space to swim up!
    if (jumpHeld) {
      vel.y = Math.min(5.2, vel.y + 18 * dt);
    } else {
      vel.y -= 5.6 * dt;
      vel.y = Math.max(vel.y, -2.6);
    }
    vel.x *= Math.exp(-3.2 * dt);
    vel.z *= Math.exp(-3.2 * dt);
  } else {
    if (jumpHeld && onGroundPrev) {
      vel.y = jumpVel;
    }
    vel.y -= 21 * dt;
  }

  const floorY = arena.getFloorHeight(pos.x, pos.y, pos.z);
  pos.y += vel.y * dt;
  let onGround = false;
  if (pos.y <= floorY) {
    pos.y = floorY;
    vel.y = 0;
    onGround = true;
  }

  const submerged = inWater && pos.y < 1.55;
  return { onGround, inWater, submerged };
}
