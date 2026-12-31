/** 클립: 멈춰 겨눈 뒤 돌진한다. */
import { CLIP } from '../../data/enemies.ts';
import { TICK } from '../../data/rules.ts';
import { distance } from '../geometry.ts';
import type { Enemy, EnemyDef, SimContext } from '../types.ts';
import { advance, angleTo, announce } from './steer.ts';

function approach(ctx: SimContext, enemy: Enemy): void {
  const { player } = ctx.state;
  advance(enemy, angleTo(enemy, player), enemy.speed);
  if (enemy.timer > 0 || distance(enemy, player) > CLIP.triggerRange) return;
  enemy.phase = 'windup';
  enemy.timer = CLIP.windup;
  enemy.warning = {
    angle: enemy.angle,
    length: CLIP.dashSpeed * CLIP.dashTime,
    width: enemy.radius * 2,
    progress: 0,
  };
  announce(ctx, enemy, 'dash', 'warn', CLIP.windup);
}

/** 방향은 예고를 시작할 때 정해진다. 예고선에서 벗어나면 반드시 피한다. */
export const clip: EnemyDef = {
  id: 'clip',
  update(ctx, enemy) {
    enemy.timer = Math.max(0, enemy.timer - TICK);
    if (enemy.phase === 'windup') {
      if (enemy.warning) enemy.warning.progress = 1 - enemy.timer / CLIP.windup;
      if (enemy.timer > 0) return;
      enemy.phase = 'act';
      enemy.timer = CLIP.dashTime;
      enemy.warning = null;
      announce(ctx, enemy, 'dash', 'act', CLIP.dashTime);
      return;
    }
    if (enemy.phase === 'act') {
      advance(enemy, enemy.angle, CLIP.dashSpeed);
      if (enemy.timer > 0) return;
      enemy.phase = 'move';
      enemy.timer = CLIP.rest;
      return;
    }
    approach(ctx, enemy);
  },
};
