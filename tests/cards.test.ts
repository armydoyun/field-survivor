import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSIVES } from '../src/data/passives.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import { cardText } from '../src/ui/cards.ts';

test('카드의 숫자는 데이터에서 나온다', () => {
  assert.equal(cardText({ kind: 'weapon', id: 'pencil', level: 2 }).change, '피해 10 → 14');
  assert.equal(cardText({ kind: 'weapon', id: 'ruler', level: 4 }).change, '주기 1.4초 → 1.15초');
  assert.equal(cardText({ kind: 'passive', id: 'coffee', level: 1 }).change, '무기 주기 -7%');
  assert.equal(
    cardText({ kind: 'passive', id: 'inkwell', level: 3 }).change,
    '올가미 선 +40% → +60% · 올가미 피해 +30% → +45%',
  );
});

test('모든 무기와 도구의 모든 레벨에 바뀌는 수치가 적힌다', () => {
  for (const { id, levels } of WEAPONS) {
    levels.forEach((_, index) => {
      assert.notEqual(cardText({ kind: 'weapon', id, level: index + 1 }).change, '', id);
    });
  }
  for (const { id, maxLevel } of PASSIVES) {
    for (let level = 1; level <= maxLevel; level += 1) {
      assert.notEqual(cardText({ kind: 'passive', id, level }).change, '', id);
    }
  }
});
