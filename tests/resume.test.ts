/** 하던 판의 저장 · 이어하기 · 두 탭. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeRun, encodeRun } from '../src/app/saved-run.ts';
import { RUN_KEY } from '../src/app/storage.ts';
import { BOSSES } from '../src/data/bosses.ts';
import { TICK } from '../src/data/rules.ts';
import { stageData } from '../src/data/stages/index.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { choose, step } from '../src/sim/index.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import type { Branch, GameState, Input, StageId, WeaponId } from '../src/sim/types.ts';
import { memoryStorage, openTab } from './browser.ts';
import { newRun } from './helpers.ts';

/** 틱 번호로 정해지는 입력. 네모를 그려 올가미도 닫힌다. */
function inputAt(tick: number): Input {
  const sides: Input[] = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
  ];
  return sides[Math.floor(tick / 40) % 4];
}

function play(state: GameState, from: number, ticks: number): void {
  for (let tick = from; tick < from + ticks; tick += 1) {
    // 보는 동안 판이 끝나지 않게 한다. 끝난 판은 저장되지 않는다.
    state.player.hp = state.player.maxHp;
    const { finalBoss } = stageData(state.config.stage);
    for (const enemy of state.enemies) if (enemy.type === finalBoss) enemy.hp = enemy.maxHp;
    step(state, inputAt(tick));
    while (state.status === 'choosing') choose(state, tick % 2);
  }
}

function reload(state: GameState): GameState {
  const saved = decodeRun(encodeRun('id', 'tab', state));
  assert.ok(saved?.state, '이어할 수 있어야 한다');
  return saved.state;
}

/** JSON이 말없이 바꾸는 값: 무한대 · NaN · undefined · -0 · 객체가 아닌 것 */
function broken(value: unknown, path = 'state'): string[] {
  if (typeof value === 'number') {
    return Number.isFinite(value) && !Object.is(value, -0) ? [] : [`${path}=${value}`];
  }
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return [];
  if (typeof value !== 'object') return [`${path}: ${typeof value}`];
  const plain = Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype;
  if (!plain) return [`${path}: 일반 객체가 아니다`];
  return Object.entries(value).flatMap(([key, item]) => broken(item, `${path}.${key}`));
}

const LOADOUTS: [WeaponId[], Branch, number, StageId?][] = [
  [WEAPONS.slice(0, 4).map(({ id }) => id), 'A', 295],
  [WEAPONS.slice(4).map(({ id }) => id), 'A', 595],
  [WEAPONS.slice(0, 4).map(({ id }) => id), 'B', 895],
  [WEAPONS.slice(4).map(({ id }) => id), 'B', 835],
  [WEAPONS.slice(4).map(({ id }) => id), 'A', 479, 'staff'],
  [WEAPONS.slice(0, 4).map(({ id }) => id), 'B', 895, 'staff'],
  [WEAPONS.slice(4).map(({ id }) => id), 'A', 895, 'manuscript'],
];

test('저장했다가 불러와 같은 입력을 주면 저장하지 않은 판과 상태가 똑같다', () => {
  const met = new Set<string>();
  for (const [ids, evolution, time, stage = 'grid'] of LOADOUTS) {
    const kept = newRun({ stage });
    kept.time = time;
    kept.director.nextEvent = stageData(stage).events.findIndex((event) => event.at >= time);
    kept.weapons = ids.map((id) => ({ ...newWeapon(id), level: 5, evolution }));
    let restored = reload(kept);
    // 한 번이 아니라 여러 번 끊겨도 같아야 한다. 간격을 어긋나게 해 공격의 중간에서도 끊는다.
    let tick = 0;
    for (let round = 0; round < 24; round += 1) {
      const ticks = 37 + round * 3;
      play(kept, tick, ticks);
      play(restored, tick, ticks);
      tick += ticks;
      assert.deepEqual(broken({ ...kept, events: [] }), []);
      assert.deepEqual(restored, kept);
      restored = reload(restored);
      for (const enemy of kept.enemies) met.add(enemy.type);
    }
    assert.ok(kept.stats.loops > 0);
  }
  for (const { id } of BOSSES) assert.ok(met.has(id), `${id}을(를) 만나지 않았다`);
});

/** 조금 움직인 판이 저장되어 있는 저장 장치 */
function interrupted(gold = 40) {
  const { storage, items } = memoryStorage();
  const tab = openTab(storage);
  tab.game.start();
  tab.game.frame(TICK);
  assert.ok(tab.game.run);
  tab.game.run.stats.bonusGold = gold;
  tab.game.pause();
  return { storage, items, tab, gold };
}

test('일시정지하고 창을 닫으면 제목의 이어하기로 멈춘 그 자리에서 열린다', () => {
  const { storage, tab } = interrupted();
  const { game, latest } = openTab(storage);
  assert.equal(game.screen, 'title');
  assert.equal(latest().saved?.level, 1);
  game.continueRun();
  assert.equal(game.screen, 'pause');
  assert.deepEqual(game.run, { ...tab.game.run, events: [] });
  game.frame(TICK);
  assert.equal(game.run?.time, TICK);
  game.resume();
  game.frame(TICK);
  assert.ok(game.run && game.run.time > TICK);
});

test('레벨업 카드에서 끊겨도 같은 카드로 돌아온다', () => {
  const { storage } = memoryStorage();
  const { game } = openTab(storage);
  game.start();
  game.frame(TICK);
  assert.ok(game.run);
  game.run.player.xp = game.run.player.xpNeed;
  game.frame(TICK);
  game.frame(TICK);
  assert.equal(game.screen, 'choice');
  const next = openTab(storage).game;
  next.continueRun();
  assert.equal(next.screen, 'pause');
  assert.deepEqual(next.run?.choices, game.run.choices);
  next.resume();
  assert.equal(next.screen, 'choice');
  next.choose(0);
  assert.equal(next.screen, 'play');
});

