/** 화면 전환 · 구매 · 설정이 이어지는 흐름. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import type { AudioPort, RenderPort } from '../src/app/ports.ts';
import { Archive } from '../src/app/archive.ts';
import { learned, markGuides } from '../src/app/guides.ts';
import { maxTier } from '../src/app/unlocks.ts';
import { INKS } from '../src/data/inks.ts';
import { STAMPS, STAMP_GOLD } from '../src/data/stamps.ts';
import { foe, pickup } from '../tools/look/state.ts';
import { openStore } from '../src/app/storage.ts';
import { TICK } from '../src/data/rules.ts';
import { earnedGold } from '../src/sim/index.ts';
import type { ScreenData } from '../src/ui/view.ts';

function harness(extra: { heard?: string[]; notified?: string[] } = {}) {
  const saved = new Map<string, string>();
  const store = openStore({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => void saved.set(key, value),
    removeItem: (key) => void saved.delete(key),
  });
  const renderer: RenderPort = {
    resize() {},
    reset() {},
    consume() {},
    advance() {},
    isBusy: () => false,
    draw() {},
  };
  const audio: AudioPort = {
    unlock() {},
    ui() {},
    consume: (events) => void extra.heard?.push(...events.map((event) => event.type)),
    configure() {},
  };
  const shown: ScreenData[] = [];
  const game = new Game({
    renderer,
    audio,
    store,
    show: (_, data) => void shown.push(data),
    readInput: () => ({ x: 1, y: 0 }),
    notify: (events) => void extra.notified?.push(...events.map((event) => event.type)),
  });
  return { game, store, latest: () => shown[shown.length - 1] };
}

test('죽으면 그 자리에서 한 번만 정산하고 저장한다', () => {
  const { game, store, latest } = harness();
  game.start();
  assert.ok(game.run);
  game.run.stats.bonusGold = 50;
  game.run.stats.bosses.push('crumple');
  game.run.player.hp = 0;
  game.frame(TICK);
  assert.equal(game.run.status, 'dead');
  const earned = earnedGold(game.run);
  assert.equal(store.load().gold, earned);
  assert.deepEqual(store.load().bosses, ['crumple']);
  for (let frame = 0; frame < 120; frame += 1) game.frame(TICK);
  assert.equal(game.screen, 'result');
  assert.equal(latest().settlement?.earned, earned);
  assert.equal(game.profile.gold, earned);
});

test('포기하면 거기까지의 골드를 받고 결과를 본다', () => {
  const { game, latest } = harness();
  game.start();
  assert.ok(game.run);
  game.run.stats.bonusGold = 40;
  game.pause();
  game.quit();
  game.quit();
  assert.equal(game.screen, 'result');
  assert.equal(latest().settlement?.outcome, 'quit');
  assert.equal(game.profile.gold, 40);
});

test('설정은 연 곳으로 돌아가고 바꾼 값이 저장된다', () => {
  const { game, store } = harness();
  game.openSettings();
  game.adjust('volume', 1);
  game.adjust('shake', 0);
  game.back();
  assert.equal(game.screen, 'title');
  assert.equal(store.load().settings.volume, 0.7);
  assert.equal(store.load().settings.shake, false);
  game.start();
  game.pause();
  game.openSettings();
  for (let press = 0; press < 20; press += 1) game.adjust('volume', -1);
  assert.equal(game.settings.volume, 0);
  game.back();
  assert.equal(game.screen, 'pause');
});

test('선택지를 바로 고르고, 잠긴 것과 없는 것은 바뀌지 않는다', () => {
  const { game, store, latest } = harness();
  game.setSetting('volume', 3);
  assert.notEqual(game.settings.volume, 0.3, '설정 화면에서만 바뀐다');
  game.openSettings();
  game.setSetting('volume', 3);
  game.setSetting('damageNumbers', 2);
  game.setSetting('shake', 0);
  game.setSetting('ink', INKS.length - 1);
  game.setSetting('sound', 5);
  const { volume, damageNumbers, allNumbers, shake, ink, sound } = store.load().settings;
  assert.deepEqual([volume, damageNumbers, allNumbers, shake], [0.3, true, true, false]);
  assert.deepEqual([ink, sound], [INKS[0].id, false]);
  game.back();

  game.profile.tiers = { clerk: 1 };
  store.save(game.profile);
  game.openSelect();
  const shown = () => latest().characters.find((row) => row.data.id === 'clerk')?.tier;
  game.setTier('clerk', 2);
  assert.equal(shown(), 2);
  game.setTier('clerk', 3);
  assert.equal(shown(), 2);
  assert.equal(game.screen, 'select');
  // 덧칠이 없는 캐릭터에서 이미 고른 '없음'을 눌러도 서기의 단계는 남는다.
  game.setTier('drafter', 0);
  assert.equal(shown(), 2);
});

test('영구 강화 화면에서 산 것이 다음 판에 적용된다', () => {
  const { game, store } = harness();
  game.profile.gold = 150;
  game.openUpgrade();
  game.buy('paper');
  game.buy('paper');
  assert.equal(game.profile.gold, 50);
  assert.equal(store.load().upgrades.paper, 1);
  game.back();
  game.openSelect();
  game.start('clerk');
  assert.equal(game.run?.config.meta.paper, 1);
});

test('잠긴 캐릭터로는 시작하지 않는다', () => {
  const { game } = harness();
  game.openSelect();
  game.start('drafter');
  assert.equal(game.screen, 'select');
  assert.equal(game.run, null);
});

test('덧칠은 열린 데까지만 고르고, 고른 단계로 시작한다', () => {
  const { game, store, latest } = harness();
  game.profile.bosses.push('crumple');
  game.profile.tiers.clerk = 1;
  store.save(game.profile);
  game.openSelect();
  const tierOf = (id: string) => latest().characters.find((row) => row.data.id === id)?.tier;
  for (let press = 0; press < 5; press += 1) game.pickTier('clerk', 1);
  assert.equal(tierOf('clerk'), maxTier(game.profile, 'clerk', 'grid'));
  // 아직 못 이긴 캐릭터는 0이고, 거기서 눌러도 고른 단계가 내려가지 않는다.
  assert.equal(tierOf('drafter'), 0);
  game.pickTier('drafter', 1);
  game.pickTier('drafter', -1);
  assert.equal(tierOf('clerk'), maxTier(game.profile, 'clerk', 'grid'));
  game.start('clerk', tierOf('clerk'));
  assert.equal(game.run?.config.tier, maxTier(game.profile, 'clerk', 'grid'));
});

test('이기면 새로 열린 덧칠 단계와 도장으로 풀린 선 색을 알린다', () => {
  const { game, latest } = harness();
  game.start();
  assert.ok(game.run);
  const need = INKS[1].stamps;
  // 마지막 하나는 이 승리가 찍는 '승리' 도장이다.
  game.run.stats.stamps.push(...STAMPS.slice(0, need - 1).map((stamp) => stamp.id));
  game.run.enemies.push(foe('shredder', 400, 0, { hp: 0 }));
  game.frame(TICK);
  assert.equal(game.run.status, 'won');
  for (let frame = 0; frame < 120; frame += 1) game.frame(TICK);
  assert.equal(game.screen, 'result');
  const { settlement, gold } = latest();
  assert.equal(settlement?.openedTier, 1);
  assert.deepEqual(settlement?.inks, [INKS[1].name]);
  assert.equal(settlement?.stamps.length, need);
  assert.ok(settlement?.stamps.includes('won'));
  assert.equal(gold, (settlement?.earned ?? 0) + need * STAMP_GOLD);
});

test('도장첩은 제목에서 열고 ESC로 돌아온다', () => {
  const { game, latest } = harness();
  game.profile.stamps.push('won');
  game.openTitle();
  game.openStamps();
  assert.equal(game.screen, 'stamps');
  assert.deepEqual(latest().stamps, ['won']);
  game.back();
  assert.equal(game.screen, 'title');
});

test('첫 판 안내는 고리 → 카드 → 상자 순서로 한 번씩만 뜨고 저장된다', () => {
  const { game, store, latest } = harness();
  game.start();
  assert.ok(game.run);
  assert.equal(game.notes.hints(game.run).guide, 'loop');
  // 상자가 있어도 고리를 먼저 알린다.
  game.run.pickups.push(pickup('chest', 500, 500));
  assert.equal(game.notes.hints(game.run).guide, 'loop');

  game.run.player.xp = game.run.player.xpNeed;
  game.frame(TICK);
  game.frame(TICK);
  assert.equal(game.screen, 'choice');
  assert.equal(latest().firstChoice, true);
  game.choose(0);
  assert.ok(store.load().guides.includes('choice'));

  markGuides(new Archive(store), ['loop']);
  game.profile.guides.push('loop');
  assert.equal(game.notes.hints(game.run).guide, 'chest');
  markGuides(new Archive(store), ['chest']);
  game.profile.guides.push('chest');
  assert.equal(game.notes.hints(game.run).guide, null);
  assert.deepEqual([...store.load().guides].sort(), ['chest', 'choice', 'loop']);
});

test('카드로 완성형을 고른 순간의 도장도 소리와 알림에 닿는다', () => {
  const heard: string[] = [];
  const notified: string[] = [];
  const { game } = harness({ heard, notified });
  game.start();
  assert.ok(game.run);
  game.run.player.xp = game.run.player.xpNeed;
  game.frame(TICK);
  game.frame(TICK);
  assert.equal(game.screen, 'choice');
  game.run.choices = [{ kind: 'evolve', id: 'pencil', branch: 'A' }];
  game.choose(0);
  assert.ok(game.run.stats.stamps.includes('evolved'));
  assert.ok(heard.includes('stamp'));
  assert.ok(notified.includes('stamp'));
});

test('고리를 닫거나 상자를 주우면 본 것으로 적는다', () => {
  assert.deepEqual(
    learned([
      { type: 'loop', points: [], kills: 0, hits: 0, absorbed: 0, erased: 0, pull: 0, pulled: [] },
      { type: 'chest', gains: [] },
      { type: 'levelup', level: 2 },
    ]),
    ['loop', 'chest'],
  );
});
