/** 구겨진 뭉치: 돌진하고 조각을 뿌린다. */
import { CRUMPLE } from '../../data/bosses.ts';
import { TICK } from '../../data/rules.ts';
import { advance, announce } from '../enemies/steer.ts';
import { distance } from '../geometry.ts';
import type { Enemy, EnemyDef, SimContext } from '../types.ts';
import { openWrap } from '../wrap-state.ts';
import { chase } from './chase.ts';
import { every } from './pace.ts';

function next(enemy: Enemy, phase: Enemy['phase'], time: number): void {
  enemy.phase = phase;
  enemy.timer = time;
}

/** 멈춘 자리에서 종이 조각이 둥글게 튄다. */
function scatter(ctx: SimContext, enemy: Enemy): void {
  const turn = ctx.random() * Math.PI * 2;
  for (let index = 0; index < CRUMPLE.scraps; index += 1) {
    const angle = turn + (index * Math.PI * 2) / CRUMPLE.scraps;
    ctx.addHazard({
      owner: 'crumple',
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angle) * CRUMPLE.scrapSpeed,
      vy: Math.sin(angle) * CRUMPLE.scrapSpeed,
      shape: { type: 'circle', radius: CRUMPLE.scrapRadius },
      damage: CRUMPLE.scrapDamage,
      life: CRUMPLE.scrapLife,
      isBullet: true,
      attack: 'scatter',
    });
  }
  announce(ctx, enemy, 'scatter', 'act');
}

function walk(ctx: SimContext, enemy: Enemy): void {
  chase(ctx, enemy);
  if (enemy.timer > 0 || distance(enemy, ctx.state.player) > CRUMPLE.triggerRange) return;
  next(enemy, 'windup', CRUMPLE.windup);
  enemy.warning = {
    angle: enemy.angle,
    length: CRUMPLE.dashSpeed * CRUMPLE.dashTime,
    width: enemy.radius * 2,
    progress: 0,
  };
  announce(ctx, enemy, 'dash', 'warn', CRUMPLE.windup);
}

/** 예고선 → 굴러서 돌진 → 멈추며 조각 */
function cycle(ctx: SimContext, enemy: Enemy): void {
  // 나타나자마자 돌진하지 않고 먼저 걷는다.
  if (!enemy.memory.started) {
    enemy.memory.started = 1;
    next(enemy, 'move', every(ctx.state, CRUMPLE.walk));
  }
  enemy.timer = Math.max(0, enemy.timer - TICK);
  if (enemy.phase === 'windup') {
    if (enemy.warning) enemy.warning.progress = 1 - enemy.timer / CRUMPLE.windup;
    if (enemy.timer > 0) return;
    enemy.warning = null;
    next(enemy, 'act', CRUMPLE.dashTime);
    announce(ctx, enemy, 'dash', 'act', CRUMPLE.dashTime);
  } else if (enemy.phase === 'act') {
    advance(enemy, enemy.angle, CRUMPLE.dashSpeed);
    if (enemy.timer > 0) return;
    scatter(ctx, enemy);
    next(enemy, 'rest', CRUMPLE.rest);
  } else if (enemy.phase === 'rest') {
    if (enemy.timer === 0) next(enemy, 'move', every(ctx.state, CRUMPLE.walk));
  } else walk(ctx, enemy);
}

/** 구겨진 뭉치. 돌진을 마치고 멈춰 있을 때 감싸면 펴진다. */
export const crumple: EnemyDef = {
  id: 'crumple',
  wrap: { id: 'unfold' },
  update(ctx, enemy) {
    cycle(ctx, enemy);
    openWrap(enemy, enemy.phase === 'rest');
  },
};
