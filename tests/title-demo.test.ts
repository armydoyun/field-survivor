/** 제목 화면의 그림. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INKS } from '../src/data/inks.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { COLOR } from '../src/render/palette.ts';
import { createTitleDemo } from '../src/render/title-demo.ts';
import { installCanvas } from './canvas.ts';
import { memoryStorage, openTab } from './browser.ts';

test('점이 낙서를 감싸 지우기를 되풀이한다', () => {
  const { painted } = installCanvas();
  const demo = createTitleDemo();
  demo.resize(1);
  demo.open(DEFAULT_SETTINGS);
  for (let frame = 0; frame < 60 * 12; frame += 1) demo.advance(1 / 60);
  // 지우개가 지나간 흰 종이와 내 선. 위험의 빨강은 없다.
  assert.ok(painted.colors.has(COLOR.paperBright) && painted.colors.has(COLOR.mine));
  assert.ok(!painted.colors.has(COLOR.danger));
});

test("'이펙트 줄이기'면 멈춘 한 장이다", () => {
  const { painted } = installCanvas();
  const demo = createTitleDemo();
  demo.resize(1);
  const [, ink] = INKS;
  demo.open({ ...DEFAULT_SETTINGS, ink: ink.id, reducedEffects: true });
  assert.ok(painted.colors.has(ink.color), '고른 색의 선이 보인다');
  const drawn = painted.moves.length;
  assert.ok(drawn > 0);
  for (let frame = 0; frame < 30; frame += 1) demo.advance(1 / 60);
  assert.equal(painted.moves.length, drawn);
});

test('제목 화면이 보일 때만 움직인다', () => {
  const { game } = openTab(memoryStorage().storage);
  assert.equal(game.titleShown, true);
  game.setCovered(true);
  assert.equal(game.titleShown, false);
  game.setCovered(false);
  game.openSelect();
  assert.equal(game.titleShown, false);
});
