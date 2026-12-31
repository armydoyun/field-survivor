/** 이벤트에 맞는 소리, 음소거, 겹침 제한. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cueFor } from '../src/audio/cues.ts';
import { createAudio } from '../src/audio/index.ts';
import { SOUNDS } from '../src/audio/sounds.ts';
import { createVoiceGate } from '../src/audio/voices.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { attackEvent, wrapEvent } from '../tools/look/effect-sheets.ts';
import type { GameEvent } from '../src/sim/types.ts';

/** 만든 음원과 전체 음량만 기억하는 가짜 소리 장치 */
function fakeContext() {
  const sources: { stopped: number }[] = [];
  const gains: { gain: { value: number } }[] = [];
  const param = () => ({
    value: 1,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  const node = () => ({ connect() {} });
  const source = () => {
    const made = { stopped: 0, ...node(), frequency: param(), start() {}, stop() {} };
    made.stop = () => void (made.stopped += 1);
    sources.push(made);
    return made;
  };
  const context = {
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve(),
    createGain() {
      const made = { ...node(), gain: param() };
      gains.push(made);
      return made;
    },
    createOscillator: source,
    createBufferSource: source,
    createBiquadFilter: () => ({ ...node(), Q: param(), frequency: param() }),
    createBuffer: (_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createDynamicsCompressor: node,
  };
  return { context, sources, gains };
}

function harness() {
  const fake = fakeContext();
  let opened = 0;
  const audio = createAudio(() => {
    opened += 1;
    return fake.context as unknown as AudioContext;
  });
  return { audio, ...fake, opened: () => opened, master: () => fake.gains[0].gain.value };
}

const ON = { ...DEFAULT_SETTINGS, sound: true };
const HIT: GameEvent = { type: 'hit', target: 1, source: 'pencil', x: 0, y: 0, amount: 10 };

test('첫 입력 전에는 소리 장치를 열지 않는다', () => {
  const { audio, opened } = harness();
  audio.configure(ON, false);
  audio.consume([HIT]);
  assert.equal(opened(), 0);
  audio.unlock();
  assert.equal(opened(), 1);
});

test('처음 설정(꺼짐)에서는 입력이 있어도 열지 않고, M으로 켜면 연다', () => {
  const { audio, opened, sources } = harness();
  audio.configure(DEFAULT_SETTINGS, false);
  audio.unlock();
  audio.consume([HIT]);
  assert.equal(opened(), 0);
  assert.equal(sources.length, 0);
  audio.configure(ON, false);
  audio.consume([HIT]);
  assert.equal(opened(), 1);
  assert.ok(sources.length > 0);
});

test('숨기면(F9) 울리던 것까지 바로 끊고 더 내지 않는다', () => {
  const { audio, sources, master } = harness();
  audio.configure(ON, false);
  audio.unlock();
  audio.consume([{ type: 'levelup', level: 2 }]);
  assert.ok(master() > 0);
  const playing = sources.length;
  audio.configure(ON, true);
  assert.equal(master(), 0);
  // 예약해 둔 끝과 지금 끊는 것, 두 번 stop이 불린다.
  assert.ok(sources.every((source) => source.stopped === 2));
  audio.consume([HIT, { type: 'hurt', amount: 5, foe: 'dust' }]);
  assert.equal(sources.length, playing);
  audio.configure(ON, false);
  assert.ok(master() > 0);
});

test('같은 소리는 한꺼번에 몇 개까지만 낸다', () => {
  const { audio, sources } = harness();
  audio.configure(ON, false);
  audio.unlock();
  audio.consume(Array.from({ length: 100 }, () => HIT));
  assert.equal(sources.length, 1);
});

test('동시 재생 수: 같은 소리와 전체에 상한이 있고, 중요한 소리는 밀리지 않는다', () => {
  const gate = createVoiceGate(3);
  const rule = { max: 2, gap: 0.1 };
  assert.ok(gate.take('a', 0, 1, rule));
  assert.ok(!gate.take('a', 0.05, 1, rule), '간격 안');
  assert.ok(gate.take('a', 0.2, 1, rule));
  assert.ok(!gate.take('a', 0.4, 1, rule), '같은 소리 2개');
  assert.ok(gate.take('b', 0.4, 1, rule));
  assert.ok(!gate.take('c', 0.4, 1, rule), '전체 3개');
  assert.ok(gate.take('loop', 0.4, 1, { ...rule, vital: true }));
  assert.ok(gate.take('c', 2, 1, rule), '끝나면 자리가 빈다');
});

test('음량 설정이 전체 크기를 바꾼다', () => {
  const { audio, master } = harness();
  audio.unlock();
  audio.configure({ ...ON, volume: 1 }, false);
  const loud = master();
  audio.configure({ ...ON, volume: 0.5 }, false);
  assert.equal(master(), loud / 2);
  audio.configure({ ...ON, volume: 0 }, false);
  assert.equal(master(), 0);
});

const streak = () => ({ count: 0, last: -Infinity });

test('새 이벤트마다 소리가 있다: 감싸기 · 덧그리기 · 탄 지우기 · 도장 · 공격', () => {
  const events: GameEvent[] = [
    wrapEvent('unfold', 0, 0, 40),
    wrapEvent('wipe', 0, 0, 40),
    wrapEvent('jam', 0, 0, 40),
    wrapEvent('halt', 0, 0, 40),
    { type: 'echo', points: [], kills: 2, hits: 0 },
    { type: 'erase', owner: 'pin', x: 0, y: 0, radius: 6, angle: 0 },
    { type: 'stamp', stamp: 'won' },
    { type: 'cut', x: 0, y: 0, points: [] },
    ...(['dash', 'puddle', 'blade', 'suck', 'beat', 'hold'] as const).flatMap((attack) =>
      (['warn', 'act'] as const).map((phase) => attackEvent(attack, phase, 0, 0)),
    ),
    ...(['scatter', 'summon', 'shot'] as const).map((attack) => attackEvent(attack, 'act', 0, 0)),
  ];
  for (const event of events) {
    const cue = cueFor(event, streak(), 0);
    assert.ok(cue && cue.name in SOUNDS, JSON.stringify(event));
  }
});

test('덧그린 고리의 처치와 타격은 올가미처럼 따로 소리를 내지 않는다', () => {
  const kill: GameEvent = {
    type: 'kill',
    target: 1,
    source: 'echo',
    enemy: 'dust',
    rank: 'normal',
    x: 0,
    y: 0,
    radius: 10,
    angle: 0,
  };
  assert.equal(cueFor(kill, streak(), 0), null);
  assert.equal(cueFor({ ...HIT, source: 'echo' }, streak(), 0), null);
});

test('같은 틱에 여럿 오는 웅덩이와 칼날은 소리를 한 번만 낸다', () => {
  for (const attack of ['puddle', 'blade'] as const) {
    for (const phase of ['warn', 'act'] as const) {
      const one = harness();
      one.audio.configure(ON, false);
      one.audio.unlock();
      one.audio.consume([attackEvent(attack, phase, 0, 0)]);
      const many = harness();
      many.audio.configure(ON, false);
      many.audio.unlock();
      many.audio.consume([1, 2, 3, 4].map((id) => attackEvent(attack, phase, id, 0, id)));
      assert.ok(one.sources.length > 0);
      assert.equal(many.sources.length, one.sources.length, `${attack} ${phase}`);
    }
  }
});
