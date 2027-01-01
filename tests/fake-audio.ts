/** 소리 장치 흉내. audio를 시험하는 곳이 함께 쓴다. */

/** 만든 음원과 전체 음량만 기억하는 가짜 소리 장치 */
export function fakeAudioContext() {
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
