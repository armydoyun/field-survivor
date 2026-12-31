/** 화면 전환 · 구매 · 설정이 이어지는 흐름. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import type { AudioPort, RenderPort } from '../src/app/ports.ts';
import { openStore } from '../src/app/storage.ts';
import { TICK } from '../src/data/rules.ts';
import { earnedGold } from '../src/sim/index.ts';
import type { ScreenData } from '../src/ui/view.ts';

function harness() {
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
  const audio: AudioPort = { unlock() {}, consume() {}, configure() {} };
  const shown: ScreenData[] = [];
  const game = new Game({
    renderer,
    audio,
    store,
    show: (_, data) => void shown.push(data),
    readInput: () => ({ x: 1, y: 0 }),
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