test('멈추지 않아도 가끔 저장되고, 움직이기 전의 판은 저장하지 않는다', () => {
  const { storage, items } = memoryStorage();
  const { game, input } = openTab(storage, { x: 0, y: 0 });
  game.start();
  game.pause();
  game.resume();
  assert.equal(items.has(RUN_KEY), false);
  input.x = 1;
  for (let tick = 0; tick < 60 * 11 && !items.has(RUN_KEY); tick += 1) {
    if (game.run) game.run.player.hp = game.run.player.maxHp;
    game.frame(TICK);
    game.choose(0);
  }
  assert.ok(items.has(RUN_KEY));
});

test('끝난 판은 지워지고 골드는 한 번만 받는다', () => {
  for (const end of ['quit', 'dead'] as const) {
    const { storage, items, gold } = interrupted();
    const text = items.get(RUN_KEY) ?? '';
    const { game } = openTab(storage);
    game.continueRun();
    if (end === 'quit') game.quit();
    else {
      game.resume();
      if (game.run) game.run.player.hp = 0;
      game.frame(TICK);
    }
    assert.equal(items.has(RUN_KEY), false, end);
    assert.equal(openTab(storage).game.profile.gold, gold);
    // 끝난 판의 저장이 어떻게든 되살아나도 다시 받지 못한다.
    items.set(RUN_KEY, text);
    const again = openTab(storage);
    assert.equal(again.latest().saved, null);
    assert.equal(again.game.profile.gold, gold);
  }
});

test('새로 시작은 한 번 확인하고, 접은 판의 골드를 준다', () => {
  const { storage, items, gold } = interrupted();
  const { game, latest } = openTab(storage);
  game.openSelect();
  assert.equal(game.screen, 'discard');
  assert.equal(latest().saved?.gold, gold);
  game.back();
  assert.equal(game.screen, 'title');
  assert.ok(items.has(RUN_KEY));
  game.openSelect();
  game.discardRun();
  assert.equal(game.screen, 'select');
  assert.equal(items.has(RUN_KEY), false);
  assert.equal(game.profile.gold, gold);
});

test('규칙 판 번호가 다르거나 모양이 깨진 판은 이어하지 않고 골드만 주고 알린다', () => {
  for (const spoil of [
    (saved: Record<string, unknown>) => (saved.rules = -1),
    (saved: Record<string, unknown>) => delete (saved.state as Record<string, unknown>).trail,
    (saved: Record<string, unknown>) =>
      ((saved.state as { player: Record<string, unknown> }).player.xpNeed = null),
  ]) {
    const { storage, items, gold } = interrupted();
    const saved = JSON.parse(items.get(RUN_KEY) ?? '');
    spoil(saved);
    items.set(RUN_KEY, JSON.stringify(saved));
    const { game, latest } = openTab(storage);
    assert.equal(latest().saved, null);
    assert.ok(latest().notice?.includes(String(gold)));
    assert.equal(game.profile.gold, gold);
    assert.equal(items.has(RUN_KEY), false);
    game.openTitle();
    assert.equal(latest().notice, null);
  }
});

test('읽을 수 없는 저장은 조용히 버린다', () => {
  for (const raw of ['{', 'null', '7', '[]', '{}', '{"id":"a","owner":"b","summary":{}}']) {
    const { storage } = memoryStorage({ [RUN_KEY]: raw });
    const { game, latest } = openTab(storage);
    assert.equal(latest().saved, null, raw);
    assert.equal(game.profile.gold, 0);
  }
});

test('두 탭에서 같은 판을 이어해도 나중에 이어받은 탭만 골드를 받는다', () => {
  // 원래 탭이 먼저 끝내려 할 때와, 이어받은 탭이 먼저 끝냈을 때
  for (const firstEnds of ['old', 'new'] as const) {
    const { storage, tab, gold } = interrupted();
    const other = openTab(storage);
    other.game.continueRun();
    if (firstEnds === 'new') other.game.quit();
    tab.game.quit();
    assert.equal(tab.game.screen, 'title');
    assert.ok(tab.latest().notice);
    if (firstEnds === 'old') other.game.quit();
    assert.equal(other.game.screen, 'result');
    assert.equal(openTab(storage).game.profile.gold, gold);
  }
});

test('다른 탭이 이어받은 판은 계속할 때 놓는다', () => {
  const { storage, tab } = interrupted();
  openTab(storage).game.continueRun();
  tab.game.resume();
  assert.equal(tab.game.screen, 'title');
  assert.equal(tab.game.run, null);
});

test('한 탭의 저장이 다른 탭이 번 골드를 덮지 않고, 설정은 탭마다 지킨다', () => {
  const { storage, tab, gold } = interrupted();
  const other = openTab(storage);
  tab.game.toggleSound();
  tab.game.quit();
  other.game.openSettings();
  other.game.adjust('shake', 0);
  assert.equal(other.game.profile.gold, gold);
  assert.equal(other.game.settings.sound, false);
  assert.equal(openTab(storage).game.profile.gold, gold);
});

test('저장할 수 없는 환경에서도 판을 끝내면 골드를 받는다', () => {
  const { game, latest } = openTab(null);
  game.start();
  game.frame(TICK);
  assert.ok(game.run);
  game.run.stats.bonusGold = 40;
  game.pause();
  game.quit();
  assert.equal(game.screen, 'result');
  assert.equal(latest().settlement?.earned, 40);
  assert.equal(game.profile.gold, 40);
});
