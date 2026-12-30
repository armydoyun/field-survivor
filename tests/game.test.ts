import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import type { AudioPort, RenderPort } from '../src/app/ports.ts';
import { TICK } from '../src/data/rules.ts';
import type { GameEvent } from '../src/sim/types.ts';

/** 화면 없이 Game만 돌린다. 소리 쪽으로 넘어간 것을 기록한다. */
function harness() {
  const heard: GameEvent['type'][] = [];
  const configured: { sound: boolean; muted: boolean }[] = [];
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
    consume: (events) => void heard.push(...events.map((event) => event.type)),
    configure: ({ sound }, muted) => void configured.push({ sound, muted }),
  };
  const game = new Game({ renderer, audio, show() {}, readInput: () => ({ x: 0, y: 0 }) });
  return { game, heard, configured };
}

test('소리는 꺼진 채 시작하고 M과 F9가 음소거를 바꾼다', () => {
  const { game, configured } = harness();
  game.start();
  game.toggleSound();
  game.setCovered(true);
  game.setCovered(false);
  assert.deepEqual(configured, [
    { sound: false, muted: false },
    { sound: true, muted: false },
    { sound: true, muted: true },
    { sound: true, muted: false },
  ]);
});

test('F9로 숨기면 일시정지되고 시간이 흐르지 않는다', () => {
  const { game } = harness();
  game.start();
  game.frame(TICK);
  const time = game.run?.time;
  assert.ok(time);
  game.setCovered(true);
  game.frame(TICK);
  assert.equal(game.run?.time, time);
  game.setCovered(false);
  assert.equal(game.screen, 'pause');
});

test('판에서 일어난 일과 레벨업이 소리로 넘어간다', () => {
  const { game, heard } = harness();
  game.start();
  assert.ok(game.run);
  game.run.player.xp = game.run.player.xpNeed;
  game.frame(TICK);
  game.frame(TICK);
  assert.equal(game.screen, 'choice');
  assert.ok(heard.includes('levelup'));
  game.choose(0);
  assert.equal(game.screen, 'play');
});
