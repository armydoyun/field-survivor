/** 화면의 소리: 어떤 조작에 어떤 이름이 한 번 불리는지, 그리고 꺼짐 · F9 · 겹침. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import type { AudioPort } from '../src/app/ports.ts';
import { handleKey } from '../src/app/shortcuts.ts';
import { openStore } from '../src/app/storage.ts';
import { voiced } from '../src/app/voiced-actions.ts';
import { createAudio } from '../src/audio/index.ts';
import { UI_SOUNDS } from '../src/audio/ui-sounds.ts';
import type { UiSoundName } from '../src/audio/ui-sounds.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { TICK } from '../src/data/rules.ts';
import type { Ui } from '../src/ui/index.ts';
import { fakeAudioContext } from './fake-audio.ts';
import { memoryStorage } from './browser.ts';

function harness() {
  const heard: UiSoundName[] = [];
  const audio: AudioPort = {
    unlock() {},
    consume() {},
    configure() {},
    ui: (name) => void heard.push(name),
  };
  const store = openStore(memoryStorage().storage);
  const game = new Game({
    renderer: {
      resize() {},
      reset() {},
      consume() {},
      advance() {},
      isBusy: () => false,
      draw() {},
    },
    audio,
    store,
    show() {},
    readInput: () => ({ x: 1, y: 0 }),
  });
  game.openTitle();
  const actions = voiced(game, audio);
  let moves = true;
  const ui = { navigate: () => moves, confirm: () => false } as unknown as Ui;
  /** 한 조작에서 난 소리 */
  const after = (act: () => void) => {
    heard.length = 0;
    act();
    return [...heard];
  };
  const key = (code: string) => after(() => void handleKey(actions, ui, code));
  const stay = () => void (moves = false);
  return { game, store, actions, after, key, stay };
}

test('화면을 열면 press, 돌아가면 back, 갈 곳이 없으면 조용하다', () => {
  const { actions, after, key } = harness();
  assert.deepEqual(key('Escape'), []);
  assert.deepEqual(after(actions.openUpgrade), ['press']);
  assert.deepEqual(after(actions.back), ['back']);
  assert.deepEqual(after(actions.openStamps), ['press']);
  assert.deepEqual(key('Escape'), ['back']);
  assert.deepEqual(after(actions.openSelect), ['press']);
  assert.deepEqual(key('KeyP'), ['back']);
});

test('방향키 · Tab은 메뉴에서 초점이 옮겨졌을 때만 move', () => {
  const { actions, key, stay } = harness();
  assert.deepEqual(key('ArrowDown'), ['move']);
  assert.deepEqual(key('Tab'), ['move']);
  stay();
  assert.deepEqual(key('KeyS'), []);
  actions.start();
  assert.deepEqual(key('ArrowDown'), []);
  assert.deepEqual(key('Tab'), []);
});

test('일시정지 · 계속은 키와 버튼이 같은 소리이고, 저절로 멈추면 조용하다', () => {
  const { game, actions, after, key } = harness();
  assert.deepEqual(
    after(() => actions.start()),
    ['press'],
  );
  assert.deepEqual(key('Digit1'), []);
  assert.deepEqual(key('KeyR'), []);
  assert.deepEqual(key('Escape'), ['back']);
  assert.deepEqual(key('Escape'), ['press']);
  assert.deepEqual(after(actions.pause), ['back']);
  assert.deepEqual(after(actions.openSettings), ['press']);
  assert.deepEqual(after(actions.back), ['back']);
  assert.deepEqual(after(actions.resume), ['press']);
  assert.deepEqual(
    after(() => game.pause()),
    [],
  );
  assert.deepEqual(after(actions.quit), ['press']);
});

test('카드를 고르면 pick, 다시 뽑기가 남지 않았거나 없는 카드면 deny', () => {
  const { game, actions, after, key } = harness();
  actions.start();
  assert.ok(game.run);
  game.run.player.xp = game.run.player.xpNeed;
  game.run.player.rerolls = 1;
  game.frame(TICK);
  game.frame(TICK);
  assert.equal(game.screen, 'choice');
  assert.deepEqual(key('KeyR'), ['pick']);
  assert.deepEqual(
    after(() => actions.reroll()),
    ['deny'],
  );
  assert.deepEqual(
    after(() => actions.choose(9)),
    ['deny'],
  );
  assert.deepEqual(key('Digit1'), ['pick']);
});

