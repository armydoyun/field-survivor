/** 이벤트에 맞는 소리, 음소거, 겹침 제한. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAudio } from '../src/audio/index.ts';
import { createVoiceGate } from '../src/audio/voices.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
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
  audio.consume([HIT, { type: 'hurt', amount: 5 }]);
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
