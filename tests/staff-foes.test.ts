/** 오선지의 적: 음표의 줄, 쌍음표의 보, 쉼표가 끊는 선, 스타카토의 박자. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { ELITE, NOTE, PAIR, REST, STACCATO, enemyData } from '../src/data/enemies.ts';
import { BEAT, LOOP, SPAWN, TICK, VIEW } from '../src/data/rules.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { createContext } from '../src/sim/context.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { buildGrid } from '../src/sim/grid.ts';
import { mateOf, stemTip, step } from '../src/sim/index.ts';
import { runEvents } from '../src/sim/systems/director.ts';
import { spawnGroup, spawnWave } from '../src/sim/systems/spawn.ts';
import type { Enemy, EnemyId, GameState, Point } from '../src/sim/types.ts';
import { RIGHT, STILL, emptyRun, hold, lasso, newRun, only, travel } from './helpers.ts';

const NEW: readonly EnemyId[] = ['note', 'pair', 'rest', 'staccato'];
const BEAT_TICKS = Math.round(BEAT / TICK);
const { hypot } = Math;
const near = (a: number, b: number, slack = 0.01) => Math.abs(a - b) <= slack;
const gap = (a: Point, b: Point) => hypot(a.x - b.x, a.y - b.y);

function staffRun(): GameState {
  return emptyRun({ stage: 'staff' });
}

function pairAt(state: GameState, x: number, y: number): Enemy[] {
  return spawnGroup(state, 'pair', { x, y }, 2);
}

/** 오선지의 정해진 사건 하나만 일으킨다. */
function runEvent(state: GameState, match: (event: { type: string; enemy?: string }) => boolean) {
  const { events } = STAGES.find(({ id }) => id === 'staff')!;
  const index = events.findIndex(match);
  assert.ok(index >= 0);
  state.director.nextEvent = index;
  state.time = events[index].at;
  runEvents(createContext(state, buildGrid(state.enemies)));
  return events[index];
}

test('새 적은 오선지에만 나오고, 1지면의 클립 · 압정병 · 얼룩은 오선지에 나오지 않는다', () => {
  const foes = (stage: string) => {
    const { waves, events, opening } = STAGES.find(({ id }) => id === stage)!;
    const called = events.flatMap((event) => ('enemy' in event ? [event.enemy] : []));
    return new Set([opening.enemy, ...called, ...waves.flatMap((w) => w.enemies.map((e) => e.id))]);
  };
  for (const id of NEW) assert.ok(foes('staff').has(id) && !foes('grid').has(id), id);
  for (const id of ['clip', 'pin', 'smudge'] as const) assert.ok(!foes('staff').has(id), id);
});

test('음표는 다섯이 한 줄로, 나타날 때 플레이어가 있던 쪽으로 곧게 지나간다', () => {
  const state = staffRun();
  const row = spawnGroup(state, 'note', { x: -400, y: -300 }, enemyData('note').group!);
  assert.equal(row.length, 5);
  const heading = Math.atan2(300, 400);
  row.forEach((note, index) => {
    assert.ok(near(note.angle, heading));
    if (index > 0) assert.ok(near(gap(note, row[index - 1]), NOTE.gap));
    // 뒤의 것은 앞의 것보다 플레이어에게서 멀다.
    assert.ok(near(gap(note, state.player), 500 + index * NOTE.gap));
  });
  // 플레이어가 비켜도, 옆으로 밀려도 방향은 그대로다.
  const from = { x: row[0].x, y: row[0].y };
  state.player.y = 100;
  row[1].push.x = 60;
  hold(state, STILL, 60);
  assert.ok(row.every((note) => near(note.angle, heading)));
  assert.ok(near(gap(row[0], from), enemyData('note').speed, 0.5));
});

test('음표의 줄은 지나친 뒤 화면 밖에서 다시 들어올 때만 나를 다시 겨눈다', () => {
  const state = staffRun();
  const row = spawnGroup(state, 'note', { x: 0, y: 0 }, 5);
  const away = VIEW.width / 2 + SPAWN.leash + 10;
  row.forEach((note, index) =>
    Object.assign(note, { x: away - index * NOTE.gap, y: 80, angle: 0 }),
  );
  spawnWave(createContext(state, buildGrid(state.enemies)));
  const [head] = row;
  assert.ok(head.x < -VIEW.width / 2, '맞은편 화면 밖으로');
  const heading = Math.atan2(-head.y, -head.x);
  row.forEach((note, index) => {
    assert.ok(near(note.angle, heading));
    assert.ok(near(gap(note, head), index * NOTE.gap), '한 줄로');
    assert.ok(note.x <= head.x);
  });
});

