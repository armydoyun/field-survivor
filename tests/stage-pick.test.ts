/** 지면 고르기: 잠김과 열림, 지면마다 따로 세는 덧칠, 기억하는 지면, 옛 저장. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recordRun } from '../src/app/payout.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { parseProfile } from '../src/app/profile-parse.ts';
import { summarize } from '../src/app/saved-run.ts';
import { SAVE_KEY } from '../src/app/storage.ts';
import { allowedStage, maxTier } from '../src/app/unlocks.ts';
import type { StageId } from '../src/data/schema.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { memoryStorage, openTab } from './browser.ts';
import { newRun } from './helpers.ts';

const TICK = 1 / 60;

/** 1.4까지의 저장. 지면 칸이 없다. */
const OLD_SAVE = {
  version: 1,
  gold: 120,
  upgrades: { paper: 2 },
  bosses: ['crumple', 'spill', 'shredder'],
  records: { time: 910, kills: 800, loopBest: 21, wins: 2 },
  settings: { sound: false, volume: 0.6, shake: true, damageNumbers: true, reducedEffects: false },
  character: 'drafter',
  tier: 2,
  tiers: { clerk: 1, drafter: 2 },
  stamps: ['won'],
  guides: ['loop'],
  settled: ['x'],
};

function open(save: object = OLD_SAVE) {
  const { storage, items } = memoryStorage({ [SAVE_KEY]: JSON.stringify(save) });
  const tab = openTab(storage);
  const chosen = () => tab.latest().stages.find((row) => row.chosen)?.data.id;
  const clerk = () => tab.latest().characters.find((row) => row.data.id === 'clerk');
  const saved = () => parseProfile(items.get(SAVE_KEY) ?? null);
  return { ...tab, storage, chosen, clerk, saved };
}

const NEW_PLAYER = { ...OLD_SAVE, records: { time: 0, kills: 0, loopBest: 0, wins: 0 }, tiers: {} };

/** 지금 판의 최종 보스를 쓰러뜨리고 결과 화면까지 간다. */
function win({ game }: Pick<ReturnType<typeof open>, 'game'>): void {
  assert.ok(game.run);
  const { finalBoss } = STAGES.find(({ id }) => id === game.run?.config.stage)!;
  spawnEnemy(game.run, finalBoss, 400, 0).hp = 0;
  for (let frame = 0; frame < 120; frame += 1) game.frame(TICK);
  assert.equal(game.screen, 'result');
}

test('이긴 적이 없으면 오선지는 잠겨 있고, 키로도 손으로도 골라지지 않는다', () => {
  const { game, chosen, latest } = open(NEW_PLAYER);
  game.openSelect();
  assert.deepEqual(
    latest().stages.map((row) => row.unlocked),
    [true, false, false],
  );
  for (const direction of [1, 0, -1] as const) game.pickStage(direction);
  game.setStage('staff');
  assert.equal(chosen(), 'grid');
  game.start('clerk');
  assert.equal(game.run?.config.stage, 'grid');
});

test('#debug로 정한 지면은 잠겨 있어도 시작하고, 다음에 열 때는 다시 잠겨 있다', () => {
  const { storage } = memoryStorage({ [SAVE_KEY]: JSON.stringify(NEW_PLAYER) });
  const { game } = openTab(storage, undefined, undefined, 'staff');
  game.start('clerk');
  assert.equal(game.run?.config.stage, 'staff');
  const later = openTab(storage).game;
  later.start('clerk');
  assert.equal(later.run?.config.stage, 'grid');
});

test('처음 이기면 결과에서 오선지가 열렸다고 한 번만 알린다', () => {
  const tab = open(NEW_PLAYER);
  tab.game.start('clerk');
  win(tab);
  assert.deepEqual(tab.latest().settlement?.stages, ['오선지']);
  tab.game.start('clerk');
  assert.equal(tab.game.run?.config.stage, 'grid');
  win(tab);
  assert.deepEqual(tab.latest().settlement?.stages, []);
});

