/** 레벨업 카드의 글. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSIVES, passiveData } from '../src/data/passives.ts';
import { THROUGH, WEAPONS } from '../src/data/weapons.ts';
import { levelStats } from '../src/sim/index.ts';
import { cardText, formatValue } from '../src/ui/cards.ts';

/** 수치를 조정해도 깨지지 않게 기대값도 데이터에서 만든다. */
test('무기 카드는 피해가 오르는 레벨에서 지금 → 다음을 적는다', () => {
  for (const data of WEAPONS) {
    for (let level = 2; level <= data.levels.length; level += 1) {
      const [now, next] = [levelStats(data, level - 1), levelStats(data, level)];
      if (now.damage === next.damage) continue;
      const { change } = cardText({ kind: 'weapon', id: data.id, level });
      assert.ok(change.includes(`피해 ${now.damage} → ${next.damage}`), `${data.id}: ${change}`);
    }
  }
});

test('도구 카드는 레벨만큼 곱한 비율을 적는다', () => {
  const step = passiveData('lead').perLevel.damage ?? 0;
  const [two, three] = [2, 3].map((level) => formatValue(step * level, 'percent'));
  assert.equal(
    cardText({ kind: 'passive', id: 'lead', level: 3 }).change,
    `무기 피해 ${two} → ${three}`,
  );
});

test('더해지는 도구 수치에는 처음부터 +가 붙는다', () => {
  const { change } = cardText({ kind: 'passive', id: 'bandage', level: 1 });
  const { maxHp, regen } = passiveData('bandage').perLevel;
  assert.equal(change, `최대 체력 +${maxHp} · 초당 회복 +${regen}`);
});

test('값은 단위에 맞게 적는다', () => {
  assert.equal(formatValue(-0.07, 'percent'), '-7%');
  assert.equal(formatValue(0.3, 'percent'), '+30%');
  assert.equal(formatValue(1.15, 'seconds'), '1.15초');
  assert.equal(formatValue(150, 'degrees'), '150°');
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

test('완성형 카드는 수치를 셋까지만 적고, 끝까지 뚫는 것은 말로 적는다', () => {
  for (const { id } of WEAPONS) {
    for (const branch of ['A', 'B'] as const) {
      const { change, text } = cardText({ kind: 'evolve', id, branch });
      const parts = change.split(' · ');
      assert.ok(change !== '' && parts.length <= 3 && text !== '', `${id} ${branch}: ${change}`);
      assert.ok(!change.includes(String(THROUGH)), change);
    }
  }
  assert.ok(cardText({ kind: 'evolve', id: 'pencil', branch: 'B' }).change.includes('끝까지'));
});
