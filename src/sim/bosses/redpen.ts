/** 빨간 펜: 밑줄 · 동그라미 치기(그리는 동안 감싸면 뚜껑이 닫힌다) · 글씨 부르기. */
import { REDPEN } from '../../data/bosses.ts';
import { TICK } from '../../data/rules.ts';
import { angleTo, announce } from '../enemies/steer.ts';
import type { Enemy, EnemyDef, GameState, SimContext } from '../types.ts';
import { openWrap } from '../wrap-state.ts';
import { chase } from './chase.ts';
import { every } from './pace.ts';

const angry = (enemy: Enemy): boolean => enemy.hp < enemy.maxHp * REDPEN.rageAt;

/** 화가 나면 간격이 준다. 예고와 그리는 시간은 그대로다. */
function interval(state: GameState, enemy: Enemy, seconds: number): number {
  return every(state, seconds) * (angry(enemy) ? REDPEN.rageInterval : 1);
}

function enter(enemy: Enemy, phase: Enemy['phase'], time: number): void {
  enemy.phase = phase;
  enemy.timer = time;
}

/** 원고지 줄을 따라 빨간 띠 둘. 하나는 내가 선 줄이다. */
function underline(ctx: SimContext, enemy: Enemy): void {
  const { x, y } = ctx.state.player;
  const { rowPitch, rowMiddle, underlineLength: length, underlineWarn } = REDPEN;
  const mine = Math.round((y - rowMiddle) / rowPitch) * rowPitch + rowMiddle;
  const side = ctx.random() * 2 < 1 ? -1 : 1;
  for (const row of [mine, mine + side * REDPEN.underlineApart]) {
    ctx.addHazard({
      owner: 'redpen',
      attack: 'underline',
      x: x - length / 2,
      y: row,
      shape: { type: 'band', angle: 0, length, width: REDPEN.underlineWidth },
      damage: REDPEN.underlineDamage,
      warn: underlineWarn,
      life: REDPEN.underlineLife,
    });
  }
  enemy.memory.busy = underlineWarn + REDPEN.underlineLife;
}

/** 내 자리에 고정된 원. 겨눈 뒤 그려 나가고, 다 닫히는 순간 아프다. */
function circle(ctx: SimContext, enemy: Enemy): void {
  const { x, y } = ctx.state.player;
  const radius = angry(enemy) ? REDPEN.circleOuter : REDPEN.circleRadius;
  ctx.addHazard({
    owner: 'redpen',
    attack: 'circle',
    x,
    y,
    shape: { type: 'circle', radius },
    damage: REDPEN.circleDamage,
    warn: REDPEN.aim + REDPEN.draw,
    life: REDPEN.circleLife,
  });
  enemy.angle = angleTo(enemy, ctx.state.player);
  enter(enemy, 'windup', REDPEN.aim);
}

/** 괄호와 흘림 글씨를 몸 양옆에 부른다. 부른 것이 많이 남아 있으면 쉰다. */
function call(ctx: SimContext, enemy: Enemy): void {
  const called = ctx.state.enemies.filter(({ memory }) => memory.caller === enemy.id).length;
  if (called >= REDPEN.summonLimit) return;
  const aim = angleTo(enemy, ctx.state.player);
  const reach = enemy.radius + REDPEN.summonGap;
  for (const [type, turn] of REDPEN.summons) {
    for (let index = 0; index < REDPEN.summonEach; index += 1) {
      const angle = aim + (index % 2 ? turn : -turn);
      const at = { x: enemy.x + Math.cos(angle) * reach, y: enemy.y + Math.sin(angle) * reach };
      ctx.spawn(type, at.x, at.y).memory.caller = enemy.id;
    }
  }
  announce(ctx, enemy, 'summon', 'act');
}

/** 걷는 동안의 시계. 동그라미는 치던 밑줄이 끝난 뒤에 친다. */
function walk(ctx: SimContext, enemy: Enemy): void {
  const { memory } = enemy;
  const { state } = ctx;
  chase(ctx, enemy);
  for (const key of ['underline', 'circle', 'summon', 'busy']) memory[key] -= TICK;
  if (memory.circle <= 0) {
    if (memory.busy > 0) return;
    memory.circle = interval(state, enemy, REDPEN.circleEvery);
    circle(ctx, enemy);
    return;
  }
  if (memory.underline <= 0) {
    memory.underline = interval(state, enemy, REDPEN.underlineEvery);
    underline(ctx, enemy);
  }
  if (memory.summon <= 0) {
    memory.summon = interval(state, enemy, REDPEN.summonEvery);
    call(ctx, enemy);
  }
}

/** 겨누고 그리는 동안에는 서 있다. */
function draw(enemy: Enemy): void {
  enemy.timer = Math.max(0, enemy.timer - TICK);
  if (enemy.timer > 0) return;
  if (enemy.phase === 'windup') enter(enemy, 'act', REDPEN.draw);
  else enter(enemy, 'move', 0);
}

export const redpen: EnemyDef = {
  id: 'redpen',
  wrap: {
    id: 'cap',
    /** 뚜껑이 닫히면 그리던 원이 지워진다. */
    interrupt(enemy, state) {
      state.hazards = state.hazards.filter(
        ({ owner, attack }) => owner !== 'redpen' || attack !== 'circle',
      );
      enter(enemy, 'move', 0);
    },
  },
  update(ctx, enemy) {
    const { memory } = enemy;
    if (!memory.started) {
      const { underlineFirst, circleFirst, summonFirst } = REDPEN;
      const first = { underline: underlineFirst, circle: circleFirst, summon: summonFirst };
      Object.assign(memory, { started: 1, busy: 0, ...first });
    }
    if (enemy.phase === 'move') walk(ctx, enemy);
    else draw(enemy);
    openWrap(enemy, enemy.phase === 'act');
  },
};
