/** 적의 틱: 멈칫 · 멈춤 · 밀림 · 끌림 · 행동 · 서로 비켜서기. */
import { CROWD, TICK } from '../../data/rules.ts';
import { ERASER } from '../../data/weapon-rules.ts';
import { enemyDef } from '../enemies/index.ts';
import { isEntering, tickEntrance } from '../entrance.ts';
import { isHushed } from '../habits/librarian.ts';
import { tickPull } from '../pull.ts';
import type { Enemy, SimContext } from '../types.ts';
import { tickWrap } from '../wrap-state.ts';
import { crumbed } from './crumb-slow.ts';
import { holdBack, inked } from './ink-slow.ts';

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

/** 행동 파일이 한 틱 움직인다. 선이나 가루를 밟고 있으면 더 느린 쪽만큼 덜 간다. */
function act(ctx: SimContext, enemy: Enemy, sticky: boolean, crumby: boolean): void {
  const from = { x: enemy.x, y: enemy.y };
  enemyDef(enemy.type).update(ctx, enemy);
  const slow = Math.min(sticky ? ctx.state.mods.inkSlow : 0, crumby ? -ERASER.dustSlow : 0);
  if (slow >= 0) return;
  holdBack(enemy, from, slow);
  enemy.memory.slowed = ctx.state.time;
}

export function updateEnemies(ctx: SimContext): void {
  const sticky = inked(ctx);
  const crumby = crumbed(ctx);
  for (const enemy of [...ctx.state.enemies]) {
    enemy.px = enemy.x;
    enemy.py = enemy.y;
    enemy.age += TICK;
    tickEntrance(enemy);
    // 그려지는 중인 보스는 서 있기만 한다.
    if (isEntering(enemy)) continue;
    // 지워진 적의 '표시'는 죽음 정리가 경험치를 셀 때까지 남겨 둔다.
    if (enemy.hp <= 0) continue;
    enemy.marked = Math.max(0, enemy.marked - TICK);
    applyPush(enemy);
    tickPull(enemy, ctx.state.player);
    enemyDef(enemy.type).linger?.(ctx, enemy);
    if (enemy.hp <= 0) continue;
    // 멈칫했거나 감싸기에 걸렸거나 '정숙'에 멈춘 동안에는 움직이지도 공격하지도 않는다.
    const held = tickWrap(enemy);
    if (enemy.stun > 0) enemy.stun = Math.max(0, enemy.stun - TICK);
    else if (!held && !isHushed(enemy, ctx.state.time)) {
      act(ctx, enemy, sticky.has(enemy), crumby.has(enemy));
    }
    separate(ctx, enemy);
  }
}
