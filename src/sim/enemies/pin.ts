/** 압정병: 거리를 두고 탄을 쏜다. */
import { PIN, enemyData } from '../../data/enemies.ts';
import { TICK } from '../../data/rules.ts';
import { distance } from '../geometry.ts';
import type { Enemy, EnemyDef, SimContext } from '../types.ts';
import { advance, angleTo, announce } from './steer.ts';

function fire(ctx: SimContext, enemy: Enemy): void {
  const angle = angleTo(enemy, ctx.state.player);
  ctx.addHazard({
    owner: 'pin',
    x: enemy.x,
    y: enemy.y,
    vx: Math.cos(angle) * PIN.bulletSpeed,
    vy: Math.sin(angle) * PIN.bulletSpeed,
    shape: { type: 'circle', radius: PIN.bulletRadius },
    // 태어난 시각의 피해 배율을 탄에도 적용한다.
    damage: (PIN.bulletDamage * enemy.damage) / enemyData('pin').damage,
    life: PIN.bulletLife,
    isBullet: true,
    attack: 'shot',
  });
  announce(ctx, enemy, 'shot', 'act');
}

/** 거리를 두고 빨간 점을 쏜다. 다가오면 물러난다. */
export const pin: EnemyDef = {
  id: 'pin',
  update(ctx, enemy) {
    enemy.timer = Math.max(0, enemy.timer - TICK);
    const gap = distance(enemy, ctx.state.player);
    const toward = angleTo(enemy, ctx.state.player);
    if (gap > PIN.keep) advance(enemy, toward, enemy.speed);
    else if (gap < PIN.flee) advance(enemy, toward + Math.PI, enemy.speed);
    enemy.angle = toward;
    if (enemy.timer > 0 || gap > PIN.range) return;
    // 처음 사거리에 들면 잠깐 뜸을 들인다.
    if (enemy.memory.aimed) fire(ctx, enemy);
    enemy.memory.aimed = 1;
    enemy.timer = PIN.interval;
  },
};
