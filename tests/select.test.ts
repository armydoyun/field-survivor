/** 캐릭터 선택: 카드 고르기와 시작, Enter, 캐릭터의 소품과 초상. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleKey } from '../src/app/shortcuts.ts';
import { voiced } from '../src/app/voiced-actions.ts';
import { CHARACTERS } from '../src/data/characters.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { drawDot } from '../src/render/dot.ts';
import { inkOf } from '../src/render/ink.ts';
import { createPortraits } from '../src/render/portrait.ts';
import type { Scene } from '../src/render/scene.ts';
import { createSprites } from '../src/render/sprites.ts';
import { createRun } from '../src/sim/index.ts';
import type { CharacterId } from '../src/sim/types.ts';
import type { Ui } from '../src/ui/index.ts';
import { memoryStorage, openTab } from './browser.ts';
import { installCanvas } from './canvas.ts';

function open() {
  const { storage } = memoryStorage();
  const tab = openTab(storage);
  const chosen = () => tab.latest().characters.find((row) => row.chosen)?.data.id;
  return { ...tab, storage, chosen };
}

test('카드는 잠긴 것도 고를 수 있지만 시작은 막히고, 고르기만 해서는 저장되지 않는다', () => {
  const { game, chosen, storage } = open();
  game.openSelect();
  assert.equal(chosen(), 'clerk');
  game.pickCharacter('drafter');
  assert.equal(chosen(), 'drafter');
  assert.equal(game.screen, 'select');
  game.start('drafter');
  assert.equal(game.screen, 'select');
  assert.equal(game.run, null);
  assert.equal(openTab(storage).game.profile.character, 'clerk');
  // 다시 열면 마지막에 시작한 캐릭터가 골라져 있다.
  game.back();
  game.openSelect();
  assert.equal(chosen(), 'clerk');
});

test('고른 카드는 지면이나 덧칠을 바꿔도 그대로다', () => {
  const { game, chosen } = open();
  game.openSelect();
  game.pickCharacter('librarian');
  game.pickStage(1);
  game.setTier('clerk', 1);
  assert.equal(chosen(), 'librarian');
});

test('Enter는 캐릭터 선택에서만 초점이 있는 것으로 시작한다', () => {
  const { game } = open();
  const actions = voiced(game, { unlock() {}, consume() {}, configure() {}, ui() {} });
  let confirmed = 0;
  const ui = { confirm: () => (confirmed += 1) > 0 } as unknown as Ui;
  assert.equal(handleKey(actions, ui, 'Enter'), false);
  game.openSelect();
  assert.equal(handleKey(actions, ui, 'Enter'), true);
  assert.equal(handleKey(actions, ui, 'NumpadEnter'), true);
  assert.equal(confirmed, 2);
});

/** 그 캐릭터의 점을 한 번 그리고 칠한 색과 구운 그림의 이름을 본다. */
function dot(characterId: CharacterId, clock = 0, reducedEffects = false) {
  const { canvas, painted } = installCanvas();
  const pen = canvas.getContext('2d')!;
  const sprites = createSprites();
  const state = createRun({ seed: 1, characterId, meta: {} });
  const settings = { ...DEFAULT_SETTINGS, reducedEffects };
  const view = { alpha: 1, clock, ink: inkOf('blue'), camera: { x: 0, y: 0 } };
  const scene: Scene = { pen, sprites, state, settings, ...view };
  drawDot(scene, { x: 0, y: 0 });
  return { colors: painted.colors, sheets: [...sprites.sheets.keys()], state };
}

test('캐릭터마다 소품의 색이 다르고, 점의 크기는 같다', () => {
  const marks: Record<CharacterId, string> = {
    clerk: '#f2cf57',
    drafter: '#a9d8e6',
    librarian: 'rgba(255, 253, 248, 0.45)',
    painter: '#3f7d74',
    prankster: '#ecca98',
    proofreader: '#63a97a',
  };
  for (const { id } of CHARACTERS) {
    const { colors, state } = dot(id);
    for (const [other, color] of Object.entries(marks)) {
      assert.equal(colors.has(color), other === id, `${id}: ${color}`);
    }
    assert.equal(state.player.radius, dot('clerk').state.player.radius);
  }
});

test("소품은 라인 보일로 장이 바뀌고, '이펙트 줄이기'면 첫 장에서 멈춘다", () => {
  const look = (clock: number, reduced: boolean) =>
    dot('clerk', clock, reduced).sheets.filter((key) => key.startsWith('look:'));
  assert.notDeepEqual(look(0.3, false), look(0, false));
  assert.deepEqual(look(0.3, true), look(0, true));
});

test('초상은 라인 보일의 석 장을 옆으로 붙인 아이콘이다', () => {
  installCanvas();
  const portraits = createPortraits();
  for (const { id } of CHARACTERS) {
    const canvas = portraits.make(id, 100);
    assert.equal(canvas.width, canvas.height * 3);
    assert.equal(canvas.className, 'icon portrait');
  }
});

test('구운 초상은 옮겨 찍고, 배율이 바뀌면 다시 굽는다', () => {
  const { painted } = installCanvas();
  const portraits = createPortraits();
  /** 초상을 하나 만들며 새로 칠한 색의 수 */
  const inked = () => {
    painted.colors.clear();
    portraits.make('clerk', 100);
    return painted.colors.size;
  };
  assert.ok(inked() > 0);
  assert.equal(inked(), 0);
  painted.colors.clear();
  portraits.resize(3);
  assert.ok(painted.colors.size > 0, '배율이 바뀌면 새 크기로 다시 굽는다');
  assert.equal(inked(), 0);
});
