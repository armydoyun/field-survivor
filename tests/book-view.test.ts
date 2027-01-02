/** 도감: 만난 것 · 지운 수를 한 번씩만 세고 옛 저장을 읽는 것. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bookView } from '../src/app/book-view.ts';
import { parseProfile } from '../src/app/profile-parse.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { BOSSES } from '../src/data/bosses.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { TICK } from '../src/data/rules.ts';
import type { Game } from '../src/app/game.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { memoryStorage, openTab } from './browser.ts';

/** 적 하나를 세워 바로 지운다. */
function kill(game: Game, x = 400): void {
  const enemy = spawnEnemy(game.run!, 'bug', game.run!.player.x + x, game.run!.player.y);
  enemy.hp = 0;
  game.frame(TICK);
}

const play = (game: Game, frames: number) => {
  for (let frame = 0; frame < frames; frame += 1) game.frame(TICK);
};

test('도감의 적 · 보스는 모두 어느 지면에 나온다', () => {
  const { pages } = bookView(defaultProfile(), 'foe');
  assert.equal(pages.foe.length, ENEMIES.length);
  assert.equal(pages.boss.length, BOSSES.length);
  assert.ok([...pages.foe, ...pages.boss].every(({ met, count }) => !met && count === 0));
});

test('옛 저장은 비어서 시작하고, 이상한 값은 버린다', () => {
  assert.deepEqual(parseProfile(JSON.stringify({ version: 1, gold: 3 })).seen, {});
  const raw = JSON.stringify({ version: 1, seen: { dust: 4, bug: -2, ghost: 1 } });
  assert.deepEqual(parseProfile(raw).seen, { dust: 4, bug: 0 });
});

test('지운 수는 판을 적을 때 더하고, 이어하거나 접어도 두 번 세지 않는다', () => {
  const { storage } = memoryStorage();
  const { game } = openTab(storage);
  game.start();
  play(game, 2);
  kill(game);
  game.pause();
  const count = () => game.profile.seen.bug;
  assert.equal(count(), 1);
  game.resume();
  game.pause();
  assert.equal(count(), 1);
  // 적지 않은 처치는 이어하면 다시 일어나므로 버린다.
  game.resume();
  kill(game);
  const again = openTab(storage).game;
  again.continueRun();
  again.resume();
  kill(again);
  again.pause();
  assert.equal(again.profile.seen.bug, 2);
  // 먼저 하던 탭은 판을 놓고 모은 것을 버린다.
  game.pause();
  assert.equal(again.profile.seen.bug, 2);
  again.openTitle();
  again.openSelect();
  again.discardRun();
  assert.equal(openTab(storage).game.profile.seen.bug, 2);
});

test('포기하면 남은 처치까지 한 번 더하고, 화면에 들어온 적은 만난 것이 된다', () => {
  const { game } = openTab(memoryStorage().storage);
  game.start();
  play(game, 2);
  kill(game);
  spawnEnemy(game.run!, 'pin', game.run!.player.x + 200, game.run!.player.y);
  play(game, 2);
  game.pause();
  game.resume();
  kill(game);
  game.pause();
  game.quit();
  assert.equal(game.profile.seen.bug, 2);
  assert.equal(game.profile.seen.pin, 0);
});

test('연습장의 처치는 세지 않는다', () => {
  const { game } = openTab(memoryStorage().storage);
  game.openPractice();
  play(game, 2);
  kill(game);
  game.leavePractice();
  assert.deepEqual(game.profile.seen, {});
});

test('일시정지에서 연 도감은 닫으면 일시정지이고, 판도 저장도 그대로다', () => {
  const { storage, items } = memoryStorage();
  const { game, latest } = openTab(storage);
  game.start();
  play(game, 5);
  game.pause();
  const run = game.run;
  const saved = items.get('margin.v1.run');
  game.openBook();
  assert.equal(game.screen, 'book');
  game.bookTab('weapon');
  play(game, 30);
  assert.equal(latest().book?.tab, 'weapon');
  game.back();
  assert.equal(game.screen, 'pause');
  assert.equal(game.run, run);
  assert.equal(items.get('margin.v1.run'), saved);
  game.openTitle();
  game.openBook();
  game.back();
  assert.equal(game.screen, 'title');
});
