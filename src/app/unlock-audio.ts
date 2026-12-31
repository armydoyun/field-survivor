/** 첫 입력에 소리 장치를 푼다. */
import type { AudioPort } from './ports.ts';

/** 브라우저는 사람이 무언가 누르기 전에는 소리를 막는다. 처음 한 번만 푼다. */
export function unlockOnce(audio: AudioPort): void {
  const controller = new AbortController();
  const unlock = () => {
    controller.abort();
    audio.unlock();
  };
  for (const type of ['keydown', 'pointerdown'] as const) {
    window.addEventListener(type, unlock, { signal: controller.signal, capture: true });
  }
}
