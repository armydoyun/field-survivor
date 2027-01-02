/** 기록의 읽기 · 구매 · 해금 · 정산. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adjustSetting } from '../src/app/adjust-setting.ts';
import { allowedTier, isUnlocked, maxTier, unlockedInks } from '../src/app/unlocks.ts';
import { buy, priceOf } from '../src/app/shop.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { recordRun } from '../src/app/payout.ts';
import { openStore, SAVE_KEY } from '../src/app/storage.ts';
import type { StorageLike } from '../src/app/storage.ts';
import { META } from '../src/data/meta.ts';
import { INKS } from '../src/data/inks.ts';
import type { CharacterData } from '../src/data/schema.ts';
import { STAMP_GOLD, STAMPS } from '../src/data/stamps.ts';
import { TIERS, tierRules } from '../src/data/tiers.ts';
import type { RunSummary } from '../src/app/payout.ts';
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
    removeItem: (key) => void items.delete(key),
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
    removeItem: () => {
      throw new Error('막힘');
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
  const locked = { id: 'drafter', unlock: { boss: 'crumple' } } as CharacterData;
  const profile = defaultProfile();
  assert.equal(isUnlocked(profile, locked), false);
  const run: RunSummary = {
    time: 300,
    level: 9,
    character: 'clerk',
    tier: 0,
    stage: 'grid',
    kills: 80,
    loopBest: 9,
    gold: 68,
    bosses: [],
    stamps: [],
  };
  recordRun(profile, 'a', { ...run, bosses: ['crumple'] }, false);
  recordRun(profile, 'b', { ...run, time: 100, kills: 90 }, true);
  // 같은 판은 다시 더하지 않는다.
  assert.equal(recordRun(profile, 'b', run, true), null);
  assert.equal(profile.gold, 136);
  assert.deepEqual(profile.records, { time: 300, kills: 90, loopBest: 9, wins: 1 });
  assert.deepEqual(profile.bosses, ['crumple']);
  assert.equal(isUnlocked(profile, locked), true);
});

/** 1.0이 실제로 쓰던 모양 */
const FIRST_SAVE = {
  version: 1,
  gold: 780,
  upgrades: { paper: 2, allowance: 1 },
  bosses: ['crumple'],
  records: { time: 912.5, kills: 1520, loopBest: 31, wins: 2 },
  settings: { sound: true, volume: 0.3, shake: false, damageNumbers: false, reducedEffects: true },
  character: 'drafter',
};

test('1.0의 저장을 그대로 읽고, 새 칸은 이미 해 본 사람에 맞게 채운다', () => {
  const { storage } = memory({ [SAVE_KEY]: JSON.stringify(FIRST_SAVE) });
  const store = openStore(storage);
  const profile = store.load();
  const { gold, upgrades, bosses, records, character, settings } = profile;
  assert.deepEqual(
    { version: 1, gold, upgrades, bosses, records, character, settings },
    {
      ...FIRST_SAVE,
      settings: { ...FIRST_SAVE.settings, allNumbers: false, ink: INKS[0].id, notes: true },
    },
  );
  // 1.0은 누구로 이겼는지 적지 않았다. 풀린 캐릭터는 모두 다음 단계를 고를 수 있다.
  assert.deepEqual(profile.tiers, { clerk: 0, drafter: 0 });
  assert.equal(profile.tier, 0);
  assert.deepEqual(profile.stamps, []);
  assert.equal(profile.guides.length, 3);
  store.save(profile);
  assert.deepEqual(openStore(storage).load(), profile);
});

test('피해 숫자를 켜 둔 예전 저장은 큰 적만이 되고, 전부는 저장된다', () => {
  const settings = { ...FIRST_SAVE.settings, damageNumbers: true };
  const { storage } = memory({ [SAVE_KEY]: JSON.stringify({ ...FIRST_SAVE, settings }) });
  const store = openStore(storage);
  const profile = store.load();
  const numbers = () => [profile.settings.damageNumbers, profile.settings.allNumbers];
  assert.deepEqual(numbers(), [true, false]);
  adjustSetting(profile, 'damageNumbers', 1);
  assert.deepEqual(numbers(), [true, true]);
  store.save(profile);
  assert.equal(openStore(storage).load().settings.allNumbers, true);
  adjustSetting(profile, 'damageNumbers', 0);
  assert.deepEqual(numbers(), [false, false]);
  adjustSetting(profile, 'damageNumbers', -1);
  assert.deepEqual(numbers(), [false, false]);
});

test('이긴 적 없는 1.0의 저장은 덧칠을 열지 않고, 처음이면 안내를 본다', () => {
  const fresh = { ...FIRST_SAVE, records: { time: 0, kills: 0, loopBest: 0, wins: 0 } };
  const { storage } = memory({ [SAVE_KEY]: JSON.stringify(fresh) });
  const profile = openStore(storage).load();
  assert.deepEqual(profile.tiers, {});
  assert.equal(maxTier(profile, 'clerk', 'grid'), 0);
  assert.deepEqual(profile.guides, []);
});

test('이기면 그 캐릭터의 다음 덧칠 단계가 열리고, 도장은 처음 한 번만 골드를 준다', () => {
  const profile = defaultProfile();
  const run: RunSummary = {
    time: 900,
    level: 30,
    character: 'clerk',
    tier: 0,
    stage: 'grid',
    kills: 0,
    loopBest: 0,
    gold: 10,
    bosses: [],
    stamps: ['won', 'firstLoop'],
  };
  assert.deepEqual(recordRun(profile, 'a', run, true)?.stamps, ['won', 'firstLoop']);
  assert.equal(profile.gold, 10 + 2 * STAMP_GOLD);
  assert.equal(maxTier(profile, 'clerk', 'grid'), 1);
  assert.equal(maxTier(profile, 'drafter', 'grid'), 0);
  assert.equal(allowedTier(profile, 'clerk', 'grid', 9), 1);
  assert.deepEqual(recordRun(profile, 'b', { ...run, tier: TIERS.length }, true)?.stamps, []);
  assert.equal(profile.gold, 20 + 2 * STAMP_GOLD);
  assert.equal(maxTier(profile, 'clerk', 'grid'), TIERS.length);
  recordRun(profile, 'c', run, true);
  assert.equal(profile.tiers.clerk, TIERS.length);
});

test('덧칠 조건은 쌓이고, 선 색은 도장 수로 풀린다', () => {
  assert.ok(Object.values(tierRules(0)).every((value) => value === 0));
  const last = tierRules(TIERS.length);
  assert.ok(Object.values(last).every((value) => value !== 0));
  assert.ok(Math.abs(last.gold - tierRules(1).gold * TIERS.length) < 1e-9);

  const profile = defaultProfile();
  for (const ink of INKS) {
    profile.stamps = STAMPS.slice(0, ink.stamps).map((stamp) => stamp.id);
    assert.equal(unlockedInks(profile).at(-1)?.id, ink.id);
  }
  // 풀리지 않은 색이 적혀 있으면 처음 색으로 읽는다.
  const raw = JSON.stringify({ version: 1, stamps: ['won'], settings: { ink: INKS[1].id } });
  assert.equal(openStore(memory({ [SAVE_KEY]: raw }).storage).load().settings.ink, INKS[0].id);
});
