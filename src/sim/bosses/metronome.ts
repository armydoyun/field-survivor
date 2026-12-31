/** 메트로놈: 박자 부채 · 음표 행진 · 늘임표(이때 감싸면 멈춘다). */
import { METRONOME } from '../../data/bosses.ts';
import { TICK } from '../../data/rules.ts';
import { beatAt } from '../beat.ts';
import { note } from '../enemies/note.ts';
import { angleTo, announce } from '../enemies/steer.ts';
import type { Enemy, EnemyDef, SimContext } from '../types.ts';
import { openWrap } from '../wrap-state.ts';
import { chase } from './chase.ts';
import { every } from './pace.ts';

/**
 * 플레이어를 겨누되 가운데를 한쪽으로 비킨다. 반대편으로 옮기면 피한다. 칠 때마다 쪽이 바뀐다.
 * memory.busy는 마지막 부채가 끝날 때까지 남은 시간
 */
function strike(ctx: SimContext, enemy: Enemy): void {
  const { memory } = enemy;
  const aim = angleTo(enemy, ctx.state.player);
  memory.side = -memory.side;
  // 추는 화면에서 보이는 쪽으로 기운다.
  memory.lean = -memory.side * Math.sin(aim) >= 0 ? 1 : -1;
  memory.busy = METRONOME.fanWarn + METRONOME.fanLife;
  memory.strikes -= 1;
  memory.gap = METRONOME.strikeGap;
  ctx.addHazard({
    owner: 'metronome',
    x: enemy.x,
    y: enemy.y,
    shape: {
      type: 'fan',
      angle: aim + memory.side * METRONOME.fanAside,
      half: METRONOME.fanHalf,
      radius: METRONOME.fanRadius,
    },
    damage: METRONOME.fanDamage,
    warn: METRONOME.fanWarn,
    life: METRONOME.fanLife,
    attack: 'beat',
  });
}

/** 몸의 양옆에서 음표 줄이 하나씩 플레이어 쪽으로 나간다. */
function march(ctx: SimContext, enemy: Enemy): void {
  const { state } = ctx;
  const called = state.enemies.filter(({ memory }) => memory.caller === enemy.id).length;
  if (called >= METRONOME.marchLimit) return;
  const aim = angleTo(enemy, state.player);
  for (const side of [-1, 1]) {
    const reach = side * (enemy.radius + METRONOME.rowGap);
    const at = { x: enemy.x - Math.sin(aim) * reach, y: enemy.y + Math.cos(aim) * reach };
    const row = note.gather?.(state, at, METRONOME.rowLength) ?? [];
    for (const member of row) member.memory.caller = enemy.id;
  }
  announce(ctx, enemy, 'summon', 'act');
}

function enter(enemy: Enemy, phase: Enemy['phase'], time: number): void {
  enemy.phase = phase;
  enemy.timer = time;
}

/** 걸으며 친다. 화가 나면 박자가 빨라진다. 늘임표는 치던 것이 모두 끝난 뒤에 온다. */
function play(ctx: SimContext, enemy: Enemy, haste: number): void {
  const { memory } = enemy;
  const { state } = ctx;
  chase(ctx, enemy, enemy.speed * haste);
  for (const key of ['strike', 'march', 'hold', 'gap']) memory[key] -= TICK * haste;
  memory.busy -= TICK;
  if (memory.strikes > 0) {
    if (memory.gap <= 0) strike(ctx, enemy);
  } else if (memory.hold <= 0) {
    if (memory.busy > 0) return;
    // 밀린 만큼 당겨 행진과 겹치지 않게 한다.
    memory.hold += every(state, METRONOME.holdEvery);
    enter(enemy, 'windup', METRONOME.holdWarn);
    announce(ctx, enemy, 'hold', 'warn', METRONOME.holdWarn);
    return;
  } else if (memory.strike <= 0) {
    memory.strike = every(state, METRONOME.strikeEvery);
    memory.strikes = METRONOME.strikes;
    strike(ctx, enemy);
  }
  if (memory.march > 0) return;
  memory.march += every(state, METRONOME.marchEvery);
  march(ctx, enemy);
}

/** 늘임표: 추를 끝까지 기울이고 그대로 멈춘다. 다른 공격의 시계도 함께 멈춘다. */
function rest(ctx: SimContext, enemy: Enemy): void {
  enemy.timer = Math.max(0, enemy.timer - TICK);
  if (enemy.timer > 0) return;
  if (enemy.phase === 'act') {
    enter(enemy, 'move', 0);
    return;
  }
  enter(enemy, 'act', METRONOME.holdTime);
  announce(ctx, enemy, 'hold', 'act', METRONOME.holdTime);
}

/** 추의 기울기(-1 ~ 1). 치는 쪽으로 기울고, 쉴 때는 박자마다 흔들리고, 늘임표에서는 천천히 끝까지 간다. */
function sway(time: number, enemy: Enemy): void {
  const { memory, phase, timer } = enemy;
  const idle = (beatAt(time) % 2 === 0 ? 1 : -1) * METRONOME.idleTilt;
  const striking = memory.busy > 0 ? memory.lean * METRONOME.strikeTilt : idle;
  const wound = phase === 'windup' ? 1 - timer / METRONOME.holdWarn : 1;
  const goal = phase === 'move' ? striking : memory.lean * wound;
  memory.tilt += (goal - memory.tilt) * METRONOME.tiltEase;
}

export const metronome: EnemyDef = {
  id: 'metronome',
  wrap: { id: 'halt', interrupt: (enemy) => enter(enemy, 'move', 0) },
  update(ctx, enemy) {
    const { memory } = enemy;
    if (!memory.started) {
      const { strikeFirst: strike, marchFirst: march, holdFirst: hold } = METRONOME;
      const quiet = { strikes: 0, gap: 0, busy: 0, side: 1, lean: 1, tilt: 0 };
      Object.assign(memory, { started: 1, strike, march, hold, ...quiet });
    }
    if (enemy.phase === 'move') {
      const angry = enemy.hp < enemy.maxHp * METRONOME.rageAt;
      play(ctx, enemy, angry ? METRONOME.rageHaste : 1);
    } else rest(ctx, enemy);
    openWrap(enemy, enemy.phase === 'act');
    sway(ctx.state.time, enemy);
  },
};
