/** 카드와 HUD의 아이콘, 가진 것 표시. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSIVES, passiveData } from '../src/data/passives.ts';
import { WEAPONS, weaponData } from '../src/data/weapons.ts';
import { createIcons, iconDrawing } from '../src/render/icons/index.ts';
import { COLOR } from '../src/render/palette.ts';
import type { Choice } from '../src/sim/types.ts';
import { ownedPassives, ownedWeapons } from '../src/ui/loadout.ts';
import { installCanvas } from './canvas.ts';
import { newRun } from './helpers.ts';

function everyChoice(): Choice[] {
  return [
    ...WEAPONS.flatMap(({ id }): Choice[] => [
      { kind: 'weapon', id, level: 1 },
      { kind: 'evolve', id, branch: 'A' },
      { kind: 'evolve', id, branch: 'B' },
    ]),
    ...PASSIVES.map(({ id }): Choice => ({ kind: 'passive', id, level: 1 })),
    { kind: 'heal', amount: 1 },
    { kind: 'gold', amount: 1 },
  ];
}

test('모든 선택지에 저마다 다른 아이콘이 있다', () => {
  const drawings = everyChoice().map((choice) => JSON.stringify(iconDrawing(choice)));
  assert.ok(drawings.every((drawing) => drawing.length > 2));
  assert.equal(new Set(drawings).size, drawings.length);
});

test('아이콘은 위험의 빨강과 경험치의 초록을 쓰지 않는다', () => {
  const { painted } = installCanvas();
  const icons = createIcons();
  for (const choice of everyChoice()) icons.make(choice, 96);
  assert.ok(painted.colors.has(COLOR.ink));
  for (const color of [COLOR.danger, COLOR.dangerDark, COLOR.xp]) {
    assert.ok(!painted.colors.has(color), color);
  }
});

test('아이콘은 화면 배율만큼 촘촘하고, 창이 바뀌면 다시 그린다', () => {
  installCanvas();
  const icons = createIcons();
  icons.resize(1.5);
  const canvas = icons.make({ kind: 'weapon', id: 'pencil', level: 1 }, 30);
  // 라인 보일의 석 장이 옆으로 붙어 있다.
  assert.deepEqual([canvas.width, canvas.height], [135, 45]);
  icons.resize(3);
  assert.deepEqual([canvas.width, canvas.height], [270, 90]);
});

test('전투 화면에는 가진 것만, 데이터의 최대 레벨만큼 점으로 보인다', () => {
  const state = newRun();
  state.weapons = [state.weapons[0]];
  state.passives = [];
  const [first] = state.weapons;
  assert.equal(ownedWeapons(state).length, 1);
  assert.deepEqual(ownedPassives(state), []);

  first.level = weaponData(first.id).levels.length;
  first.evolution = 'B';
  state.passives = [{ id: 'carbon', level: 1 }];
  assert.deepEqual(ownedWeapons(state), [
    {
      key: `weapon:${first.id}`,
      name: weaponData(first.id).evolutions?.B.name,
      icon: { kind: 'evolve', id: first.id, branch: 'B' },
      level: first.level,
      maxLevel: first.level,
    },
  ]);
  assert.equal(ownedPassives(state)[0].maxLevel, passiveData('carbon').maxLevel);
});

test('구운 아이콘은 옮겨 찍고, 크기나 배율이 바뀌면 다시 굽는다', () => {
  const { painted } = installCanvas();
  const icons = createIcons();
  const inked = (size: number) => {
    painted.colors.clear();
    icons.make({ kind: 'passive', id: PASSIVES[0].id, level: 1 }, size);
    return painted.colors.size;
  };
  assert.ok(inked(40) > 0);
  assert.equal(inked(40), 0);
  assert.ok(inked(64) > 0);
  painted.colors.clear();
  icons.resize(2);
  assert.ok(painted.colors.size > 0);
  assert.equal(inked(40), 0);
});
