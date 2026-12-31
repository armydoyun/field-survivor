/** 적의 틱: 멈칫 · 멈춤 · 밀림 · 행동 · 서로 비켜서기. */
import { CROWD, TICK } from '../../data/rules.ts';
import { enemyDef } from '../enemies/index.ts';
import type { Enemy, SimContext } from '../types.ts';
import { tickWrap } from '../wrap-state.ts';

/** 겹친 적끼리 조금씩 비켜서게 한다. 한 점에 뭉치면 몇 마리인지 보이지 않는다. */
function separate(ctx: SimContext, enemy: Enemy): void {
  for (const other of ctx.near(enemy.x, enemy.y, enemy.radius)) {
    if (other.id <= enemy.id) continue;
    const dx = other.x - enemy.x;
    const dy = other.y - enemy.y;
    const gap = Math.sqrt(dx * dx + dy * dy);
    const overlap = enemy.radius + other.radius - gap;
    if (overlap <= 0) continue;
    // 완전히 같은 자리면 정해진 방향으로 가른다.
    const nx = gap > 0 ? dx / gap : 1;
    const ny = gap > 0 ? dy / gap : 0;
    const shift = overlap * CROWD.separation;
    if (!enemy.heavy) {
      enemy.x -= nx * shift;
      enemy.y -= ny * shift;
    }
    if (!other.heavy) {
      other.x += nx * shift;
      other.y += ny * shift;
    }
  }
}

function applyPush(enemy: Enemy): void {
  enemy.x += enemy.push.x * TICK;
  enemy.y += enemy.push.y * TICK;
  const keep = Math.exp(-CROWD.pushDecay * TICK);
  enemy.push.x *= keep;
  enemy.push.y *= keep;
}

export function updateEnemies(ctx: SimContext): void {
  for (const enemy of [...ctx.state.enemies]) {
    enemy.px = enemy.x;
    enemy.py = enemy.y;
    enemy.age += TICK;
    enemy.marked = Math.max(0, enemy.marked - TICK);
    if (enemy.hp <= 0) continue;
    applyPush(enemy);
    // 멈칫했거나 감싸기에 걸린 동안에는 움직이지도 공격하지도 않는다.
    const held = tickWrap(enemy);
    if (enemy.stun > 0) enemy.stun = Math.max(0, enemy.stun - TICK);
    else if (!held) enemyDef(enemy.type).update(ctx, enemy);
    separate(ctx, enemy);
  }
}
