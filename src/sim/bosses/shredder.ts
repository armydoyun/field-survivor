/** 파쇄기: 빨아들이고 칼날 띠를 깐다. */
import { SHREDDER } from '../../data/bosses.ts';
import { TICK } from '../../data/rules.ts';
import type { Enemy, EnemyDef, SimContext } from '../types.ts';
import { openWrap } from '../wrap-state.ts';
import { announce } from '../enemies/steer.ts';
import { chase } from './chase.ts';
import { every } from './pace.ts';

/** 화면을 가로지르는 띠. 첫 띠는 지금 자리를 지나고, 나머지는 비켜서 놓인다. */
function blades(ctx: SimContext, count: number): void {
  const { player } = ctx.state;
  for (let index = 0; index < count; index += 1) {
    const turn = Math.floor(ctx.random() * SHREDDER.bladeAngles);
    const angle = (turn * Math.PI) / SHREDDER.bladeAngles;
    const side = index % 2 === 0 ? 1 : -1;
    const offset = Math.ceil(index / 2) * SHREDDER.bladeOffset * side;
    const half = SHREDDER.bladeLength / 2;
    ctx.addHazard({
      owner: 'shredder',
      x: player.x - Math.sin(angle) * offset - Math.cos(angle) * half,
      y: player.y + Math.cos(angle) * offset - Math.sin(angle) * half,
      shape: { type: 'band', angle, length: SHREDDER.bladeLength, width: SHREDDER.bladeWidth },
      damage: SHREDDER.bladeDamage,
      warn: SHREDDER.bladeWarn,
      life: SHREDDER.bladeLife,
      attack: 'blade',
    });
  }
}

/** 빨아들이기를 끝내고 숨을 고른다. pose를 지워야 끌어당기기도 멈춘다. */
function stopSuck(enemy: Enemy): void {
  enemy.phase = 'rest';
  enemy.timer = SHREDDER.rest;
  delete enemy.pose;
}

/** 걷기 → 멈춰 서기 → 빨아들이기 → 숨 고르기 */
function cycle(ctx: SimContext, enemy: Enemy, haste: number): void {
  enemy.timer = Math.max(0, enemy.timer - TICK * haste);
  if (enemy.phase === 'move') {
    chase(ctx, enemy, enemy.speed * haste);
    if (enemy.timer > 0) return;
    enemy.phase = 'windup';
    enemy.timer = SHREDDER.windup;
    announce(ctx, enemy, 'suck', 'warn', SHREDDER.windup / haste);
  } else if (enemy.timer > 0) {
    return;
  } else if (enemy.phase === 'windup') {
    enemy.phase = 'act';
    enemy.timer = SHREDDER.suckTime;
    enemy.pose = 'suck';
    enemy.memory.pull = SHREDDER.pull;
    announce(ctx, enemy, 'suck', 'act', SHREDDER.suckTime / haste);
  } else if (enemy.phase === 'act') {
    stopSuck(enemy);
  } else {
    enemy.phase = 'move';
    enemy.timer = every(ctx.state, SHREDDER.walk);
  }
}

/** 빨아들이기와 칼날 띠. 체력이 절반 아래면 모든 것이 빨라진다. 빨아들일 때 감싸면 종이가 걸린다. */
export const shredder: EnemyDef = {
  id: 'shredder',
  wrap: { id: 'jam', interrupt: stopSuck },
  update(ctx, enemy) {
    const { memory } = enemy;
    if (!memory.started) {
      memory.started = 1;
      enemy.timer = every(ctx.state, SHREDDER.walk);
    }
    const angry = enemy.hp < enemy.maxHp * SHREDDER.rageAt;
    const haste = angry ? SHREDDER.rageHaste : 1;
    cycle(ctx, enemy, haste);
    openWrap(enemy, enemy.pose === 'suck');
    memory.blade = (memory.blade ?? SHREDDER.bladeFirst) - TICK * haste;
    if (memory.blade > 0) return;
    memory.blade = every(ctx.state, SHREDDER.bladeEvery);
    blades(ctx, angry ? SHREDDER.rageBlades : SHREDDER.blades);
  },
};
