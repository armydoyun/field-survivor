/** 가진 것 자세히 보기: 설명 글의 숫자, 아이콘을 누른 것의 동작과 소리. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { voiced } from '../src/app/voiced-actions.ts';
import { PASSIVES } from '../src/data/passives.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { loopDamage, weaponStats } from '../src/sim/index.ts';
import type { GameState } from '../src/sim/types.ts';
import { formatValue } from '../src/ui/cards.ts';
import { ownedInfo } from '../src/ui/owned-info.ts';
import type { Info } from '../src/ui/owned-info.ts';
import { memoryStorage, openTab } from './browser.ts';
import { newRun } from './helpers.ts';

const words = ({ name, title, text, now, next, more, foot }: Info) =>
  [name, title, text, now, next, ...more, foot].join('\n');

function infoOf(state: GameState, key: string): Info {
  const info = ownedInfo(state).find((item) => item.key === key);
  assert.ok(info, key);
  return info;
}

test('가진 것 전부에 설명이 있고 빈 값이 새지 않는다', () => {
  for (const { id, levels, evolutions } of WEAPONS) {
    const state = newRun();
    for (let level = 1; level <= levels.length; level += 1) {
      state.weapons = [{ id, level, evolution: null, cooldown: 0, memory: {} }];
      const info = infoOf(state, `weapon:${id}`);
      assert.ok(info.now.startsWith('피해 '), info.now);
      assert.equal(info.next !== '', level < levels.length, `${id} ${level}`);
      assert.doesNotMatch(words(info), /undefined|NaN|: $/m);
    }
    assert.equal(infoOf(state, `weapon:${id}`).more.length, 3);
    for (const branch of ['A', 'B'] as const) {
      state.weapons[0].evolution = branch;
      const info = infoOf(state, `weapon:${id}`);
      assert.equal(info.name, `${evolutions?.[branch].name} Lv${levels.length}`);
      assert.equal(info.text, evolutions?.[branch].text);
      assert.deepEqual([info.next, info.more], ['', []]);
      assert.doesNotMatch(words(info), /undefined|NaN/);
    }
  }
  for (const { id, maxLevel } of PASSIVES) {
    for (let level = 1; level <= maxLevel; level += 1) {
      const state = newRun();
      state.passives = [{ id, level }];
      const info = infoOf(state, `passive:${id}`);
      assert.ok(info.now.length > 0);
      assert.equal(info.next !== '', level < maxLevel, `${id} ${level}`);
      assert.doesNotMatch(words(info), /undefined|NaN/);
    }
  }
});

test('지금 수치는 도구를 더한 값이고, 준 피해를 적는다', () => {
  const state = newRun();
  state.weapons = [{ id: 'pencil', level: 3, evolution: null, cooldown: 0, memory: {} }];
  state.mods.damage = 0.4;
  state.stats.damage = { pencil: 4210.4, loop: 1000, echo: 200 };
  const damage = formatValue(weaponStats(state.weapons[0], state.mods).damage, 'number');
  const pencil = infoOf(state, 'weapon:pencil');
  assert.ok(pencil.now.startsWith(`피해 ${damage} · `), pencil.now);
  assert.match(pencil.foot, /4,210$/);
  const loop = infoOf(state, 'loop');
  assert.ok(loop.now.startsWith(`피해 ${formatValue(loopDamage(state), 'number')}`));
  assert.match(loop.foot, /1,200$/);
  assert.deepEqual(
    ownedInfo(state).map(({ key }) => key),
    ['weapon:pencil', 'loop', 'me'],
  );
});

test('아이콘을 누르면 판은 멈추고, 카드 화면에서는 아무것도 바뀌지 않는다', () => {
  const heard: string[] = [];
  const { game } = openTab(memoryStorage().storage);
  const actions = voiced(game, {
    unlock() {},
    consume() {},
    configure() {},
    ui: (name) => void heard.push(name),
  });
  const screen = () => game.screen;
  game.start();
  actions.inspect();
  assert.equal(game.screen, 'pause');
  assert.deepEqual(heard, ['press']);
  actions.inspect();
  assert.deepEqual([game.screen, heard], ['pause', ['press', 'press']]);

  actions.resume();
  assert.ok(game.run);
  Object.assign(game.run, { status: 'choosing', choices: [{ kind: 'heal', amount: 1 }] });
  for (let count = 0; count < 120 && screen() === 'play'; count += 1) game.frame(1 / 60);
  assert.equal(screen(), 'choice');
  heard.length = 0;
  actions.inspect();
  assert.deepEqual([game.screen, heard], ['choice', []]);
});
