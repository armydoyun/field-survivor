import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buy, defaultProfile, isUnlocked, priceOf, recordRun } from '../src/app/profile.ts';
import { openStore, SAVE_KEY } from '../src/app/storage.ts';
import type { StorageLike } from '../src/app/storage.ts';
import { META } from '../src/data/meta.ts';
import type { CharacterData } from '../src/data/schema.ts';
import { createRun } from '../src/sim/index.ts';

function memory(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const read: string[] = [];
  const storage: StorageLike = {
    getItem: (key) => {
      read.push(key);
      return items.get(key) ?? null;
    },
    setItem: (key, value) => void items.set(key, value),
  };
  return { storage, items, read };
}

test('저장한 것을 다시 읽고, 이전 게임의 키는 건드리지 않는다', () => {
  const { storage, items, read } = memory({ 'field-survivor.v1': 'old' });
  const store = openStore(storage);
  const profile = store.load();
  assert.deepEqual(profile, defaultProfile());
  profile.gold = 1234;
  profile.upgrades.paper = 2;
  profile.bosses.push('crumple');
  profile.records.time = 321;
  profile.settings.sound = true;
  profile.settings.volume = 0.3;
  store.save(profile);
  assert.deepEqual(openStore(storage).load(), profile);
  assert.deepEqual([...items.keys()].sort(), ['field-survivor.v1', SAVE_KEY]);
  assert.equal(items.get('field-survivor.v1'), 'old');
  assert.ok(read.every((key) => key === SAVE_KEY));
});

test('손상된 저장은 초기값이 된다', () => {
  for (const raw of ['{', 'null', '7', '[]', '"글"', '{"gold":500}', '{"version":2,"gold":500}']) {
    const { storage } = memory({ [SAVE_KEY]: raw });
    assert.deepEqual(openStore(storage).load(), defaultProfile(), raw);
  }
});

test('이상한 칸만 초기값으로 되돌리고 나머지는 살린다', () => {
  const raw = JSON.stringify({
    version: 1,
    gold: -5,
    upgrades: { paper: 99, hand: 'x', unknown: 3, arm: 2 },
    bosses: ['crumple', 'nobody', 7],
    records: { time: 90, kills: null },
    settings: { sound: 'yes', volume: 9, shake: false },
    character: 'nobody',
  });
  const profile = openStore(memory({ [SAVE_KEY]: raw }).storage).load();
  const paper = META.find((item) => item.id === 'paper');
  assert.equal(profile.gold, 0);
  assert.deepEqual(profile.upgrades, { paper: paper?.maxLevel, arm: 2 });
  assert.deepEqual(profile.bosses, ['crumple']);
  assert.deepEqual(profile.records, { time: 90, kills: 0, loopBest: 0, wins: 0 });
  assert.deepEqual(profile.settings, { ...defaultProfile().settings, shake: false });
  assert.equal(profile.character, defaultProfile().character);
});

test('저장을 쓸 수 없어도 읽기와 쓰기가 예외를 내지 않는다', () => {
  const broken: StorageLike = {
    getItem: () => {
      throw new Error('막힘');
    },
    setItem: () => {
      throw new Error('가득 참');
    },
  };
  for (const storage of [broken, null]) {
    const store = openStore(storage);
    const profile = store.load();
    store.save(profile);
    assert.deepEqual(profile, defaultProfile());
    assert.equal(store.persistent, false);
  }
});

test('영구 강화는 가격을 내고 최대까지만 산다', () => {
  const profile = defaultProfile();
  for (const item of META) {
    assert.equal(item.prices.length, item.maxLevel, item.id);
    assert.equal(priceOf(profile, item), 100);
    profile.gold = 99;
    assert.equal(buy(profile, item.id), false);
    profile.gold = item.prices.reduce((sum, price) => sum + price, 0);
    for (let level = 0; level < item.maxLevel; level += 1) assert.ok(buy(profile, item.id));
    assert.equal(profile.gold, 0);
    assert.equal(priceOf(profile, item), null);
    profile.gold = 10000;
    assert.equal(buy(profile, item.id), false);
    assert.equal(profile.upgrades[item.id], item.maxLevel);
  }
});

test('산 강화는 판에 적용된다', () => {
  const profile = defaultProfile();
  profile.gold = 100;
  buy(profile, 'paper');
  const plain = createRun({ seed: 1, characterId: 'clerk', meta: {} });
  const run = createRun({ seed: 1, characterId: 'clerk', meta: profile.upgrades });
  assert.ok(run.player.maxHp > plain.player.maxHp);
});

test('판의 결과가 골드 · 기록 · 해금에 더해진다', () => {
  const locked = { id: 'drafter', unlockedBy: 'crumple' } as CharacterData;
  const profile = defaultProfile();
  assert.equal(isUnlocked(profile, locked), false);
  const run = { time: 300, kills: 80, loopBest: 9, won: false, gold: 68, bosses: [] };
  recordRun(profile, { ...run, bosses: ['crumple'] });
  recordRun(profile, { ...run, time: 100, kills: 90, won: true });
  assert.equal(profile.gold, 136);
  assert.deepEqual(profile.records, { time: 300, kills: 90, loopBest: 9, wins: 1 });
  assert.deepEqual(profile.bosses, ['crumple']);
  assert.equal(isUnlocked(profile, locked), true);
});