test('동그라미를 옮기면 circle, 끝 · 잠긴 것 · 이미 고른 것은 deny', () => {
  const { actions, after: say } = harness();
  actions.openSettings();
  assert.deepEqual(
    say(() => actions.adjust('shake', 0)),
    ['circle'],
  );
  assert.deepEqual(
    say(() => actions.setSetting('damageNumbers', 2)),
    ['circle'],
  );
  assert.deepEqual(
    say(() => actions.setSetting('damageNumbers', 2)),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.setSetting('ink', 1)),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.adjust('volume', 1)),
    ['press'],
  );
  assert.deepEqual(
    say(() => actions.setSetting('volume', 10)),
    ['press'],
  );
  assert.deepEqual(
    say(() => actions.adjust('volume', 1)),
    ['deny'],
  );
  actions.back();
  actions.openSelect();
  assert.deepEqual(
    say(() => actions.setStage('staff')),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.pickStage(1)),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.setTier('clerk', 1)),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.start('drafter')),
    ['deny'],
  );
  assert.deepEqual(
    say(() => actions.pickCharacter('drafter')),
    ['circle'],
  );
  assert.deepEqual(
    say(() => actions.pickCharacter('drafter')),
    ['deny'],
  );
});

test('소리를 켜는 순간에만 press: M과 설정의 줄', () => {
  const { actions, after, key } = harness();
  assert.deepEqual(key('KeyM'), ['press']);
  assert.deepEqual(key('KeyM'), []);
  actions.openSettings();
  assert.deepEqual(
    after(() => actions.adjust('sound', 0)),
    ['press'],
  );
  assert.deepEqual(
    after(() => actions.setSetting('sound', 1)),
    ['deny'],
  );
  assert.deepEqual(
    after(() => actions.setSetting('sound', 0)),
    [],
  );
});

test('강화를 사면 buy, 골드가 모자라면 deny', () => {
  const { game, store, actions, after } = harness();
  actions.openUpgrade();
  assert.deepEqual(
    after(() => actions.buy('paper')),
    ['deny'],
  );
  game.profile.gold = 100000;
  // 산 값은 저장에서 다시 읽고 하므로 골드도 저장해 둔다.
  store.save(game.profile);
  assert.deepEqual(
    after(() => actions.buy('paper')),
    ['buy'],
  );
});

function device() {
  const fake = fakeAudioContext();
  const audio = createAudio(() => fake.context as unknown as AudioContext);
  const made = (name: UiSoundName) => {
    const before = fake.sources.length;
    audio.ui(name);
    return fake.sources.length - before;
  };
  return { audio, made, ...fake };
}

const ON = { ...DEFAULT_SETTINGS, sound: true };

test('표의 소리는 모두 나고, 꺼져 있거나 F9로 숨기면 조용하다', () => {
  const { audio, made } = device();
  audio.unlock();
  audio.configure(DEFAULT_SETTINGS, false);
  assert.equal(made('press'), 0);
  audio.configure(ON, false);
  for (const name of Object.keys(UI_SOUNDS) as UiSoundName[]) assert.ok(made(name) > 0, name);
  audio.configure(ON, true);
  assert.equal(made('press'), 0);
});

test('이어지는 이동은 0.04초 간격을 두고, 판의 소리 자리를 쓰지 않는다', () => {
  const { audio, made, context, sources } = device();
  audio.unlock();
  audio.configure(ON, false);
  assert.equal(made('move'), 1);
  context.currentTime = 0.02;
  assert.equal(made('move'), 0);
  context.currentTime = 0.05;
  assert.equal(made('move'), 1);
  for (let index = 0; index < 20; index += 1) made('press');
  const before = sources.length;
  audio.consume([{ type: 'hit', target: 1, source: 'pencil', x: 0, y: 0, amount: 10 }]);
  assert.equal(sources.length, before + 1);
});
