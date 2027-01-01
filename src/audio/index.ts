/** 소리의 입구: 소리 장치 · 음량 · 음소거 · 올가미 소리 앞에서 다른 소리 낮추기. */
import type { Settings } from '../data/settings.ts';
import type { GameEvent } from '../sim/types.ts';
import { cueFor } from './cues.ts';
import type { Cue, Streak } from './cues.ts';
import { SOUNDS } from './sounds.ts';
import type { Sound } from './sounds.ts';
import type { Kit } from './synth.ts';
import { UI_SOUNDS } from './ui-sounds.ts';
import type { UiSoundName } from './ui-sounds.ts';
import { createVoiceGate } from './voices.ts';

/** 설정 음량 1일 때의 전체 크기. 여러 소리가 겹쳐도 찢어지지 않게 낮춘다. */
const HEADROOM = 0.9;
/** 올가미 성공음이 울리는 동안 다른 소리를 낮추는 정도와 시간 */
const DUCK = { level: 0.25, time: 0.7 } as const;

interface Rig {
  ctx: AudioContext;
  master: GainNode;
  /** 자주 나는 소리. 올가미 소리가 날 때 낮아진다. */
  plain: Kit;
  plainGain: GainNode;
  /** 올가미 · 피격 · 레벨업 · 보스처럼 묻히면 안 되는 소리 */
  clear: Kit;
  live: Set<AudioScheduledSourceNode>;
}

function buildRig(ctx: AudioContext): Rig {
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);
  const master = ctx.createGain();
  master.connect(limiter);
  const live = new Set<AudioScheduledSourceNode>();
  const track = (source: AudioScheduledSourceNode) => {
    live.add(source);
    source.onended = () => live.delete(source);
  };
  const plainGain = ctx.createGain();
  plainGain.connect(master);
  const plain: Kit = { ctx, out: plainGain, track };
  return { ctx, master, plain, plainGain, clear: { ctx, out: master, track }, live };
}

/** 지금 울리는 것까지 모두 끊는다. F9는 기다려 주지 않는다. */
function silence(rig: Rig): void {
  rig.master.gain.cancelScheduledValues(0);
  rig.master.gain.value = 0;
  for (const source of rig.live) source.stop();
  rig.live.clear();
  void rig.ctx.suspend();
}

function duck(rig: Rig, at: number): void {
  const { gain } = rig.plainGain;
  gain.cancelScheduledValues(at);
  gain.setValueAtTime(DUCK.level, at);
  gain.linearRampToValueAtTime(1, at + DUCK.time);
}

/**
 * 소리의 입구. 모양은 app/ports.ts의 AudioPort와 맞는다.
 * 첫 입력(unlock) 전에는, 그리고 소리가 꺼져 있는 동안에는 소리 장치를 열지 않는다.
 */
export function createAudio(open: () => AudioContext = () => new AudioContext()) {
  let rig: Rig | null = null;
  let unlocked = false;
  let volume = 0;
  let audible = false;
  const gate = createVoiceGate();
  // 화면의 소리는 따로 센다. 판의 소리를 밀어내지 않는다.
  const uiGate = createVoiceGate();
  const streak: Streak = { count: 0, last: -Infinity };

  function apply(): void {
    if (!audible) {
      if (rig) silence(rig);
      gate.clear();
      uiGate.clear();
      return;
    }
    if (!unlocked) return;
    rig ??= buildRig(open());
    void rig.ctx.resume();
    rig.master.gain.value = volume * HEADROOM;
  }

  function play(target: Rig, { name, amount }: Cue): void {
    const sound: Sound = SOUNDS[name];
    const now = target.ctx.currentTime;
    if (!gate.take(name, now, sound.length, sound.rule)) return;
    if (name === 'loop') duck(target, now);
    sound.play(sound.rule.vital ? target.clear : target.plain, now, amount);
  }

  return {
    /** 첫 키 입력이나 클릭 때 한 번 */
    unlock(): void {
      unlocked = true;
      apply();
    },
    /** step · choose · reroll 직후마다 */
    consume(events: readonly GameEvent[]): void {
      if (!rig || !audible) return;
      for (const event of events) {
        const cue = cueFor(event, streak, rig.ctx.currentTime);
        if (cue) play(rig, cue);
      }
    },
    /** 화면에서 누르고 고를 때. 꺼져 있으면 조용하고, 다른 소리를 낮추지 않는다. */
    ui(name: UiSoundName): void {
      if (!rig || !audible) return;
      const { length, rule, play: sound } = UI_SOUNDS[name];
      const now = rig.ctx.currentTime;
      // 낮추기(duck)를 받지 않는 쪽으로 낸다.
      if (uiGate.take(name, now, length, rule)) sound(rig.clear, now);
    },
    /** 시작할 때, M을 누를 때, F9로 숨기거나 되돌릴 때 */
    configure(settings: Readonly<Settings>, muted: boolean): void {
      volume = Math.min(1, Math.max(0, settings.volume));
      audible = settings.sound && !muted && volume > 0;
      apply();
    },
  };
}
