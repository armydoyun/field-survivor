/** 돌고 있는 연출의 상태(가루 · 글자 · 흔들림 등)와 시간에 따른 진행. */
import { advanceLabels } from './float-text.ts';
import type { Label } from './float-text.ts';
import { LOOP_FX_TIME, advanceLoopFx } from './loop-effect.ts';
import type { LoopFx } from './loop-effect.ts';
import { advanceParticles } from './particles.ts';
import type { Particle } from './particles.ts';
import { SWING_TIME } from './swings.ts';
import type { Swing } from './swings.ts';

/** 한 번 퍼지는 고리(레벨업, 보스) */
export interface Ring {
  x: number;
  y: number;
  radius: number;
  color: string;
  age: number;
  total: number;
  /** 밖에서 안으로 오므라든다(적의 예고). */
  inward?: boolean;
}

/** (x, y)에서 angle 쪽으로 뻗은 번쩍임(칼날) */
export interface Slash {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  color: string;
  age: number;
  total: number;
}

const HURT_TIME = 0.35;
/** 올가미가 닫힐 때 화면이 살짝 물드는 시간 */
export const TINT_TIME = 0.16;
/** 규칙과 무관한 화면 연출의 상태. 실제 시간으로 흐른다. */
export interface Effects {
  clock: number;
  particles: Particle[];
  labels: Label[];
  loops: LoopFx[];
  swings: Swing[];
  rings: Ring[];
  slashes: Slash[];
  /** 방금 맞은 적 id → 남은 번쩍임 시간 */
  flashes: Map<number, number>;
  /** 다친 뒤 남은 시간 비율(1 → 0) */
  hurt: number;
  /** 올가미로 화면이 물든 정도(남은 시간) */
  tint: number;
  /** 남은 흔들림 크기(px) */
  shake: number;
}

export function createEffects(): Effects {
  return {
    clock: 0,
    particles: [],
    labels: [],
    loops: [],
    swings: [],
    rings: [],
    slashes: [],
    flashes: new Map(),
    hurt: 0,
    tint: 0,
    shake: 0,
  };
}

export function advanceEffects(fx: Effects, dt: number): void {
  fx.clock += dt;
  fx.particles = advanceParticles(fx.particles, dt);
  fx.labels = advanceLabels(fx.labels, dt);
  for (const loop of fx.loops) advanceLoopFx(loop, dt, fx.particles);
  fx.loops = fx.loops.filter((loop) => loop.age < LOOP_FX_TIME);
  for (const swing of fx.swings) swing.age += dt;
  fx.swings = fx.swings.filter((swing) => swing.age < SWING_TIME);
  for (const ring of fx.rings) ring.age += dt;
  fx.rings = fx.rings.filter((ring) => ring.age < ring.total);
  for (const slash of fx.slashes) slash.age += dt;
  fx.slashes = fx.slashes.filter((slash) => slash.age < slash.total);
  for (const [id, left] of fx.flashes) {
    if (left <= dt) fx.flashes.delete(id);
    else fx.flashes.set(id, left - dt);
  }
  fx.hurt = Math.max(0, fx.hurt - dt / HURT_TIME);
  fx.tint = Math.max(0, fx.tint - dt);
  fx.shake *= Math.exp(-13 * dt);
}