test('8분의 음표 행진은 사방에서 여덟 줄이고 모두 화면 밖에서 나를 향한다', () => {
  const state = staffRun();
  const event = runEvent(state, ({ type }) => type === 'march');
  assert.equal(event.at, 480);
  const rows = new Map<number, Enemy[]>();
  for (const note of state.enemies) {
    rows.set(note.memory.row, [...(rows.get(note.memory.row) ?? []), note]);
  }
  assert.equal(rows.size, 8);
  const sides = new Set<number>();
  for (const [head, ...rest] of rows.values()) {
    assert.equal(rest.length, 4);
    assert.ok(Math.abs(head.x) >= VIEW.width / 2 || Math.abs(head.y) >= VIEW.height / 2);
    assert.ok(near(Math.cos(head.angle - Math.atan2(-head.y, -head.x)), 1));
    sides.add(Math.floor(((head.angle + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 2)));
  }
  assert.equal(sides.size, 4, '네 쪽 모두에서');

  const full = staffRun();
  for (let index = 0; index < SPAWN.eventCap - 7; index += 1) spawnEnemy(full, 'dust', 900, 900);
  runEvent(full, ({ type }) => type === 'march');
  assert.equal(full.enemies.length, SPAWN.eventCap);
});

test('쌍음표는 둘이 함께 나오고, 밀려도 보의 길이로 돌아온다', () => {
  const state = staffRun();
  assert.equal(spawnGroup(state, 'pair', { x: 300, y: 0 }, 1).length, 0, '자리가 하나면 안 나온다');
  const [left, right] = pairAt(state, 500, 0);
  assert.equal(mateOf(state, left), right);
  assert.equal(mateOf(state, right), left);
  const span = hypot(PAIR.span, PAIR.rise);
  assert.ok(near(gap(left, right), span));
  assert.ok(near(span, 80, 1));
  right.x += 60;
  hold(state, STILL, 90);
  assert.ok(near(gap(left, right), span, 2));
  assert.ok(left.x < 420 && right.x < 500, '함께 다가온다');
});

test('쌍음표의 보에 닿으면 몸에 닿은 만큼 아프다', () => {
  const state = staffRun();
  const [left, right] = pairAt(state, 0, 0);
  const tips = [stemTip(left, left.radius), stemTip(right, right.radius)];
  const middle = { x: (tips[0].x + tips[1].x) / 2, y: (tips[0].y + tips[1].y) / 2 };
  Object.assign(state.player, middle);
  assert.ok([left, right].every((head) => gap(head, middle) > head.radius + state.player.radius));
  const [hurt] = only(hold(state, STILL, 1), 'hurt');
  assert.equal(hurt.foe, 'pair');
  assert.equal(hurt.amount, left.damage);

  // 짝이 없으면 보도 없다.
  const alone = staffRun();
  const [first] = pairAt(alone, 0, 0);
  Object.assign(alone.player, middle);
  alone.enemies = [first];
  assert.equal(mateOf(alone, first), undefined);
  assert.equal(only(hold(alone, STILL, 1), 'hurt').length, 0);
});

test('두 머리를 한 고리에 가두면 경험치가 두 배, 하나씩이면 그대로다', () => {
  // 올가미로 지운 경험치는 그 틱에 바로 먹는다.
  const gain = (half: number, onLeft: boolean) => {
    const state = staffRun();
    Object.assign(state.player, { level: 10, xpNeed: Infinity });
    const [left, right] = pairAt(state, 0, 0);
    lasso(state, onLeft ? { x: left.x, y: left.y } : { x: 0, y: 0 }, half);
    assert.deepEqual(state.enemies, onLeft ? [right] : []);
    return state.player.xp;
  };
  const each = enemyData('pair').xp * LOOP.xpRate;
  assert.ok(near(gain(45, true), each), '하나');
  assert.ok(near(gain(90, false), each * 2 * PAIR.togetherXp), '둘');
});

test('짝을 잃은 쌍음표는 혼자 따라온다', () => {
  const state = staffRun();
  const [left, right] = pairAt(state, 300, 0);
  left.hp = 0;
  hold(state, STILL, 60);
  assert.ok(near(right.y, 0, 8) && right.x < 300 - 10);
});

test('정예 쌍음표는 하나만 정예이고 짝은 보통이다', () => {
  const state = staffRun();
  runEvent(state, (event) => event.type === 'elite' && event.enemy === 'pair');
  const ranks = state.enemies.map(({ rank }) => rank).sort();
  assert.deepEqual(ranks, ['elite', 'normal']);
  assert.ok(state.enemies.every((enemy) => mateOf(state, enemy)));
});

/** 오른쪽으로 걷다가 선이 끊긴 그 틱에 선다. */
function walkIntoCut(state: GameState) {
  for (let tick = 0; tick < 300; tick += 1) {
    const [cut] = only(hold(state, RIGHT, 1), 'cut');
    if (cut) return cut;
  }
  throw new Error('선이 끊기지 않았다');
}

test('쉼표의 둘레에 들어가면 그어 온 선만 끊긴다', () => {
  const state = staffRun();
  const foe = spawnEnemy(state, 'rest', 240, 0);
  const before = travel(state, RIGHT, 120);
  assert.equal(only(before, 'cut').length, 0);
  assert.ok(state.trail.length > 100);
  const cut = walkIntoCut(state);
  assert.ok(near(gap(cut, foe), REST.quiet, 4));
  assert.ok(cut.points.length > 1);
  const events = travel(state, RIGHT, 60);
  assert.equal(only(events, 'cut').length, 0, '둘레 안에 있는 동안 되풀이해 알리지 않는다');
  assert.equal(state.trail.cooldown, 0);
  assert.equal(only(events, 'hurt').length, 0, '몸은 아프지 않다');
  assert.equal(state.trail.length, 0);
  // 벗어나면 바로 다시 그어진다.
  Object.assign(state.player, { x: foe.x + 200, y: 0 });
  state.trail.points = [{ x: state.player.x, y: 0 }];
  travel(state, RIGHT, 60);
  assert.ok(state.trail.length > 50);
});

test('쉼표는 셋까지만 있고, 이미 셋이면 그중 하나가 정예가 된다. 정예도 끊는 둘레는 같다', () => {
  const state = staffRun();
  state.time = 700;
  state.player.invulnerable = Infinity;
  state.director.debt = 0;
  let most = 0;
  for (let tick = 0; tick < 60 / TICK; tick += 1) {
    step(state, STILL);
    most = Math.max(most, state.enemies.filter(({ type }) => type === 'rest').length);
  }
  assert.equal(most, enemyData('rest').limit);

  const full = staffRun();
  const rests = [200, 300, 400].map((x) => spawnEnemy(full, 'rest', x, 0));
  runEvent(full, (event) => event.type === 'elite' && event.enemy === 'rest');
  const alive = full.enemies.filter(({ type }) => type === 'rest');
  assert.equal(alive.length, 3);
  assert.equal(rests[2].rank, 'elite');
  assert.ok(near(rests[2].radius, enemyData('rest').radius * ELITE.size));

  const wide = staffRun();
  const elite = spawnEnemy(wide, 'rest', 200, 0);
  Object.assign(elite, { rank: 'elite', radius: elite.radius * ELITE.size });
  assert.ok(near(gap(walkIntoCut(wide), elite), REST.quiet, 4));
});

test('스타카토는 두 박을 서 있다가, 한 박 전에 보인 자리로 110px를 뛴다', () => {
  const state = staffRun();
  const foe = spawnEnemy(state, 'staccato', 400, 0);
  const start = { x: foe.x, y: foe.y };
  hold(state, STILL, BEAT_TICKS - 2);
  assert.equal(foe.landing, undefined);
  hold(state, STILL, 4);
  const landing = { ...foe.landing! };
  assert.ok(near(gap(landing, start), STACCATO.leap));
  // 표시한 뒤에는 플레이어가 움직여도 자리가 바뀌지 않는다.
  state.player.y = 300;
  hold(state, STILL, BEAT_TICKS - 4);
  assert.deepEqual({ x: foe.x, y: foe.y }, start, '두 박은 서 있다');
  assert.deepEqual(foe.landing, landing);
  hold(state, STILL, BEAT_TICKS + 4);
  assert.ok(near(gap(foe, landing), 0, 1), `${gap(foe, landing)}`);
  assert.equal(foe.landing, undefined);
});

test('새 적이 있는 판도 저장했다 이으면 똑같이 이어진다', () => {
  const state = newRun({ stage: 'staff' });
  state.player.invulnerable = Infinity;
  state.time = 700;
  hold(state, STILL, 20 / TICK);
  for (const id of NEW) {
    if (!state.enemies.some(({ type }) => type === id)) {
      spawnGroup(state, id, { x: 300, y: 200 }, enemyData(id).group ?? 1);
    }
  }
  hold(state, STILL, BEAT_TICKS * 2);
  assert.ok(state.enemies.some(({ landing }) => landing));
  const copy = JSON.parse(JSON.stringify(state)) as GameState;
  assert.ok(decodeRun(encodeRun('run', 'me', state)));
  hold(state, RIGHT, 300);
  hold(copy, RIGHT, 300);
  assert.deepEqual(copy.enemies, state.enemies);
});
