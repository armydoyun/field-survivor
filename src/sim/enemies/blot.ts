/** 잉크 방울: 지워지면 갈라진다. */
import { BLOT, ELITE, enemyData } from '../../data/enemies.ts';
import type { EnemyDef } from '../types.ts';
import { advance, angleTo } from './steer.ts';

export const blot: EnemyDef = {
  id: 'blot',
  update(ctx, enemy) {
    advance(enemy, angleTo(enemy, ctx.state.player), enemy.speed);
  },
  onDeath(ctx, enemy) {
    if (enemy.memory.small) return;
    const data = enemyData('blot');
    // 정예가 갈라져도 작은 것은 보통 크기다.
    const hp = (enemy.maxHp / (enemy.rank === 'elite' ? ELITE.hp : 1)) * BLOT.childHp;
    const side = enemy.angle + Math.PI / 2;
    for (let index = 0; index < BLOT.children; index += 1) {
      const way = index % 2 === 0 ? 1 : -1;
      const child = ctx.spawn(
        'blot',
        enemy.x + Math.cos(side) * BLOT.split * way,
        enemy.y + Math.sin(side) * BLOT.split * way,
      );
      Object.assign(child, {
        hp,
        maxHp: hp,
        radius: data.radius * BLOT.childSize,
        speed: data.speed * BLOT.childSpeed,
        xp: BLOT.childXp,
      });
      child.memory.small = 1;
    }
  },
};
