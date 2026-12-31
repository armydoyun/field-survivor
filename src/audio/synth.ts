/** WebAudio로 종이 · 연필의 질감을 만드는 작은 도구. 외부 파일은 없다. */

export interface Kit {
  ctx: BaseAudioContext;
  /** 소리가 모이는 곳 */
  out: AudioNode;
  /** 만든 음원을 기억한다. 즉시 조용해져야 할 때 모두 끈다. */
  track(source: AudioScheduledSourceNode): void;
}

export interface Envelope {
  /** 시작 시각(소리 시계) */
  at: number;
  length: number;
  gain: number;
  /** 커지는 데 걸리는 시간 */
  attack?: number;
}

export interface NoiseSpec extends Envelope {
  filter: BiquadFilterType;
  freq: number;
  /** 있으면 여기까지 미끄러진다. */
  to?: number;
  q?: number;
}

export interface ToneSpec extends Envelope {
  wave: OscillatorType;
  freq: number;
  to?: number;
}

const SILENT = 0.0001;
const NOISE_SECONDS = 1;
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * NOISE_SECONDS), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** 빠르게 커졌다가 지수로 줄어든다. */
function shape(kit: Kit, spec: Envelope): GainNode {
  const node = kit.ctx.createGain();
  const attack = spec.attack ?? 0.004;
  node.gain.setValueAtTime(SILENT, spec.at);
  node.gain.linearRampToValueAtTime(spec.gain, spec.at + attack);
  node.gain.exponentialRampToValueAtTime(SILENT, spec.at + spec.length);
  node.connect(kit.out);
  return node;
}

function run(kit: Kit, source: AudioScheduledSourceNode, spec: Envelope): void {
  kit.track(source);
  source.start(spec.at);
  source.stop(spec.at + spec.length + 0.02);
}

function glide(param: AudioParam, spec: { at: number; length: number }, from: number, to?: number) {
  param.setValueAtTime(from, spec.at);
  if (to !== undefined) param.exponentialRampToValueAtTime(to, spec.at + spec.length);
}

/** 걸러 낸 잡음: 긁기 · 문지르기 · 바스락 */
export function noise(kit: Kit, spec: NoiseSpec): void {
  const source = kit.ctx.createBufferSource();
  source.buffer = noiseBuffer(kit.ctx);
  source.loop = true;
  const filter = kit.ctx.createBiquadFilter();
  filter.type = spec.filter;
  filter.Q.value = spec.q ?? 1;
  glide(filter.frequency, spec, spec.freq, spec.to);
  source.connect(filter);
  filter.connect(shape(kit, spec));
  run(kit, source, spec);
}

/** 음 하나 */
export function tone(kit: Kit, spec: ToneSpec): void {
  const source = kit.ctx.createOscillator();
  source.type = spec.wave;
  glide(source.frequency, spec, spec.freq, spec.to);
  source.connect(shape(kit, spec));
  run(kit, source, spec);
}