test('고른 지면으로 시작하고, 새로고침과 다시 시작 뒤에도 기억한다', () => {
  const { game, chosen, storage } = open();
  game.openSelect();
  assert.equal(chosen(), 'grid');
  game.pickStage(1);
  assert.equal(chosen(), 'staff');
  // 끝에서 더 누르면 그대로, Enter는 처음으로 돌아간다.
  game.pickStage(1);
  assert.equal(chosen(), 'staff');
  game.pickStage(0);
  assert.equal(chosen(), 'grid');
  game.setStage('staff');
  const again = openTab(storage);
  again.game.openSelect();
  assert.equal(again.latest().stages.find((row) => row.chosen)?.data.id, 'staff');
  again.game.start('clerk');
  assert.equal(again.game.run?.config.stage, 'staff');
  again.game.pause();
  again.game.quit();
  again.game.start();
  assert.equal(again.game.run?.config.stage, 'staff');
});

test('덧칠은 지면마다 따로 고르고 따로 열린다', () => {
  const tab = open();
  const { game, clerk, saved } = tab;
  game.openSelect();
  game.setTier('clerk', 1);
  game.setStage('staff');
  assert.deepEqual([clerk()?.tier, clerk()?.maxTier, clerk()?.cleared], [0, 0, null]);
  game.setTier('clerk', 1);
  assert.equal(clerk()?.tier, 0);
  game.start('clerk');
  win(tab);
  assert.equal(tab.latest().settlement?.openedTier, 1);
  game.openSelect();
  game.setTier('clerk', 1);
  assert.equal(clerk()?.tier, 1);
  game.setTier('clerk', 0);
  game.setStage('grid');
  assert.deepEqual([clerk()?.tier, clerk()?.maxTier, clerk()?.cleared], [1, 2, 1]);
  const profile = saved();
  assert.deepEqual(profile.tiers, OLD_SAVE.tiers);
  assert.deepEqual(profile.stages.staff, { tier: 0, tiers: { clerk: 0 } });
});

test('1.4의 저장은 모두 그대로 읽히고, 이긴 적이 있으면 오선지가 바로 열린다', () => {
  const profile = parseProfile(JSON.stringify(OLD_SAVE));
  const { gold, bosses, records, character, tier, tiers, stamps, settled } = OLD_SAVE;
  for (const [key, value] of Object.entries({ gold, bosses, records, character, tier })) {
    assert.deepEqual(profile[key as keyof typeof profile], value, key);
  }
  assert.deepEqual([profile.tiers, profile.stamps, profile.settled], [tiers, stamps, settled]);
  assert.equal(profile.stage, 'grid');
  assert.equal(allowedStage(profile, 'staff'), 'staff');
  assert.equal(maxTier(profile, 'drafter', 'staff'), 0);
});

test('이상한 지면 칸은 그 칸만 처음 값이 된다', () => {
  const read = (more: object) => parseProfile(JSON.stringify({ ...OLD_SAVE, ...more }));
  assert.equal(read({ stage: 'nowhere' }).stage, 'grid');
  assert.equal(read({ stage: 'staff' }).stage, 'staff');
  assert.equal(read({ stage: 'staff', records: {} }).stage, 'grid');
  assert.deepEqual(read({ stages: 'x' }).stages, {});
  const odd = read({
    stages: { nowhere: { tier: 1 }, staff: { tier: 99, tiers: { clerk: 'x' } } },
  });
  assert.deepEqual(Object.keys(odd.stages), ['staff']);
  assert.deepEqual(odd.stages.staff?.tiers, {});
  assert.equal(maxTier(odd, 'clerk', 'staff'), 0);
  assert.equal(odd.tiers.clerk, 1);
});

test('이긴 덧칠은 그 지면에만 적힌다', () => {
  const profile = defaultProfile();
  const won = (id: string, stage: StageId, tier: number) =>
    recordRun(profile, id, summarize(newRun({ stage, tier })), true);
  won('a', 'staff', 3);
  assert.deepEqual(profile.tiers, {});
  won('b', 'grid', 1);
  won('c', 'staff', 2);
  assert.deepEqual([profile.tiers.clerk, profile.stages.staff?.tiers.clerk], [1, 3]);
});
